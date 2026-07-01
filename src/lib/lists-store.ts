import { create } from "zustand";
import { useVagasStore } from "./vagas-store";
import { setStatusOverrides, corDaCategoria, classifyStatus, type StatusClass } from "./vagas-data";

export type ListItem = {
  nome: string;
  ativo: boolean;
  ordem: number;
  cor?: string;          // token: success | warn | danger | muted | navy
  categoria?: StatusClass; // apenas para Status
  descricao?: string;
};

export const K_STATUS_LIST = "config.statusList";
export const K_MOTIVOS_LIST = "config.motivosList";

// Defaults com categoria + cor derivadas da lógica atual (compatibilidade total).
type SeedStatus = { nome: string; categoria: StatusClass };
const STATUS_SEED: SeedStatus[] = [
  { nome: "Mapeado", categoria: "ativo" },
  { nome: "Abordado", categoria: "ativo" },
  { nome: "Interessado", categoria: "ativo" },
  { nome: "Verificar pretensão", categoria: "ativo" },
  { nome: "Agendar com RH", categoria: "ativo" },
  { nome: "Entrevista RH", categoria: "ativo" },
  { nome: "Pendente feedback Gestor", categoria: "ativo" },
  { nome: "Entrevista Gestor", categoria: "ativo" },
  { nome: "Aguardando feedback", categoria: "ativo" },
  { nome: "Shortlist", categoria: "ativo" },
  { nome: "Finalista", categoria: "ativo" },
  { nome: "Proposta", categoria: "ativo" },
  { nome: "Aprovado", categoria: "ativo" },
  { nome: "Sem retorno", categoria: "sem_retorno" },
  { nome: "Sem interesse", categoria: "descartado" },
  { nome: "Declinou", categoria: "descartado" },
  { nome: "Reprovado", categoria: "descartado" },
  { nome: "Reprovado pelo RH", categoria: "descartado" },
  { nome: "Reprovado pelo Gestor", categoria: "descartado" },
  { nome: "Fora do perfil", categoria: "descartado" },
  { nome: "Não recomendado", categoria: "descartado" },
  { nome: "Descartado", categoria: "descartado" },
  { nome: "Contratado", categoria: "contratado" },
];

export const DEFAULT_STATUS: string[] = STATUS_SEED.map((s) => s.nome);

export const DEFAULT_MOTIVOS: string[] = [
  "Pretensão salarial acima da faixa",
  "Fora do perfil técnico",
  "Fora do perfil comportamental",
  "Sem interesse na oportunidade",
  "Sem disponibilidade para o modelo de trabalho",
  "Localização incompatível",
  "Experiência insuficiente",
  "Senioridade acima da vaga",
  "Senioridade abaixo da vaga",
  "Sem retorno",
  "Não recomendado",
  "Outro",
];

/** Status que representam descarte — habilitam o campo Motivo do Descarte.
 *  Deriva da classificação parametrizada (respeita overrides do admin). */
export function isDiscardStatus(s?: string) {
  if (!s) return false;
  return classifyStatus(s) === "descartado";
}
// Mantido por compatibilidade; usar isDiscardStatus() para lógica nova.
export const DISCARD_STATUSES = new Set<string>([
  "Descartado", "Reprovado", "Reprovado pelo RH", "Reprovado pelo Gestor",
  "Fora do perfil", "Sem interesse", "Não recomendado", "Declinou",
]);

function parseStatus(json: string | undefined): ListItem[] {
  if (json) {
    try {
      const arr = JSON.parse(json);
      if (Array.isArray(arr) && arr.every((x) => x && typeof x.nome === "string")) {
        return arr.map((x: ListItem, i: number) => ({
          nome: x.nome,
          ativo: x.ativo ?? true,
          ordem: x.ordem ?? i,
          categoria: x.categoria,
          cor: x.cor,
          descricao: x.descricao,
        }));
      }
    } catch { /* ignore */ }
  }
  return STATUS_SEED.map((s, i) => ({
    nome: s.nome,
    ativo: true,
    ordem: i,
    categoria: s.categoria,
    cor: corDaCategoria(s.categoria),
  }));
}

function parseMotivos(json: string | undefined): ListItem[] {
  if (json) {
    try {
      const arr = JSON.parse(json);
      if (Array.isArray(arr) && arr.every((x) => x && typeof x.nome === "string")) return arr as ListItem[];
    } catch { /* ignore */ }
  }
  return DEFAULT_MOTIVOS.map((nome, i) => ({ nome, ativo: true, ordem: i }));
}

type ListsState = {
  status: ListItem[];
  motivos: ListItem[];
  statusOptionsFor: (include?: string[]) => string[];
  motivoOptionsFor: (include?: string[]) => string[];
  setStatusList: (items: ListItem[]) => Promise<void>;
  setMotivosList: (items: ListItem[]) => Promise<void>;
  ensureStatus: (nomes: string[]) => Promise<string[]>;
  ensureMotivos: (nomes: string[]) => Promise<string[]>;
  detectNewStatus: (nomes: string[]) => string[];
  detectNewMotivos: (nomes: string[]) => string[];
};

function mergeOptions(items: ListItem[], include?: string[]) {
  const base = items
    .filter((i) => i.ativo)
    .sort((a, b) => a.ordem - b.ordem)
    .map((i) => i.nome);
  if (!include?.length) return base;
  const seen = new Set(base.map((s) => s.toLowerCase()));
  const legado = include.filter((n) => n && !seen.has(n.toLowerCase()));
  return [...base, ...legado];
}

function applyStatusOverrides(items: ListItem[]) {
  setStatusOverrides(items.map((it) => ({ nome: it.nome, categoria: it.categoria, cor: it.cor })));
}

export const useLists = create<ListsState>((set, get) => ({
  status: [],
  motivos: [],

  statusOptionsFor: (include) => mergeOptions(get().status, include),
  motivoOptionsFor: (include) => mergeOptions(get().motivos, include),

  setStatusList: async (items) => {
    const clean = items.map((it, i) => ({ ...it, ordem: it.ordem ?? i }));
    set({ status: clean });
    applyStatusOverrides(clean);
    await useVagasStore.getState().setTexto(K_STATUS_LIST, JSON.stringify(clean));
  },
  setMotivosList: async (items) => {
    const clean = items.map((it, i) => ({ ...it, ordem: it.ordem ?? i }));
    set({ motivos: clean });
    await useVagasStore.getState().setTexto(K_MOTIVOS_LIST, JSON.stringify(clean));
  },

  detectNewStatus: (nomes) => {
    const existing = new Set(get().status.map((s) => s.nome.toLowerCase()));
    return Array.from(new Set(nomes)).filter((n) => n && !existing.has(n.toLowerCase()));
  },
  detectNewMotivos: (nomes) => {
    const existing = new Set(get().motivos.map((s) => s.nome.toLowerCase()));
    return Array.from(new Set(nomes)).filter((n) => n && !existing.has(n.toLowerCase()));
  },

  ensureStatus: async (nomes) => {
    const novos = get().detectNewStatus(nomes);
    if (!novos.length) return [];
    const cur = get().status;
    // Novos entram como "outro" (pendente de classificação) para não distorcer KPIs.
    const items = [...cur, ...novos.map((nome, i) => ({
      nome, ativo: true, ordem: cur.length + i,
      categoria: "outro" as StatusClass, cor: "muted",
    }))];
    await get().setStatusList(items);
    return novos;
  },
  ensureMotivos: async (nomes) => {
    const novos = get().detectNewMotivos(nomes);
    if (!novos.length) return [];
    const cur = get().motivos;
    const items = [...cur, ...novos.map((nome, i) => ({ nome, ativo: true, ordem: cur.length + i }))];
    await get().setMotivosList(items);
    return novos;
  },
}));

let listsInited = false;
export function initListsFromTextos() {
  const apply = (textos: Record<string, string>) => {
    const status = parseStatus(textos[K_STATUS_LIST]);
    const motivos = parseMotivos(textos[K_MOTIVOS_LIST]);
    applyStatusOverrides(status);
    useLists.setState({ status, motivos });
  };
  apply(useVagasStore.getState().textos);
  if (listsInited) return;
  listsInited = true;
  useVagasStore.subscribe((s) => apply(s.textos));
}
