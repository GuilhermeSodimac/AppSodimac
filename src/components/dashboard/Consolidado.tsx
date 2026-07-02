import { useMemo, useState } from "react";
import { Upload, Download, Pencil, Search, Plus, Trash2, X, ExternalLink, XCircle, Briefcase, Users, TrendingUp, LayoutGrid, Rows3, Table as TableIcon, AlertTriangle } from "lucide-react";
import {
  contarPorStatus, ativos, descartados, semRetorno, estatPretensao,
  contarNaoInformouMotivo, STATUS_COR, formatBRLCompact,
  slaStatus, diasEmAberto, diasAteShortlist,
} from "@/lib/vagas-data";
import { useVagasStore, type Vaga } from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
import { useFilters, RH_TODOS, listaResponsaveisDeProfiles, nomeResponsavel, normalizaResponsavel, contaSituacoes, type SituacaoVaga } from "@/lib/filter-store";
import { useProfiles } from "@/lib/profiles-store";
import { downloadTemplate } from "@/lib/xlsx-utils";
import { Button } from "@/components/ui/button";
import { NovaVagaDialog } from "./NovaVagaDialog";
import { EncerrarVagaDialog, SlaBadge } from "./EncerrarVagaDialog";

type Props = {
  vagas: Vaga[];
  vagasAcessiveis?: Vaga[];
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
  return TONE_HEX[STATUS_COR[status] ?? "muted"] ?? TONE_HEX.muted;
}

function FunilBar({ vaga }: { vaga: Vaga }) {
  const total = Math.max(1, vaga.candidatos.length);
  const a = ativos(vaga.candidatos);
  const d = descartados(vaga.candidatos);
  const sr = semRetorno(vaga.candidatos);
  const seg = (v: number) => `${(v / total) * 100}%`;
  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
      {a > 0 && <div style={{ width: seg(a), background: TONE_HEX.success }} />}
      {sr > 0 && <div style={{ width: seg(sr), background: TONE_HEX.warn }} />}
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

function KpiBox({ label, value, tone, context }: { label: string; value: React.ReactNode; tone?: "success" | "danger" | "warn" | "info"; context?: string }) {
  const color =
    tone === "success" ? "text-success"
    : tone === "danger" ? "text-danger"
    : tone === "warn"    ? "text-warn-foreground"
    : tone === "info"    ? "text-info"
    : "text-foreground";
  const accent =
    tone === "success" ? "before:bg-success"
    : tone === "danger" ? "before:bg-danger"
    : tone === "warn"    ? "before:bg-warn"
    : tone === "info"    ? "before:bg-info"
    : "before:bg-transparent";
  return (
    <div className={`relative overflow-hidden rounded-lg border border-border bg-card px-4 py-3.5 shadow-sm transition-colors hover:border-foreground/20 before:absolute before:left-0 before:top-0 before:h-full before:w-[3px] ${accent}`}>
      <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{label}</div>
      <div className={`mt-1.5 text-2xl font-bold tabular-nums leading-none ${color}`}>{value}</div>
      {context && <div className="mt-1.5 text-[10px] text-muted-foreground leading-tight">{context}</div>}
    </div>
  );
}

type GroupTone = "vagas" | "candidatos" | "performance";
const GROUP_STYLES: Record<GroupTone, { header: string; ring: string; iconBg: string; iconFg: string; title: string; bg: string }> = {
  vagas: {
    header: "text-indigo-700 dark:text-indigo-300",
    ring: "border-indigo-200 dark:border-indigo-900/60",
    iconBg: "bg-indigo-100 dark:bg-indigo-950/60",
    iconFg: "text-indigo-600 dark:text-indigo-300",
    title: "Indicadores de Vagas",
    bg: "bg-indigo-50/40 dark:bg-indigo-950/10",
  },
  candidatos: {
    header: "text-emerald-700 dark:text-emerald-300",
    ring: "border-emerald-200 dark:border-emerald-900/60",
    iconBg: "bg-emerald-100 dark:bg-emerald-950/60",
    iconFg: "text-emerald-600 dark:text-emerald-300",
    title: "Indicadores de Candidatos",
    bg: "bg-emerald-50/40 dark:bg-emerald-950/10",
  },
  performance: {
    header: "text-amber-700 dark:text-amber-300",
    ring: "border-amber-200 dark:border-amber-900/60",
    iconBg: "bg-amber-100 dark:bg-amber-950/60",
    iconFg: "text-amber-600 dark:text-amber-300",
    title: "Indicadores Financeiros e de Conversão",
    bg: "bg-amber-50/40 dark:bg-amber-950/10",
  },
};

function KpiGroup({
  tone, icon: Icon, subtitle, children,
}: { tone: GroupTone; icon: React.ComponentType<{ className?: string }>; subtitle?: string; children: React.ReactNode }) {
  const s = GROUP_STYLES[tone];
  return (
    <div className={`rounded-xl border ${s.ring} ${s.bg} p-4`}>
      <div className="mb-3 flex items-center gap-2.5">
        <div className={`inline-flex h-7 w-7 items-center justify-center rounded-md ${s.iconBg}`}>
          <Icon className={`h-4 w-4 ${s.iconFg}`} />
        </div>
        <div className="min-w-0">
          <div className={`text-[11px] font-bold uppercase tracking-[0.14em] ${s.header}`}>{s.title}</div>
          {subtitle && <div className="text-[10px] text-muted-foreground leading-tight">{subtitle}</div>}
        </div>
      </div>
      {children}
    </div>
  );
}


function CritBadge({ v }: { v: string }) {
  const map: Record<string, string> = {
    "Crítica": "bg-danger/15 text-danger",
    "Crítico": "bg-danger/15 text-danger",
    "Alta": "bg-warn/15 text-[oklch(0.42_0.12_70)]",
    "Alto": "bg-warn/15 text-[oklch(0.42_0.12_70)]",
    "Média": "bg-info/15 text-info",
    "Moderado": "bg-info/15 text-info",
    "Baixa": "bg-success/15 text-success",
    "Baixo": "bg-success/15 text-success",
  };
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${map[v] ?? "bg-muted text-muted-foreground"}`}>{v}</span>;
}

function VagaCard({ vaga, onOpen, canDelete, canClose }: { vaga: Vaga; onOpen?: () => void; canDelete?: boolean; canClose?: boolean }) {
  const profiles = useProfiles((s) => s.profiles);
  const removeVaga = useVagasStore((s) => s.removeVaga);
  const respNome = nomeResponsavel(vaga, profiles);
  const total = vaga.candidatos.length;
  const at = ativos(vaga.candidatos);
  const desc = descartados(vaga.candidatos);
  const pretensao = estatPretensao(vaga.candidatos);
  const statusList = contarPorStatus(vaga.candidatos);
  const sr = semRetorno(vaga.candidatos);
  const sla = slaStatus(vaga);
  const dias = diasEmAberto(vaga);
  const [openEnc, setOpenEnc] = useState(false);

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground truncate">
            <span className="truncate">{respNome}</span>
            <span>·</span>
            <span className="truncate">{vaga.area}</span>
          </div>
          <h3 className="mt-0.5 text-lg font-semibold leading-tight truncate">{vaga.nome}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <CritBadge v={vaga.cfg.criticidade} />
            <CritBadge v={vaga.cfg.risco} />
            <SlaBadge status={sla} />
            {dias != null && sla !== "encerrada" && <span className="text-[10px] text-muted-foreground">{dias}d aberta</span>}
            {vaga.statusVaga && (vaga.statusVaga === "Finalizada" || vaga.statusVaga === "Congelada" || vaga.statusVaga === "Cancelada") && (
              <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">{vaga.statusVaga}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onOpen && (
            <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs" onClick={onOpen}>
              <ExternalLink className="h-3 w-3 mr-1" /> Abrir
            </Button>
          )}
          {canClose && !vaga.dataFechamento && (
            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="Fechar vaga" onClick={() => setOpenEnc(true)}>
              <XCircle className="h-3.5 w-3.5" />
            </Button>
          )}
          {canDelete && (
            <Button
              size="sm" variant="ghost"
              className="h-7 w-7 p-0 text-danger hover:text-danger"
              title="Excluir vaga"
              onClick={() => { if (confirm(`Remover a vaga "${vaga.nome}"?`)) removeVaga(vaga.id); }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
      <EncerrarVagaDialog open={openEnc} onOpenChange={setOpenEnc} vagaId={vaga.id} vagaNome={vaga.nome} />


      <div className="grid grid-cols-4 gap-2">
        <MiniKpi label="Mapeado" value={total} />
        <MiniKpi label="Andam." value={at} />
        <MiniKpi label="Sem ret." value={sr} />
        <MiniKpi label="Pretensão" value={pretensao ? formatBRLCompact(pretensao.mediana) : "—"} />
      </div>

      <div>
        <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
          <span>Funil ({total} candidatos)</span>
          <span><span className="text-success font-medium">{at} ativos</span> · <span className="text-danger">{desc} descartados</span></span>
        </div>
        <FunilBar vaga={vaga} />
      </div>

      {statusList.length > 0 && (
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
      )}

      <div className="border-t border-border pt-3 grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-md border border-info/20 bg-info/5 px-3 py-2">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-info font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-info" /> Cenário Atual
          </div>
          <p
            className="mt-1 text-xs text-foreground/85 line-clamp-3 leading-snug"
            title={vaga.cfg.cenario || undefined}
          >
            {vaga.cfg.cenario?.trim() ? vaga.cfg.cenario : <span className="italic text-muted-foreground">Cenário não informado</span>}
          </p>
        </div>
        <div className={`rounded-md border px-3 py-2 ${vaga.cfg.pontosAtencao?.trim() ? "border-warn/30 bg-warn/10" : "border-border bg-muted/30"}`}>
          <div className={`flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold ${vaga.cfg.pontosAtencao?.trim() ? "text-warn-foreground" : "text-muted-foreground"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${vaga.cfg.pontosAtencao?.trim() ? "bg-warn" : "bg-muted-foreground/40"}`} /> Pontos Críticos / Atenção
          </div>
          <p
            className="mt-1 text-xs text-foreground/85 line-clamp-3 leading-snug whitespace-pre-line"
            title={vaga.cfg.pontosAtencao || undefined}
          >
            {vaga.cfg.pontosAtencao?.trim() ? vaga.cfg.pontosAtencao : <span className="italic text-muted-foreground">Não informado</span>}
          </p>
        </div>
      </div>
    </div>
  );
}

export function Consolidado({ vagas, vagasAcessiveis, onOpenVaga, onGoToImportacao }: Props) {
  const todasVagas = useVagasStore((s) => s.vagas);
  const escopoAcessivel = vagasAcessiveis ?? todasVagas;
  const situacaoAtual = useFilters((s) => s.situacaoVaga);
  const setSituacaoVaga = useFilters((s) => s.setSituacaoVaga);
  const resumoSituacao = useMemo(() => contaSituacoes(escopoAcessivel), [escopoAcessivel]);
  const { isWriter, isRecruiter, isAdmin } = useAuth();
  const responsavel = useFilters((s) => s.responsavelRH);
  const setResponsavel = useFilters((s) => s.setResponsavelRH);
  const modo = useFilters((s) => s.modoEdicao);
  const profiles = useProfiles((s) => s.profiles);
  const responsaveisAtivos = listaResponsaveisDeProfiles(profiles);

  const [busca, setBusca] = useState("");
  const [fCrit, setFCrit] = useState("todos");
  const [fRisco, setFRisco] = useState("todos");
  const [fArea, setFArea] = useState("todos");
  const [openNova, setOpenNova] = useState(false);

  const areas = useMemo(
    () => Array.from(new Set(vagas.map((v) => v.area).filter(Boolean))).sort(),
    [vagas],
  );

  const vagasFiltradas = useMemo(() => {
    const term = busca.trim().toLowerCase();
    return vagas.filter((v) => {
      if (term) {
        const hay = `${v.nome} ${v.area} ${normalizaResponsavel(v.cfg.responsavel)}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      if (fCrit !== "todos" && v.cfg.criticidade !== fCrit) return false;
      if (fRisco !== "todos" && v.cfg.risco !== fRisco) return false;
      if (fArea !== "todos" && v.area !== fArea) return false;
      return true;
    });
  }, [vagas, busca, fCrit, fRisco, fArea]);

  const anyFilter = busca !== "" || fCrit !== "todos" || fRisco !== "todos" || fArea !== "todos";
  const clearFilters = () => { setBusca(""); setFCrit("todos"); setFRisco("todos"); setFArea("todos"); };

  const totalCand = vagasFiltradas.reduce((s, v) => s + v.candidatos.length, 0);
  const totalAtivos = vagasFiltradas.reduce((s, v) => s + ativos(v.candidatos), 0);
  const totalDesc = vagasFiltradas.reduce((s, v) => s + descartados(v.candidatos), 0);
  const totalSR = vagasFiltradas.reduce((s, v) => s + semRetorno(v.candidatos), 0);
  const criticas = vagasFiltradas.filter((v) => v.cfg.criticidade === "Crítica").length;
  const naoInformouMotivo = vagasFiltradas.reduce((s, v) => s + contarNaoInformouMotivo(v.candidatos), 0);

  // SLA & status operacional
  const isEncerrada = (v: Vaga) => v.statusVaga === "Finalizada" || v.statusVaga === "Congelada" || v.statusVaga === "Cancelada";
  const abertas = vagasFiltradas.filter((v) => !isEncerrada(v));
  const emAtraso = abertas.filter((v) => slaStatus(v) === "em_atraso").length;
  const diasAbertos = abertas.map(diasEmAberto).filter((n): n is number => n != null);
  const tempoMedioAberto = diasAbertos.length ? Math.round(diasAbertos.reduce((s, n) => s + n, 0) / diasAbertos.length) : null;
  const diasShort = vagasFiltradas.map(diasAteShortlist).filter((n): n is number => n != null);
  const tempoMedioShort = diasShort.length ? Math.round(diasShort.reduce((s, n) => s + n, 0) / diasShort.length) : null;


  const allPretensoes = vagasFiltradas.flatMap((v) => v.candidatos.map((c) => c.pretensao).filter((n): n is number => typeof n === "number"));
  const pretensaoMediana = allPretensoes.length
    ? formatBRLCompact([...allPretensoes].sort((a, b) => a - b)[Math.floor(allPretensoes.length / 2)])
    : "—";
  const conversao = totalCand ? `${((totalAtivos / totalCand) * 100).toFixed(1)}%` : "—";

  // Overview usa o escopo acessível completo (independente da Situação filtrada)
  // para que Finalizadas/Interrompidas sempre apareçam por recrutador.
  const overviewPorRecrutador = useMemo(() => {
    const byUser = new Map<string, {
      nome: string;
      ativas: number;
      finalizadas: number;
      interrompidas: number;
      mapeados: number;
      andamento: number;
      criticas: number;
      descartados: number;
    }>();
    for (const v of escopoAcessivel) {
      // aplica também o filtro de recrutador global, se houver
      if (responsavel !== RH_TODOS && normalizaResponsavel(v.cfg.responsavel).toLowerCase() !== responsavel.toLowerCase()) {
        const nomeReal = nomeResponsavel(v, profiles);
        if (nomeReal.toLowerCase() !== responsavel.toLowerCase()) continue;
      }
      const nome = nomeResponsavel(v, profiles);
      const key = v.responsavelUserId ?? nome;
      const acc = byUser.get(key) ?? { nome, ativas: 0, finalizadas: 0, interrompidas: 0, mapeados: 0, andamento: 0, criticas: 0, descartados: 0 };
      const st = v.statusVaga;
      if (st === "Finalizada") acc.finalizadas += 1;
      else if (st === "Congelada" || st === "Cancelada") acc.interrompidas += 1;
      else acc.ativas += 1;
      acc.mapeados += v.candidatos.length;
      acc.andamento += ativos(v.candidatos);
      acc.descartados += descartados(v.candidatos);
      if (v.cfg.criticidade === "Crítica" && st !== "Finalizada" && st !== "Congelada" && st !== "Cancelada") acc.criticas += 1;
      byUser.set(key, acc);
    }
    return Array.from(byUser.values()).sort((a, b) => (b.ativas - a.ativas) || (b.mapeados - a.mapeados));
  }, [escopoAcessivel, profiles, responsavel]);

  const totalMapeadosOverview = Math.max(1, overviewPorRecrutador.reduce((s, c) => s + c.mapeados, 0));

  const [viewMode, setViewMode] = useState<"cards" | "compacta" | "tabela">("cards");


  const canCreate = isWriter;

  return (
    <div className="space-y-6">
      {/* Header — Executivo Consultivo (não editável) */}
      <header className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="grid gap-6 px-6 py-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-start md:px-8 md:py-7">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Recursos Humanos · Recrutamento e Seleção
            </div>
            <h1 className="mt-2 text-3xl md:text-4xl font-bold text-foreground leading-tight tracking-tight">
              Gestão de Vagas
            </h1>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed max-w-3xl">
              Painel operacional para acompanhamento, atualização e gestão das posições em andamento.
            </p>
            {isRecruiter && !isAdmin && (
              <div className="mt-3 inline-flex items-center rounded-md bg-info/10 text-info px-3 py-1.5 text-xs font-medium">
                Visualizando apenas as vagas em que você é Responsável RH.
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              {canCreate && (
                <Button size="sm" onClick={() => setOpenNova(true)} className="h-9">
                  <Plus className="h-3.5 w-3.5 mr-1.5" /> Nova vaga
                </Button>
              )}
              {isWriter && (
                <Button size="sm" variant="outline" className="h-9" onClick={onGoToImportacao} disabled={!onGoToImportacao}>
                  <Upload className="h-3.5 w-3.5 mr-1.5" /> Importar planilha
                </Button>
              )}
              <Button size="sm" variant="outline" className="h-9" onClick={() => downloadTemplate()}>
                <Download className="h-3.5 w-3.5 mr-1.5" /> Baixar modelo
              </Button>
            </div>
          </div>


          {/* Recruiter filter pills — só admin/editor */}
          {!isRecruiter && (
            <div className="md:max-w-[420px]">
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground md:text-right mb-2">
                Recrutador
              </div>
              <div className="flex flex-wrap gap-1.5 md:justify-end">
                <button
                  onClick={() => setResponsavel(RH_TODOS)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${responsavel === RH_TODOS ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted text-foreground/70 border border-border hover:bg-muted/70"}`}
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
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${active ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted text-foreground/70 border border-border hover:bg-muted/70"}`}
                    >
                      {label.split(" ")[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Resumo de Situação das Vagas — sempre baseado no escopo acessível, não no filtro */}
        <div className="border-t border-border bg-background/60 px-6 py-4 md:px-8">
          <div className="flex items-center justify-between mb-2.5">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              Resumo de Situação das Vagas
            </div>
            <div className="text-[10px] text-muted-foreground">Clique para filtrar</div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {([
              { id: "ativas" as SituacaoVaga, label: "Ativas", value: resumoSituacao.ativa, tone: "text-success" },
              { id: "congeladas" as SituacaoVaga, label: "Congeladas", value: resumoSituacao.congelada, tone: "text-info" },
              { id: "canceladas" as SituacaoVaga, label: "Canceladas", value: resumoSituacao.cancelada, tone: "text-danger" },
              { id: "finalizadas" as SituacaoVaga, label: "Finalizadas", value: resumoSituacao.finalizada, tone: "text-foreground" },
              { id: "todas" as SituacaoVaga, label: "Todas", value: escopoAcessivel.length, tone: "text-foreground" },
            ]).map((s) => {
              const active = situacaoAtual === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setSituacaoVaga(s.id)}
                  className={`rounded-lg border px-3 py-2 text-left transition ${active ? "border-primary bg-primary/5 shadow-sm" : "border-border bg-card hover:border-primary/40"}`}
                >
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.label}</div>
                  <div className={`mt-0.5 text-lg font-bold tabular-nums ${s.tone}`}>{s.value}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Indicadores agrupados — Vagas · Candidatos · Performance */}
        <div className="border-t border-border bg-muted/30 px-6 py-5 md:px-8 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              Indicadores — Situação: {situacaoAtual === "ativas" ? "Ativas" : situacaoAtual === "todas" ? "Todas" : situacaoAtual === "congeladas" ? "Congeladas" : situacaoAtual === "canceladas" ? "Canceladas" : "Finalizadas"}
            </div>
            <div className="text-[10px] text-muted-foreground">
              Métricas separadas por natureza para leitura sem ambiguidade.
            </div>
          </div>

          <KpiGroup tone="vagas" icon={Briefcase} subtitle="Números referentes às posições em si (não a candidatos).">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <KpiBox label="Total de vagas" value={vagasFiltradas.length} context="vagas no filtro atual" />
              <KpiBox label="Abertas" value={abertas.length} context="vagas em andamento" />
              <KpiBox label="Em atraso" value={emAtraso} tone="danger" context="vagas fora do SLA" />
              <KpiBox label="Vagas críticas" value={criticas} tone="danger" context="vagas com criticidade Crítica" />
              <KpiBox label="Tempo médio aberto" value={tempoMedioAberto != null ? `${tempoMedioAberto}d` : "—"} context="dias médios por vaga aberta" />
            </div>
          </KpiGroup>

          <KpiGroup tone="candidatos" icon={Users} subtitle="Números referentes às pessoas mapeadas nas vagas exibidas.">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <KpiBox label="Mapeados" value={totalCand} context="candidatos mapeados" />
              <KpiBox label="Em andamento" value={totalAtivos} tone="success" context="candidatos em processo" />
              <KpiBox label="Descartados" value={totalDesc} tone="danger" context="candidatos descartados" />
              <KpiBox label="Sem retorno" value={totalSR} tone="warn" context="candidatos aguardando retorno" />
              <KpiBox label="Não informou motivo" value={naoInformouMotivo} tone="warn" context="descartes sem motivo" />
              <KpiBox label="Tempo médio de shortlist" value={tempoMedioShort != null ? `${tempoMedioShort}d` : "—"} context="dias até entrar na shortlist" />
            </div>
          </KpiGroup>

          <KpiGroup tone="performance" icon={TrendingUp} subtitle="Indicadores financeiros e de conversão do processo.">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <KpiBox label="Pretensão salarial mediana" value={pretensaoMediana} tone="info" context="mediana das pretensões informadas" />
              <KpiBox label="Conversão para entrevista" value={conversao} tone="info" context="candidatos em andamento ÷ mapeados" />
            </div>
          </KpiGroup>

          {naoInformouMotivo > 0 && (
            <div className="text-[11px] text-muted-foreground italic">
              <span className="not-italic font-semibold text-foreground">{naoInformouMotivo}</span> candidato(s) marcaram Sem interesse / Declinou <em>sem informar motivo</em>.
            </div>
          )}
        </div>
      </header>


      {/* ============ BLOCO 2 — Overview por Recrutador ============ */}
      {!isRecruiter && overviewPorRecrutador.length > 0 && (
        <section className="rounded-xl border border-border bg-card px-6 py-5">
          <div className="flex items-start justify-between mb-4 flex-wrap gap-2">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-foreground">Overview por Recrutador</h2>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Visão gerencial da carteira e da produtividade de cada recrutador — considera todas as vagas do escopo (ativas, finalizadas e interrompidas), independente do filtro de situação acima.
              </p>
            </div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {overviewPorRecrutador.length} recrutador{overviewPorRecrutador.length !== 1 ? "es" : ""}
            </div>
          </div>

          {/* Legenda dos indicadores */}
          <div className="mb-4 grid gap-2 sm:grid-cols-3 rounded-lg bg-muted/30 border border-border p-3 text-[11px] text-muted-foreground">
            <div><b className="text-foreground">Vagas Ativas</b> — em andamento (não finalizadas, congeladas ou canceladas).</div>
            <div><b className="text-foreground">Interrompidas</b> — vagas Congeladas ou Canceladas (agrupadas).</div>
            <div><b className="text-foreground">Conversão</b> — % de candidatos mapeados que estão em andamento no processo.</div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead className="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
                <tr>
                  <th className="text-left py-2 pr-4 font-semibold">Recrutador</th>
                  <th className="text-right py-2 px-2 font-semibold" title="Vagas em andamento (não fechadas)">Ativas</th>
                  <th className="text-right py-2 px-2 font-semibold" title="Vagas fechadas com sucesso — indicador de produtividade">Finalizadas</th>
                  <th className="text-right py-2 px-2 font-semibold" title="Congeladas + Canceladas">Interromp.</th>
                  <th className="text-right py-2 px-2 font-semibold" title="Total de candidatos mapeados nas vagas do recrutador">Mapeados</th>
                  <th className="text-right py-2 px-2 font-semibold" title="Candidatos em processo (Agendar, Entrevistas, Pendente)">Em Andam.</th>
                  <th className="text-right py-2 px-2 font-semibold" title="Em andamento ÷ Mapeados">Conversão</th>
                  <th className="text-left py-2 pl-4 font-semibold w-[26%]" title="Participação do recrutador no total de candidatos mapeados">Participação no total mapeado</th>
                </tr>
              </thead>
              <tbody>
                {overviewPorRecrutador.map((c) => {
                  const conv = c.mapeados ? (c.andamento / c.mapeados) * 100 : 0;
                  const share = (c.mapeados / totalMapeadosOverview) * 100;
                  return (
                    <tr key={c.nome} className="border-b border-border/60 hover:bg-muted/30">
                      <td className="py-2.5 pr-4">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-medium truncate">{c.nome}</span>
                          {c.criticas > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-danger/10 text-danger px-2 py-0.5 text-[10px] font-semibold" title={`${c.criticas} vaga(s) crítica(s) ativa(s)`}>
                              <AlertTriangle className="h-3 w-3" /> {c.criticas}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums font-semibold text-foreground">{c.ativas}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-success font-semibold">{c.finalizadas}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-muted-foreground">{c.interrompidas}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums">{c.mapeados}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-success">{c.andamento}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums font-semibold">{c.mapeados ? `${conv.toFixed(0)}%` : "—"}</td>
                      <td className="py-2.5 pl-4">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden min-w-[80px]">
                            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${share}%` }} />
                          </div>
                          <span className="text-[11px] text-muted-foreground tabular-nums w-10 text-right">{share.toFixed(0)}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ============ BLOCO 3 — Seção de Vagas ============ */}
      <div className="pt-2 border-t-2 border-border">
        <div className="flex items-baseline justify-between flex-wrap gap-2 mb-3 mt-2">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-foreground tracking-tight">Vagas</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Busca, filtros e lista operacional das vagas exibidas.</p>
          </div>
          <div className="text-[11px] text-muted-foreground tabular-nums">
            <b className="text-foreground">{vagasFiltradas.length}</b> vaga(s) exibida(s) de <b className="text-foreground">{todasVagas.length}</b> no escopo
          </div>
        </div>
      </div>

      {/* Filtros operacionais + resumo dinâmico */}
      <section className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[220px]">
            <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Buscar vaga</label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Vaga, área ou responsável RH..."
                className="w-full rounded-md border border-input bg-background pl-8 pr-2 py-1.5 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>
          <FilterSelect label="Criticidade" value={fCrit} onChange={setFCrit} options={["todos", "Crítica", "Alta", "Média", "Baixa"]} />
          <FilterSelect label="Risco" value={fRisco} onChange={setFRisco} options={["todos", "Crítico", "Alto", "Moderado", "Baixo"]} />
          <FilterSelect label="Área" value={fArea} onChange={setFArea} options={["todos", ...areas]} />
          {anyFilter && (
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              <X className="h-3.5 w-3.5 mr-1" /> Limpar filtros
            </Button>
          )}
          <div className="ml-auto inline-flex rounded-md border border-border bg-muted/40 p-0.5">
            {([
              { id: "cards" as const, label: "Cards", icon: LayoutGrid },
              { id: "compacta" as const, label: "Compacta", icon: Rows3 },
              { id: "tabela" as const, label: "Tabela", icon: TableIcon },
            ]).map((m) => {
              const active = viewMode === m.id;
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => setViewMode(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                  title={`Visualização ${m.label}`}
                >
                  <Icon className="h-3.5 w-3.5" /> {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {(anyFilter || situacaoAtual !== "ativas" || responsavel !== RH_TODOS) && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground mr-1">Filtros ativos:</span>
            {situacaoAtual !== "ativas" && (
              <FilterChip label={`Situação: ${situacaoAtual}`} onClear={() => setSituacaoVaga("ativas")} />
            )}
            {responsavel !== RH_TODOS && (
              <FilterChip label={`Recrutador: ${responsavel.split(" ")[0]}`} onClear={() => setResponsavel(RH_TODOS)} />
            )}
            {busca && <FilterChip label={`Busca: "${busca}"`} onClear={() => setBusca("")} />}
            {fCrit !== "todos" && <FilterChip label={`Crit: ${fCrit}`} onClear={() => setFCrit("todos")} />}
            {fRisco !== "todos" && <FilterChip label={`Risco: ${fRisco}`} onClear={() => setFRisco("todos")} />}
            {fArea !== "todos" && <FilterChip label={`Área: ${fArea}`} onClear={() => setFArea("todos")} />}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
          <span><b className="text-foreground">{vagasFiltradas.length}</b> vagas exibidas</span>
          {criticas > 0 && <span>· <b className="text-danger">{criticas}</b> críticas</span>}
          {emAtraso > 0 && <span>· <b className="text-danger">{emAtraso}</b> em atraso</span>}
          <span>· <b className="text-foreground">{totalCand}</b> candidatos mapeados</span>
          <span>· <b className="text-success">{totalAtivos}</b> em andamento</span>
        </div>
      </section>

      {!vagasFiltradas.length ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <h3 className="text-lg font-semibold">Nenhuma vaga encontrada</h3>
          <p className="text-sm text-muted-foreground mt-2">
            {anyFilter
              ? "Nenhuma vaga encontrada para os filtros aplicados."
              : responsavel !== RH_TODOS
                ? "Nenhuma vaga encontrada para este Responsável RH."
                : "Importe uma planilha ou cadastre uma nova vaga para começar."}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            {anyFilter && <Button size="sm" variant="outline" onClick={clearFilters}>Limpar filtros</Button>}
            {canCreate && !anyFilter && (
              <Button size="sm" onClick={() => setOpenNova(true)}>
                <Plus className="h-3.5 w-3.5 mr-1.5" /> Criar nova vaga
              </Button>
            )}
          </div>
        </div>
      ) : (
        <>


          {/* Vagas — visualização escolhida */}
          <section>
            {viewMode === "cards" && (
              <div className="grid md:grid-cols-2 gap-4">
                {vagasFiltradas.map((v) => (
                  <VagaCard
                    key={v.id}
                    vaga={v}
                    onOpen={onOpenVaga ? () => onOpenVaga(v.id) : undefined}
                    canDelete={isWriter && modo}
                    canClose={isWriter}
                  />
                ))}
              </div>
            )}

            {viewMode === "compacta" && (
              <div className="rounded-xl border border-border bg-card divide-y divide-border">
                {vagasFiltradas.map((v) => {
                  const at = ativos(v.candidatos);
                  const total = v.candidatos.length;
                  const sla = slaStatus(v);
                  const dias = diasEmAberto(v);
                  return (
                    <button
                      key={v.id}
                      onClick={() => onOpenVaga?.(v.id)}
                      className="w-full text-left px-4 py-3 hover:bg-muted/40 transition grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-medium truncate">{v.nome}</span>
                          <CritBadge v={v.cfg.criticidade} />
                          <SlaBadge status={sla} />
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {v.area} · {nomeResponsavel(v, profiles)} {dias != null && sla !== "encerrada" && `· ${dias}d aberta`}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
                        <span><b className="text-foreground">{total}</b> map.</span>
                        <span className="text-success"><b>{at}</b> andam.</span>
                        <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {viewMode === "tabela" && (
              <div className="rounded-xl border border-border bg-card overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-[10px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5 text-left">Vaga</th>
                      <th className="px-4 py-2.5 text-left">Área</th>
                      <th className="px-4 py-2.5 text-left">Responsável</th>
                      <th className="px-4 py-2.5 text-left">Criticidade</th>
                      <th className="px-4 py-2.5 text-right">Map.</th>
                      <th className="px-4 py-2.5 text-right">Andam.</th>
                      <th className="px-4 py-2.5 text-right">Desc.</th>
                      <th className="px-4 py-2.5 text-left">SLA</th>
                      <th className="px-4 py-2.5"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {vagasFiltradas.map((v) => {
                      const sla = slaStatus(v);
                      const dias = diasEmAberto(v);
                      return (
                        <tr
                          key={v.id}
                          onClick={() => onOpenVaga?.(v.id)}
                          className="border-t border-border cursor-pointer hover:bg-muted/30"
                        >
                          <td className="px-4 py-2.5 font-medium">{v.nome}</td>
                          <td className="px-4 py-2.5 text-muted-foreground">{v.area}</td>
                          <td className="px-4 py-2.5 text-muted-foreground">{nomeResponsavel(v, profiles)}</td>
                          <td className="px-4 py-2.5"><CritBadge v={v.cfg.criticidade} /></td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{v.candidatos.length}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-success font-semibold">{ativos(v.candidatos)}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{descartados(v.candidatos)}</td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-1.5">
                              <SlaBadge status={sla} />
                              {dias != null && sla !== "encerrada" && <span className="text-[11px] text-muted-foreground">{dias}d</span>}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <ExternalLink className="h-3.5 w-3.5 text-muted-foreground inline" />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <NovaVagaDialog open={openNova} onClose={() => setOpenNova(false)} />
    </div>
  );
}

function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary px-2.5 py-0.5 text-[11px] font-medium">
      {label}
      <button onClick={onClear} className="hover:bg-primary/20 rounded-full p-0.5" title="Remover filtro">
        <X className="h-2.5 w-2.5" />
      </button>
    </span>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <div>
      <label className="text-[10px] uppercase tracking-wider text-muted-foreground block">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-input bg-background px-2 py-1.5 text-sm outline-none"
      >
        {options.map((o) => <option key={o} value={o}>{o === "todos" ? "Todos" : o}</option>)}
      </select>
    </div>
  );
}
