import { useEffect, useMemo, useRef, useState } from "react";
import type { Candidato } from "@/lib/vagas-data";
import { newCandidatoId } from "@/lib/vagas-data";
import { useVagasStore, type Vaga } from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
import { useFilters } from "@/lib/filter-store";
import { STATUS_COLOR, detectDuplicates } from "@/lib/candidato-schema";
import { useLists, isDiscardStatus } from "@/lib/lists-store";
import { parseXlsxForVaga, exportVagaBase } from "@/lib/xlsx-utils";
import { CandidatoDialog } from "./CandidatoDialog";
import { NewOptionsDialog } from "./NewOptionsDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Plus,
  Upload,
  Download,
  Search,
  Pencil,
  Trash2,
  Users,
  ExternalLink,
  MessageCircle,
  AlertCircle,
} from "lucide-react";

type SortKey = "nome" | "status" | "pretensao" | "responsavel_rh";

export function BaseMapeamento({ vaga }: { vaga: Vaga }) {
  const { addCandidato, updateCandidato, removeCandidato, appendCandidatosToVaga } =
    useVagasStore();
  const { isWriter, isAdmin, isRecruiter, userId, email } = useAuth();
  const modo = useFilters((s) => s.modoEdicao);
  // Recrutador só pode escrever se for responsável pela vaga
  const ownsVaga =
    !isRecruiter ||
    (!!userId &&
      (vaga.responsavelUserId === userId || (vaga.responsaveisSecundarios ?? []).includes(userId)));
  const canWrite = isWriter && modo && ownsVaga;
  const {
    statusOptionsFor,
    motivoOptionsFor,
    ensureStatus,
    ensureMotivos,
    detectNewStatus,
    detectNewMotivos,
  } = useLists();

  const fileRef = useRef<HTMLInputElement>(null);

  const [busca, setBusca] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fResp, setFResp] = useState("");
  const [fPretMin, setFPretMin] = useState<number | undefined>(undefined);
  const [fPretMax, setFPretMax] = useState<number | undefined>(undefined);
  const [sort, setSort] = useState<{ k: SortKey; dir: "asc" | "desc" }>({ k: "nome", dir: "asc" });
  const [page, setPage] = useState(0);
  const pageSize = 25;
  const hasFilter = !!(busca || fStatus || fResp || fPretMin != null || fPretMax != null);
  function limparFiltros() {
    setBusca("");
    setFStatus("");
    setFResp("");
    setFPretMin(undefined);
    setFPretMax(undefined);
    setPage(0);
  }

  const [dlgOpen, setDlgOpen] = useState<null | { mode: "add" | "edit"; c?: Candidato }>(null);
  const [obsOpen, setObsOpen] = useState<null | Candidato>(null);
  const [importPreview, setImportPreview] = useState<null | {
    candidatos: Candidato[];
    novos: number;
    duplicados: number;
  }>(null);
  const [novosDialog, setNovosDialog] = useState<null | {
    novosStatus: string[];
    novosMotivos: string[];
  }>(null);

  const usedStatus = useMemo(
    () => Array.from(new Set(vaga.candidatos.map((c) => c.status).filter(Boolean))) as string[],
    [vaga.candidatos],
  );
  const usedMotivos = useMemo(
    () => Array.from(new Set(vaga.candidatos.map((c) => c.motivo).filter(Boolean))) as string[],
    [vaga.candidatos],
  );
  const statusOptions = useMemo(() => statusOptionsFor(usedStatus), [statusOptionsFor, usedStatus]);
  const motivoOptions = useMemo(
    () => motivoOptionsFor(usedMotivos),
    [motivoOptionsFor, usedMotivos],
  );

  const responsaveis = useMemo(
    () =>
      Array.from(new Set(vaga.candidatos.map((c) => c.responsavel_rh).filter(Boolean))) as string[],
    [vaga.candidatos],
  );

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const hasPret = fPretMin != null || fPretMax != null;
    let arr = vaga.candidatos.filter((c) => {
      if (q) {
        const hay = [c.nome, c.telefone, c.linkedin, c.observacoes, c.email]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (fStatus && c.status !== fStatus) return false;
      if (fResp && c.responsavel_rh !== fResp) return false;
      if (hasPret) {
        if (c.pretensao == null || !Number.isFinite(c.pretensao)) return false;
        if (fPretMin != null && c.pretensao < fPretMin) return false;
        if (fPretMax != null && c.pretensao > fPretMax) return false;
      }
      return true;
    });
    arr = [...arr].sort((a, b) => {
      const va = (a[sort.k] ?? "") as string | number;
      const vb = (b[sort.k] ?? "") as string | number;
      if (typeof va === "number" && typeof vb === "number")
        return sort.dir === "asc" ? va - vb : vb - va;
      return sort.dir === "asc"
        ? String(va).localeCompare(String(vb), "pt-BR")
        : String(vb).localeCompare(String(va), "pt-BR");
    });
    return arr;
  }, [vaga.candidatos, busca, fStatus, fResp, fPretMin, fPretMax, sort]);

  const totalPages = Math.max(1, Math.ceil(filtrados.length / pageSize));
  const pageData = filtrados.slice(page * pageSize, page * pageSize + pageSize);

  function toggleSort(k: SortKey) {
    setSort((s) => (s.k === k ? { k, dir: s.dir === "asc" ? "desc" : "asc" } : { k, dir: "asc" }));
  }

  async function onImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const r = await parseXlsxForVaga(f);
      const dupCount = r.candidatos.filter(
        (c) => detectDuplicates(vaga.candidatos, c).length,
      ).length;
      setImportPreview({
        candidatos: r.candidatos,
        novos: r.candidatos.length - dupCount,
        duplicados: dupCount,
      });
    } catch (err) {
      alert(`Erro ao ler planilha: ${(err as Error).message}`);
    } finally {
      e.target.value = "";
    }
  }

  async function confirmImport(mode: "add-all" | "skip-dup") {
    if (!importPreview) return;
    let toAdd = importPreview.candidatos;
    if (mode === "skip-dup")
      toAdd = toAdd.filter((c) => !detectDuplicates(vaga.candidatos, c).length);
    toAdd = toAdd.map((c) => ({ ...c, id: c.id ?? newCandidatoId() }));

    // Detecta novos status/motivos que apareceram na planilha
    const novosStatus = detectNewStatus(toAdd.map((c) => c.status).filter(Boolean) as string[]);
    const novosMotivos = detectNewMotivos(toAdd.map((c) => c.motivo).filter(Boolean) as string[]);

    await appendCandidatosToVaga(vaga.id, toAdd);
    setImportPreview(null);

    if (isAdmin && (novosStatus.length || novosMotivos.length)) {
      setNovosDialog({ novosStatus, novosMotivos });
    }
  }

  async function decideNovos(action: "add" | "keep" | "ignore") {
    if (!novosDialog) return;
    if (action === "add") {
      await ensureStatus(novosDialog.novosStatus);
      await ensureMotivos(novosDialog.novosMotivos);
    }
    setNovosDialog(null);
  }

  const patch = (c: Candidato, p: Partial<Candidato>) =>
    c.id && updateCandidato(vaga.id, c.id, p, email ?? undefined);

  return (
    <div className="space-y-4">
      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={onImportFile}
      />

      {/* Header */}
      <div className="card-elev p-4 flex flex-wrap items-center gap-3 justify-between">
        <div>
          <h3 className="font-semibold flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" /> Mapeamento de Candidatos — {vaga.nome}
          </h3>
          <p className="text-xs text-muted-foreground">
            {filtrados.length} de {vaga.candidatos.length} candidato(s)
            {filtrados.length !== vaga.candidatos.length ? " (filtrado)" : ""}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => exportVagaBase(vaga, filtrados)}>
            <Download className="h-4 w-4 mr-1" /> Exportar base
          </Button>
          {canWrite && (
            <>
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4 mr-1" /> Importar candidatos
              </Button>
              <Button size="sm" onClick={() => setDlgOpen({ mode: "add" })}>
                <Plus className="h-4 w-4 mr-1" /> Adicionar candidato
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Filters — sem Etapa e Interesse */}
      <div className="card-elev p-3 space-y-2">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
          <div className="relative col-span-2">
            <Search className="h-4 w-4 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-8"
              placeholder="Buscar por nome, WhatsApp, LinkedIn ou observações…"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <FilterSel
            value={fStatus}
            onChange={(v) => {
              setFStatus(v);
              setPage(0);
            }}
            placeholder="Status"
            options={statusOptions}
          />
          <FilterSel
            value={fResp}
            onChange={(v) => {
              setFResp(v);
              setPage(0);
            }}
            placeholder="Responsável"
            options={responsaveis}
          />
          <CurrencyInput
            placeholder="De: R$"
            value={fPretMin}
            onChange={(v) => {
              setFPretMin(v);
              setPage(0);
            }}
          />
          <CurrencyInput
            placeholder="Até: R$"
            value={fPretMax}
            onChange={(v) => {
              setFPretMax(v);
              setPage(0);
            }}
          />
        </div>
        {hasFilter && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="text-xs text-muted-foreground">
              {(fPretMin != null || fPretMax != null) && (
                <span>
                  Filtro aplicado: pretensão{" "}
                  {fPretMin != null && fPretMax != null ? (
                    <>
                      entre <strong>{brl(fPretMin)}</strong> e <strong>{brl(fPretMax)}</strong>
                    </>
                  ) : fPretMin != null ? (
                    <>
                      a partir de <strong>{brl(fPretMin)}</strong>
                    </>
                  ) : (
                    <>
                      até <strong>{brl(fPretMax!)}</strong>
                    </>
                  )}
                </span>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={limparFiltros}>
              Limpar filtros
            </Button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="card-elev overflow-hidden">
        {filtrados.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              {vaga.candidatos.length === 0
                ? "Esta vaga ainda não possui candidatos mapeados."
                : "Nenhum candidato bate com os filtros aplicados."}
            </p>
            {canWrite && vaga.candidatos.length === 0 && (
              <div className="mt-3 flex gap-2 justify-center">
                <Button size="sm" onClick={() => setDlgOpen({ mode: "add" })}>
                  <Plus className="h-4 w-4 mr-1" /> Adicionar candidato
                </Button>
                <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
                  <Upload className="h-4 w-4 mr-1" /> Importar candidatos
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 sticky top-0 z-10">
                <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <Th onClick={() => toggleSort("nome")}>Nome</Th>
                  <th className="px-3 py-2">WhatsApp</th>
                  <th className="px-3 py-2">Currículo / LinkedIn</th>
                  <Th onClick={() => toggleSort("status")}>Status</Th>
                  <th className="px-3 py-2">Motivo do Descarte</th>
                  <Th onClick={() => toggleSort("pretensao")} className="text-right">
                    Pretensão
                  </Th>
                  <th className="px-3 py-2">Entr. RH</th>
                  <th className="px-3 py-2">Entr. Gestão</th>
                  <th className="px-3 py-2">Observações</th>
                  <th className="px-3 py-2 w-20 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {pageData.map((c) => (
                  <tr
                    key={c.id ?? `row-${Math.random()}`}
                    className="border-t border-border hover:bg-muted/30 align-top"
                  >
                    <td className="px-3 py-2 font-medium">
                      <button
                        className="text-left hover:underline"
                        onClick={() => setDlgOpen({ mode: "edit", c })}
                      >
                        {c.nome || <span className="text-muted-foreground italic">Sem nome</span>}
                      </button>
                    </td>
                    <td className="px-3 py-2 min-w-[180px]">
                      {canWrite ? (
                        <InlineText
                          value={c.telefone ?? ""}
                          placeholder="Não informado"
                          onCommit={(v) => patch(c, { telefone: v })}
                        />
                      ) : (
                        <WhatsappCell value={c.telefone} />
                      )}
                      <WhatsappLink value={c.telefone} />
                    </td>
                    <td className="px-3 py-2 min-w-[200px]">
                      {canWrite ? (
                        <InlineText
                          value={c.linkedin ?? ""}
                          placeholder="Cole o link…"
                          onCommit={(v) => patch(c, { linkedin: v })}
                        />
                      ) : (
                        <LinkCell value={c.linkedin} />
                      )}
                      {!canWrite ? null : <LinkPreview value={c.linkedin} />}
                    </td>
                    <td className="px-3 py-2">
                      {canWrite ? (
                        <InlineSelect
                          value={c.status}
                          options={statusOptions}
                          onChange={(v) =>
                            patch(c, {
                              status: v,
                              statusOriginal: v,
                              ...(isDiscardStatus(v) ? {} : { motivo: undefined }),
                            })
                          }
                        />
                      ) : (
                        <StatusChip status={c.status} />
                      )}
                    </td>
                    <td
                      className={`px-3 py-2 min-w-[200px] ${isDiscardStatus(c.status) ? "bg-warn/5 border-l-2 border-warn" : ""}`}
                    >
                      <MotivoCell
                        c={c}
                        options={motivoOptions}
                        canWrite={!!canWrite}
                        onChange={(v) => patch(c, { motivo: v })}
                      />
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {canWrite ? (
                        <InlineNumber
                          value={c.pretensao}
                          onCommit={(v) => patch(c, { pretensao: v })}
                        />
                      ) : c.pretensao ? (
                        c.pretensao.toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                          maximumFractionDigits: 0,
                        })
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {canWrite ? (
                        <input
                          type="date"
                          value={c.data_entrevista_rh ?? ""}
                          onChange={(e) =>
                            patch(c, { data_entrevista_rh: e.target.value || undefined })
                          }
                          className="h-7 rounded-md border border-input bg-transparent px-1 text-xs"
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {c.data_entrevista_rh ?? "—"}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {canWrite ? (
                        <input
                          type="date"
                          value={c.data_entrevista_gestao ?? ""}
                          onChange={(e) =>
                            patch(c, { data_entrevista_gestao: e.target.value || undefined })
                          }
                          className="h-7 rounded-md border border-input bg-transparent px-1 text-xs"
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {c.data_entrevista_gestao ?? "—"}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 min-w-[240px] max-w-[360px]">
                      <ObsCell value={c.observacoes} onOpen={() => setObsOpen(c)} />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          className="p-1 hover:bg-muted rounded"
                          onClick={() => setDlgOpen({ mode: "edit", c })}
                          title="Editar / detalhes"
                        >
                          <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                        </button>
                        {canWrite && c.id && (
                          <button
                            className="p-1 hover:bg-danger/10 rounded"
                            onClick={() => {
                              if (confirm(`Remover ${c.nome || "candidato"}?`))
                                removeCandidato(vaga.id, c.id!);
                            }}
                            title="Remover"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-danger" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-3 border-t border-border text-xs text-muted-foreground">
            <span>
              Página {page + 1} de {totalPages}
            </span>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Anterior
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              >
                Próxima
              </Button>
            </div>
          </div>
        )}
      </div>

      {dlgOpen && (
        <CandidatoDialog
          open
          onClose={() => setDlgOpen(null)}
          mode={dlgOpen.mode}
          initial={dlgOpen.c}
          existentes={vaga.candidatos}
          onSave={(c) => {
            if (dlgOpen.mode === "add") addCandidato(vaga.id, c);
            else if (c.id) updateCandidato(vaga.id, c.id, c, email ?? undefined);
          }}
          onDelete={dlgOpen.c?.id ? () => removeCandidato(vaga.id, dlgOpen.c!.id!) : undefined}
        />
      )}

      {/* Observações fullscreen */}
      <Dialog open={!!obsOpen} onOpenChange={(o) => !o && setObsOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Observações — {obsOpen?.nome || "candidato"}</DialogTitle>
          </DialogHeader>
          {obsOpen &&
            (canWrite ? (
              <ObsEditor
                initial={obsOpen.observacoes ?? ""}
                onSave={(v) => {
                  patch(obsOpen, { observacoes: v });
                  setObsOpen(null);
                }}
                onCancel={() => setObsOpen(null)}
              />
            ) : (
              <div className="whitespace-pre-wrap text-sm">{obsOpen.observacoes || "—"}</div>
            ))}
        </DialogContent>
      </Dialog>

      <Dialog open={!!importPreview} onOpenChange={(o) => !o && setImportPreview(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Prévia da importação</DialogTitle>
          </DialogHeader>
          {importPreview && (
            <div className="text-sm space-y-2">
              <p>
                Encontrados <strong>{importPreview.candidatos.length}</strong> candidatos.
              </p>
              <ul className="text-xs text-muted-foreground list-disc pl-5">
                <li>
                  Novos: <strong>{importPreview.novos}</strong>
                </li>
                <li>
                  Possíveis duplicados: <strong>{importPreview.duplicados}</strong>
                </li>
              </ul>
              <p className="text-xs text-muted-foreground">
                Todos serão vinculados à vaga <strong>{vaga.nome}</strong>.
              </p>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setImportPreview(null)}>
              Cancelar
            </Button>
            {importPreview && importPreview.duplicados > 0 && (
              <Button variant="outline" onClick={() => confirmImport("skip-dup")}>
                Ignorar duplicados
              </Button>
            )}
            <Button onClick={() => confirmImport("add-all")}>Adicionar todos</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <NewOptionsDialog
        open={!!novosDialog}
        payload={novosDialog ?? { novosStatus: [], novosMotivos: [] }}
        onDecide={decideNovos}
      />
    </div>
  );
}

/* ============ Helpers ============ */

function Th({
  children,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <th
      className={`px-3 py-2 select-none ${onClick ? "cursor-pointer hover:text-foreground" : ""} ${className}`}
      onClick={onClick}
    >
      {children}
    </th>
  );
}

function MotivoCell({
  c,
  options,
  canWrite,
  onChange,
}: {
  c: Candidato;
  options: string[];
  canWrite: boolean;
  onChange: (v: string) => void;
}) {
  const isDiscard = isDiscardStatus(c.status);
  if (!isDiscard) {
    if (c.motivo) {
      // Preserva motivo antigo mesmo se o status não for mais de descarte
      return <span className="text-xs text-muted-foreground italic">{c.motivo}</span>;
    }
    return <span className="text-xs text-muted-foreground/60">—</span>;
  }
  if (!canWrite) {
    return c.motivo ? (
      <span className="inline-flex items-center gap-1 text-xs text-warn">
        <AlertCircle className="h-3 w-3" />
        {c.motivo}
      </span>
    ) : (
      <span className="text-xs text-warn/80 italic">Preencher motivo</span>
    );
  }
  return (
    <select
      value={c.motivo ?? ""}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-md border border-warn/40 bg-warn/5 focus:border-warn px-2 py-1 text-xs outline-none"
    >
      <option value="">— selecionar motivo —</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

function StatusChip({ status }: { status: string }) {
  const cls = STATUS_COLOR[status] ?? "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}
    >
      {status}
    </span>
  );
}

function InlineSelect({
  value,
  onChange,
  options,
  allowEmpty,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  allowEmpty?: boolean;
}) {
  const cls = STATUS_COLOR[value] ?? "bg-muted text-muted-foreground";
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`rounded-full px-2 py-0.5 text-xs font-medium border-0 outline-none cursor-pointer ${cls}`}
    >
      {allowEmpty && <option value="">—</option>}
      {options.map((o) => (
        <option key={o} value={o} className="bg-background text-foreground">
          {o}
        </option>
      ))}
    </select>
  );
}

function FilterSel({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder: string;
}) {
  return (
    <select
      className="h-9 rounded-md border border-input bg-transparent px-2 text-sm"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{placeholder}: todos</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

/** Local-state text input — commits on blur (fixes flicker). */
function InlineText({
  value,
  onCommit,
  placeholder,
}: {
  value: string;
  onCommit: (v: string) => void;
  placeholder?: string;
}) {
  const [local, setLocal] = useState(value);
  const editing = useRef(false);
  useEffect(() => {
    if (!editing.current) setLocal(value);
  }, [value]);
  return (
    <input
      value={local}
      placeholder={placeholder}
      onFocus={() => {
        editing.current = true;
      }}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => {
        editing.current = false;
        if (local !== value) onCommit(local);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLElement).blur();
        if (e.key === "Escape") {
          setLocal(value);
          editing.current = false;
          (e.target as HTMLElement).blur();
        }
      }}
      className="w-full rounded-md border border-transparent hover:border-input focus:border-primary bg-transparent px-2 py-1 text-xs outline-none"
    />
  );
}

function InlineNumber({
  value,
  onCommit,
}: {
  value?: number;
  onCommit: (v: number | undefined) => void;
}) {
  const [local, setLocal] = useState<string>(value ? String(value) : "");
  const editing = useRef(false);
  useEffect(() => {
    if (!editing.current) setLocal(value ? String(value) : "");
  }, [value]);
  const commit = () => {
    editing.current = false;
    const n = local.trim() ? Number(local.replace(",", ".")) : undefined;
    if ((n ?? undefined) !== value)
      onCommit(Number.isFinite(n as number) ? (n as number) : undefined);
  };
  return (
    <input
      value={local}
      placeholder="—"
      inputMode="numeric"
      onFocus={() => {
        editing.current = true;
      }}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLElement).blur();
        if (e.key === "Escape") {
          setLocal(value ? String(value) : "");
          editing.current = false;
          (e.target as HTMLElement).blur();
        }
      }}
      className="w-28 rounded-md border border-transparent hover:border-input focus:border-primary bg-transparent px-2 py-1 text-xs text-right outline-none tabular-nums"
    />
  );
}

/* ============ Cells ============ */

function wa(num: string | undefined) {
  if (!num) return null;
  const digits = num.replace(/\D/g, "");
  if (digits.length < 8) return null;
  const prefixed = digits.length <= 11 ? `55${digits}` : digits;
  return `https://wa.me/${prefixed}`;
}

function ensureHttp(u: string) {
  const t = u.trim();
  if (!t) return "";
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

function WhatsappCell({ value }: { value?: string }) {
  if (!value) return <span className="text-xs text-muted-foreground">Não informado</span>;
  return <span className="text-xs">{value}</span>;
}
function WhatsappLink({ value }: { value?: string }) {
  const url = wa(value);
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-success hover:underline"
    >
      <MessageCircle className="h-3 w-3" /> Abrir WhatsApp
    </a>
  );
}

function LinkCell({ value }: { value?: string }) {
  if (!value) return <span className="text-xs text-muted-foreground">Não informado</span>;
  return (
    <a
      href={ensureHttp(value)}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-xs text-primary hover:underline max-w-[220px] truncate"
    >
      <ExternalLink className="h-3 w-3 shrink-0" /> Abrir perfil
    </a>
  );
}
function LinkPreview({ value }: { value?: string }) {
  if (!value) return null;
  return (
    <a
      href={ensureHttp(value)}
      target="_blank"
      rel="noreferrer"
      className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
    >
      <ExternalLink className="h-3 w-3" /> Abrir
    </a>
  );
}

function ObsCell({ value, onOpen }: { value?: string; onOpen: () => void }) {
  if (!value)
    return (
      <button onClick={onOpen} className="text-xs text-muted-foreground italic hover:underline">
        — (adicionar)
      </button>
    );
  const short = value.length > 100 ? `${value.slice(0, 100)}…` : value;
  return (
    <div className="text-xs">
      <div className="whitespace-pre-wrap">{short}</div>
      {value.length > 100 && (
        <button onClick={onOpen} className="text-primary text-[11px] hover:underline mt-0.5">
          Ver mais
        </button>
      )}
      {value.length <= 100 && (
        <button
          onClick={onOpen}
          className="text-muted-foreground text-[11px] hover:underline mt-0.5"
        >
          Editar
        </button>
      )}
    </div>
  );
}

function ObsEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial: string;
  onSave: (v: string) => void;
  onCancel: () => void;
}) {
  const [v, setV] = useState(initial);
  return (
    <>
      <Textarea rows={8} value={v} onChange={(e) => setV(e.target.value)} />
      <DialogFooter className="gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button onClick={() => onSave(v)}>Salvar</Button>
      </DialogFooter>
    </>
  );
}

/* ---------------- Currency (BRL) helpers ---------------- */
function brl(n: number) {
  return n.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
}
/** Interpreta "15000", "R$ 15.000", "15.000,00", "15k", "15 mil",
 *  "a partir de 15.000", "entre 15.000 e 18.000" (usa o 1º número). */
function parseBRL(raw: string): number | undefined {
  if (!raw) return undefined;
  const s = String(raw).toLowerCase().replace(/\s+/g, " ").trim();
  if (!s || s === "—" || /^n[ãa]o informad/.test(s)) return undefined;
  // "15k" ou "15 mil" → 15000
  const mK = s.match(/(\d+(?:[.,]\d+)?)\s*(k|mil)\b/);
  if (mK) {
    const v = parseFloat(mK[1].replace(".", "").replace(",", "."));
    if (Number.isFinite(v)) return Math.round(v * 1000);
  }
  // pega o primeiro número com separadores pt-BR ou puro
  const m = s.match(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?|\d+/);
  if (!m) return undefined;
  const num = m[0].replace(/\./g, "").replace(",", ".");
  const v = parseFloat(num);
  return Number.isFinite(v) ? Math.round(v) : undefined;
}
function CurrencyInput({
  value,
  onChange,
  placeholder,
}: {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  placeholder?: string;
}) {
  const [txt, setTxt] = useState<string>(value != null ? brl(value) : "");
  useEffect(() => {
    setTxt(value != null ? brl(value) : "");
  }, [value]);
  return (
    <Input
      inputMode="numeric"
      placeholder={placeholder}
      value={txt}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, "");
        if (!digits) {
          setTxt("");
          onChange(undefined);
          return;
        }
        const n = parseInt(digits, 10);
        setTxt(brl(n));
        onChange(n);
      }}
    />
  );
}
