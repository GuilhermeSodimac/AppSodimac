import type { Candidato } from "./vagas-data";

export const STATUS_OPTIONS = [
  "Mapeado",
  "Abordado",
  "Sem retorno",
  "Interessado",
  "Sem interesse",
  "Em andamento",
  "Agendar com RH",
  "Entrevista RH",
  "Entrevista Gestor",
  "Pendente feedback Gestor",
  "Shortlist",
  "Finalista",
  "Proposta",
  "Aprovado",
  "Contratado",
  "Descartado",
  "Reprovado pelo RH",
  "Reprovado pelo Gestor",
  "Fora do perfil",
  "Declinou",
  "Não recomendado",
  "Verificar pretensão",
];

export const INTERESSE_OPTIONS = ["Sim", "Não", "Talvez", "Sem retorno", "Não abordado"];

export const ETAPA_OPTIONS = [
  "Mapeamento",
  "Abordagem",
  "Triagem",
  "Entrevista RH",
  "Entrevista Gestor",
  "Case / Teste",
  "Referências",
  "Proposta",
  "Fechamento",
];

export const MOTIVO_DESCARTE_OPTIONS = [
  "Pretensão acima / remuneração",
  "Fora do perfil técnico",
  "Senioridade incompatível",
  "Localidade / distância",
  "Modalidade de atuação",
  "Trabalhando atualmente",
  "Não está aberto(a) a oportunidades",
  "Não informou motivo",
  "Estabilidade profissional",
  "Atende parcialmente aos requisitos",
];

export const STATUS_COLOR: Record<string, string> = {
  "Mapeado": "bg-info/15 text-info",
  "Abordado": "bg-primary/15 text-primary",
  "Interessado": "bg-success/15 text-success",
  "Em andamento": "bg-success/15 text-success",
  "Agendar com RH": "bg-info/15 text-info",
  "Entrevista RH": "bg-success/15 text-success",
  "Entrevista Gestor": "bg-success/15 text-success",
  "Pendente feedback Gestor": "bg-info/15 text-info",
  "Sem retorno": "bg-warn/15 text-[oklch(0.42_0.12_70)]",
  "Sem interesse": "bg-muted text-muted-foreground",
  "Descartado": "bg-danger/15 text-danger",
  "Reprovado pelo RH": "bg-danger/15 text-danger",
  "Reprovado pelo Gestor": "bg-danger/15 text-danger",
  "Fora do perfil": "bg-warn/15 text-[oklch(0.42_0.12_70)]",
  "Declinou": "bg-danger/15 text-danger",
  "Não recomendado": "bg-danger/15 text-danger",
  "Verificar pretensão": "bg-warn/15 text-[oklch(0.42_0.12_70)]",
  "Finalista": "bg-primary/15 text-primary",
  "Shortlist": "bg-primary/15 text-primary",
  "Proposta": "bg-primary/15 text-primary",
  "Aprovado": "bg-success/15 text-success",
  "Contratado": "bg-success/15 text-success",
};

const normKey = (s: string | undefined) =>
  (s ?? "").trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** Retorna candidatos existentes que provavelmente são o mesmo (email/tel/linkedin/nome+empresa). */
export function detectDuplicates(existentes: Candidato[], novo: Candidato): Candidato[] {
  const dups: Candidato[] = [];
  const email = normKey(novo.email);
  const tel = normKey(novo.telefone);
  const li = normKey(novo.linkedin);
  const key = normKey(novo.nome) + "|" + normKey(novo.empresa_atual);
  for (const e of existentes) {
    if (email && normKey(e.email) === email) { dups.push(e); continue; }
    if (tel && normKey(e.telefone) === tel) { dups.push(e); continue; }
    if (li && normKey(e.linkedin) === li) { dups.push(e); continue; }
    if (key.length > 2 && normKey(e.nome) + "|" + normKey(e.empresa_atual) === key) dups.push(e);
  }
  return dups;
}

/** Campos "core" que exibimos por padrão na tabela quando existem. */
export const CORE_COLUMNS: { key: keyof Candidato; label: string; type?: "select" | "number" | "textarea" | "date"; options?: string[] }[] = [
  { key: "nome", label: "Nome" },
  { key: "cargo_atual", label: "Cargo atual" },
  { key: "empresa_atual", label: "Empresa" },
  { key: "cidade_uf", label: "Cidade/UF" },
  { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
  { key: "etapa", label: "Etapa", type: "select", options: ETAPA_OPTIONS },
  { key: "interesse", label: "Interesse", type: "select", options: INTERESSE_OPTIONS },
  { key: "pretensao", label: "Pretensão (R$)", type: "number" },
  { key: "motivo", label: "Motivo", type: "select", options: MOTIVO_DESCARTE_OPTIONS },
  { key: "responsavel_rh", label: "Responsável RH" },
  { key: "proxima_acao", label: "Próxima ação" },
  { key: "data_abordagem", label: "Data abordagem", type: "date" },
  { key: "data_ultimo_retorno", label: "Último retorno", type: "date" },
  { key: "email", label: "E-mail" },
  { key: "telefone", label: "Telefone" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "fonte", label: "Fonte" },
  { key: "senioridade", label: "Senioridade" },
  { key: "fit_tecnico", label: "Fit técnico" },
  { key: "fit_cultural", label: "Fit cultural" },
  { key: "observacoes", label: "Observações", type: "textarea" },
];
