import { EditableField, Section, StatusBadge } from "./primitives";

const ACOES = [
  { vaga: "GG Financeiro", acao: "Realinhar faixa salarial com Diretoria — 64% dos candidatos têm pretensão acima do teto", resp: "RH + Diretoria Financeira", prazo: "Imediato", status: "Pendente", prio: "Crítica" },
  { vaga: "GG Financeiro", acao: "Reabrir hunting com foco em perfil técnico aderente — 19 reprovados por fit técnico", resp: "Hunter Sênior", prazo: "7 dias", status: "Agendar com RH", prio: "Crítica" },
  { vaga: "GG Financeiro", acao: "Conduzir 5 entrevistas pendentes (agendar com RH)", resp: "Analista RH", prazo: "5 dias", status: "Agendar com RH", prio: "Alta" },
  { vaga: "GG Financeiro", acao: "Avançar candidato em Pendente feedback do Gestor", resp: "Gestor da área", prazo: "3 dias", status: "Pendente feedback Gestor", prio: "Alta" },
  { vaga: "GG de Abastecimento", acao: "Realizar 5 entrevistas agendadas com RH", resp: "Analista RH", prazo: "7 dias", status: "Agendar com RH", prio: "Alta" },
  { vaga: "GG de Abastecimento", acao: "Conduzir entrevista do candidato em Entrevista RH e encaminhar ao gestor", resp: "Analista RH", prazo: "3 dias", status: "Entrevista RH", prio: "Alta" },
  { vaga: "GG de Abastecimento", acao: "Validar pretensão dos candidatos (R$ 20k e R$ 29k informados)", resp: "RH", prazo: "5 dias", status: "Verificar pretensão", prio: "Média" },
  { vaga: "Analista de R&S Sênior", acao: "Concluir 5 entrevistas RH em andamento", resp: "Coordenação RH", prazo: "5 dias", status: "Entrevista RH", prio: "Alta" },
  { vaga: "Analista de R&S Sênior", acao: "Reavaliar modelo presencial 4x — principal motivo de declínio qualificado", resp: "RH + Gestor", prazo: "10 dias", status: "Pendente", prio: "Média" },
  { vaga: "Analista de R&S Sênior", acao: "Avaliar abertura da faixa para reter perfis com pretensão entre R$ 11k–R$ 15k", resp: "RH + Compensação", prazo: "10 dias", status: "Pendente", prio: "Média" },
];

const RISCOS = [
  { titulo: "Pretensão acima do teto — recorrente nas 3 vagas", desc: "Principal motivo de descarte em GG Financeiro e Analista R&S. Necessário revisar pacotes." },
  { titulo: "GG Financeiro travada", desc: "251 candidatos mapeados, 0 em entrevista com gestor. Risco alto de descontinuidade da posição." },
  { titulo: "Modalidade de trabalho", desc: "Modelo presencial impacta atratividade — 6 declínios em R&S Sênior e Abastecimento." },
  { titulo: "Volume alto de 'Sem retorno'", desc: "162 candidatos sem retorno em GG Financeiro indicam necessidade de revisar abordagem e canal." },
];

export function PlanoAcao() {
  return (
    <div className="space-y-8">
      <header className="card-elev navy-grad p-8">
        <div className="text-xs uppercase tracking-[0.25em] opacity-70">Decisão executiva</div>
        <h1 className="mt-2 text-4xl font-semibold">Plano de Ação e Pontos de Atenção</h1>
        <p className="mt-3 opacity-80 max-w-3xl">Consolidação dos riscos, dependências e ações recomendadas para destravar o fechamento das três vagas estratégicas.</p>
      </header>

      <Section title="Pontos de atenção para a liderança">
        <div className="grid md:grid-cols-2 gap-4">
          {RISCOS.map((r, i) => (
            <div key={i} className="card-elev p-5 border-l-4 border-l-danger">
              <h3 className="font-semibold">{r.titulo}</h3>
              <p className="mt-2 text-sm text-muted-foreground"><EditableField multiline value={r.desc} /></p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Plano de ação consolidado" subtitle="Editável — clique nas células para alterar">
        <div className="card-elev overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">Vaga</th>
                <th className="px-4 py-3 text-left">Ação</th>
                <th className="px-4 py-3 text-left">Responsável</th>
                <th className="px-4 py-3 text-left">Prazo</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Prioridade</th>
              </tr>
            </thead>
            <tbody>
              {ACOES.map((a, i) => (
                <tr key={i} className="border-t align-top">
                  <td className="px-4 py-3 font-medium whitespace-nowrap">{a.vaga}</td>
                  <td className="px-4 py-3 min-w-[320px]"><EditableField value={a.acao} /></td>
                  <td className="px-4 py-3 w-44"><EditableField value={a.resp} /></td>
                  <td className="px-4 py-3 w-28"><EditableField value={a.prazo} /></td>
                  <td className="px-4 py-3 w-48"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-3 w-28">
                    <span className={`text-xs font-semibold ${a.prio==="Crítica"?"text-danger":a.prio==="Alta"?"text-[oklch(0.55_0.18_50)]":"text-info"}`}>{a.prio}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Recomendações estratégicas" subtitle="Para deixar o reporte mais estratégico">
        <div className="card-elev p-6 space-y-3 text-sm text-foreground/85">
          <EditableField multiline value={`• Revisar a faixa salarial de GG Financeiro com a Diretoria — 51 candidatos foram descartados ou perdidos por pretensão acima do teto.
• Reforçar pipeline ativo (hunting direcionado) para vagas C-Level, reduzindo dependência de candidatos em "Sem retorno".
• Reavaliar política de presencialidade para vagas de RH, considerando o impacto direto na atratividade.
• Estabelecer SLA com gestores para feedback de entrevista (hoje há ao menos 1 candidato pendente em GG Financeiro).
• Implementar acompanhamento semanal das vagas críticas com indicadores de evolução de funil.`} />
        </div>
      </Section>
    </div>
  );
}
