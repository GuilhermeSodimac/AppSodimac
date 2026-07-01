import { useMemo, useRef, useState } from "react";
import type { Candidato } from "@/lib/vagas-data";
import { newCandidatoId } from "@/lib/vagas-data";
import { useVagasStore, type Vaga } from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
import { useFilters } from "@/lib/filter-store";
import { STATUS_OPTIONS, ETAPA_OPTIONS, INTERESSE_OPTIONS, STATUS_COLOR, detectDuplicates } from "@/lib/candidato-schema";
import { parseXlsxForVaga, exportVagaBase } from "@/lib/xlsx-utils";
import { CandidatoDialog } from "./CandidatoDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Upload, Download, Search, Pencil, Trash2, Users } from "lucide-react";

type SortKey = "nome" | "empresa_atual" | "status" | "pretensao" | "data_abordagem" | "responsavel_rh";

export function BaseMapeamento({ vaga }: { vaga: Vaga }) {
  const { addCandidato, updateCandidato, removeCandidato, appendCandidatosToVaga } = useVagasStore();
  const { isEditor, email } = useAuth();
  const modo = useFilters((s) => s.modoEdicao);
  const canWrite = isEditor && modo;

  const fileRef = useRef<HTMLInputElement>(null);

  const [busca, setBusca] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fEtapa, setFEtapa] = useState("");
  const [fInteresse, setFInteresse] = useState("");
  const [fResp, setFResp] = useState("");
  const [sort, setSort] = useState<{ k: SortKey; dir: "asc" | "desc" }>({ k: "nome", dir: "asc" });
  const [page, setPage] = useState(0);
  const pageSize = 25;

  const [dlgOpen, setDlgOpen] = useState<null | { mode: "add" | "edit"; c?: Candidato }>(null);
  const [importPreview, setImportPreview] = useState<null | { candidatos: Candidato[]; novos: number; duplicados: number }>(null);

  const responsaveis = useMemo(() => Array.from(new Set(vaga.candidatos.map((c) => c.responsavel_rh).filter(Boolean))) as string[], [vaga.candidatos]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    let arr = vaga.candidatos.filter((c) => {
      if (q) {
        const hay = [c.nome, c.empresa_atual, c.cargo_atual, c.email, c.telefone].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (fStatus && c.status !== fStatus) return false;
      if (fEtapa && c.etapa !== fEtapa) return false;
      if (fInteresse && c.interesse !== fInteresse) return false;
      if (fResp && c.responsavel_rh !== fResp) return false;
      return true;
    });
    arr = [...arr].sort((a, b) => {
      const va = (a[sort.k] ?? "") as string | number;
      const vb = (b[sort.k] ?? "") as string | number;
      if (typeof va === "number" && typeof vb === "number") return sort.dir === "asc" ? va - vb : vb - va;
      return sort.dir === "asc" ? String(va).localeCompare(String(vb), "pt-BR") : String(vb).localeCompare(String(va), "pt-BR");
    });
    return arr;
  }, [vaga.candidatos, busca, fStatus, fEtapa, fInteresse, fResp, sort]);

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
      const dupCount = r.candidatos.filter((c) => detectDuplicates(vaga.candidatos, c).length).length;
      setImportPreview({ candidatos: r.candidatos, novos: r.candidatos.length - dupCount, duplicados: dupCount });
    } catch (err) {
      alert(`Erro ao ler planilha: ${(err as Error).message}`);
    } finally {
      e.target.value = "";
    }
  }

  async function confirmImport(mode: "add-all" | "skip-dup") {
    if (!importPreview) return;
    let toAdd = importPreview.candidatos;
    if (mode === "skip-dup") toAdd = toAdd.filter((c) => !detectDuplicates(vaga.candidatos, c).length);
    toAdd = toAdd.map((c) => ({ ...c, id: c.id ?? newCandidatoId() }));
    await appendCandidatosToVaga(vaga.id, toAdd);
    setImportPreview(null);
  }

  return (
    <div className="space-y-4">
      <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={onImportFile} />

      {/* Header */}
      <div className="card-elev p-4 flex flex-wrap items-center gap-3 justify-between">
        <div>
          <h3 className="font-semibold flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> Mapeamento de Candidatos — {vaga.nome}</h3>
          <p className="text-xs text-muted-foreground">{filtrados.length} de {vaga.candidatos.length} candidato(s){filtrados.length !== vaga.candidatos.length ? " (filtrado)" : ""}</p>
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

      {/* Filters */}
      <div className="card-elev p-3 grid grid-cols-2 md:grid-cols-6 gap-2">
        <div className="relative col-span-2">
          <Search className="h-4 w-4 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-8" placeholder="Buscar por nome, empresa, e-mail…" value={busca} onChange={(e) => { setBusca(e.target.value); setPage(0); }} />
        </div>
        <FilterSel value={fStatus} onChange={(v) => { setFStatus(v); setPage(0); }} placeholder="Status" options={STATUS_OPTIONS} />
        <FilterSel value={fEtapa} onChange={(v) => { setFEtapa(v); setPage(0); }} placeholder="Etapa" options={ETAPA_OPTIONS} />
        <FilterSel value={fInteresse} onChange={(v) => { setFInteresse(v); setPage(0); }} placeholder="Interesse" options={INTERESSE_OPTIONS} />
        <FilterSel value={fResp} onChange={(v) => { setFResp(v); setPage(0); }} placeholder="Responsável" options={responsaveis} />
      </div>

      {/* Table */}
      <div className="card-elev overflow-hidden">
        {filtrados.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">{vaga.candidatos.length === 0 ? "Esta vaga ainda não possui candidatos mapeados." : "Nenhum candidato bate com os filtros aplicados."}</p>
            {canWrite && vaga.candidatos.length === 0 && (
              <div className="mt-3 flex gap-2 justify-center">
                <Button size="sm" onClick={() => setDlgOpen({ mode: "add" })}><Plus className="h-4 w-4 mr-1" /> Adicionar candidato</Button>
                <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4 mr-1" /> Importar candidatos</Button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 sticky top-0 z-10">
                <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <Th onClick={() => toggleSort("nome")}>Nome</Th>
                  <Th onClick={() => toggleSort("empresa_atual")}>Empresa · Cargo</Th>
                  <Th onClick={() => toggleSort("status")}>Status</Th>
                  <th className="px-3 py-2">Etapa</th>
                  <th className="px-3 py-2">Interesse</th>
                  <Th onClick={() => toggleSort("pretensao")} className="text-right">Pretensão</Th>
                  <Th onClick={() => toggleSort("responsavel_rh")}>Responsável</Th>
                  <Th onClick={() => toggleSort("data_abordagem")}>Abordagem</Th>
                  <th className="px-3 py-2 w-20 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {pageData.map((c) => (
                  <tr key={c.id ?? Math.random()} className="border-t border-border hover:bg-muted/30">
                    <td className="px-3 py-2 font-medium">
                      <button className="text-left hover:underline" onClick={() => setDlgOpen({ mode: "edit", c })}>
                        {c.nome || <span className="text-muted-foreground italic">Sem nome</span>}
                      </button>
                    </td>
                    <td className="px-3 py-2 text-xs">
                      <div>{c.empresa_atual || "—"}</div>
                      <div className="text-muted-foreground">{c.cargo_atual || ""}</div>
                    </td>
                    <td className="px-3 py-2">
                      {canWrite ? (
                        <InlineSelect value={c.status} options={STATUS_OPTIONS}
                          onChange={(v) => c.id && updateCandidato(vaga.id, c.id, { status: v, statusOriginal: v }, email ?? undefined)} />
                      ) : (
                        <StatusChip status={c.status} />
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {canWrite ? (
                        <InlineSelect value={c.etapa ?? ""} allowEmpty options={ETAPA_OPTIONS}
                          onChange={(v) => c.id && updateCandidato(vaga.id, c.id, { etapa: v }, email ?? undefined)} />
                      ) : (
                        <span className="text-xs">{c.etapa || "—"}</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {canWrite ? (
                        <InlineSelect value={c.interesse ?? ""} allowEmpty options={INTERESSE_OPTIONS}
                          onChange={(v) => c.id && updateCandidato(vaga.id, c.id, { interesse: v }, email ?? undefined)} />
                      ) : (
                        <span className="text-xs">{c.interesse || "—"}</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{c.pretensao ? c.pretensao.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }) : "—"}</td>
                    <td className="px-3 py-2 text-xs">{c.responsavel_rh || "—"}</td>
                    <td className="px-3 py-2 text-xs tabular-nums">{c.data_abordagem || "—"}</td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex justify-end gap-1">
                        <button className="p-1 hover:bg-muted rounded" onClick={() => setDlgOpen({ mode: "edit", c })} title="Editar / detalhes">
                          <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                        </button>
                        {canWrite && c.id && (
                          <button className="p-1 hover:bg-danger/10 rounded" onClick={() => { if (confirm(`Remover ${c.nome || "candidato"}?`)) removeCandidato(vaga.id, c.id!); }} title="Remover">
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
            <span>Página {page + 1} de {totalPages}</span>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>Anterior</Button>
              <Button size="sm" variant="ghost" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}>Próxima</Button>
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

      <Dialog open={!!importPreview} onOpenChange={(o) => !o && setImportPreview(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Prévia da importação</DialogTitle></DialogHeader>
          {importPreview && (
            <div className="text-sm space-y-2">
              <p>Encontrados <strong>{importPreview.candidatos.length}</strong> candidatos.</p>
              <ul className="text-xs text-muted-foreground list-disc pl-5">
                <li>Novos: <strong>{importPreview.novos}</strong></li>
                <li>Possíveis duplicados: <strong>{importPreview.duplicados}</strong></li>
              </ul>
              <p className="text-xs text-muted-foreground">Todos serão vinculados à vaga <strong>{vaga.nome}</strong>.</p>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setImportPreview(null)}>Cancelar</Button>
            {importPreview && importPreview.duplicados > 0 && (
              <Button variant="outline" onClick={() => confirmImport("skip-dup")}>Ignorar duplicados</Button>
            )}
            <Button onClick={() => confirmImport("add-all")}>Adicionar todos</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Th({ children, onClick, className = "" }: { children: React.ReactNode; onClick?: () => void; className?: string }) {
  return <th className={`px-3 py-2 select-none ${onClick ? "cursor-pointer hover:text-foreground" : ""} ${className}`} onClick={onClick}>{children}</th>;
}

function StatusChip({ status }: { status: string }) {
  const cls = STATUS_COLOR[status] ?? "bg-muted text-muted-foreground";
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{status}</span>;
}

function InlineSelect({ value, onChange, options, allowEmpty }: { value: string; onChange: (v: string) => void; options: string[]; allowEmpty?: boolean }) {
  const cls = STATUS_COLOR[value] ?? "bg-muted text-muted-foreground";
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`rounded-full px-2 py-0.5 text-xs font-medium border-0 outline-none cursor-pointer ${cls}`}
    >
      {allowEmpty && <option value="">—</option>}
      {options.map((o) => <option key={o} value={o} className="bg-background text-foreground">{o}</option>)}
    </select>
  );
}

function FilterSel({ value, onChange, options, placeholder }: { value: string; onChange: (v: string) => void; options: string[]; placeholder: string }) {
  return (
    <select className="h-9 rounded-md border border-input bg-transparent px-2 text-sm" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}: todos</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}
