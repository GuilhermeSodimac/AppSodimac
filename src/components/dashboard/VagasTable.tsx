import { useMemo, useState } from "react";
import { Search, ExternalLink, Trash2 } from "lucide-react";
import { useVagasStore, type Vaga } from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
import { useFilters, normalizaResponsavel } from "@/lib/filter-store";
import {
  ativos,
  descartados,
  semRetorno,
  estatPretensao,
  formatBRLCompact,
  slaCloseStatus,
  diasAbertoDe,
} from "@/lib/vagas-data";
import { Button } from "@/components/ui/button";
import { NovaVagaDialog } from "./NovaVagaDialog";

export function VagasTable({ vagas, onOpen }: { vagas: Vaga[]; onOpen: (id: string) => void }) {
  const isWriter = useAuth((s) => s.isWriter);
  const modo = useFilters((s) => s.modoEdicao);
  const removeVaga = useVagasStore((s) => s.removeVaga);
  const [busca, setBusca] = useState("");
  const [fCrit, setFCrit] = useState("todos");
  const [fRisco, setFRisco] = useState("todos");
  const [fArea, setFArea] = useState("todos");
  const [openNova, setOpenNova] = useState(false);

  const areas = useMemo(() => Array.from(new Set(vagas.map((v) => v.area))).sort(), [vagas]);

  const filtered = useMemo(() => {
    const term = busca.trim().toLowerCase();
    return vagas.filter((v) => {
      if (
        term &&
        !v.nome.toLowerCase().includes(term) &&
        !v.area.toLowerCase().includes(term) &&
        !normalizaResponsavel(v.cfg.responsavel).toLowerCase().includes(term)
      )
        return false;
      if (fCrit !== "todos" && v.cfg.criticidade !== fCrit) return false;
      if (fRisco !== "todos" && v.cfg.risco !== fRisco) return false;
      if (fArea !== "todos" && v.area !== fArea) return false;
      return true;
    });
  }, [vagas, busca, fCrit, fRisco, fArea]);

  return (
    <div className="space-y-6">
      <header className="card-elev navy-grad p-6 md:p-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] opacity-70">Painel operacional</div>
          <h1 className="text-3xl font-semibold mt-1">Gestão de Vagas</h1>
          <p className="opacity-80 text-sm mt-1">
            Busque, filtre e abra qualquer vaga — escalável para 100+ posições.
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <Stat label="Total" value={vagas.length} />
          <Stat label="Filtradas" value={filtered.length} />
          <Stat
            label="Críticas"
            value={filtered.filter((v) => v.cfg.criticidade === "Crítica").length}
          />
        </div>
      </header>

      <div className="card-elev p-4 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Buscar
          </label>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Vaga, área, responsável RH..."
              className="w-full rounded-md border border-input bg-background pl-8 pr-2 py-1.5 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>
        <Filter
          label="Criticidade"
          value={fCrit}
          onChange={setFCrit}
          options={["todos", "Crítica", "Alta", "Média", "Baixa"]}
        />
        <Filter
          label="Risco"
          value={fRisco}
          onChange={setFRisco}
          options={["todos", "Crítico", "Alto", "Moderado", "Baixo"]}
        />
        <Filter label="Área" value={fArea} onChange={setFArea} options={["todos", ...areas]} />
        {isWriter && modo && (
          <Button size="sm" onClick={() => setOpenNova(true)}>
            + Nova vaga
          </Button>
        )}
      </div>

      <div className="card-elev overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left">Vaga</th>
              <th className="px-4 py-3 text-left">Área</th>
              <th className="px-4 py-3 text-left">Responsável RH</th>
              <th className="px-4 py-3 text-left">Solicitante</th>
              <th className="px-4 py-3 text-left">Criticidade</th>
              <th className="px-4 py-3 text-left">Risco</th>
              <th className="px-4 py-3 text-right">Map.</th>
              <th className="px-4 py-3 text-right">Andam.</th>
              <th className="px-4 py-3 text-right">Desc.</th>
              <th className="px-4 py-3 text-right">Sem ret.</th>
              <th className="px-4 py-3 text-right">Pretensão med.</th>
              <th className="px-4 py-3 text-left">Salário / Faixa</th>
              <th className="px-4 py-3 text-left">SLA / Prazo</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((v) => {
              const pret = estatPretensao(v.candidatos);
              const sr = semRetorno(v.candidatos);
              const sla = slaCloseStatus(v);
              const aberto = diasAbertoDe(v.cfg.dataAbertura);
              const salLabel =
                v.cfg.salarioMin || v.cfg.salarioMax
                  ? `${v.cfg.salarioMin ? formatBRLCompact(v.cfg.salarioMin) : "—"} — ${v.cfg.salarioMax ? formatBRLCompact(v.cfg.salarioMax) : "—"}`
                  : v.cfg.salario
                    ? formatBRLCompact(v.cfg.salario)
                    : "—";
              return (
                <tr
                  key={v.id}
                  className="border-t hover:bg-muted/30 cursor-pointer"
                  onClick={() => onOpen(v.id)}
                >
                  <td className="px-4 py-3 font-medium">{v.nome}</td>
                  <td className="px-4 py-3 text-muted-foreground">{v.area}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {normalizaResponsavel(v.cfg.responsavel)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{v.cfg.solicitante}</td>
                  <td className="px-4 py-3">
                    <CritBadge v={v.cfg.criticidade} />
                  </td>
                  <td className="px-4 py-3">
                    <CritBadge v={v.cfg.risco} kind="risco" />
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{v.candidatos.length}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-success font-semibold">
                    {ativos(v.candidatos)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{descartados(v.candidatos)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{sr}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {pret ? formatBRLCompact(pret.mediana) : "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{salLabel}</td>
                  <td className="px-4 py-3">
                    <SlaChip status={sla} dias={aberto} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpen(v.id);
                        }}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-muted"
                        title="Abrir"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                      {isWriter && modo && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm(`Remover a vaga "${v.nome}"?`)) removeVaga(v.id);
                          }}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-danger/10 text-danger"
                          title="Excluir"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {!filtered.length && (
              <tr>
                <td colSpan={14} className="px-4 py-10 text-center text-muted-foreground">
                  Nenhuma vaga encontrada com os filtros atuais.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <NovaVagaDialog open={openNova} onClose={() => setOpenNova(false)} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-right">
      <div className="text-[10px] uppercase tracking-wider opacity-70">{label}</div>
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function Filter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div>
      <label className="text-[10px] uppercase tracking-wider text-muted-foreground block">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-input bg-background px-2 py-1.5 text-sm outline-none"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o === "todos" ? "Todos" : o}
          </option>
        ))}
      </select>
    </div>
  );
}

function CritBadge({ v, kind = "crit" }: { v: string; kind?: "crit" | "risco" }) {
  const map: Record<string, string> = {
    Crítica: "bg-danger/15 text-danger",
    Crítico: "bg-danger/15 text-danger",
    Alta: "bg-warn/15 text-[oklch(0.42_0.12_70)]",
    Alto: "bg-warn/15 text-[oklch(0.42_0.12_70)]",
    Média: "bg-info/15 text-info",
    Moderado: "bg-info/15 text-info",
    Baixa: "bg-success/15 text-success",
    Baixo: "bg-success/15 text-success",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${map[v] ?? "bg-muted text-muted-foreground"}`}
    >
      {v}
    </span>
  );
}

function SlaChip({
  status,
  dias,
}: {
  status: "sem_prazo" | "dentro" | "proximo" | "atraso" | "encerrada";
  dias: number | null;
}) {
  const label: Record<string, string> = {
    sem_prazo: "Sem prazo",
    dentro: "Dentro do prazo",
    proximo: "Próximo do vencimento",
    atraso: "Em atraso",
    encerrada: "Encerrada",
  };
  const cls: Record<string, string> = {
    sem_prazo: "bg-muted text-muted-foreground",
    dentro: "bg-success/15 text-success",
    proximo: "bg-warn/15 text-[oklch(0.42_0.12_70)]",
    atraso: "bg-danger/15 text-danger",
    encerrada: "bg-muted text-muted-foreground",
  };
  return (
    <div className="flex items-center gap-1.5">
      <span
        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${cls[status]}`}
      >
        {label[status]}
      </span>
      {dias != null && <span className="text-[11px] text-muted-foreground">{dias}d</span>}
    </div>
  );
}
