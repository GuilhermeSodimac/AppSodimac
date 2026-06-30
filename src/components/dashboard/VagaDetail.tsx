import {
  type VagaInfo, FUNIL_ORDEM, contarPorStatus, contarPorMotivo,
  estatPretensao, ativos, descartados, formatBRL,
} from "@/lib/vagas-data";
import { Kpi, Funnel, BarChart, EditableField, Section, StatusBadge } from "./primitives";

type ResumoConfig = {
  cenario: string;
  impacto: string;
  risco: "Crítico" | "Alto" | "Moderado" | "Baixo";
  criticidade: "Crítica" | "Alta" | "Média" | "Baixa";
  comprador: string;
  responsavel: string;
  modelo: string;
  localidade: string;
  prazo: string;
  proximoPasso: string;
  resumo: string;
  pontosAtencao: string[];
  proximosPassos: { acao: string; resp: string; prazo: string; status: string }[];
};

export function VagaDetail({ vaga, cfg }: { vaga: VagaInfo; cfg: ResumoConfig }) {
  const total = vaga.candidatos.length;
  const stByStatus = contarPorStatus(vaga.candidatos);
  const motivos = contarPorMotivo(vaga.candidatos).slice(0, 6);
  const pret = estatPretensao(vaga.candidatos);
  const at = ativos(vaga.candidatos);
  const desc = descartados(vaga.candidatos);

  // Funil ordenado
  const funilData: { label: string; value: number }[] = FUNIL_ORDEM
    .map((label): { label: string; value: number } | null => {
      if (label === "Mapeados") return { label: "Mapeados", value: total };
      const f = stByStatus.find((s) => s.status === label);
      return f ? { label: label as string, value: f.total } : null;
    })
    .filter((x): x is { label: string; value: number } => x !== null && x.value > 0);

  const riscoTone = cfg.risco === "Crítico" ? "danger" : cfg.risco === "Alto" ? "warn" : cfg.risco === "Moderado" ? "info" : "success";

  return (
    <div className="space-y-8">
      {/* Cabeçalho */}
      <div className="card-elev navy-grad p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] opacity-70">Reporte individual</div>
            <h1 className="mt-1 text-3xl md:text-4xl font-semibold">{vaga.nome}</h1>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-white/10 px-3 py-1">{vaga.area}</span>
              <span className="rounded-full bg-white/10 px-3 py-1">{vaga.senioridade}</span>
              <span className="rounded-full bg-white/10 px-3 py-1">Criticidade: {cfg.criticidade}</span>
              <span className="rounded-full bg-white/10 px-3 py-1">Risco: {cfg.risco}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <Meta label="Solicitante" value={cfg.comprador} />
            <Meta label="Responsável RH" value={cfg.responsavel} />
            <Meta label="Modelo" value={cfg.modelo} />
            <Meta label="Localidade" value={cfg.localidade} />
            <Meta label="Prazo" value={cfg.prazo} />
            <Meta label="Próximo passo" value={cfg.proximoPasso} />
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Kpi label="Mapeados" value={total} tone="navy" />
        <Kpi label="Em andamento" value={at} tone="success" hint="Agendar + Entrevistas + Pendente" />
        <Kpi label="Descartados" value={desc} tone="danger" hint="Sem interesse, reprovado, fora do perfil" />
        <Kpi label="Sem retorno" value={stByStatus.find(s=>s.status==="Sem retorno")?.total ?? 0} tone="warn" />
        <Kpi label="Pretensão mediana" value={pret ? formatBRL(pret.mediana) : "—"} tone="info" hint={pret ? `${pret.n} infos` : "Sem dados"} />
        <Kpi label="Conversão p/ entrevista" value={`${((at / total) * 100).toFixed(1)}%`} tone={riscoTone} />
      </div>

      {/* Resumo executivo */}
      <Section title="Resumo executivo" subtitle="Editável — clique no texto para alterar">
        <div className="card-elev p-6">
          <EditableField multiline value={cfg.resumo} />
        </div>
      </Section>

      {/* Funil + Motivos */}
      <div className="grid lg:grid-cols-5 gap-6">
        <div className="card-elev p-6 lg:col-span-3">
          <h3 className="text-base font-semibold">Funil do processo</h3>
          <p className="text-xs text-muted-foreground mb-4">Distribuição real dos candidatos por etapa</p>
          <Funnel data={funilData} />
        </div>
        <div className="card-elev p-6 lg:col-span-2">
          <h3 className="text-base font-semibold">Principais motivos</h3>
          <p className="text-xs text-muted-foreground mb-4">Motivos de descarte / não avanço</p>
          <BarChart data={motivos.map(m => ({ label: m.motivo, value: m.total }))} colorVar="--color-accent" />
        </div>
      </div>

      {/* Impacto & Cenário */}
      <Section title="Impacto e Cenário">
        <div className="grid md:grid-cols-2 gap-4">
          <InfoBlock title="Cenário atual" tone="info" text={cfg.cenario} />
          <InfoBlock title="Impacto para o negócio" tone="navy" text={cfg.impacto} />
          <InfoBlock title="Risco" tone={riscoTone} text={`${cfg.risco} — ${cfg.pontosAtencao[0] ?? "Não informado"}`} />
          <InfoBlock title="Pontos de atenção" tone="warn" text={cfg.pontosAtencao.join("\n• ")} />
        </div>
      </Section>

      {/* Pretensão */}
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

      {/* Próximos passos */}
      <Section title="Próximos passos" subtitle="Tabela editável">
        <div className="card-elev overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">Ação recomendada</th>
                <th className="px-4 py-3 text-left">Responsável</th>
                <th className="px-4 py-3 text-left">Prazo</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {cfg.proximosPassos.map((p, i) => (
                <tr key={i} className="border-t">
                  <td className="px-4 py-2"><EditableField value={p.acao} /></td>
                  <td className="px-4 py-2 w-44"><EditableField value={p.resp} /></td>
                  <td className="px-4 py-2 w-32"><EditableField value={p.prazo} /></td>
                  <td className="px-4 py-2 w-40"><StatusBadge status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* Detalhe por status */}
      <Section title="Distribuição por status" subtitle="Dados brutos extraídos da planilha">
        <div className="card-elev p-6">
          <BarChart data={stByStatus.map(s => ({ label: s.status, value: s.total }))} />
        </div>
      </Section>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider opacity-60">{label}</div>
      <div className="font-medium">
        <EditableField value={value} className="text-white" />
      </div>
    </div>
  );
}

function InfoBlock({ title, tone, text }: { title: string; tone: "info"|"warn"|"navy"|"success"|"danger"; text: string }) {
  const border = {
    info: "border-l-info",
    warn: "border-l-warn",
    navy: "border-l-primary",
    success: "border-l-success",
    danger: "border-l-danger",
  }[tone];
  return (
    <div className={`card-elev p-5 border-l-4 ${border}`}>
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{title}</div>
      <div className="mt-1"><EditableField multiline value={text} /></div>
    </div>
  );
}
