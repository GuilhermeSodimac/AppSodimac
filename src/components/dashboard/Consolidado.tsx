import { VAGAS, contarPorStatus, ativos, descartados } from "@/lib/vagas-data";
import { Kpi, Section, StatusBadge, BarChart, EditableField } from "./primitives";

const META = {
  fin: { criticidade: "Crítica", risco: "Crítico", impacto: "Alto", solicitante: "Diretoria Financeira", proximo: "Acelerar pipeline qualificado" },
  rs:  { criticidade: "Alta",    risco: "Moderado", impacto: "Médio", solicitante: "Gerência de RH",       proximo: "Avançar candidatos em Entrevista RH" },
  ab:  { criticidade: "Alta",    risco: "Alto",     impacto: "Alto",  solicitante: "Diretoria de Operações", proximo: "Conduzir entrevistas dos finalistas" },
} as const;

export function Consolidado() {
  const vagas = [VAGAS.fin, VAGAS.rs, VAGAS.ab];
  const totalCand = vagas.reduce((s, v) => s + v.candidatos.length, 0);
  const totalAtivos = vagas.reduce((s, v) => s + ativos(v.candidatos), 0);
  const totalDesc = vagas.reduce((s, v) => s + descartados(v.candidatos), 0);
  const totalSemRet = vagas.reduce((s, v) => s + v.candidatos.filter(c => c.status === "Sem retorno").length, 0);

  return (
    <div className="space-y-8">
      <header className="card-elev navy-grad p-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="text-xs uppercase tracking-[0.25em] opacity-70">People Analytics • Talent Acquisition</div>
            <h1 className="mt-2 text-4xl md:text-5xl font-semibold leading-tight">Reporte Executivo de Vagas Estratégicas</h1>
            <p className="mt-3 text-base opacity-80">GG Financeiro &nbsp;•&nbsp; Analista de R&S Sênior &nbsp;•&nbsp; GG de Abastecimento</p>
          </div>
          <div className="text-sm grid grid-cols-2 gap-x-8 gap-y-1">
            <div className="opacity-60 text-[10px] uppercase tracking-wider">Atualização</div>
            <div className="opacity-60 text-[10px] uppercase tracking-wider">Responsável</div>
            <div><EditableField value="30 / Jun / 2026" className="text-white" /></div>
            <div><EditableField value="Equipe de R&S" className="text-white" /></div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <Kpi label="Vagas analisadas" value={3} tone="navy" />
        <Kpi label="Vagas críticas" value={1} tone="danger" hint="GG Financeiro" />
        <Kpi label="Candidatos mapeados" value={totalCand} tone="info" />
        <Kpi label="Em andamento" value={totalAtivos} tone="success" />
        <Kpi label="Descartados" value={totalDesc} tone="warn" />
        <Kpi label="Sem retorno" value={totalSemRet} hint={`${((totalSemRet/totalCand)*100).toFixed(0)}% do volume`} />
      </div>

      <Section title="Quadro comparativo das vagas" subtitle="Visão executiva consolidada">
        <div className="card-elev overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">Vaga</th>
                <th className="px-4 py-3 text-left">Solicitante</th>
                <th className="px-4 py-3 text-right">Mapeados</th>
                <th className="px-4 py-3 text-right">Em andamento</th>
                <th className="px-4 py-3 text-right">Sem retorno</th>
                <th className="px-4 py-3 text-left">Etapa avançada</th>
                <th className="px-4 py-3 text-left">Criticidade</th>
                <th className="px-4 py-3 text-left">Risco</th>
                <th className="px-4 py-3 text-left">Próximo passo</th>
              </tr>
            </thead>
            <tbody>
              {vagas.map((v) => {
                const m = META[v.key];
                const st = contarPorStatus(v.candidatos);
                const etapa = ["Entrevista Gestor","Entrevista RH","Pendente feedback Gestor","Agendar com RH","Verificar pretensão"]
                  .find(e => st.some(s => s.status === e)) ?? "Mapeamento";
                return (
                  <tr key={v.key} className="border-t">
                    <td className="px-4 py-3 font-medium">{v.nome}</td>
                    <td className="px-4 py-3 text-muted-foreground">{m.solicitante}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{v.candidatos.length}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-success font-semibold">{ativos(v.candidatos)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{v.candidatos.filter(c=>c.status==="Sem retorno").length}</td>
                    <td className="px-4 py-3"><StatusBadge status={etapa} /></td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold ${m.criticidade==="Crítica"?"text-danger":"text-warn-foreground"}`}>{m.criticidade}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold ${m.risco==="Crítico"?"text-danger":m.risco==="Alto"?"text-[oklch(0.55_0.18_50)]":"text-info"}`}>{m.risco}</span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{m.proximo}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="grid lg:grid-cols-3 gap-6">
        {vagas.map((v) => {
          const st = contarPorStatus(v.candidatos).slice(0, 6);
          return (
            <div key={v.key} className="card-elev p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{v.nome}</h3>
                <span className="text-xs text-muted-foreground">{v.candidatos.length} cand.</span>
              </div>
              <p className="text-xs text-muted-foreground mb-4">{v.area}</p>
              <BarChart data={st.map(s => ({ label: s.status, value: s.total }))} />
            </div>
          );
        })}
      </div>

      <Section title="Principais pontos de atenção para a liderança">
        <div className="grid md:grid-cols-3 gap-4">
          <Pillar tone="danger" titulo="GG Financeiro" texto="Volume altíssimo de mapeamento (251 candidatos) com conversão mínima para entrevista. 64% sem retorno e forte gargalo em pretensão acima do teto e perfil técnico. Posição crítica para a continuidade da operação financeira." />
          <Pillar tone="warn" titulo="GG de Abastecimento" texto="Pipeline pequeno (17 candidatos), mas concentrado em etapas avançadas: 5 a agendar com RH e 1 em entrevista. Necessário acelerar entrevistas e validar pretensões para destravar fechamento." />
          <Pillar tone="info" titulo="Analista de R&S Sênior" texto="60 candidatos mapeados com 9 ativos no funil (5 em entrevista RH, 4 a agendar). Principais riscos: modalidade 4x presencial e pretensão acima do teto. Recomenda-se reforçar argumentação de benefícios." />
        </div>
      </Section>
    </div>
  );
}

function Pillar({ tone, titulo, texto }: { tone: "danger"|"warn"|"info"; titulo: string; texto: string }) {
  const border = { danger: "border-l-danger", warn: "border-l-warn", info: "border-l-info" }[tone];
  return (
    <div className={`card-elev p-5 border-l-4 ${border}`}>
      <h4 className="font-semibold">{titulo}</h4>
      <div className="mt-2 text-sm text-foreground/80"><EditableField multiline value={texto} /></div>
    </div>
  );
}
