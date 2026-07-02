import { useState } from "react";
import {
  FUNIL_ORDEM,
  contarPorStatus,
  contarPorMotivo,
  estatPretensao,
  ativos,
  descartados,
  semRetorno,
  formatBRL,
  formatBRLCompact,
  calcComparativoSalarial,
  slaCloseStatus,
  diasAbertoDe,
  diasRestantes,
  slaDiasTotal,
} from "@/lib/vagas-data";
import {
  useVagasStore,
  type Vaga,
  type Criticidade,
  type Risco,
  type ChartRow,
} from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
import { Kpi, Funnel, BarChart, EditableField, Section } from "./primitives";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { EditableCard, CardEditDialog, FieldRow, RowsEditor } from "./EditableCard";
import { BaseMapeamento } from "./BaseMapeamento";
import { ResponsavelSelect } from "./ResponsavelSelect";
import { useProfiles } from "@/lib/profiles-store";

import { EncerrarVagaDialog, SlaBadge } from "./EncerrarVagaDialog";
import { slaStatus, diasEmAberto } from "@/lib/vagas-data";
import { XCircle } from "lucide-react";

export function VagaDetail({ vaga }: { vaga: Vaga }) {
  const { isRecruiter, isAdmin, userId, isWriter } = useAuth();
  const isSecundario = !!userId && (vaga.responsaveisSecundarios ?? []).includes(userId);
  const isPrincipal = !!userId && vaga.responsavelUserId === userId;
  const ownsVaga = !isRecruiter || isPrincipal || isSecundario;
  const lockResponsavel = isRecruiter && !isAdmin && !isPrincipal; // apenas Admin ou o Principal podem trocar o titular
  const canWrite = isWriter && (isAdmin || ownsVaga);
  const canManageAccess = isAdmin || isPrincipal; // gestão de responsáveis adicionais
  const setCfg = useVagasStore((s) => s.setCfg);
  const setMeta = useVagasStore((s) => s.setVagaMeta);
  const setResponsavel = useVagasStore((s) => s.setResponsavel);
  const addResponsavelSecundario = useVagasStore((s) => s.addResponsavelSecundario);
  const removeResponsavelSecundario = useVagasStore((s) => s.removeResponsavelSecundario);
  const setOverrides = useVagasStore((s) => s.setOverrides);
  const removeVaga = useVagasStore((s) => s.removeVaga);
  const setVagaDates = useVagasStore((s) => s.setVagaDates);

  const total = vaga.candidatos.length;
  const stByStatus = contarPorStatus(vaga.candidatos);
  const motivosCalc = contarPorMotivo(vaga.candidatos)
    .slice(0, 6)
    .map((m) => ({ label: m.motivo, value: m.total }));
  const pret = estatPretensao(vaga.candidatos);
  const at = ativos(vaga.candidatos);
  const desc = descartados(vaga.candidatos);
  const cfg = vaga.cfg;
  const ov = vaga.overrides ?? {};

  // KPIs (com overrides)
  const kpiOv = ov.kpis ?? {};
  const k = {
    mapeados: kpiOv.mapeados ?? String(total),
    andamento: kpiOv.andamento ?? String(at),
    descartados: kpiOv.descartados ?? String(desc),
    semRetorno: kpiOv.semRetorno ?? String(semRetorno(vaga.candidatos)),
    pretensaoMediana: kpiOv.pretensaoMediana ?? (pret ? formatBRLCompact(pret.mediana) : "—"),
    conversao: kpiOv.conversao ?? (total ? `${((at / total) * 100).toFixed(1)}%` : "—"),
  };

  const funilCalc: ChartRow[] = FUNIL_ORDEM.map((label): ChartRow | null => {
    if (label === "Mapeados") return { label: "Mapeados", value: total };
    const f = stByStatus.find((s) => s.status === label);
    return f ? { label: label as string, value: f.total } : null;
  }).filter((x): x is ChartRow => x !== null && x.value > 0);
  const funilData = ov.funil ?? funilCalc;
  const motivosData = ov.motivos ?? motivosCalc;

  const riscoTone =
    cfg.risco === "Crítico"
      ? "danger"
      : cfg.risco === "Alto"
        ? "warn"
        : cfg.risco === "Moderado"
          ? "info"
          : "success";

  // dialogs
  const [openHeader, setOpenHeader] = useState(false);
  const [openKpis, setOpenKpis] = useState(false);
  const [openFunil, setOpenFunil] = useState(false);
  const [openMotivos, setOpenMotivos] = useState(false);
  const [openCenario, setOpenCenario] = useState(false);
  const [openPontos, setOpenPontos] = useState(false);
  const [openEncerrar, setOpenEncerrar] = useState(false);

  const sla = slaStatus(vaga);
  const slaClose = slaCloseStatus(vaga);
  const slaCloseLabel =
    slaClose === "atraso" ? "Em atraso"
    : slaClose === "proximo" ? "Próximo do vencimento"
    : slaClose === "dentro" ? "Dentro do SLA"
    : slaClose === "encerrada" ? "Encerrada"
    : "Sem prazo";
  const slaCloseIcon =
    slaClose === "atraso" ? "🔴"
    : slaClose === "proximo" ? "🟡"
    : slaClose === "dentro" ? "🟢"
    : "⚪";
  const rest = diasRestantes(vaga.cfg.dataPrevistaFechamento);
  const dias = diasEmAberto(vaga);
  const encerrada =
    !!vaga.dataFechamento ||
    vaga.statusVaga === "Finalizada" ||
    vaga.statusVaga === "Congelada" ||
    vaga.statusVaga === "Cancelada";

  // local draft for funil/motivos so user can cancel
  const [funilDraft, setFunilDraft] = useState<ChartRow[]>(funilData);
  const [motivosDraft, setMotivosDraft] = useState<ChartRow[]>(motivosData);
  const [kpiDraft, setKpiDraft] = useState(k);

  return (
    <div className="space-y-8">
      <EditableCard onOpenEditor={() => setOpenHeader(true)} title="Editar reporte individual">
        <div className="card-elev navy-grad p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="text-xs uppercase tracking-[0.2em] opacity-70">
                Reporte individual
              </div>
              <EditableField
                value={vaga.nome}
                onChange={(v) => setMeta(vaga.id, { nome: v })}
                className="text-3xl md:text-4xl font-semibold !bg-transparent !text-white"
              />
              <div className="mt-2 flex flex-wrap gap-2 text-xs items-center">
                <span className="rounded-full bg-white/10 px-3 py-1">
                  <EditableField
                    value={vaga.area}
                    onChange={(v) => setMeta(vaga.id, { area: v })}
                    className="!text-white"
                  />
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1">
                  <EditableField
                    value={vaga.senioridade}
                    onChange={(v) => setMeta(vaga.id, { senioridade: v })}
                    className="!text-white"
                  />
                </span>
                <SelectChip
                  label="Criticidade"
                  value={cfg.criticidade}
                  options={["Crítica", "Alta", "Média", "Baixa"]}
                  onChange={(v) => setCfg(vaga.id, { criticidade: v as Criticidade })}
                />
                <SelectChip
                  label="Risco"
                  value={cfg.risco}
                  options={["Crítico", "Alto", "Moderado", "Baixo"]}
                  onChange={(v) => setCfg(vaga.id, { risco: v as Risco })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <Meta
                label="Solicitante"
                value={cfg.solicitante}
                onChange={(v) => setCfg(vaga.id, { solicitante: v })}
              />
              <div>
                <div className="text-[10px] uppercase tracking-wider opacity-60">
                  Responsável RH
                </div>
                <div className="font-medium">
                  <ResponsavelSelect
                    userId={vaga.responsavelUserId ?? null}
                    fallbackName={cfg.responsavel}
                    disabled={lockResponsavel}
                    onChange={({ userId, nome }) =>
                      setResponsavel(vaga.id, userId, nome || cfg.responsavel)
                    }
                    className="h-8 w-full rounded-md bg-white/10 text-white px-2 text-sm border-none outline-none"
                  />
                </div>
              </div>
              <Meta
                label="Modelo"
                value={cfg.modelo}
                onChange={(v) => setCfg(vaga.id, { modelo: v })}
              />
              <Meta
                label="Localidade"
                value={cfg.localidade}
                onChange={(v) => setCfg(vaga.id, { localidade: v })}
              />
              <Meta
                label="Gestor imediato"
                value={cfg.gestor ?? ""}
                onChange={(v) => setCfg(vaga.id, { gestor: v })}
              />
              <Meta
                label="Área"
                value={cfg.area ?? vaga.area}
                onChange={(v) => setCfg(vaga.id, { area: v })}
              />
            </div>
          </div>

          {/* Health strip — leitura executiva em 5 segundos */}
          <div className="mt-6 grid grid-cols-2 md:grid-cols-5 gap-3 border-t border-white/10 pt-4">
            <HealthCell label="Status" value={vaga.statusVaga ?? "Ativa"} tone={
              vaga.statusVaga === "Finalizada" ? "success"
              : vaga.statusVaga === "Cancelada" ? "danger"
              : vaga.statusVaga === "Congelada" ? "warn"
              : "info"
            } />
            <HealthCell label="Dias em aberto" value={dias != null ? `${dias}d` : "—"} tone={
              slaClose === "atraso" ? "danger" : slaClose === "proximo" ? "warn" : "default"
            } />
            <HealthCell
              label="SLA de fechamento"
              value={`${slaCloseIcon} ${slaCloseLabel}`}
              tone={slaClose === "atraso" ? "danger" : slaClose === "proximo" ? "warn" : slaClose === "dentro" ? "success" : "default"}
            />
            <HealthCell label="Data de abertura" value={vaga.dataAbertura ?? cfg.dataAbertura ?? "—"} />
            <HealthCell label="Previsão fechamento" value={cfg.dataPrevistaFechamento ?? "—"} />
          </div>

          {slaClose === "atraso" && !encerrada && (
            <div className="mt-4 rounded-lg border border-red-400/40 bg-red-500/15 px-4 py-3 flex items-center gap-2 text-sm font-semibold text-white">
              <span className="text-lg">🔴</span>
              Vaga em atraso — prazo de fechamento vencido{typeof rest === "number" ? ` há ${Math.abs(rest)} dia(s)` : ""}. Reveja o SLA abaixo.
            </div>
          )}
        </div>
      </EditableCard>



      <Tabs defaultValue="resumo" className="w-full">
        <TabsList>
          <TabsTrigger value="resumo">Resumo & Funil</TabsTrigger>
          <TabsTrigger value="base">Base de Mapeamento</TabsTrigger>
        </TabsList>

        <TabsContent value="resumo" className="space-y-8 mt-4">
          {/* BLOCO 2 — Indicadores principais */}
          <EditableCard
            onOpenEditor={() => { setKpiDraft(k); setOpenKpis(true); }}
            title="Editar indicadores"
          >
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="mb-3 flex items-baseline justify-between">
                <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-foreground">Indicadores Principais</h3>
                <span className="text-[10px] text-muted-foreground">Snapshot da vaga</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <Kpi label="Mapeados" value={k.mapeados} tone="navy" />
                <Kpi label="Em andamento" value={k.andamento} tone="success" hint="Agendar + Entrevistas + Pendente" />
                <Kpi label="Descartados" value={k.descartados} tone="danger" hint="Sem interesse, reprovado, fora do perfil" />
                <Kpi label="Sem retorno" value={k.semRetorno} tone="warn" />
                <Kpi label="Pretensão mediana" value={k.pretensaoMediana} tone="info" hint={pret ? `${pret.n} infos` : "Sem dados"} />
                <Kpi label="Conversão p/ entrevista" value={k.conversao} tone={riscoTone} />
              </div>
            </div>
          </EditableCard>

          {/* BLOCO 3 + 4 — Funil e Motivos lado a lado */}
          <div className="grid lg:grid-cols-2 gap-6">
            <EditableCard
              onOpenEditor={() => { setFunilDraft(funilData); setOpenFunil(true); }}
              title="Editar funil"
            >
              <div className="card-elev p-6 pr-12 h-full">
                <div className="flex items-baseline justify-between mb-1">
                  <h3 className="text-base font-semibold">Funil do processo</h3>
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Onde estão os candidatos</span>
                </div>
                <p className="text-xs text-muted-foreground mb-4">
                  Distribuição real dos candidatos por etapa — identifique gargalos.
                </p>
                {funilData.length ? <Funnel data={funilData} /> : <Empty />}
              </div>
            </EditableCard>
            <EditableCard
              onOpenEditor={() => { setMotivosDraft(motivosData); setOpenMotivos(true); }}
              title="Editar motivos"
            >
              <div className="card-elev p-6 pr-12 h-full">
                <div className="flex items-baseline justify-between mb-1">
                  <h3 className="text-base font-semibold">Motivos de Descarte / Não Avanço</h3>
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Por que estamos perdendo</span>
                </div>
                <p className="text-xs text-muted-foreground mb-4">
                  Principais motivos ordenados por recorrência.
                </p>
                {motivosData.length ? (
                  <BarChart data={motivosData} colorVar="--color-accent" />
                ) : (
                  <Empty />
                )}
              </div>
            </EditableCard>
          </div>

          {/* BLOCO 5 — Contexto e Observações (unificado) */}
          <Section
            title="Contexto e Observações"
            subtitle="Leitura qualitativa da vaga — cenário atual e pontos que exigem atenção"
          >
            <div className="grid md:grid-cols-2 gap-4">
              <EditableCard onOpenEditor={() => setOpenCenario(true)} title="Editar Cenário Atual">
                <div className="card-elev p-5 pr-12 border-l-4 border-l-info h-full">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-info" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-info">Cenário Atual</span>
                  </div>
                  <EditableField
                    multiline
                    value={cfg.cenario}
                    onChange={(v) => setCfg(vaga.id, { cenario: v })}
                    placeholder="Descreva o cenário atual da vaga…"
                  />
                </div>
              </EditableCard>
              <EditableCard onOpenEditor={() => setOpenPontos(true)} title="Editar Pontos Críticos / Atenção">
                <div className={`card-elev p-5 pr-12 border-l-4 h-full ${cfg.pontosAtencao?.trim() ? "border-l-warn" : "border-l-border"}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`h-1.5 w-1.5 rounded-full ${cfg.pontosAtencao?.trim() ? "bg-warn" : "bg-muted-foreground/40"}`} />
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${cfg.pontosAtencao?.trim() ? "text-warn-foreground" : "text-muted-foreground"}`}>Pontos Críticos / Atenção</span>
                  </div>
                  <EditableField
                    multiline
                    value={cfg.pontosAtencao}
                    onChange={(v) => setCfg(vaga.id, { pontosAtencao: v })}
                    placeholder="Alertas, riscos, dependências…"
                  />
                </div>
              </EditableCard>
            </div>
          </Section>

          {/* BLOCO 6 — Informações da Vaga */}
          <InformacoesVagaBlock vaga={vaga} onPatch={(patch) => setCfg(vaga.id, patch)} />

          {/* BLOCO 7 — SLA */}
          <SlaBlock vaga={vaga} onPatch={(patch) => setCfg(vaga.id, patch)} canWrite={canWrite} />

          {/* BLOCO 8 — Comparativo salarial */}
          <ComparativoSalarialBlock vaga={vaga} />
        </TabsContent>


        <TabsContent value="base" className="mt-4">
          <BaseMapeamento vaga={vaga} />
        </TabsContent>
      </Tabs>

      {/* Controle operacional */}
      <div className="card-elev p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-semibold">Controle operacional</h3>
            <SlaBadge status={sla} />
            {dias != null && (
              <span className="text-xs text-muted-foreground">{dias} dia(s) em aberto</span>
            )}
            {encerrada && vaga.statusVaga && (
              <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">
                {vaga.statusVaga}
                {vaga.dataFechamento ? ` · ${vaga.dataFechamento}` : ""}
              </span>
            )}
          </div>
          {canWrite && !encerrada && (
            <Button variant="outline" size="sm" onClick={() => setOpenEncerrar(true)}>
              <XCircle className="h-3.5 w-3.5 mr-1" /> Fechar vaga
            </Button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <DateField
            label="Data de abertura"
            value={vaga.dataAbertura ?? ""}
            disabled={!canWrite}
            onChange={(v) => setVagaDates(vaga.id, { dataAbertura: v || null })}
          />
          <DateField
            label="Data prevista shortlist"
            value={vaga.dataPrevistaShortlist ?? ""}
            disabled={!canWrite}
            onChange={(v) => setVagaDates(vaga.id, { dataPrevistaShortlist: v || null })}
          />
          <DateField
            label="Data envio shortlist"
            value={vaga.dataEnvioShortlist ?? ""}
            disabled={!canWrite}
            onChange={(v) => setVagaDates(vaga.id, { dataEnvioShortlist: v || null })}
          />
        </div>

        <ResponsaveisSecundariosPanel
          vaga={vaga}
          canManage={canManageAccess}
          onAdd={(uid) => addResponsavelSecundario(vaga.id, uid)}
          onRemove={(uid) => removeResponsavelSecundario(vaga.id, uid)}
        />

        {vaga.motivoFechamento && (
          <div className="text-xs text-muted-foreground">
            <strong>Motivo do encerramento:</strong> {vaga.motivoFechamento}
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-border flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          className="text-danger"
          onClick={() => {
            if (confirm(`Remover a vaga "${vaga.nome}"?`)) removeVaga(vaga.id);
          }}
        >
          Remover esta vaga
        </Button>
      </div>

      <EncerrarVagaDialog
        open={openEncerrar}
        onOpenChange={setOpenEncerrar}
        vagaId={vaga.id}
        vagaNome={vaga.nome}
      />

      {/* DIALOGS */}
      <CardEditDialog
        open={openHeader}
        onOpenChange={setOpenHeader}
        title="Editar reporte individual"
        onSave={() => {}}
      >
        <FieldRow
          label="Nome da vaga"
          value={vaga.nome}
          onChange={(v) => setMeta(vaga.id, { nome: v })}
        />
        <FieldRow label="Área" value={vaga.area} onChange={(v) => setMeta(vaga.id, { area: v })} />
        <FieldRow
          label="Senioridade"
          value={vaga.senioridade}
          onChange={(v) => setMeta(vaga.id, { senioridade: v })}
        />
        <FieldRow
          label="Solicitante"
          value={cfg.solicitante}
          onChange={(v) => setCfg(vaga.id, { solicitante: v })}
        />
        <div className="space-y-1">
          <div className="text-xs">Responsável RH</div>
          <ResponsavelSelect
            userId={vaga.responsavelUserId ?? null}
            fallbackName={cfg.responsavel}
            disabled={lockResponsavel}
            onChange={({ userId, nome }) =>
              setResponsavel(vaga.id, userId, nome || cfg.responsavel)
            }
          />
        </div>
        <FieldRow
          label="Modelo"
          value={cfg.modelo}
          onChange={(v) => setCfg(vaga.id, { modelo: v })}
        />
        <FieldRow
          label="Localidade"
          value={cfg.localidade}
          onChange={(v) => setCfg(vaga.id, { localidade: v })}
        />
        <FieldRow
          label="Gestor imediato"
          value={cfg.gestor ?? ""}
          onChange={(v) => setCfg(vaga.id, { gestor: v })}
        />
      </CardEditDialog>

      <CardEditDialog
        open={openKpis}
        onOpenChange={setOpenKpis}
        title="Editar indicadores"
        onSave={() => setOverrides(vaga.id, { kpis: kpiDraft })}
      >
        <p className="text-xs text-muted-foreground">
          Os valores aqui sobrescrevem os calculados a partir da planilha. Apague o campo e salve
          para voltar ao calculado.
        </p>
        <FieldRow
          label="Mapeados"
          value={kpiDraft.mapeados}
          onChange={(v) => setKpiDraft({ ...kpiDraft, mapeados: v })}
        />
        <FieldRow
          label="Em andamento"
          value={kpiDraft.andamento}
          onChange={(v) => setKpiDraft({ ...kpiDraft, andamento: v })}
        />
        <FieldRow
          label="Descartados"
          value={kpiDraft.descartados}
          onChange={(v) => setKpiDraft({ ...kpiDraft, descartados: v })}
        />
        <FieldRow
          label="Sem retorno"
          value={kpiDraft.semRetorno}
          onChange={(v) => setKpiDraft({ ...kpiDraft, semRetorno: v })}
        />
        <FieldRow
          label="Pretensão mediana"
          value={kpiDraft.pretensaoMediana}
          onChange={(v) => setKpiDraft({ ...kpiDraft, pretensaoMediana: v })}
        />
        <FieldRow
          label="Conversão p/ entrevista"
          value={kpiDraft.conversao}
          onChange={(v) => setKpiDraft({ ...kpiDraft, conversao: v })}
        />
      </CardEditDialog>

      <CardEditDialog
        open={openFunil}
        onOpenChange={setOpenFunil}
        title="Editar funil do processo"
        onSave={() => setOverrides(vaga.id, { funil: funilDraft })}
      >
        <RowsEditor rows={funilDraft} setRows={setFunilDraft} />
      </CardEditDialog>

      <CardEditDialog
        open={openMotivos}
        onOpenChange={setOpenMotivos}
        title="Editar principais motivos"
        onSave={() => setOverrides(vaga.id, { motivos: motivosDraft })}
      >
        <RowsEditor rows={motivosDraft} setRows={setMotivosDraft} />
      </CardEditDialog>

      <CardEditDialog open={openCenario} onOpenChange={setOpenCenario} title="Editar Cenário Atual">
        <textarea
          value={cfg.cenario}
          onChange={(e) => setCfg(vaga.id, { cenario: e.target.value })}
          className="w-full min-h-[180px] rounded-md border p-3 text-sm"
        />
      </CardEditDialog>

      <CardEditDialog
        open={openPontos}
        onOpenChange={setOpenPontos}
        title="Editar Pontos Críticos / Atenção"
      >
        <p className="text-xs text-muted-foreground">Um por linha.</p>
        <textarea
          value={cfg.pontosAtencao}
          onChange={(e) => setCfg(vaga.id, { pontosAtencao: e.target.value })}
          className="w-full min-h-[180px] rounded-md border p-3 text-sm"
        />
      </CardEditDialog>
    </div>
  );
}

function DateField({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <input
        type="date"
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-sm disabled:opacity-60"
      />
    </div>
  );
}

function Meta({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider opacity-60">{label}</div>
      <div className="font-medium">
        <EditableField value={value} onChange={onChange} className="!text-white" />
      </div>
    </div>
  );
}

function HealthCell({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  tone?: "default" | "success" | "danger" | "warn" | "info";
}) {
  const dot =
    tone === "success" ? "bg-emerald-400"
    : tone === "danger" ? "bg-red-400"
    : tone === "warn" ? "bg-amber-400"
    : tone === "info" ? "bg-sky-400"
    : "bg-white/40";
  return (
    <div className="rounded-lg bg-white/5 border border-white/10 px-3 py-2">
      <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-white/60">
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} /> {label}
      </div>
      <div className="mt-1 text-sm font-semibold text-white truncate">{value}</div>
    </div>
  );
}


function SelectChip({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="rounded-full bg-white/10 px-3 py-1 flex items-center gap-1">
      <span className="opacity-70">{label}:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent text-white outline-none cursor-pointer"
      >
        {options.map((o) => (
          <option key={o} value={o} className="text-foreground">
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

function Empty() {
  return (
    <div className="text-sm text-muted-foreground py-8 text-center">
      Sem dados ainda — importe a planilha ou clique no lápis para editar.
    </div>
  );
}

function ResponsaveisSecundariosPanel({
  vaga,
  canManage,
  onAdd,
  onRemove,
}: {
  vaga: Vaga;
  canManage: boolean;
  onAdd: (userId: string) => Promise<void> | void;
  onRemove: (userId: string) => Promise<void> | void;
}) {
  const [selected, setSelected] = useState<string>("");
  const profiles = useProfilesList();
  const secundarios = vaga.responsaveisSecundarios ?? [];
  const disponiveis = profiles.filter(
    (p) =>
      p.status === "ativo" &&
      p.user_id !== vaga.responsavelUserId &&
      !secundarios.includes(p.user_id),
  );

  const nomeDe = (uid: string) => {
    const p = profiles.find((x) => x.user_id === uid);
    return p ? p.nome || p.email : uid;
  };

  return (
    <div className="rounded-md border border-border/60 bg-muted/30 p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
          Responsáveis RH adicionais
        </div>
        {!canManage && (
          <span className="text-[10px] text-muted-foreground">
            Somente Admin ou Responsável principal podem alterar
          </span>
        )}
      </div>

      {secundarios.length === 0 ? (
        <div className="text-xs text-muted-foreground">
          Nenhum responsável adicional. A vaga é gerida somente pelo Responsável principal.
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {secundarios.map((uid) => (
            <span
              key={uid}
              className="inline-flex items-center gap-2 rounded-full bg-background border border-border px-2.5 py-1 text-xs"
            >
              <span>{nomeDe(uid)}</span>
              {canManage && (
                <button
                  type="button"
                  onClick={() => onRemove(uid)}
                  className="text-muted-foreground hover:text-danger"
                  title="Remover responsável"
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {canManage && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="h-8 rounded-md border border-input bg-background px-2 text-xs min-w-[220px]"
          >
            <option value="">Adicionar responsável…</option>
            {disponiveis.map((p) => (
              <option key={p.user_id} value={p.user_id}>
                {p.nome || p.email}{" "}
                {p.role === "recrutador"
                  ? "(Recrutador)"
                  : p.role === "admin"
                    ? "(Admin)"
                    : p.role === "editor"
                      ? "(Editor)"
                      : ""}
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            size="sm"
            disabled={!selected}
            onClick={async () => {
              if (!selected) return;
              await onAdd(selected);
              setSelected("");
            }}
          >
            Adicionar
          </Button>
        </div>
      )}
    </div>
  );
}

function useProfilesList() {
  const profiles = useProfiles((s) => s.profiles);
  const loaded = useProfiles((s) => s.loaded);
  const load = useProfiles((s) => s.load);
  if (!loaded) {
    void load();
  }
  return profiles;
}

// ============= Novos blocos =============
function brl(n?: number) {
  if (n == null || !Number.isFinite(n)) return "—";
  return n.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
}

function InformacoesVagaBlock({
  vaga,
  onPatch,
}: {
  vaga: Vaga;
  onPatch: (patch: Partial<Vaga["cfg"]>) => void;
}) {
  const cfg = vaga.cfg;
  return (
    <Section
      title="Informações da Vaga"
      subtitle="Salário, benefícios, gestor imediato, contrato e mais"
    >
      <div className="card-elev p-5 grid md:grid-cols-3 gap-3 text-sm">
        <InfoNum
          label="Salário da vaga"
          value={cfg.salario}
          onChange={(n) => onPatch({ salario: n })}
        />
        <InfoNum
          label="Faixa mínima"
          value={cfg.salarioMin}
          onChange={(n) => onPatch({ salarioMin: n })}
        />
        <InfoNum
          label="Faixa máxima"
          value={cfg.salarioMax}
          onChange={(n) => onPatch({ salarioMax: n })}
        />
        <InfoTxt
          label="Gestor imediato"
          value={cfg.gestor ?? ""}
          onChange={(v) => onPatch({ gestor: v })}
        />
        <InfoTxt
          label="Diretoria"
          value={cfg.diretoria ?? ""}
          onChange={(v) => onPatch({ diretoria: v })}
        />
        <InfoTxt
          label="Tipo de contrato"
          value={cfg.tipoContrato ?? ""}
          onChange={(v) => onPatch({ tipoContrato: v })}
          placeholder="CLT / PJ"
        />
        <InfoTxt label="Nível" value={cfg.nivel ?? ""} onChange={(v) => onPatch({ nivel: v })} />
        <InfoTxt
          label="Motivo da abertura"
          value={cfg.motivoAbertura ?? ""}
          onChange={(v) => onPatch({ motivoAbertura: v })}
        />
        <div className="space-y-1">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Tipo de abertura
          </div>
          <select
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
            value={cfg.tipoAbertura ?? ""}
            onChange={(e) =>
              onPatch({
                tipoAbertura: (e.target.value || "") as "" | "Substituição" | "Aumento de quadro",
              })
            }
          >
            <option value="">—</option>
            <option value="Substituição">Substituição</option>
            <option value="Aumento de quadro">Aumento de quadro</option>
          </select>
        </div>
        <label className="space-y-1 flex flex-col">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Confidencial
          </span>
          <span className="h-9 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={!!cfg.confidencial}
              onChange={(e) => onPatch({ confidencial: e.target.checked })}
            />
            Vaga confidencial
          </span>
        </label>
        <div className="md:col-span-3">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Benefícios
          </div>
          <textarea
            className="w-full min-h-[64px] rounded-md border p-2 text-sm mt-1"
            value={cfg.beneficios ?? ""}
            onChange={(e) => onPatch({ beneficios: e.target.value })}
          />
        </div>
        <div className="md:col-span-3">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Observações gerais
          </div>
          <textarea
            className="w-full min-h-[64px] rounded-md border p-2 text-sm mt-1"
            value={cfg.obsVaga ?? ""}
            onChange={(e) => onPatch({ obsVaga: e.target.value })}
          />
        </div>
      </div>
    </Section>
  );
}

function ComparativoSalarialBlock({ vaga }: { vaga: Vaga }) {
  const cfg = vaga.cfg;
  const comp = calcComparativoSalarial(
    { salario: cfg.salario, min: cfg.salarioMin, max: cfg.salarioMax },
    vaga.candidatos,
  );
  const tom = comp.aderencia >= 70 ? "success" : comp.aderencia >= 30 ? "warn" : "danger";
  return (
    <Section title="Comparativo Salarial" subtitle="Salário da vaga vs. pretensões dos candidatos">
      <div className={`card-elev p-5 border-l-4 border-l-${tom}`}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <Kpi label="Salário da vaga" value={brl(comp.salario)} />
          <Kpi label="Faixa mínima" value={brl(comp.min)} />
          <Kpi label="Faixa máxima" value={brl(comp.max)} />
          <Kpi
            label="Aderência"
            value={`${comp.aderencia}%`}
            tone={tom as "success" | "warn" | "danger"}
          />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <Kpi label="Pretensão mediana" value={brl(comp.mediana)} tone="info" />
          <Kpi label="Menor pretensão" value={brl(comp.minPret)} />
          <Kpi label="Maior pretensão" value={brl(comp.maxPret)} />
          <Kpi label="Candidatos com pretensão" value={String(comp.n)} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Kpi label="Dentro da faixa" value={String(comp.dentro)} tone="success" />
          <Kpi label="Acima da faixa" value={String(comp.acima)} tone="danger" />
          <Kpi label="Abaixo da faixa" value={String(comp.abaixo)} tone="warn" />
        </div>
        <div className="mt-4 text-sm font-medium">{comp.mensagem}</div>
      </div>
    </Section>
  );
}

function SlaBlock({
  vaga,
  onPatch,
  canWrite,
}: {
  vaga: Vaga;
  onPatch: (patch: Partial<Vaga["cfg"]>) => void;
  canWrite: boolean;
}) {
  const cfg = vaga.cfg;
  const st = slaCloseStatus(vaga);
  const rest = diasRestantes(cfg.dataPrevistaFechamento);
  const total = slaDiasTotal(cfg.dataAbertura, cfg.dataPrevistaFechamento);
  const aberto = diasAbertoDe(cfg.dataAbertura);
  const stLabel: Record<string, string> = {
    sem_prazo: "Sem prazo informado",
    dentro: "Dentro do prazo",
    proximo: "Próximo do vencimento",
    atraso: "Em atraso",
    encerrada: "Encerrada",
  };
  const stTone: Record<string, string> = {
    sem_prazo: "text-muted-foreground bg-muted",
    dentro: "text-success bg-success/10",
    proximo: "text-warn-foreground bg-warn/15",
    atraso: "text-danger bg-danger/10",
    encerrada: "text-muted-foreground bg-muted",
  };
  return (
    <Section title="SLA / Prazo de Fechamento" subtitle="Prazo esperado para fechar a vaga">
      <div className="card-elev p-5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Data de abertura
            </span>
            <input
              type="date"
              disabled={!canWrite}
              value={cfg.dataAbertura ?? ""}
              onChange={(e) => onPatch({ dataAbertura: e.target.value || null })}
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm disabled:opacity-60"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Data prevista de fechamento
            </span>
            <input
              type="date"
              disabled={!canWrite}
              value={cfg.dataPrevistaFechamento ?? ""}
              onChange={(e) => onPatch({ dataPrevistaFechamento: e.target.value || null })}
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm disabled:opacity-60"
            />
          </label>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Kpi label="SLA em dias" value={total != null ? `${total}d` : "—"} />
          <Kpi label="Dias em aberto" value={aberto != null ? `${aberto}d` : "—"} />
          <Kpi
            label="Dias restantes"
            value={rest != null ? `${rest}d` : "—"}
            tone={rest != null && rest < 0 ? "danger" : rest != null && rest <= 5 ? "warn" : "info"}
          />
          <div className="rounded-lg border border-border p-3">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Status do SLA
            </div>
            <span
              className={`mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${stTone[st]}`}
            >
              {stLabel[st]}
            </span>
          </div>
        </div>
      </div>
    </Section>
  );
}

function InfoNum({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: number;
  onChange: (n: number | undefined) => void;
}) {
  return (
    <label className="space-y-1">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <input
        inputMode="numeric"
        value={value ?? ""}
        onChange={(e) => {
          const n = Number(e.target.value.replace(/\D/g, ""));
          onChange(Number.isFinite(n) && n > 0 ? n : undefined);
        }}
        className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
      />
    </label>
  );
}
function InfoTxt({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="space-y-1">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <input
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
      />
    </label>
  );
}
