import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { VAGAS } from "@/lib/vagas-data";
import { Consolidado } from "@/components/dashboard/Consolidado";
import { VagaDetail } from "@/components/dashboard/VagaDetail";
import { PlanoAcao } from "@/components/dashboard/PlanoAcao";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Reporte Executivo de Vagas Estratégicas" },
      { name: "description", content: "Dashboard executivo de Talent Acquisition: GG Financeiro, Analista de R&S Sênior e GG de Abastecimento." },
      { property: "og:title", content: "Reporte Executivo de Vagas Estratégicas" },
      { property: "og:description", content: "Dashboard executivo de People Analytics e reporte de vagas estratégicas." },
    ],
  }),
  component: Page,
});

const TABS = [
  { id: "consolidado", label: "Visão Executiva" },
  { id: "fin", label: "GG Financeiro" },
  { id: "rs", label: "Analista R&S Sênior" },
  { id: "ab", label: "GG de Abastecimento" },
  { id: "plano", label: "Plano de Ação" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const CFG_FIN = {
  cenario: "251 candidatos mapeados, dos quais 162 não retornaram e 51 estão fora de faixa salarial. Apenas 7 candidatos ativos no funil (1 entrevistado pelo gestor, 1 pendente de feedback, 5 a agendar com RH).",
  impacto: "Vaga estratégica de alta liderança — impacto direto na governança financeira da operação. Permanência em aberto compromete decisões de planejamento, fechamento e relacionamento com auditoria.",
  risco: "Crítico" as const,
  criticidade: "Crítica" as const,
  comprador: "Diretoria Financeira",
  responsavel: "Hunter Sênior + Coordenação de R&S",
  modelo: "Não informado",
  localidade: "Não informado",
  prazo: "Não informado",
  proximoPasso: "Realinhar faixa salarial e acelerar entrevistas pendentes",
  resumo: `Vaga em status crítico, com cenário de baixa conversão apesar do alto volume de mapeamento (251 candidatos). O principal ponto de atenção está relacionado à pretensão salarial acima do teto praticado (51 ocorrências) e ao perfil técnico não aderente (19 reprovações). O impacto para o negócio é alto, dado tratar-se de posição de liderança financeira. Próximo passo recomendado: revisar pacote de remuneração com a Diretoria e acelerar entrevistas dos 5 candidatos em "Agendar com RH" e do candidato em "Pendente feedback do Gestor".`,
  pontosAtencao: [
    "Pretensão salarial acima do teto — recorrência massiva",
    "162 candidatos sem retorno (64% do mapeamento)",
    "Apenas 1 candidato chegou em Entrevista com Gestor",
    "Decisão pendente do gestor há ciclos",
  ],
  proximosPassos: [
    { acao: "Realinhar faixa salarial com Diretoria Financeira", resp: "RH + Diretoria", prazo: "Imediato", status: "Pendente" },
    { acao: "Conduzir entrevistas dos 5 candidatos a agendar", resp: "Analista RH", prazo: "5 dias", status: "Agendar com RH" },
    { acao: "Obter feedback do gestor para candidato pendente", resp: "Gestor da área", prazo: "3 dias", status: "Pendente feedback Gestor" },
    { acao: "Reforçar hunting direcionado a perfis técnicos aderentes", resp: "Hunter Sênior", prazo: "7 dias", status: "Agendar com RH" },
  ],
};

const CFG_RS = {
  cenario: "60 candidatos mapeados, 9 ativos no funil (5 em Entrevista RH e 4 a agendar). Concentração de descartes por pretensão acima do teto e por modalidade 4x presencial.",
  impacto: "Vaga relevante para escalar a operação de R&S e absorver demanda de hunting. Permanência em aberto sobrecarrega o time atual e atrasa fechamentos das demais vagas.",
  risco: "Moderado" as const,
  criticidade: "Alta" as const,
  comprador: "Gerência de RH",
  responsavel: "Coordenação de R&S",
  modelo: "Presencial 4x (impacto identificado)",
  localidade: "Não informado",
  prazo: "Não informado",
  proximoPasso: "Concluir entrevistas RH em andamento",
  resumo: `Vaga em andamento, com pipeline equilibrado e candidatos qualificados em etapa avançada. O principal ponto de atenção está relacionado à modalidade 4x presencial, que motivou ao menos 8 declínios qualificados, e à pretensão salarial acima do teto (10 ocorrências entre R$ 11k e R$ 15k). O impacto para o negócio é médio. Próximo passo recomendado: avançar com as 5 entrevistas em curso e reavaliar a tese de presencialidade junto ao gestor para reter candidatos qualificados.`,
  pontosAtencao: [
    "Modalidade presencial 4x reduz atratividade",
    "10 candidatos com pretensão acima do teto",
    "16 reprovações pelo RH — revisar critérios de triagem",
    "7 candidatos sem retorno",
  ],
  proximosPassos: [
    { acao: "Concluir 5 entrevistas RH em andamento", resp: "Coordenação RH", prazo: "5 dias", status: "Entrevista RH" },
    { acao: "Agendar entrevistas dos 4 candidatos pendentes", resp: "Analista RH", prazo: "3 dias", status: "Agendar com RH" },
    { acao: "Reavaliar política de presencialidade com gestor", resp: "RH + Gestor", prazo: "10 dias", status: "Pendente" },
    { acao: "Avaliar abertura da faixa salarial", resp: "RH + Compensação", prazo: "10 dias", status: "Pendente" },
  ],
};

const CFG_AB = {
  cenario: "17 candidatos mapeados, com 6 ativos no funil (5 a agendar com RH e 1 em Entrevista RH). Pipeline enxuto, porém qualificado e em etapa avançada.",
  impacto: "Posição de liderança em Abastecimento — impacto direto na continuidade da cadeia de suprimentos. Atraso compromete planejamento de compras e nível de serviço.",
  risco: "Alto" as const,
  criticidade: "Alta" as const,
  comprador: "Diretoria de Operações",
  responsavel: "Hunter + Coordenação RH",
  modelo: "Não informado",
  localidade: "Não informado",
  prazo: "Não informado",
  proximoPasso: "Conduzir entrevistas dos 5 candidatos finalistas",
  resumo: `Vaga em estágio avançado, com pipeline pequeno mas qualificado. O principal ponto de atenção está na necessidade de acelerar entrevistas — 5 candidatos aguardam agendamento com RH, com pretensões entre R$ 20k e R$ 29k informadas. O impacto para o negócio é alto, dado o papel da posição na continuidade da operação. Próximo passo recomendado: priorizar agendamento e condução das entrevistas nos próximos 7 dias para destravar fechamento.`,
  pontosAtencao: [
    "Pipeline pequeno — risco de perder candidatos qualificados",
    "Pretensões precisam ser validadas vs. teto da posição",
    "1 candidato 'Não recomendado' — atenção em referências",
    "5 candidatos sem retorno",
  ],
  proximosPassos: [
    { acao: "Conduzir 5 entrevistas a agendar com RH", resp: "Analista RH", prazo: "7 dias", status: "Agendar com RH" },
    { acao: "Finalizar entrevista RH e encaminhar ao gestor", resp: "Analista RH", prazo: "3 dias", status: "Entrevista RH" },
    { acao: "Validar pretensão vs. teto da posição", resp: "RH + Diretoria", prazo: "5 dias", status: "Verificar pretensão" },
    { acao: "Reforçar pipeline complementar como contingência", resp: "Hunter", prazo: "10 dias", status: "Pendente" },
  ],
};

function Page() {
  const [tab, setTab] = useState<TabId>("consolidado");
  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg navy-grad" />
              <div>
                <div className="text-sm font-semibold leading-tight">Talent Analytics</div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Reporte executivo</div>
              </div>
            </div>
            <div className="hidden md:flex gap-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`rounded-md px-3 py-1.5 text-sm transition ${tab===t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex md:hidden gap-1 overflow-x-auto pb-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`shrink-0 rounded-md px-3 py-1.5 text-sm transition ${tab===t.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 md:px-8 py-8 md:py-10">
        {tab === "consolidado" && <Consolidado />}
        {tab === "fin" && <VagaDetail vaga={VAGAS.fin} cfg={CFG_FIN} />}
        {tab === "rs" && <VagaDetail vaga={VAGAS.rs} cfg={CFG_RS} />}
        {tab === "ab" && <VagaDetail vaga={VAGAS.ab} cfg={CFG_AB} />}
        {tab === "plano" && <PlanoAcao />}

        <footer className="mt-16 border-t border-border pt-6 text-xs text-muted-foreground">
          Dados extraídos da planilha de mapeamento fornecida. Campos sem informação na fonte estão marcados como "Não informado" e são editáveis no painel.
        </footer>
      </main>
    </div>
  );
}
