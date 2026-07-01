import { useMemo } from "react";
import { Upload, Download, Pencil } from "lucide-react";
import { contarPorStatus, ativos, descartados, estatPretensao, STATUS_COR } from "@/lib/vagas-data";
import { useVagasStore, type Vaga } from "@/lib/vagas-store";
import { useFilters, RH_TODOS, listaResponsaveisDeProfiles, nomeResponsavel } from "@/lib/filter-store";
import { useProfiles } from "@/lib/profiles-store";
import { downloadTemplate } from "@/lib/xlsx-utils";
import { EditableText } from "./primitives";
import { Button } from "@/components/ui/button";

type Props = {
  vagas: Vaga[];
  onOpenVaga?: (id: string) => void;
  onGoToImportacao?: () => void;
};

const TONE_HEX: Record<string, string> = {
  success: "hsl(142 71% 45%)",
  danger: "hsl(0 72% 51%)",
  warn: "hsl(38 92% 50%)",
  info: "hsl(217 91% 60%)",
  muted: "hsl(215 16% 65%)",
};

function statusColor(status: string) {
  const tone = STATUS_COR[status] ?? "muted";
  return TONE_HEX[tone] ?? TONE_HEX.muted;
}

/** Bar per vaga: verde = ativos, cinza = sem retorno, vermelho = descartados/negativos. */
function FunilBar({ vaga }: { vaga: Vaga }) {
  const total = Math.max(1, vaga.candidatos.length);
  const a = ativos(vaga.candidatos);
  const d = descartados(vaga.candidatos);
  const sr = vaga.candidatos.filter((c) => c.status === "Sem retorno").length;
  const other = Math.max(0, total - a - d - sr);
  const seg = (v: number) => `${(v / total) * 100}%`;
  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
      {a > 0 && <div style={{ width: seg(a), background: TONE_HEX.success }} />}
      {sr > 0 && <div style={{ width: seg(sr), background: TONE_HEX.muted }} />}
      {other > 0 && <div style={{ width: seg(other), background: TONE_HEX.info }} />}
      {d > 0 && <div style={{ width: seg(d), background: TONE_HEX.danger }} />}
    </div>
  );
}

function MiniKpi({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm font-semibold tabular-nums truncate">{value ?? "—"}</div>
    </div>
  );
}

function KpiBox({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "success" | "danger" | "warn" | "info" }) {
  const color =
    tone === "success" ? "text-success"
    : tone === "danger" ? "text-danger"
    : tone === "warn"    ? "text-warn-foreground"
    : tone === "info"    ? "text-info"
    : "text-foreground";
  return (
    <div className="rounded-xl border border-border bg-card px-5 py-4">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`mt-2 text-3xl font-semibold tabular-nums ${color}`}>{value}</div>
    </div>
  );
}

function VagaCard({ vaga, onEdit }: { vaga: Vaga; onEdit?: () => void }) {
  const profiles = useProfiles((s) => s.profiles);
  const respNome = nomeResponsavel(vaga, profiles);
  const total = vaga.candidatos.length;
  const at = ativos(vaga.candidatos);
  const desc = descartados(vaga.candidatos);
  const pretensao = estatPretensao(vaga.candidatos);
  const statusList = contarPorStatus(vaga.candidatos);

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground truncate">{respNome}</div>
          <h3 className="mt-0.5 text-lg font-semibold leading-tight truncate">{vaga.nome}</h3>
        </div>
        {onEdit && (
          <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs" onClick={onEdit}>
            <Pencil className="h-3 w-3 mr-1" /> Editar
          </Button>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2">
        <MiniKpi label="Publicação" value={vaga.cfg.prazo && vaga.cfg.prazo !== "Não informado" ? vaga.cfg.prazo : "—"} />
        <MiniKpi label="SLA" value="—" />
        <MiniKpi label="Mapeado" value={total} />
        <MiniKpi label={pretensao ? "Pretensão" : "Ativos"} value={pretensao ? `R$ ${(pretensao.mediana / 1000).toFixed(0)}k` : at} />
      </div>

      <div>
        <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
          <span>Funil ({total} candidatos)</span>
          <span><span className="text-success font-medium">{at} ativos</span> · <span className="text-danger">{desc} descartados</span></span>
        </div>
        <FunilBar vaga={vaga} />
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
        {statusList.slice(0, 6).map((s) => (
          <div key={s.status} className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-2 w-2 rounded-full shrink-0" style={{ background: statusColor(s.status) }} />
              <span className="truncate text-foreground/85">{s.status}</span>
            </div>
            <span className="tabular-nums font-medium text-foreground">{s.total}</span>
          </div>
        ))}
      </div>

      {vaga.cfg.pontosAtencao && (
        <div>
          <div className="text-[10px] uppercase tracking-wider text-danger font-semibold">Impacto</div>
          <p className="mt-0.5 text-sm text-foreground/80 whitespace-pre-line line-clamp-3">{vaga.cfg.pontosAtencao}</p>
        </div>
      )}
      {vaga.cfg.cenario && (
        <div>
          <div className="text-[10px] uppercase tracking-wider text-primary font-semibold">Cenário</div>
          <p className="mt-0.5 text-sm text-foreground/80 whitespace-pre-line line-clamp-3">{vaga.cfg.cenario}</p>
        </div>
      )}
    </div>
  );
}

export function Consolidado({ vagas, onOpenVaga, onGoToImportacao }: Props) {
  const todasVagas = useVagasStore((s) => s.vagas);
  const responsavel = useFilters((s) => s.responsavelRH);
  const setResponsavel = useFilters((s) => s.setResponsavelRH);
  const profiles = useProfiles((s) => s.profiles);
  const responsaveisAtivos = listaResponsaveisDeProfiles(profiles);

  const totalCand = vagas.reduce((s, v) => s + v.candidatos.length, 0);
  const totalAtivos = vagas.reduce((s, v) => s + ativos(v.candidatos), 0);
  const totalDesc = vagas.reduce((s, v) => s + descartados(v.candidatos), 0);
  const criticas = vagas.filter((v) => v.cfg.criticidade === "Crítica").length;

  const cargaPorRecrutador = useMemo(() => {
    const byUser = new Map<string, { nome: string; vagas: number; mapeados: number; andamento: number }>();
    for (const v of vagas) {
      const nome = nomeResponsavel(v, profiles);
      const key = v.responsavelUserId ?? nome;
      const acc = byUser.get(key) ?? { nome, vagas: 0, mapeados: 0, andamento: 0 };
      acc.vagas += 1;
      acc.mapeados += v.candidatos.length;
      acc.andamento += ativos(v.candidatos);
      byUser.set(key, acc);
    }
    return Array.from(byUser.values()).sort((a, b) => b.mapeados - a.mapeados);
  }, [vagas, profiles]);

  const maxCarga = Math.max(1, ...cargaPorRecrutador.map((c) => c.mapeados));

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="rounded-xl bg-card px-6 py-6 md:px-8 md:py-7 border border-border">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
              <EditableText k="header.eyebrow" placeholder="Recursos Humanos · Recrutamento & Seleção" />
            </div>
            <h1 className="mt-2 text-3xl md:text-4xl font-semibold text-foreground leading-tight">
              <EditableText k="header.title" placeholder="Painel de Gestão de Vagas" />
            </h1>
            <p className="mt-2 text-sm text-muted-foreground max-w-3xl">
              <EditableText k="header.subtitle" multiline placeholder="Visão consolidada das posições em aberto por recrutador — funil, SLA, pretensões e cenário de cada vaga." />
              {" "}
              Posição em <EditableText k="header.atualizacao" placeholder="—" />.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" onClick={onGoToImportacao} disabled={!onGoToImportacao}>
                <Upload className="h-3.5 w-3.5 mr-1.5" /> Importar planilha
              </Button>
              <Button size="sm" variant="outline" onClick={() => downloadTemplate()}>
                <Download className="h-3.5 w-3.5 mr-1.5" /> Baixar modelo (dados atuais)
              </Button>
            </div>
          </div>

          {/* Recruiter filter pills */}
          <div className="flex flex-wrap gap-1.5 justify-end">
            <button
              onClick={() => setResponsavel(RH_TODOS)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${responsavel === RH_TODOS ? "bg-primary text-primary-foreground" : "bg-muted text-foreground/70 hover:bg-muted/70"}`}
            >
              Todos
            </button>
            {responsaveisAtivos.map((p) => {
              const label = p.nome || p.email;
              const active = responsavel === label;
              return (
                <button
                  key={p.user_id}
                  onClick={() => setResponsavel(label)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${active ? "bg-primary text-primary-foreground" : "bg-muted text-foreground/70 hover:bg-muted/70"}`}
                >
                  {label.split(" ")[0]}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiBox label="Vagas ativas" value={vagas.length} />
        <KpiBox label="Total mapeado" value={totalCand} />
        <KpiBox label="Em andamento" value={totalAtivos} tone="success" />
        <KpiBox label="Descartados" value={totalDesc} tone="danger" />
        <KpiBox label="SLA médio (dias)" value="—" tone="warn" />
        <KpiBox label="Vagas críticas (>40d)" value={criticas} tone="danger" />
      </div>

      {!vagas.length ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <h3 className="text-lg font-semibold">Nenhuma vaga encontrada para este filtro</h3>
          <p className="text-sm text-muted-foreground mt-2">
            {responsavel !== RH_TODOS ? "Nenhuma vaga encontrada para este responsável RH." : "Importe uma planilha ou cadastre uma vaga em Gestão de Vagas."}
          </p>
        </div>
      ) : (
        <>
          {/* Carga por recrutador */}
          <section className="rounded-xl border border-border bg-card px-6 py-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold">Carga por recrutador</h2>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Total mapeado · em andamento</div>
            </div>
            <div className="space-y-3.5">
              {cargaPorRecrutador.map((c) => {
                const pct = (c.mapeados / maxCarga) * 100;
                return (
                  <div key={c.nome} className="space-y-1">
                    <div className="flex items-baseline justify-between text-sm">
                      <div className="flex items-baseline gap-2">
                        <span className="font-medium">{c.nome}</span>
                        <span className="text-xs text-muted-foreground">{c.vagas} vagas</span>
                      </div>
                      <div className="text-sm">
                        <span className="text-foreground">{c.mapeados}</span> <span className="text-muted-foreground">mapeados</span>
                        <span className="text-muted-foreground"> · </span>
                        <span className="text-success">{c.andamento} em andamento</span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              {!cargaPorRecrutador.length && <p className="text-sm text-muted-foreground">Sem dados.</p>}
            </div>
          </section>

          {/* Vagas grid */}
          <section>
            <h2 className="text-base font-semibold mb-3">Vagas</h2>
            <div className="text-xs text-muted-foreground mb-3">{vagas.length} de {todasVagas.length} vagas</div>
            <div className="grid md:grid-cols-2 gap-4">
              {vagas.map((v) => (
                <VagaCard key={v.id} vaga={v} onEdit={onOpenVaga ? () => onOpenVaga(v.id) : undefined} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
