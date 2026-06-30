import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Candidato } from "./vagas-data";
import { VAGAS } from "./vagas-data";

export type Criticidade = "Crítica" | "Alta" | "Média" | "Baixa";
export type Risco = "Crítico" | "Alto" | "Moderado" | "Baixo";

export type Cfg = {
  cenario: string;
  criticidade: Criticidade;
  risco: Risco;
  solicitante: string;
  responsavel: string;
  modelo: string;
  localidade: string;
  prazo: string;
  proximoPasso: string;
  pontosAtencao: string; // multiline (uma linha = um ponto)
};

export type KpiOverrides = Partial<Record<"mapeados"|"andamento"|"descartados"|"semRetorno"|"pretensaoMediana"|"conversao", string>>;
export type ChartRow = { label: string; value: number };
export type Overrides = {
  kpis?: KpiOverrides;
  funil?: ChartRow[];
  motivos?: ChartRow[];
};

export type Vaga = {
  id: string;
  nome: string;
  area: string;
  senioridade: string;
  cfg: Cfg;
  candidatos: Candidato[];
  overrides?: Overrides;
};

type State = {
  vagas: Vaga[];
  textos: Record<string, string>;
  setVagaMeta: (id: string, patch: Partial<Pick<Vaga, "nome" | "area" | "senioridade">>) => void;
  setCfg: (id: string, patch: Partial<Cfg>) => void;
  setOverrides: (id: string, patch: Partial<Overrides>) => void;
  addVaga: (v: Vaga) => void;
  removeVaga: (id: string) => void;
  upsertVagaFromImport: (id: string, data: Partial<Vaga> & { candidatos: Candidato[] }) => void;
  setTexto: (key: string, value: string) => void;
  resetAll: () => void;
};


const CFG_FIN: Cfg = {
  cenario:
    "251 candidatos mapeados, dos quais 162 não retornaram e 51 estão fora de faixa salarial. Apenas 7 candidatos ativos no funil (1 entrevistado pelo gestor, 1 pendente de feedback, 5 a agendar com RH).",
  criticidade: "Crítica",
  risco: "Crítico",
  solicitante: "Diretoria Financeira",
  responsavel: "Hunter Sênior + Coordenação de R&S",
  modelo: "Não informado",
  localidade: "Não informado",
  prazo: "Não informado",
  proximoPasso: "Realinhar faixa salarial e acelerar entrevistas pendentes",
  pontosAtencao: [
    "Pretensão salarial acima do teto — recorrência massiva",
    "162 candidatos sem retorno (64% do mapeamento)",
    "Apenas 1 candidato chegou em Entrevista com Gestor",
    "Decisão pendente do gestor há ciclos",
  ].join("\n"),
};
const CFG_RS: Cfg = {
  cenario:
    "60 candidatos mapeados, 9 ativos no funil (5 em Entrevista RH e 4 a agendar). Concentração de descartes por pretensão acima do teto e por modalidade 4x presencial.",
  criticidade: "Alta",
  risco: "Moderado",
  solicitante: "Gerência de RH",
  responsavel: "Coordenação de R&S",
  modelo: "Presencial 4x (impacto identificado)",
  localidade: "Não informado",
  prazo: "Não informado",
  proximoPasso: "Concluir entrevistas RH em andamento",
  pontosAtencao: [
    "Modalidade presencial 4x reduz atratividade",
    "10 candidatos com pretensão acima do teto",
    "16 reprovações pelo RH — revisar critérios de triagem",
    "7 candidatos sem retorno",
  ].join("\n"),
};
const CFG_AB: Cfg = {
  cenario:
    "17 candidatos mapeados, com 6 ativos no funil (5 a agendar com RH e 1 em Entrevista RH). Pipeline enxuto, porém qualificado e em etapa avançada.",
  criticidade: "Alta",
  risco: "Alto",
  solicitante: "Diretoria de Operações",
  responsavel: "Hunter + Coordenação RH",
  modelo: "Não informado",
  localidade: "Não informado",
  prazo: "Não informado",
  proximoPasso: "Conduzir entrevistas dos 5 candidatos finalistas",
  pontosAtencao: [
    "Pipeline pequeno — risco de perder candidatos qualificados",
    "Pretensões precisam ser validadas vs. teto da posição",
    "1 candidato 'Não recomendado' — atenção em referências",
    "5 candidatos sem retorno",
  ].join("\n"),
};

function seed(): Vaga[] {
  return [
    { id: "fin", nome: VAGAS.fin.nome, area: VAGAS.fin.area, senioridade: VAGAS.fin.senioridade, cfg: CFG_FIN, candidatos: VAGAS.fin.candidatos },
    { id: "rs", nome: VAGAS.rs.nome, area: VAGAS.rs.area, senioridade: VAGAS.rs.senioridade, cfg: CFG_RS, candidatos: VAGAS.rs.candidatos },
    { id: "ab", nome: VAGAS.ab.nome, area: VAGAS.ab.area, senioridade: VAGAS.ab.senioridade, cfg: CFG_AB, candidatos: VAGAS.ab.candidatos },
  ];
}

const SEED_TEXTOS: Record<string, string> = {
  "header.eyebrow": "People Analytics • Talent Acquisition",
  "header.title": "Reporte Executivo de Vagas Estratégicas",
  "header.subtitle": "Dashboard executivo de mapeamento de vagas — editável.",
  "header.atualizacao": "30 / Jun / 2026",
  "header.responsavel": "Equipe de R&S",
  "plano.title": "Plano de Ação e Pontos de Atenção",
  "plano.intro":
    "Consolidação dos riscos, dependências e ações recomendadas para destravar o fechamento das vagas estratégicas.",
  "plano.recomendacoes": [
    "• Revisar faixas salariais das vagas com alta incidência de 'pretensão acima do teto'.",
    "• Reforçar pipeline ativo (hunting direcionado) para vagas C-Level, reduzindo dependência de 'Sem retorno'.",
    "• Reavaliar política de presencialidade para vagas onde a modalidade é o principal detrator.",
    "• Estabelecer SLA com gestores para feedback de entrevista.",
    "• Implementar acompanhamento semanal das vagas críticas com indicadores de funil.",
  ].join("\n"),
};

export const useVagasStore = create<State>()(
  persist(
    (set) => ({
      vagas: seed(),
      textos: SEED_TEXTOS,
      setVagaMeta: (id, patch) =>
        set((s) => ({ vagas: s.vagas.map((v) => (v.id === id ? { ...v, ...patch } : v)) })),
      setCfg: (id, patch) =>
        set((s) => ({ vagas: s.vagas.map((v) => (v.id === id ? { ...v, cfg: { ...v.cfg, ...patch } } : v)) })),
      setOverrides: (id, patch) =>
        set((s) => ({ vagas: s.vagas.map((v) => (v.id === id ? { ...v, overrides: { ...(v.overrides ?? {}), ...patch } } : v)) })),
      addVaga: (v) => set((s) => ({ vagas: [...s.vagas, v] })),
      removeVaga: (id) => set((s) => ({ vagas: s.vagas.filter((v) => v.id !== id) })),
      upsertVagaFromImport: (id, data) =>
        set((s) => {
          const idx = s.vagas.findIndex((v) => v.id === id);
          if (idx >= 0) {
            const copy = [...s.vagas];
            copy[idx] = { ...copy[idx], ...data, candidatos: data.candidatos };
            return { vagas: copy };
          }
          const nova: Vaga = {
            id,
            nome: data.nome ?? id,
            area: data.area ?? "—",
            senioridade: data.senioridade ?? "—",
            cfg: data.cfg ?? {
              cenario: `${data.candidatos.length} candidatos importados. Cenário a ser preenchido.`,
              criticidade: "Média",
              risco: "Moderado",
              solicitante: "—",
              responsavel: "—",
              modelo: "—",
              localidade: "—",
              prazo: "—",
              proximoPasso: "Definir próximos passos",
              pontosAtencao: "Adicione aqui os pontos de atenção desta vaga.",
            },
            candidatos: data.candidatos,
          };
          return { vagas: [...s.vagas, nova] };
        }),
      setTexto: (key, value) => set((s) => ({ textos: { ...s.textos, [key]: value } })),
      resetAll: () => set({ vagas: seed(), textos: SEED_TEXTOS }),
    }),
    { name: "vagas-store-v1" },
  ),
);

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40) || `vaga-${Date.now()}`;
}
