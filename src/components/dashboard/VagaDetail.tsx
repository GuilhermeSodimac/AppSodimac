import {
  FUNIL_ORDEM, contarPorStatus, contarPorMotivo,
  estatPretensao, ativos, descartados, formatBRL,
} from "@/lib/vagas-data";
import { useVagasStore, type Vaga, type Criticidade, type Risco } from "@/lib/vagas-store";
import { Kpi, Funnel, BarChart, EditableField, Section } from "./primitives";
import { Button } from "@/components/ui/button";

export function VagaDetail({ vaga }: { vaga: Vaga }) {
  const setCfg = useVagasStore((s) => s.setCfg);
  const setMeta = useVagasStore((s) => s.setVagaMeta);
  const removeVaga = useVagasStore((s) => s.removeVaga);

  const total = vaga.candidatos.length;
  const stByStatus = contarPorStatus(vaga.candidatos);
  const motivos = contarPorMotivo(vaga.candidatos).slice(0, 6);
  const pret = estatPretensao(vaga.candidatos);
  const at = ativos(vaga.candidatos);
  const desc = descartados(vaga.candidatos);
  const cfg = vaga.cfg;

  const funilData = FUNIL_ORDEM
    .map((label): { label: string; value: number } | null => {
      if (label === "Mapeados") return { label: "Mapeados", value: total };
      const f = stByStatus.find((s) => s.status === label);
      return f ? { label: label as string, value: f.total } : null;
    })
    .filter((x): x is { label: string; value: number } => x !== null && x.value > 0);

  const riscoTone = cfg.risco === "Crítico" ? "danger" : cfg.risco === "Alto" ? "warn" : cfg.risco === "Moderado" ? "info" : "success";

  return (
    <div className="space-y-8">
      <div className="card-elev navy-grad p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="text-xs uppercase tracking-[0.2em] opacity-70">Reporte individual</div>
            <EditableField value={vaga.nome} onChange={(v) => setMeta(vaga.id, { nome: v })} className="text-3xl md:text-4xl font-semibold !bg-transparent !text-white" />
            <div className="mt-2 flex flex-wrap gap-2 text-xs items-center">
              <span className="rounded-full bg-white/10 px-3 py-1">
                <EditableField value={vaga.area} onChange={(v) => setMeta(vaga.id, { area: v })} className="!text-white" />
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1">
                <EditableField value={vaga.senioridade} onChange={(v) => setMeta(vaga.id, { senioridade: v })} className="!text-white" />
              </span>
              <SelectChip label="Criticidade" value={cfg.criticidade} options={["Crítica","Alta","Média","Baixa"]} onChange={(v) => setCfg(vaga.id, { criticidade: v as Criticidade })} />
              <SelectChip label="Risco" value={cfg.risco} options={["Crítico","Alto","Moderado","Baixo"]} onChange={(v) => setCfg(vaga.id, { risco: v as Risco })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <Meta label="Solicitante" value={cfg.solicitante} onChange={(v) => setCfg(vaga.id, { solicitante: v })} />
            <Meta label="Responsável RH" value={cfg.responsavel} onChange={(v) => setCfg(vaga.id, { responsavel: v })} />
            <Meta label="Modelo" value={cfg.modelo} onChange={(v) => setCfg(vaga.id, { modelo: v })} />
            <Meta label="Localidade" value={cfg.localidade} onChange={(v) => setCfg(vaga.id, { localidade: v })} />
            <Meta label="Prazo" value={cfg.prazo} onChange={(v) => setCfg(vaga.id, { prazo: v })} />
            <Meta label="Próximo passo" value={cfg.proximoPasso} onChange={(v) => setCfg(vaga.id, { proximoPasso: v })} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Kpi label="Mapeados" value={total} tone="navy" />
        <Kpi label="Em andamento" value={at} tone="success" hint="Agendar + Entrevistas + Pendente" />
        <Kpi label="Descartados" value={desc} tone="danger" hint="Sem interesse, reprovado, fora do perfil" />
        <Kpi label="Sem retorno" value={stByStatus.find(s => s.status === "Sem retorno")?.total ?? 0} tone="warn" />
        <Kpi label="Pretensão mediana" value={pret ? formatBRL(pret.mediana) : "—"} tone="info" hint={pret ? `${pret.n} infos` : "Sem dados"} />
        <Kpi label="Conversão p/ entrevista" value={total ? `${((at / total) * 100).toFixed(1)}%` : "—"} tone={riscoTone} />
      </div>

      <Section title="Cenário atual" subtitle="Editável — clique no texto para alterar">
        <div className="card-elev p-6">
          <EditableField multiline value={cfg.cenario} onChange={(v) => setCfg(vaga.id, { cenario: v })} />
        </div>
      </Section>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card-elev p-6">
          <h3 className="text-base font-semibold">Funil do processo</h3>
          <p className="text-xs text-muted-foreground mb-4">Distribuição real dos candidatos por etapa</p>
          {funilData.length ? <Funnel data={funilData} /> : <Empty />}
        </div>
        <div className="card-elev p-6">
          <h3 className="text-base font-semibold">Principais motivos</h3>
          <p className="text-xs text-muted-foreground mb-4">Motivos de descarte / não avanço</p>
          {motivos.length ? <BarChart data={motivos.map(m => ({ label: m.motivo, value: m.total }))} colorVar="--color-accent" /> : <Empty />}
        </div>
      </div>

      <Section title="Pontos de atenção">
        <div className="card-elev p-5 border-l-4 border-l-warn">
          <EditableField multiline value={cfg.pontosAtencao} onChange={(v) => setCfg(vaga.id, { pontosAtencao: v })} />
        </div>
      </Section>

      {pret && (
        <Section title="Pretensão salarial dos candidatos" subtitle={`${pret.n} candidatos informaram pretensão`}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Kpi label="Mínima" value={formatBRL(pret.min)} />
            <Kpi label="Mediana" value={formatBRL(pret.mediana)} tone="info" />
            <Kpi label="Média" value={formatBRL(pret.media)} tone="navy" />
            <Kpi label="Máxima" value={formatBRL(pret.max)} />
          </div>
        </Section>
      )}

      <div className="pt-4 border-t border-border flex justify-end">
        <Button variant="ghost" size="sm" className="text-danger" onClick={() => { if (confirm(`Remover a vaga "${vaga.nome}"?`)) removeVaga(vaga.id); }}>
          Remover esta vaga
        </Button>
      </div>
    </div>
  );
}

function Meta({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider opacity-60">{label}</div>
      <div className="font-medium">
        <EditableField value={value} onChange={onChange} className="!text-white" />
      </div>
    </div>
  );
}

function SelectChip({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <label className="rounded-full bg-white/10 px-3 py-1 flex items-center gap-1">
      <span className="opacity-70">{label}:</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="bg-transparent text-white outline-none cursor-pointer">
        {options.map((o) => <option key={o} value={o} className="text-foreground">{o}</option>)}
      </select>
    </label>
  );
}

function Empty() {
  return <div className="text-sm text-muted-foreground py-8 text-center">Sem dados ainda — importe a planilha para popular.</div>;
}
