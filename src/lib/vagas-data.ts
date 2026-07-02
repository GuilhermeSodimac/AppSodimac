// Base de dados extraída da planilha fornecida pelo usuário.
// Mantida como fonte única de verdade para o dashboard.

export type HistoricoEntry = {
  ts: string;
  user: string;
  campo: string;
  de: string;
  para: string;
};

export type Candidato = {
  // legado / dashboard
  status: string;
  statusOriginal: string;
  motivo?: string;
  pretensao?: number;
  // rich fields (opcionais)
  id?: string;
  nome?: string;
  cargo_atual?: string;
  empresa_atual?: string;
  linkedin?: string;
  telefone?: string;
  email?: string;
  cidade_uf?: string;
  /** @deprecated — não usar em UI nova */
  etapa?: string;
  /** @deprecated — não usar em UI nova */
  interesse?: string;
  senioridade?: string;
  fit_tecnico?: string;
  fit_cultural?: string;
  responsavel_rh?: string;
  fonte?: string;
  observacoes?: string;
  /** @deprecated — não usar em UI nova */
  proxima_acao?: string;
  data_abordagem?: string;
  /** @deprecated — não usar em UI nova */
  data_ultimo_retorno?: string;
  /** @deprecated — não usar em UI nova */
  data_proxima_acao?: string;
  data_entrevista_rh?: string;
  data_entrevista_gestao?: string;
  extras?: Record<string, string>;
  historico?: HistoricoEntry[];
};

const norm = (s: string) => s.trim().toLowerCase();

export function newCandidatoId(): string {
  return `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function ensureCandidatoId(c: Candidato): Candidato {
  return c.id ? c : { ...c, id: newCandidatoId() };
}

function normalizarStatus(raw: string): string {
  const s = norm(raw);
  if (s === "sem retorno") return "Sem retorno";
  if (s === "sem interesse") return "Sem interesse";
  if (s === "fora do perfil") return "Fora do perfil";
  if (s === "reprovado pelo rh") return "Reprovado pelo RH";
  if (s === "reprovado pelo gestor") return "Reprovado pelo Gestor";
  if (s === "entrevista rh") return "Entrevista RH";
  if (s === "entrevista gestor") return "Entrevista Gestor";
  if (s === "agendar com rh") return "Agendar com RH";
  if (s === "pendente feedback do gestor") return "Pendente feedback Gestor";
  if (s === "declinou") return "Declinou";
  if (s === "não recomendado" || s === "nao recomendado") return "Não recomendado";
  if (s === "verificar pretensão" || s === "verificar pretensao") return "Verificar pretensão";
  return raw.trim();
}

// Mapa status -> categoria do funil (ordem importa)
export const FUNIL_ORDEM = [
  "Mapeados",
  "Sem retorno",
  "Sem interesse",
  "Fora do perfil",
  "Reprovado pelo RH",
  "Reprovado pelo Gestor",
  "Agendar com RH",
  "Entrevista RH",
  "Pendente feedback Gestor",
  "Entrevista Gestor",
  "Declinou",
  "Verificar pretensão",
  "Não recomendado",
] as const;

// ---------- CLASSIFICAÇÃO DE STATUS (fonte única de verdade) ----------
// Normaliza qualquer variação para uma chave: remove acentos, (a)/(o),
// parênteses, pontuação e minúscula.
function normStatusKey(s: string | undefined | null): string {
  return (s ?? "")
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\([aoás]+\)/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const DESCARTADO_KEYS = new Set(
  [
    "declinou",
    "declinado",
    "candidato declinou",
    "declinio",
    "sem interesse",
    "nao interessado",
    "reprovado",
    "reprovado rh",
    "reprovado pelo rh",
    "reprovada pelo rh",
    "reprovado gestor",
    "reprovado pelo gestor",
    "reprovada pelo gestor",
    "reprovado pela gestao",
    "reprovada pela gestao",
    "reprovado gestao",
    "fora do perfil",
    "fora do perfil tecnico",
    "fora do perfil comportamental",
    "fora da faixa",
    "nao recomendado",
    "descartado",
    "descartada",
    "sem fit",
    "nao fit",
  ].map(normStatusKey),
);

const SEM_RETORNO_KEYS = new Set(
  [
    "sem retorno",
    "sem resposta",
    "aguardando retorno do candidato",
    "aguardando retorno candidato",
  ].map(normStatusKey),
);

const ATIVO_KEYS = new Set(
  [
    "mapeado",
    "abordado",
    "interessado",
    "em andamento",
    "triagem",
    "verificar pretensao",
    "agendar entrevista",
    "agendar com rh",
    "agendar com gestor",
    "entrevista rh",
    "entrevista com rh",
    "entrevista gestor",
    "entrevista com gestor",
    "entrevista gestao",
    "entrevista tecnica",
    "aguardando feedback",
    "aguardando retorno do gestor",
    "aguardando retorno gestor",
    "aguardando avaliacao",
    "pendente feedback gestor",
    "pendente feedback do gestor",
    "shortlist",
    "finalista",
    "proposta",
    "aprovado",
    "aprovado rh",
    "aprovado pelo rh",
    "aprovado gestor",
    "aprovado pelo gestor",
    "contratado",
  ].map(normStatusKey),
);

export type StatusClass =
  | "ativo"
  | "sem_retorno"
  | "descartado"
  | "contratado"
  | "nao_contabilizar"
  | "outro";

// Overrides parametrizados via "Parâmetros do Sistema".
// Chaves normalizadas → categoria e cor (token). Setado pelo lists-store no boot/save.
const _userCategoria = new Map<string, StatusClass>();
const _userCor = new Map<string, string>();

export function setStatusOverrides(
  entries: Array<{ nome: string; categoria?: StatusClass; cor?: string }>,
) {
  _userCategoria.clear();
  _userCor.clear();
  for (const e of entries) {
    const k = normStatusKey(e.nome);
    if (!k) continue;
    if (e.categoria) _userCategoria.set(k, e.categoria);
    if (e.cor) _userCor.set(k, e.cor);
  }
}

export function classifyStatus(status: string | undefined | null): StatusClass {
  const k = normStatusKey(status);
  if (!k) return "outro";
  const ov = _userCategoria.get(k);
  if (ov) return ov;
  if (DESCARTADO_KEYS.has(k)) return "descartado";
  if (SEM_RETORNO_KEYS.has(k)) return "sem_retorno";
  if (ATIVO_KEYS.has(k)) return "ativo";
  // fallbacks por substring (protege contra variações não catalogadas)
  if (/contratad|admitid/.test(k)) return "contratado";
  if (/reprovad|declin|fora do perfil|sem interesse|descartad|nao recomendad|sem fit/.test(k))
    return "descartado";
  if (/sem retorno|sem resposta/.test(k)) return "sem_retorno";
  if (
    /entrevista|agendar|shortlist|finalista|proposta|aprovad|aguardando|pendente feedback|triagem|interessad|abordad|mapead/.test(
      k,
    )
  )
    return "ativo";
  return "outro";
}

// Token de cor por categoria (default) — pode ser sobrescrito por status.
export function corDaCategoria(c: StatusClass): string {
  switch (c) {
    case "ativo":
      return "success";
    case "descartado":
      return "danger";
    case "sem_retorno":
      return "warn";
    case "contratado":
      return "navy";
    case "nao_contabilizar":
      return "muted";
    default:
      return "muted";
  }
}

// Cores por status — derivadas da parametrização + classificação (fonte única).
export const STATUS_COR = new Proxy({} as Record<string, string>, {
  get(_t, prop: string) {
    const k = normStatusKey(prop);
    const cor = _userCor.get(k);
    if (cor) return cor;
    return corDaCategoria(classifyStatus(prop));
  },
});

// ---------- DADOS BRUTOS (da planilha) ----------

const rsRaw: Array<[string, string?, number?]> = [
  ["Sem retorno"],
  ["Sem interesse", "Senioridade incompatível"],
  ["Sem interesse", "Localidade / distância"],
  ["Sem interesse", "Trabalhando atualmente"],
  ["Sem interesse", "Localidade / distância"],
  ["Reprovado pelo RH", "Senioridade incompatível", 9000],
  ["Fora do perfil", "Atende parcialmente aos requisitos"],
  ["Sem interesse", "Pretensão acima / remuneração", 13000],
  ["Sem interesse", "Pretensão acima / remuneração"],
  ["Sem interesse", "Trabalhando atualmente"],
  ["Sem interesse", "Não informou motivo"],
  ["Reprovado pelo RH", "Pretensão acima / remuneração", 11000],
  ["Reprovado pelo RH", "Pretensão acima / remuneração", 15000],
  ["Reprovado pelo RH", "Pretensão acima / remuneração", 12000],
  ["Sem interesse", "Pretensão acima / remuneração", 9500],
  ["Reprovado pelo RH", "Senioridade incompatível", 4100],
  ["Fora do perfil", "Atende parcialmente aos requisitos", 8000],
  ["Reprovado pelo RH", "Pretensão acima / remuneração", 14000],
  ["Sem interesse", "Modalidade de atuação"],
  ["Fora do perfil", "Atende parcialmente aos requisitos", 7000],
  ["Reprovado pelo RH", undefined, 6000],
  ["Reprovado pelo RH", "Estabilidade profissional", 8500],
  ["Sem interesse", "Não informou motivo"],
  ["Entrevista RH", undefined, 9000],
  ["Reprovado pelo RH", "Fora do perfil técnico", 9000],
  ["Fora do perfil", "Atende parcialmente aos requisitos", 7000],
  ["Sem interesse", "Trabalhando atualmente"],
  ["Agendar com RH", undefined, 9000],
  ["Reprovado pelo RH", undefined, 7000],
  ["Sem retorno"],
  ["Fora do perfil", "Atende parcialmente aos requisitos", 9000],
  ["Entrevista RH", undefined, 9000],
  ["Sem retorno"],
  ["Entrevista RH", undefined, 9000],
  ["Sem interesse", "Modalidade de atuação"],
  ["Reprovado pelo RH", "Pouca experiência como Sênior", 8000],
  ["Entrevista RH", undefined, 7000],
  ["Fora do perfil", "Atende parcialmente aos requisitos", 9500],
  ["Sem retorno"],
  ["Reprovado pelo RH", undefined, 10000],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Modalidade de atuação"],
  ["Entrevista RH", undefined, 8000],
  ["Sem retorno"],
  ["Reprovado pelo RH"],
  ["Fora do perfil", "Atende parcialmente aos requisitos", 9000],
  ["Sem interesse", "Localidade / distância"],
  ["Sem interesse", "Modalidade de atuação"],
  ["Reprovado pelo RH", "Pretensão acima / remuneração", 12000],
  ["Fora do perfil", "Atende parcialmente aos requisitos", 8000],
  ["Fora do perfil", "Atende parcialmente aos requisitos", 7800],
  ["Fora do perfil", "Atende parcialmente aos requisitos"],
  ["Agendar com RH"],
  ["Sem interesse", "Modalidade de atuação"],
  ["Reprovado pelo RH", "Pretensão acima / remuneração", 11000],
  ["Reprovado pelo RH", "Pretensão acima / remuneração", 12000],
  ["Sem interesse", "Modalidade de atuação"],
  ["Agendar com RH", undefined, 8000],
  ["Agendar com RH", undefined, 9000],
];

const ggFinRaw: Array<[string, string?, number?]> = [
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Entrevista Gestor"],
  ["Reprovado pelo Gestor"],
  ["Reprovado pelo Gestor"],
  ["Declinou"],
  ["Declinou", "Pretensão acima / remuneração", 23000],
  ["Fora do perfil"],
  ["Sem retorno"],
  ["Reprovado pelo Gestor"],
  ["Fora do perfil"],
  ["Reprovado pelo Gestor"],
  ["Reprovado pelo Gestor"],
  ["Sem interesse"],
  ["Sem interesse"],
  ["Fora do perfil"],
  ["Fora do perfil"],
  ["Fora do perfil"],
  ["Agendar com RH", undefined, 20000],
  ["Reprovado pelo RH"],
  ["Agendar com RH"],
  ["Pendente feedback do Gestor"],
  ["Reprovado pelo RH", "Pretensão acima / remuneração", 25000],
  ["Sem interesse"],
  ["Agendar com RH", undefined, 18000],
  ["Agendar com RH"],
  ["Agendar com RH"],
  ["Fora do perfil", "Fora do perfil técnico", 20000],
  ["Fora do perfil", "Fora do perfil técnico", 15500],
  ["Sem retorno"],
  ["Sem interesse", "Pretensão acima / remuneração"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Localidade / distância"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Pretensão acima / remuneração", 25000],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem interesse", "Pretensão acima / remuneração", 32000],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Pretensão acima / remuneração"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem interesse", "Pretensão acima / remuneração", 35000],
  ["Fora do perfil", "Fora do perfil técnico", 20000],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Fora do perfil", "Fora do perfil técnico", 14000],
  ["Sem retorno"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Agendar com RH", undefined, 21000],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Fora do perfil", "Fora do perfil técnico", 13000],
  ["Sem interesse", "Localidade / distância"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Fora do perfil", "Fora do perfil técnico", 20000],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Não informou motivo"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Não informou motivo"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Fora do perfil", "Fora do perfil técnico", 15000],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Fora do perfil", "Fora do perfil técnico", 20000],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem interesse", "Localidade / distância"],
  ["Sem interesse", "Localidade / distância"],
  ["Sem interesse", "Não informou motivo", 20000],
  ["Fora do perfil", "Fora do perfil técnico"],
  ["Fora do perfil", "Fora do perfil técnico", 11000],
  ["Fora do perfil", "Fora do perfil técnico", 22000],
  ["Sem interesse", "Pretensão acima / remuneração", 30000],
  ["Fora do perfil", "Fora do perfil técnico", 12000],
  ["Sem interesse", "Pretensão acima / remuneração"],
  ["Sem interesse", "Pretensão acima / remuneração", 27000],
  ["Fora do perfil", "Fora do perfil técnico", 20000],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Fora do perfil", "Fora do perfil técnico", 16000],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Fora do perfil", "Fora do perfil técnico", 16000],
  ["Sem interesse", "Não informou motivo"],
  ["Sem interesse", "Pretensão acima / remuneração"],
  ["Sem interesse", "Não informou motivo"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem interesse", "Pretensão acima / remuneração"],
  ["Sem interesse", "Pretensão acima / remuneração", 30000],
  ["Sem interesse", "Pretensão acima / remuneração", 26000],
  ["Sem interesse", "Pretensão acima / remuneração", 26000],
  ["Sem interesse", "Pretensão acima / remuneração"],
  ["Verificar pretensão"],
  ["Sem interesse", "Pretensão acima / remuneração", 35000],
  ["Fora do perfil", "Fora do perfil técnico"],
  ["Sem interesse", "Pretensão acima / remuneração"],
  ["Sem interesse", "Não está aberto(a) a oportunidades"],
  ["Sem interesse", "Pretensão acima / remuneração", 28000],
  ["Fora do perfil", "Fora do perfil técnico", 10000],
  ["Agendar com RH", undefined, 18000],
  ["Agendar com RH", undefined, 17000],
  ["Agendar com RH", undefined, 20000],
  ["Sem interesse", "Pretensão acima / remuneração", 25000],
  ["Agendar com RH", undefined, 18000],
];

const ggAbRaw: Array<[string, string?, number?]> = [
  ["Sem retorno"],
  ["Não recomendado"],
  ["Sem interesse", "Trabalhando atualmente"],
  ["Sem interesse", "Modalidade de atuação"],
  ["Sem retorno"],
  ["Sem interesse", "Trabalhando atualmente"],
  ["Sem retorno"],
  ["Sem retorno"],
  ["Sem interesse", "Trabalhando atualmente"],
  ["Sem interesse", "Localidade / distância"],
  ["Entrevista RH"],
  ["Sem retorno"],
  ["Agendar com RH", undefined, 20000],
  ["Agendar com RH", undefined, 29000],
  ["Agendar com RH"],
  ["Agendar com RH"],
  ["Agendar com RH"],
];

function build(raw: Array<[string, string?, number?]>): Candidato[] {
  return raw.map(([s, m, p]) => ({
    statusOriginal: s,
    status: normalizarStatus(s),
    motivo: m,
    pretensao: p,
  }));
}

export type VagaKey = "rs" | "fin" | "ab";

export type VagaInfo = {
  key: VagaKey;
  nome: string;
  area: string;
  senioridade: string;
  candidatos: Candidato[];
};

export const VAGAS: Record<VagaKey, VagaInfo> = {
  fin: {
    key: "fin",
    nome: "GG Financeiro",
    area: "Financeiro",
    senioridade: "Gerência Geral",
    candidatos: build(ggFinRaw),
  },
  rs: {
    key: "rs",
    nome: "Analista de R&S Sênior",
    area: "Recursos Humanos",
    senioridade: "Sênior",
    candidatos: build(rsRaw),
  },
  ab: {
    key: "ab",
    nome: "GG de Abastecimento",
    area: "Abastecimento / Suprimentos",
    senioridade: "Gerência Geral",
    candidatos: build(ggAbRaw),
  },
};

export function contarPorStatus(cs: Candidato[]) {
  const m = new Map<string, number>();
  for (const c of cs) m.set(c.status, (m.get(c.status) ?? 0) + 1);
  return Array.from(m.entries())
    .map(([status, total]) => ({ status, total }))
    .sort((a, b) => b.total - a.total);
}

// Status em que a AUSÊNCIA de motivo caracteriza "Não informou motivo"
// (decisão / interesse do próprio candidato).
const STATUS_NAO_INFORMOU = new Set<string>(["Sem interesse", "Declinou"]);

function isMotivoVazio(mv: string | undefined | null): boolean {
  const s = (mv ?? "").trim().toLowerCase();
  return !s || s === "—" || s === "-" || s === "não informado" || s === "não informou motivo";
}

/** Regra: "Não informou motivo" só conta candidatos com status Sem interesse/Declinou
 *  cujo motivo está vazio, "—" ou explicitamente "Não informou motivo".
 *  Candidatos em etapas ativas (Entrevista RH, Sem retorno, etc.) sem motivo NÃO são contados. */
export function contarPorMotivo(cs: Candidato[]) {
  const m = new Map<string, number>();
  for (const c of cs) {
    if (isMotivoVazio(c.motivo)) {
      if (STATUS_NAO_INFORMOU.has(c.status)) {
        m.set("Não informou motivo", (m.get("Não informou motivo") ?? 0) + 1);
      }
      continue;
    }
    const k = c.motivo!.trim();
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return Array.from(m.entries())
    .map(([motivo, total]) => ({ motivo, total }))
    .sort((a, b) => b.total - a.total);
}

/** Conta candidatos que se enquadram estritamente em "Não informou motivo". */
export function contarNaoInformouMotivo(cs: Candidato[]): number {
  return cs.filter((c) => STATUS_NAO_INFORMOU.has(c.status) && isMotivoVazio(c.motivo)).length;
}

export function estatPretensao(cs: Candidato[]) {
  const arr = cs.map((c) => c.pretensao).filter((v): v is number => typeof v === "number");
  if (!arr.length) return null;
  const sorted = [...arr].sort((a, b) => a - b);
  const sum = arr.reduce((a, b) => a + b, 0);
  return {
    n: arr.length,
    media: sum / arr.length,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    mediana: sorted[Math.floor(sorted.length / 2)],
  };
}

export function ativos(cs: Candidato[]) {
  return cs.filter((c) => classifyStatus(c.status) === "ativo").length;
}

export function descartados(cs: Candidato[]) {
  return cs.filter((c) => classifyStatus(c.status) === "descartado").length;
}

export function semRetorno(cs: Candidato[]) {
  return cs.filter((c) => classifyStatus(c.status) === "sem_retorno").length;
}

export function contratados(cs: Candidato[]) {
  return cs.filter((c) => classifyStatus(c.status) === "contratado").length;
}

export function formatBRL(v: number) {
  return v.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
}

/**
 * Formato compacto para valores altos, evitando overflow em cards.
 *  > 999.999 → "R$ 1,2 mi"   |   > 99.999 → "R$ 120 mil"   |   resto → "R$ 29.000"
 */
export function formatBRLCompact(v: number) {
  if (v > 999_999) {
    const mi = v / 1_000_000;
    return `R$ ${mi.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 1 })} mi`;
  }
  if (v > 99_999) {
    const mil = Math.round(v / 1_000);
    return `R$ ${mil.toLocaleString("pt-BR")} mil`;
  }
  return formatBRL(v);
}

// ============= SLA helpers =============
export type SlaStatus = "em_atraso" | "no_prazo" | "sem_prazo" | "encerrada";

type VagaLike = {
  dataAbertura?: string | null;
  dataPrevistaShortlist?: string | null;
  dataEnvioShortlist?: string | null;
  dataFechamento?: string | null;
  statusVaga?: string | null;
};

const FORA_FLUXO = new Set(["Finalizada", "Congelada", "Cancelada"]);

export function slaStatus(v: VagaLike): SlaStatus {
  if (v.dataFechamento || (v.statusVaga && FORA_FLUXO.has(v.statusVaga))) return "encerrada";
  if (!v.dataPrevistaShortlist) return "sem_prazo";
  if (v.dataEnvioShortlist) return "no_prazo";
  const prev = new Date(v.dataPrevistaShortlist + "T23:59:59");
  return Date.now() > prev.getTime() ? "em_atraso" : "no_prazo";
}

export function diasEmAberto(v: VagaLike): number | null {
  if (!v.dataAbertura) return null;
  const fim = v.dataFechamento ? new Date(v.dataFechamento) : new Date();
  const ini = new Date(v.dataAbertura);
  const ms = fim.getTime() - ini.getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

export function diasAteShortlist(v: VagaLike): number | null {
  if (!v.dataAbertura || !v.dataEnvioShortlist) return null;
  const ini = new Date(v.dataAbertura);
  const env = new Date(v.dataEnvioShortlist);
  const ms = env.getTime() - ini.getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

// ============= SLA por cfg.dataPrevistaFechamento (Prazo de Fechamento) =============
export type SlaCloseStatus = "sem_prazo" | "dentro" | "proximo" | "atraso" | "encerrada";

export function slaCloseStatus(v: {
  cfg?:
    | { dataAbertura?: string | null; dataPrevistaFechamento?: string | null }
    | Record<string, unknown>;
  dataFechamento?: string | null;
  statusVaga?: string | null;
  dataAbertura?: string | null;
  dataPrevistaFechamento?: string | null;
}): SlaCloseStatus {
  const cfg = (v.cfg ?? {}) as {
    dataAbertura?: string | null;
    dataPrevistaFechamento?: string | null;
  };
  const encerrada = !!v.dataFechamento || (v.statusVaga && FORA_FLUXO.has(v.statusVaga));
  if (encerrada) return "encerrada";
  const prev = cfg.dataPrevistaFechamento ?? v.dataPrevistaFechamento ?? null;
  if (!prev) return "sem_prazo";
  const rest = diasRestantes(prev);
  if (rest == null) return "sem_prazo";
  if (rest < 0) return "atraso";
  if (rest <= 5) return "proximo";
  return "dentro";
}

export function diasRestantes(dataPrev: string | null | undefined): number | null {
  if (!dataPrev) return null;
  const d = new Date(dataPrev + "T23:59:59");
  const ms = d.getTime() - Date.now();
  if (!Number.isFinite(ms)) return null;
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

export function slaDiasTotal(
  dataAbertura?: string | null,
  dataPrev?: string | null,
): number | null {
  if (!dataAbertura || !dataPrev) return null;
  const a = new Date(dataAbertura).getTime();
  const p = new Date(dataPrev).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(p)) return null;
  return Math.max(0, Math.floor((p - a) / (1000 * 60 * 60 * 24)));
}

export function diasAbertoDe(dataAbertura?: string | null): number | null {
  if (!dataAbertura) return null;
  const a = new Date(dataAbertura).getTime();
  if (!Number.isFinite(a)) return null;
  return Math.max(0, Math.floor((Date.now() - a) / (1000 * 60 * 60 * 24)));
}

// ============= Comparativo salarial =============
export type ComparativoSalarial = {
  temDados: boolean;
  salario?: number;
  min?: number;
  max?: number;
  n: number;
  mediana?: number;
  minPret?: number;
  maxPret?: number;
  dentro: number;
  acima: number;
  abaixo: number;
  aderencia: number; // 0-100
  mensagem: string;
};

export function calcComparativoSalarial(
  faixa: { salario?: number; min?: number; max?: number },
  candidatos: Candidato[],
): ComparativoSalarial {
  const pret = candidatos
    .map((c) => c.pretensao)
    .filter((n): n is number => typeof n === "number" && n > 0);
  const stats = pret.length
    ? {
        mediana: [...pret].sort((a, b) => a - b)[Math.floor(pret.length / 2)],
        min: Math.min(...pret),
        max: Math.max(...pret),
      }
    : null;
  const min = faixa.min ?? faixa.salario;
  const max = faixa.max ?? faixa.salario;
  const semFaixa = min == null && max == null;
  const base: ComparativoSalarial = {
    temDados: !!(pret.length && !semFaixa),
    salario: faixa.salario,
    min: faixa.min,
    max: faixa.max,
    n: pret.length,
    mediana: stats?.mediana,
    minPret: stats?.min,
    maxPret: stats?.max,
    dentro: 0,
    acima: 0,
    abaixo: 0,
    aderencia: 0,
    mensagem: "",
  };
  if (semFaixa || !pret.length) {
    base.mensagem = "Dados salariais insuficientes para análise.";
    return base;
  }
  for (const p of pret) {
    if (min != null && p < min) base.abaixo++;
    else if (max != null && p > max) base.acima++;
    else base.dentro++;
  }
  base.aderencia = pret.length ? Math.round((base.dentro / pret.length) * 100) : 0;
  const med = stats!.mediana;
  const withinMed = (min == null || med >= min) && (max == null || med <= max);
  if (withinMed) base.mensagem = "Pretensão mediana dentro da faixa da vaga.";
  else if (max != null && med > max)
    base.mensagem = "Pretensão mediana acima da faixa salarial prevista.";
  else if (min != null && med < min)
    base.mensagem =
      "Pretensão mediana abaixo da faixa — mercado pode estar mais barato que o previsto.";
  if (base.aderencia < 30)
    base.mensagem = `Baixa aderência salarial: apenas ${base.aderencia}% dos candidatos dentro da faixa.`;
  else if (base.aderencia >= 70)
    base.mensagem = `Faixa salarial competitiva: ${base.aderencia}% dos candidatos dentro da faixa.`;
  return base;
}
