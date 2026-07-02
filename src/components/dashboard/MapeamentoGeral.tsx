import { useMemo, useState } from "react";
import { Search, Download, Users } from "lucide-react";
import * as XLSX from "xlsx";
import type { Vaga } from "@/lib/vagas-store";
import { classifyStatus } from "@/lib/vagas-data";
import { nomeResponsavel } from "@/lib/filter-store";
import { useProfiles } from "@/lib/profiles-store";

type Row = {
  vagaId: string;
  vagaNome: string;
  responsavel: string;
  nome: string;
  cargo: string;
  etapa: string;
  status: string;
  categoria: string;
  origem: string;
  observacoes: string;
  data: string;
};

export function MapeamentoGeral({ vagas }: { vagas: Vaga[] }) {
  const profiles = useProfiles((s) => s.profiles);

  const rows: Row[] = useMemo(() => {
    const out: Row[] = [];
    for (const v of vagas) {
      const resp = nomeResponsavel(v, profiles);
      for (const c of v.candidatos) {
        const cat = classifyStatus(c.status).cat;
        out.push({
          vagaId: v.id,
          vagaNome: v.nome,
          responsavel: resp,
          nome: c.nome ?? "—",
          cargo: c.cargo_atual ?? "—",
          etapa: c.etapa ?? c.status ?? "—",
          status: c.status ?? "—",
          categoria: cat,
          origem: c.fonte ?? "—",
          observacoes: c.observacoes ?? "",
          data: c.data_ultimo_retorno ?? c.data_abordagem ?? "",
        });
      }
    }
    return out;
  }, [vagas, profiles]);

  const [q, setQ] = useState("");
  const [fVaga, setFVaga] = useState("todos");
  const [fResp, setFResp] = useState("todos");
  const [fStatus, setFStatus] = useState("todos");
  const [fCat, setFCat] = useState<"todos" | "ativo" | "sem_retorno" | "descartado" | "contratado">("todos");

  const optVagas = useMemo(() => Array.from(new Set(rows.map((r) => r.vagaNome))).sort(), [rows]);
  const optResp = useMemo(() => Array.from(new Set(rows.map((r) => r.responsavel))).sort(), [rows]);
  const optStatus = useMemo(() => Array.from(new Set(rows.map((r) => r.status))).sort(), [rows]);

  const filtradas = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (term && !r.nome.toLowerCase().includes(term) && !r.cargo.toLowerCase().includes(term)) return false;
      if (fVaga !== "todos" && r.vagaNome !== fVaga) return false;
      if (fResp !== "todos" && r.responsavel !== fResp) return false;
      if (fStatus !== "todos" && r.status !== fStatus) return false;
      if (fCat !== "todos" && r.categoria !== fCat) return false;
      return true;
    });
  }, [rows, q, fVaga, fResp, fStatus, fCat]);

  const [page, setPage] = useState(0);
  const PER = 50;
  const totalPages = Math.max(1, Math.ceil(filtradas.length / PER));
  const pagina = filtradas.slice(page * PER, (page + 1) * PER);

  function exportar() {
    const ws = XLSX.utils.json_to_sheet(filtradas);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Mapeamento");
    XLSX.writeFile(wb, `mapeamento-geral-${Date.now()}.xlsx`);
  }

  function catBadge(c: string) {
    const map: Record<string, string> = {
      ativo: "bg-success/15 text-success",
      sem_retorno: "bg-warn/15 text-warn",
      descartado: "bg-danger/15 text-danger",
      contratado: "bg-primary/15 text-primary",
      nao_contabilizar: "bg-muted text-muted-foreground",
    };
    return map[c] ?? "bg-muted text-muted-foreground";
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground flex items-center gap-2">
            <Users className="h-3 w-3" /> Consolidado
          </div>
          <h1 className="text-2xl font-semibold mt-1">Mapeamento Geral</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Visão unificada de todos os candidatos das vagas às quais você tem acesso.
          </p>
        </div>
        <button onClick={exportar} className="inline-flex items-center gap-2 rounded-md border border-input px-3 py-1.5 text-xs hover:bg-muted">
          <Download className="h-3.5 w-3.5" /> Exportar {filtradas.length}
        </button>
      </div>

      <div className="card-elev p-3 flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(0); }}
            placeholder="Buscar por nome ou cargo…"
            className="w-full rounded-md border border-input bg-background pl-8 pr-2 py-1.5 text-xs outline-none focus:border-primary"
          />
        </div>
        <select value={fVaga} onChange={(e) => { setFVaga(e.target.value); setPage(0); }} className="rounded-md border border-input bg-background px-2 py-1.5 text-xs">
          <option value="todos">Todas as vagas</option>
          {optVagas.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <select value={fResp} onChange={(e) => { setFResp(e.target.value); setPage(0); }} className="rounded-md border border-input bg-background px-2 py-1.5 text-xs">
          <option value="todos">Todos responsáveis</option>
          {optResp.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <select value={fStatus} onChange={(e) => { setFStatus(e.target.value); setPage(0); }} className="rounded-md border border-input bg-background px-2 py-1.5 text-xs">
          <option value="todos">Todos status</option>
          {optStatus.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <select value={fCat} onChange={(e) => { setFCat(e.target.value as typeof fCat); setPage(0); }} className="rounded-md border border-input bg-background px-2 py-1.5 text-xs">
          <option value="todos">Todas categorias</option>
          <option value="ativo">Ativos</option>
          <option value="sem_retorno">Sem retorno</option>
          <option value="descartado">Descartados</option>
          <option value="contratado">Contratados</option>
        </select>
        <div className="text-xs text-muted-foreground ml-auto">{filtradas.length} de {rows.length} candidatos</div>
      </div>

      <div className="card-elev overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[10px]">
              <tr>
                <th className="text-left px-3 py-2">Nome</th>
                <th className="text-left px-3 py-2">Vaga</th>
                <th className="text-left px-3 py-2">Responsável</th>
                <th className="text-left px-3 py-2">Cargo atual</th>
                <th className="text-left px-3 py-2">Etapa</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2">Origem</th>
                <th className="text-left px-3 py-2">Última data</th>
              </tr>
            </thead>
            <tbody>
              {pagina.map((r, i) => (
                <tr key={i} className="border-t border-border hover:bg-muted/30">
                  <td className="px-3 py-2 font-medium">{r.nome}</td>
                  <td className="px-3 py-2 text-muted-foreground">{r.vagaNome}</td>
                  <td className="px-3 py-2 text-muted-foreground">{r.responsavel}</td>
                  <td className="px-3 py-2 text-muted-foreground">{r.cargo}</td>
                  <td className="px-3 py-2">{r.etapa}</td>
                  <td className="px-3 py-2">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] ${catBadge(r.categoria)}`}>{r.status}</span>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">{r.origem}</td>
                  <td className="px-3 py-2 tabular-nums text-muted-foreground">{r.data || "—"}</td>
                </tr>
              ))}
              {!pagina.length && (
                <tr><td colSpan={8} className="px-3 py-10 text-center text-muted-foreground">Nenhum candidato encontrado com os filtros atuais.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-3 py-2 border-t border-border text-xs">
            <div className="text-muted-foreground">Página {page + 1} de {totalPages}</div>
            <div className="flex gap-1">
              <button disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="px-2 py-1 rounded border border-input disabled:opacity-40">Anterior</button>
              <button disabled={page >= totalPages - 1} onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} className="px-2 py-1 rounded border border-input disabled:opacity-40">Próxima</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
