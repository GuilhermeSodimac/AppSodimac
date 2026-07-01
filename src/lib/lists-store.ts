import { create } from "zustand";
import { useVagasStore } from "./vagas-store";

export type ListItem = {
  nome: string;
  ativo: boolean;
  ordem: number;
  cor?: string;
  categoria?: string;
  descricao?: string;
};

export const K_STATUS_LIST = "config.statusList";
export const K_MOTIVOS_LIST = "config.motivosList";

export const DEFAULT_STATUS: string[] = [
  "Mapeado", "Abordado", "Sem retorno", "Interessado", "Sem interesse",
  "Agendar com RH", "Entrevista RH", "Entrevista Gestor",
  "Pendente feedback Gestor", "Shortlist", "Finalista", "Proposta",
  "Aprovado", "Contratado", "Descartado", "Reprovado",
  "Reprovado pelo RH", "Reprovado pelo Gestor", "Fora do perfil",
  "Declinou", "Não recomendado", "Verificar pretensão",
];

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

/** Status que representam descarte / não continuidade — habilitam o campo Motivo do Descarte. */
export const DISCARD_STATUSES = new Set<string>([
  "Descartado", "Reprovado", "Reprovado pelo RH", "Reprovado pelo Gestor",
  "Fora do perfil", "Sem interesse", "Não recomendado", "Declinou",
]);
export function isDiscardStatus(s?: string) {
  return !!s && DISCARD_STATUSES.has(s);
}

function parse(json: string | undefined, defaults: string[]): ListItem[] {
  if (json) {
    try {
      const arr = JSON.parse(json);
      if (Array.isArray(arr) && arr.every((x) => x && typeof x.nome === "string")) return arr as ListItem[];
    } catch { /* ignore */ }
  }
  return defaults.map((nome, i) => ({ nome, ativo: true, ordem: i }));
}

type ListsState = {
  status: ListItem[];
  motivos: ListItem[];
  /** Opções ativas + qualquer valor legado passado em `include` (garante que status antigos continuem visíveis). */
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

export const useLists = create<ListsState>((set, get) => ({
  status: [],
  motivos: [],

  statusOptionsFor: (include) => mergeOptions(get().status, include),
  motivoOptionsFor: (include) => mergeOptions(get().motivos, include),

  setStatusList: async (items) => {
    const clean = items.map((it, i) => ({ ...it, ordem: it.ordem ?? i }));
    set({ status: clean });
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
    const items = [...cur, ...novos.map((nome, i) => ({ nome, ativo: true, ordem: cur.length + i }))];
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
    useLists.setState({
      status: parse(textos[K_STATUS_LIST], DEFAULT_STATUS),
      motivos: parse(textos[K_MOTIVOS_LIST], DEFAULT_MOTIVOS),
    });
  };
  apply(useVagasStore.getState().textos);
  if (listsInited) return;
  listsInited = true;
  useVagasStore.subscribe((s) => apply(s.textos));
}
