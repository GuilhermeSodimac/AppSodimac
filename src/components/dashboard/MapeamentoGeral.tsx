import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Download,
  Users,
  Plus,
  Upload,
  Trash2,
  Pencil,
  ExternalLink,
  X,
  ChevronDown,
  MessageCircle,
  Linkedin,
} from "lucide-react";
import * as XLSX from "xlsx";
import type { Candidato } from "@/lib/vagas-data";
import type { Vaga } from "@/lib/vagas-store";
import { useVagasStore } from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
import { classifyStatus } from "@/lib/vagas-data";
import { nomeResponsavel } from "@/lib/filter-store";
import { useProfiles } from "@/lib/profiles-store";
import { useLists } from "@/lib/lists-store";
import { parseXlsxForVaga } from "@/lib/xlsx-utils";
import { detectDuplicates } from "@/lib/candidato-schema";
import { CandidatoDialog, type VagaOption } from "./CandidatoDialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SEM_MOTIVO = "__sem_motivo__";
function isMotivoVazio(m?: string | null) {
  const s = (m ?? "").trim().toLowerCase();
  return (
    !s ||
    s === "—" ||
    s === "-" ||
    s === "não informado" ||
    s === "nao informado" ||
    s === "não informou motivo"
  );
}
function brl(n: number) {
  return n.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
}

type Row = {
  vagaId: string;
  vagaNome: string;
  responsavel: string;
  cand: Candidato;
  categoria: string;
};

export function MapeamentoGeral({
  vagas,
  onOpenVaga,
}: {
  vagas: Vaga[];
  onOpenVaga?: (id: string) => void;
}) {
  const profiles = useProfiles((s) => s.profiles);
  const { isWriter, isRecruiter, userId, email } = useAuth();
  const { addCandidato, updateCandidato, removeCandidato, appendCandidatosToVaga } =
    useVagasStore();
  const { statusOptionsFor, motivoOptionsFor } = useLists();

  // Vagas em que o usuário pode escrever (recrutador → só responsável)
  const vagasEscrita = useMemo(
    () =>
      vagas.filter(
        (v) =>
          !isRecruiter ||
          (!!userId &&
            (v.responsavelUserId === userId || (v.responsaveisSecundarios ?? []).includes(userId))),
      ),
    [vagas, isRecruiter, userId],
  );
  const vagaOptions: VagaOption[] = vagasEscrita.map((v) => ({ id: v.id, nome: v.nome }));

  const rows: Row[] = useMemo(() => {
    const out: Row[] = [];
    for (const v of vagas) {
      const resp = nomeResponsavel(v, profiles);
      for (const c of v.candidatos) {
        if (!c.id) continue;
        out.push({
          vagaId: v.id,
          vagaNome: v.nome,
          responsavel: resp,
          cand: c,
          categoria: classifyStatus(c.status),
        });
      }
    }
    return out;
  }, [vagas, profiles]);

  const [q, setQ] = useState("");
  const [fVaga, setFVaga] = useState("todos");
  const [fResp, setFResp] = useState("todos");
  const [fStatus, setFStatus] = useState("todos");
  const [fCat, setFCat] = useState<"todos" | "ativo" | "sem_retorno" | "descartado" | "contratado">(
    "todos",
  );
  const [fMotivos, setFMotivos] = useState<Set<string>>(new Set());
  const [fPretMin, setFPretMin] = useState<number | undefined>(undefined);
  const [fPretMax, setFPretMax] = useState<number | undefined>(undefined);
  const [sel, setSel] = useState<Set<string>>(new Set());

  const optVagas = useMemo(() => Array.from(new Set(rows.map((r) => r.vagaNome))).sort(), [rows]);
  const optResp = useMemo(() => Array.from(new Set(rows.map((r) => r.responsavel))).sort(), [rows]);
  const usedStatus = useMemo(
    () => Array.from(new Set(rows.map((r) => r.cand.status).filter(Boolean))) as string[],
    [rows],
  );
  const statusOptions = useMemo(() => statusOptionsFor(usedStatus), [statusOptionsFor, usedStatus]);
  const usedMotivos = useMemo(
    () => Array.from(new Set(rows.map((r) => r.cand.motivo).filter(Boolean))) as string[],
    [rows],
  );
  const motivoOptions = useMemo(
    () => motivoOptionsFor(usedMotivos),
    [motivoOptionsFor, usedMotivos],
  );

  const filtradas = useMemo(() => {
    const term = q.trim().toLowerCase();
    const hasPret = fPretMin != null || fPretMax != null;
    const hasMotivo = fMotivos.size > 0;
    return rows.filter((r) => {
      const c = r.cand;
      if (term) {
        const hay = [c.nome, c.cargo_atual, c.telefone, c.email, c.linkedin, c.observacoes]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(term)) return false;
      }
      if (fVaga !== "todos" && r.vagaNome !== fVaga) return false;
      if (fResp !== "todos" && r.responsavel !== fResp) return false;
      if (fStatus !== "todos" && c.status !== fStatus) return false;
      if (fCat !== "todos" && r.categoria !== fCat) return false;
      if (hasMotivo) {
        const vazio = isMotivoVazio(c.motivo);
        const match =
          (vazio && fMotivos.has(SEM_MOTIVO)) || (!vazio && fMotivos.has((c.motivo ?? "").trim()));
        if (!match) return false;
      }
      if (hasPret) {
        if (c.pretensao == null || !Number.isFinite(c.pretensao)) return false;
        if (fPretMin != null && c.pretensao < fPretMin) return false;
        if (fPretMax != null && c.pretensao > fPretMax) return false;
      }
      return true;
    });
  }, [rows, q, fVaga, fResp, fStatus, fCat, fMotivos, fPretMin, fPretMax]);

  const [page, setPage] = useState(0);
  const PER = 50;
  const totalPages = Math.max(1, Math.ceil(filtradas.length / PER));
  const pagina = filtradas.slice(page * PER, (page + 1) * PER);

  // Dialog state
  const [dlg, setDlg] = useState<null | {
    mode: "add" | "edit";
    vagaId?: string;
    cand?: Candidato;
  }>(null);
  const [dlgVagaId, setDlgVagaId] = useState<string>("");

  // Import
  const fileRef = useRef<HTMLInputElement>(null);
  const [importState, setImportState] = useState<null | {
    candidatos: Candidato[];
    vagaId: string;
  }>(null);

  function canWriteVaga(vagaId: string) {
    return isWriter && vagasEscrita.some((v) => v.id === vagaId);
  }

  function exportar() {
    const data = filtradas.map((r) => ({
      Vaga: r.vagaNome,
      Responsavel: r.responsavel,
      Nome: r.cand.nome ?? "",
      Status: r.cand.status ?? "",
      Telefone: r.cand.telefone ?? "",
      Email: r.cand.email ?? "",
      LinkedIn: r.cand.linkedin ?? "",
      Pretensao: r.cand.pretensao ?? "",
      Motivo: r.cand.motivo ?? "",
      "Data Entrevista RH": r.cand.data_entrevista_rh ?? "",
      "Data Entrevista Gestão": r.cand.data_entrevista_gestao ?? "",
      Observacoes: r.cand.observacoes ?? "",
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Mapeamento");
    XLSX.writeFile(wb, `mapeamento-geral-${Date.now()}.xlsx`);
  }

  function openAdd() {
    setDlgVagaId(vagaOptions[0]?.id ?? "");
    setDlg({ mode: "add" });
  }

  function openEdit(vagaId: string, cand: Candidato) {
    setDlgVagaId(vagaId);
    setDlg({ mode: "edit", vagaId, cand });
  }

  async function saveDlg(c: Candidato) {
    if (dlg?.mode === "add") {
      if (!dlgVagaId) return;
      await addCandidato(dlgVagaId, c);
    } else if (dlg?.mode === "edit" && dlg.vagaId && c.id) {
      await updateCandidato(dlg.vagaId, c.id, c, email ?? undefined);
    }
  }

  async function deleteDlg() {
    if (dlg?.mode === "edit" && dlg.vagaId && dlg.cand?.id) {
      await removeCandidato(dlg.vagaId, dlg.cand.id);
    }
  }

  async function onImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const r = await parseXlsxForVaga(f);
      setImportState({ candidatos: r.candidatos, vagaId: vagaOptions[0]?.id ?? "" });
    } catch (err) {
      alert(`Erro ao ler planilha: ${(err as Error).message}`);
    } finally {
      e.target.value = "";
    }
  }

  async function confirmImport() {
    if (!importState || !importState.vagaId) return;
    await appendCandidatosToVaga(importState.vagaId, importState.candidatos);
    setImportState(null);
  }

  // Bulk actions
  const selRows = useMemo(() => filtradas.filter((r) => sel.has(r.cand.id!)), [filtradas, sel]);
  const canBulk = selRows.length > 0 && selRows.every((r) => canWriteVaga(r.vagaId));

  async function bulkDelete() {
    if (!canBulk) return;
    if (!confirm(`Excluir ${selRows.length} candidato(s)?`)) return;
    for (const r of selRows) await removeCandidato(r.vagaId, r.cand.id!);
    setSel(new Set());
  }

  const [bulkStatus, setBulkStatus] = useState("");
  async function bulkChangeStatus() {
    if (!canBulk || !bulkStatus) return;
    for (const r of selRows) {
      await updateCandidato(
        r.vagaId,
        r.cand.id!,
        { status: bulkStatus, statusOriginal: bulkStatus },
        email ?? undefined,
      );
    }
    setSel(new Set());
    setBulkStatus("");
  }

  function catBadge(c: string) {
    const map: Record<string, string> = {
      ativo: "bg-success/15 text-success",
      sem_retorno: "bg-warn/15 text-warn",
      descartado: "bg-danger/15 text-danger",
      contratado: "bg-primary/15 text-primary",
    };
    return map[c] ?? "bg-muted text-muted-foreground";
  }

  const allPageSelected = pagina.length > 0 && pagina.every((r) => sel.has(r.cand.id!));
  function toggleAll() {
    setSel((prev) => {
      const n = new Set(prev);
      if (allPageSelected) pagina.forEach((r) => n.delete(r.cand.id!));
      else pagina.forEach((r) => n.add(r.cand.id!));
      return n;
    });
  }

  return (
    <div className="space-y-4">
      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={onImportFile}
      />

      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground flex items-center gap-2">
            <Users className="h-3 w-3" /> Consolidado
          </div>
          <h1 className="text-2xl font-semibold mt-1">Mapeamento Geral</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Central completa de candidatos das vagas às quais você tem acesso.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={exportar}>
            <Download className="h-3.5 w-3.5 mr-1" /> Exportar {filtradas.length}
          </Button>
          {isWriter && vagaOptions.length > 0 && (
            <>
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <Upload className="h-3.5 w-3.5 mr-1" /> Importar planilha
              </Button>
              <Button size="sm" onClick={openAdd}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Novo candidato
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="card-elev p-3 space-y-2">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
              placeholder="Buscar por nome, cargo, contato, WhatsApp, LinkedIn ou observações…"
              className="w-full rounded-md border border-input bg-background pl-8 pr-2 py-1.5 text-xs outline-none focus:border-primary"
            />
          </div>
          <select
            value={fVaga}
            onChange={(e) => {
              setFVaga(e.target.value);
              setPage(0);
            }}
            className="rounded-md border border-input bg-background px-2 py-1.5 text-xs"
          >
            <option value="todos">Todas as vagas</option>
            {optVagas.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={fResp}
            onChange={(e) => {
              setFResp(e.target.value);
              setPage(0);
            }}
            className="rounded-md border border-input bg-background px-2 py-1.5 text-xs"
          >
            <option value="todos">Todos responsáveis</option>
            {optResp.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={fStatus}
            onChange={(e) => {
              setFStatus(e.target.value);
              setPage(0);
            }}
            className="rounded-md border border-input bg-background px-2 py-1.5 text-xs"
          >
            <option value="todos">Todos status</option>
            {statusOptions.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={fCat}
            onChange={(e) => {
              setFCat(e.target.value as typeof fCat);
              setPage(0);
            }}
            className="rounded-md border border-input bg-background px-2 py-1.5 text-xs"
          >
            <option value="todos">Todas categorias</option>
            <option value="ativo">Ativos</option>
            <option value="sem_retorno">Sem retorno</option>
            <option value="descartado">Descartados</option>
            <option value="contratado">Contratados</option>
          </select>
          <MotivoMultiSelect
            options={motivoOptions}
            selected={fMotivos}
            onChange={(s) => {
              setFMotivos(s);
              setPage(0);
            }}
          />
          <CurrencyMiniInput
            placeholder="De: R$"
            value={fPretMin}
            onChange={(v) => {
              setFPretMin(v);
              setPage(0);
            }}
          />
          <CurrencyMiniInput
            placeholder="Até: R$"
            value={fPretMax}
            onChange={(v) => {
              setFPretMax(v);
              setPage(0);
            }}
          />
          <div className="text-xs text-muted-foreground ml-auto">
            {filtradas.length} de {rows.length}
          </div>
        </div>
        {(fMotivos.size > 0 ||
          fPretMin != null ||
          fPretMax != null ||
          q ||
          fVaga !== "todos" ||
          fResp !== "todos" ||
          fStatus !== "todos" ||
          fCat !== "todos") && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {Array.from(fMotivos).map((m) => (
              <Chip
                key={m}
                label={`Motivo: ${m === SEM_MOTIVO ? "Sem motivo informado" : m}`}
                onRemove={() => {
                  const n = new Set(fMotivos);
                  n.delete(m);
                  setFMotivos(n);
                  setPage(0);
                }}
              />
            ))}
            {(fPretMin != null || fPretMax != null) && (
              <Chip
                label={
                  fPretMin != null && fPretMax != null
                    ? `Pretensão entre ${brl(fPretMin)} e ${brl(fPretMax)}`
                    : fPretMin != null
                      ? `Pretensão a partir de ${brl(fPretMin)}`
                      : `Pretensão até ${brl(fPretMax!)}`
                }
                onRemove={() => {
                  setFPretMin(undefined);
                  setFPretMax(undefined);
                  setPage(0);
                }}
              />
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs ml-auto"
              onClick={() => {
                setQ("");
                setFVaga("todos");
                setFResp("todos");
                setFStatus("todos");
                setFCat("todos");
                setFMotivos(new Set());
                setFPretMin(undefined);
                setFPretMax(undefined);
                setPage(0);
              }}
            >
              Limpar filtros
            </Button>
          </div>
        )}
      </div>

      {sel.size > 0 && (
        <div className="card-elev p-3 flex flex-wrap items-center gap-2 bg-primary/5">
          <span className="text-xs font-medium">{sel.size} selecionado(s)</span>
          <select
            value={bulkStatus}
            onChange={(e) => setBulkStatus(e.target.value)}
            className="rounded-md border border-input bg-background px-2 py-1 text-xs"
          >
            <option value="">Alterar status para…</option>
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="outline"
            disabled={!bulkStatus || !canBulk}
            onClick={bulkChangeStatus}
          >
            Aplicar status
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-danger"
            disabled={!canBulk}
            onClick={bulkDelete}
          >
            <Trash2 className="h-3.5 w-3.5 mr-1" /> Excluir
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSel(new Set())}>
            Limpar seleção
          </Button>
          {!canBulk && (
            <span className="text-[11px] text-muted-foreground">
              Você só pode alterar candidatos das vagas que possui.
            </span>
          )}
        </div>
      )}

      <div className="card-elev overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-3 py-2 w-8">
                  <Checkbox checked={allPageSelected} onCheckedChange={toggleAll} />
                </th>
                <th className="text-left px-3 py-2">Candidato</th>
                <th className="text-left px-3 py-2 w-16">WhatsApp</th>
                <th className="text-left px-3 py-2 w-16">LinkedIn</th>
                <th className="text-left px-3 py-2">Vaga</th>
                <th className="text-left px-3 py-2">Responsável</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2">Motivo de descarte</th>
                <th className="text-left px-3 py-2 w-24">Entr. RH</th>
                <th className="text-left px-3 py-2 w-24">Entr. Gestão</th>
                <th className="text-right px-3 py-2">Pretensão</th>
                <th className="text-right px-3 py-2 w-24">Ações</th>
              </tr>
            </thead>
            <tbody>
              {pagina.map((r) => {
                const c = r.cand;
                const writable = canWriteVaga(r.vagaId);
                const zap = (c.telefone ?? "").replace(/\D/g, "");
                return (
                  <tr key={c.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-3 py-2">
                      <Checkbox
                        checked={sel.has(c.id!)}
                        onCheckedChange={(v) =>
                          setSel((prev) => {
                            const n = new Set(prev);
                            if (v) n.add(c.id!);
                            else n.delete(c.id!);
                            return n;
                          })
                        }
                      />
                    </td>
                    <td className="px-3 py-2 font-medium">
                      <button
                        className="hover:underline text-left"
                        onClick={() => openEdit(r.vagaId, c)}
                      >
                        {c.nome || <span className="italic text-muted-foreground">Sem nome</span>}
                      </button>
                    </td>
                    <td className="px-3 py-2">
                      {zap ? (
                        <a
                          href={`https://wa.me/${zap}`}
                          target="_blank"
                          rel="noreferrer"
                          title={c.telefone ?? ""}
                          className="inline-flex items-center gap-1 text-success hover:underline"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {c.linkedin ? (
                        <a
                          href={
                            c.linkedin.startsWith("http") ? c.linkedin : `https://${c.linkedin}`
                          }
                          target="_blank"
                          rel="noreferrer"
                          title={c.linkedin}
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <Linkedin className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      <button
                        className="hover:underline inline-flex items-center gap-1"
                        onClick={() => onOpenVaga?.(r.vagaId)}
                      >
                        {r.vagaNome} <ExternalLink className="h-3 w-3" />
                      </button>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{r.responsavel}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] ${catBadge(r.categoria)}`}
                      >
                        {c.status ?? "—"}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {isMotivoVazio(c.motivo) ? "—" : c.motivo}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground tabular-nums">
                      {c.data_entrevista_rh ?? "—"}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground tabular-nums">
                      {c.data_entrevista_gestao ?? "—"}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                      {c.pretensao != null && Number.isFinite(c.pretensao) ? brl(c.pretensao) : "—"}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          className="p-1 hover:bg-muted rounded"
                          title="Editar"
                          onClick={() => openEdit(r.vagaId, c)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {writable && (
                          <button
                            className="p-1 hover:bg-danger/10 rounded text-danger"
                            title="Remover"
                            onClick={() => {
                              if (confirm(`Remover ${c.nome || "candidato"}?`))
                                removeCandidato(r.vagaId, c.id!);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!pagina.length && (
                <tr>
                  <td colSpan={12} className="px-3 py-10 text-center text-muted-foreground">
                    Nenhum candidato encontrado com os filtros atuais.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-3 py-2 border-t border-border text-xs">
            <div className="text-muted-foreground">
              Página {page + 1} de {totalPages}
            </div>
            <div className="flex gap-1">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-2 py-1 rounded border border-input disabled:opacity-40"
              >
                Anterior
              </button>
              <button
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="px-2 py-1 rounded border border-input disabled:opacity-40"
              >
                Próxima
              </button>
            </div>
          </div>
        )}
      </div>

      {dlg && (
        <CandidatoDialog
          open
          onClose={() => setDlg(null)}
          mode={dlg.mode}
          initial={dlg.cand}
          existentes={
            dlg.mode === "add" && dlgVagaId
              ? (vagas.find((v) => v.id === dlgVagaId)?.candidatos ?? [])
              : []
          }
          onSave={saveDlg}
          onDelete={dlg.mode === "edit" ? deleteDlg : undefined}
          vagaOptions={vagaOptions}
          vagaId={dlgVagaId}
          onVagaChange={setDlgVagaId}
          requireVaga={dlg.mode === "add"}
        />
      )}

      <Dialog open={!!importState} onOpenChange={(o) => !o && setImportState(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Importar candidatos</DialogTitle>
          </DialogHeader>
          {importState && (
            <div className="space-y-3 text-sm">
              <p>
                Encontrados <strong>{importState.candidatos.length}</strong> candidato(s) na
                planilha.
              </p>
              <div>
                <Label className="text-xs">Vaga de destino *</Label>
                <select
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                  value={importState.vagaId}
                  onChange={(e) => setImportState({ ...importState, vagaId: e.target.value })}
                >
                  <option value="">— Selecione —</option>
                  {vagaOptions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.nome}
                    </option>
                  ))}
                </select>
              </div>
              {importState.vagaId &&
                (() => {
                  const dst = vagas.find((v) => v.id === importState.vagaId);
                  const dup = dst
                    ? importState.candidatos.filter(
                        (c) => detectDuplicates(dst.candidatos, c).length,
                      ).length
                    : 0;
                  return (
                    <p className="text-xs text-muted-foreground">
                      Possíveis duplicados nessa vaga: <strong>{dup}</strong>
                    </p>
                  );
                })()}
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setImportState(null)}>
              Cancelar
            </Button>
            <Button disabled={!importState?.vagaId} onClick={confirmImport}>
              Importar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary text-[11px] px-2 py-0.5">
      {label}
      <button
        type="button"
        onClick={onRemove}
        className="hover:bg-primary/20 rounded-full p-0.5"
        aria-label="Remover filtro"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

function MotivoMultiSelect({
  options,
  selected,
  onChange,
}: {
  options: string[];
  selected: Set<string>;
  onChange: (s: Set<string>) => void;
}) {
  const items = [
    { key: SEM_MOTIVO, label: "Sem motivo informado" },
    ...options.map((o) => ({ key: o, label: o })),
  ];
  const count = selected.size;
  function toggle(k: string) {
    const n = new Set(selected);
    if (n.has(k)) n.delete(k);
    else n.add(k);
    onChange(n);
  }
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-md border border-input bg-background px-2 py-1.5 text-xs hover:bg-muted/40"
        >
          {count === 0 ? "Todos os motivos" : `${count} motivo(s)`}
          <ChevronDown className="h-3 w-3 opacity-60" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-2 max-h-72 overflow-auto">
        <div className="flex items-center justify-between px-1 pb-2">
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
            Motivo do descarte
          </span>
          {count > 0 && (
            <button
              type="button"
              className="text-[11px] text-primary hover:underline"
              onClick={() => onChange(new Set())}
            >
              limpar
            </button>
          )}
        </div>
        <div className="space-y-1">
          {items.map((it) => (
            <label
              key={it.key}
              className="flex items-center gap-2 rounded px-1 py-1 hover:bg-muted/40 cursor-pointer text-xs"
            >
              <Checkbox checked={selected.has(it.key)} onCheckedChange={() => toggle(it.key)} />
              <span>{it.label}</span>
            </label>
          ))}
          {items.length === 1 && (
            <div className="text-[11px] text-muted-foreground px-1 py-2">
              Nenhum motivo cadastrado.
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function parseBRLInput(raw: string): number | undefined {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return undefined;
  const n = parseInt(digits, 10);
  return Number.isFinite(n) ? n : undefined;
}
function CurrencyMiniInput({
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
        const n = parseBRLInput(e.target.value);
        setTxt(n != null ? brl(n) : "");
        onChange(n);
      }}
      className="h-8 w-28 text-xs"
    />
  );
}
