import { create } from "zustand";
import { supabase } from "@/integrations/supabase/client";
import type { Candidato, HistoricoEntry } from "./vagas-data";
import { VAGAS, ensureCandidatoId, newCandidatoId } from "./vagas-data";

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
  /** @deprecated — não usar em UI nova (mantido só para compat) */
  proximoPasso: string;
  pontosAtencao: string;
  // ==== Novos campos "Informações da Vaga" (todos opcionais, JSONB) ====
  salario?: number;
  salarioMin?: number;
  salarioMax?: number;
  beneficios?: string;
  gestor?: string;
  area?: string;
  diretoria?: string;
  tipoContrato?: string;
  nivel?: string;
  motivoAbertura?: string;
  tipoAbertura?: "Substituição" | "Aumento de quadro" | "";
  confidencial?: boolean;
  obsVaga?: string;
  dataAbertura?: string | null;
  dataPrevistaFechamento?: string | null;
};

export type KpiOverrides = Partial<
  Record<
    "mapeados" | "andamento" | "descartados" | "semRetorno" | "pretensaoMediana" | "conversao",
    string
  >
>;
export type ChartRow = { label: string; value: number };
export type Overrides = {
  kpis?: KpiOverrides;
  funil?: ChartRow[];
  motivos?: ChartRow[];
};

export type StatusVaga =
  | "Em prospecção"
  | "Mapeamento"
  | "Entrevista RH"
  | "Shortlist Encaminhada"
  | "Entrevista Gestor"
  | "Em Proposta"
  // legado / fora do fluxo principal
  | "Shortlist enviada"
  | "Processo final"
  | "Contratado"
  | "Finalizada"
  | "Congelada"
  | "Cancelada";

export const STATUS_VAGA_FLUXO: StatusVaga[] = [
  "Em prospecção",
  "Mapeamento",
  "Entrevista RH",
  "Shortlist Encaminhada",
  "Entrevista Gestor",
  "Em Proposta",
];
export const STATUS_VAGA_FORA_FLUXO: StatusVaga[] = ["Finalizada", "Congelada", "Cancelada"];

/** Migra nomenclatura antiga para a nova (Shortlist Encaminhada / Em Proposta). */
export function normalizarStatusVaga(s: string | null | undefined): StatusVaga | null {
  if (!s) return null;
  const t = s.trim();
  if (t === "Shortlist enviada") return "Shortlist Encaminhada";
  if (t === "Em oferta" || t === "Em Oferta") return "Em Proposta";
  if (t === "Processo final" || t === "Contratado") return "Entrevista Gestor";
  return t as StatusVaga;
}

export type Vaga = {
  id: string;
  nome: string;
  area: string;
  senioridade: string;
  cfg: Cfg;
  candidatos: Candidato[];
  overrides?: Overrides;
  ordem?: number;
  responsavelUserId?: string | null;
  responsaveisSecundarios?: string[];
  statusVaga?: StatusVaga | null;
  dataAbertura?: string | null;
  dataPrevistaShortlist?: string | null;
  dataEnvioShortlist?: string | null;
  dataFechamento?: string | null;
  motivoFechamento?: string | null;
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

export const SEED_VAGAS: Vaga[] = [
  {
    id: "fin",
    nome: VAGAS.fin.nome,
    area: VAGAS.fin.area,
    senioridade: VAGAS.fin.senioridade,
    cfg: CFG_FIN,
    candidatos: VAGAS.fin.candidatos,
    ordem: 0,
  },
  {
    id: "rs",
    nome: VAGAS.rs.nome,
    area: VAGAS.rs.area,
    senioridade: VAGAS.rs.senioridade,
    cfg: CFG_RS,
    candidatos: VAGAS.rs.candidatos,
    ordem: 1,
  },
  {
    id: "ab",
    nome: VAGAS.ab.nome,
    area: VAGAS.ab.area,
    senioridade: VAGAS.ab.senioridade,
    cfg: CFG_AB,
    candidatos: VAGAS.ab.candidatos,
    ordem: 2,
  },
];

export const SEED_TEXTOS: Record<string, string> = {
  "header.eyebrow": "People Analytics • Talent Acquisition",
  "header.title": "Reporte Executivo de Vagas Estratégicas",
  "header.subtitle": "Dashboard executivo de mapeamento de vagas — editável.",
  "header.atualizacao": "30 / Jun / 2026",
  "header.responsavel": "Equipe de R&S",
  "plano.title": "Plano de Ação e Pontos Críticos / Atenção",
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

type State = {
  vagas: Vaga[];
  textos: Record<string, string>;
  loaded: boolean;
  setVagaMeta: (
    id: string,
    patch: Partial<Pick<Vaga, "nome" | "area" | "senioridade">>,
  ) => Promise<void>;
  setCfg: (id: string, patch: Partial<Cfg>) => Promise<void>;
  setResponsavel: (id: string, userId: string | null, nome: string) => Promise<void>;
  addResponsavelSecundario: (vagaId: string, userId: string) => Promise<void>;
  removeResponsavelSecundario: (vagaId: string, userId: string) => Promise<void>;
  setOverrides: (id: string, patch: Partial<Overrides>) => Promise<void>;
  addVaga: (v: Vaga) => Promise<void>;
  removeVaga: (id: string) => Promise<void>;
  upsertVagaFromImport: (
    id: string,
    data: Partial<Vaga> & { candidatos: Candidato[] },
  ) => Promise<void>;
  addCandidato: (vagaId: string, c: Candidato) => Promise<void>;
  updateCandidato: (
    vagaId: string,
    candId: string,
    patch: Partial<Candidato>,
    userEmail?: string,
  ) => Promise<void>;
  removeCandidato: (vagaId: string, candId: string) => Promise<void>;
  appendCandidatosToVaga: (vagaId: string, novos: Candidato[]) => Promise<void>;
  setTexto: (key: string, value: string) => Promise<void>;
  setStatusVaga: (id: string, status: StatusVaga) => Promise<void>;
  encerrarVaga: (
    id: string,
    status: "Finalizada" | "Congelada" | "Cancelada",
    motivo?: string,
  ) => Promise<void>;
  setVagaDates: (
    id: string,
    patch: Partial<Pick<Vaga, "dataAbertura" | "dataPrevistaShortlist" | "dataEnvioShortlist">>,
  ) => Promise<void>;
  resetAll: () => Promise<void>;
};

type Channel = {
  on: (
    type: string,
    filter: unknown,
    cb: (p: { eventType: string; new: unknown; old: unknown }) => void,
  ) => Channel;
  subscribe: () => unknown;
};
// untyped helper because generated types may not include the new tables yet
const db = supabase as unknown as {
  from: (t: string) => {
    select: (s?: string) => {
      order?: (
        col: string,
        opts: { ascending: boolean },
      ) => Promise<{ data: unknown[] | null; error: unknown }>;
    } & Promise<{ data: unknown[] | null; error: unknown }>;
    insert: (rows: unknown) => Promise<{ data: unknown; error: unknown }>;
    update: (patch: unknown) => {
      eq: (c: string, v: string) => Promise<{ data: unknown; error: unknown }>;
    };
    upsert: (rows: unknown) => Promise<{ data: unknown; error: unknown }>;
    delete: () => {
      eq: (c: string, v: string) => Promise<{ data: unknown; error: unknown }>;
      neq: (c: string, v: string) => Promise<{ data: unknown; error: unknown }>;
    };
  };
  channel: (n: string) => Channel;

  removeChannel: (c: unknown) => unknown;
};

type Row = {
  id: string;
  nome: string;
  area: string;
  senioridade: string;
  cfg: Cfg;
  candidatos: Candidato[];
  overrides: Overrides;
  ordem: number;
  responsavel_user_id?: string | null;
  status_vaga?: string | null;
  data_abertura?: string | null;
  data_prevista_shortlist?: string | null;
  data_envio_shortlist?: string | null;
  data_fechamento?: string | null;
  motivo_fechamento?: string | null;
};

function rowToVaga(r: Row): Vaga {
  return {
    id: r.id,
    nome: r.nome,
    area: r.area,
    senioridade: r.senioridade,
    cfg: r.cfg ?? ({} as Cfg),
    candidatos: Array.isArray(r.candidatos) ? r.candidatos : [],
    overrides: r.overrides ?? {},
    ordem: r.ordem ?? 0,
    responsavelUserId: r.responsavel_user_id ?? null,
    statusVaga: normalizarStatusVaga(r.status_vaga ?? null),
    dataAbertura: r.data_abertura ?? null,
    dataPrevistaShortlist: r.data_prevista_shortlist ?? null,
    dataEnvioShortlist: r.data_envio_shortlist ?? null,
    dataFechamento: r.data_fechamento ?? null,
    motivoFechamento: r.motivo_fechamento ?? null,
  };
}

export const useVagasStore = create<State>((set, get) => ({
  vagas: [],
  textos: {},
  loaded: false,

  setVagaMeta: async (id, patch) => {
    set((s) => ({ vagas: s.vagas.map((v) => (v.id === id ? { ...v, ...patch } : v)) }));
    await db.from("vagas").update(patch).eq("id", id);
  },

  setCfg: async (id, patch) => {
    const cur = get().vagas.find((v) => v.id === id);
    if (!cur) return;
    const cfg = { ...cur.cfg, ...patch };
    set((s) => ({ vagas: s.vagas.map((v) => (v.id === id ? { ...v, cfg } : v)) }));
    await db.from("vagas").update({ cfg }).eq("id", id);
  },

  setResponsavel: async (id, userId, nome) => {
    const cur = get().vagas.find((v) => v.id === id);
    if (!cur) return;
    const cfg = { ...cur.cfg, responsavel: nome || cur.cfg.responsavel };
    set((s) => ({
      vagas: s.vagas.map((v) => (v.id === id ? { ...v, cfg, responsavelUserId: userId } : v)),
    }));
    await db
      .from("vagas")
      .update({ cfg, responsavel_user_id: userId } as unknown as Record<string, unknown>)
      .eq("id", id);
    // Sincroniza vaga_access: garante papel 'principal' para o novo responsável
    if (userId) {
      await db
        .from("vaga_access")
        .upsert([{ vaga_id: id, user_id: userId, papel: "principal" }] as unknown as Record<
          string,
          unknown
        >);
    }
  },

  addResponsavelSecundario: async (vagaId, userId) => {
    const cur = get().vagas.find((v) => v.id === vagaId);
    if (!cur) return;
    if ((cur.responsaveisSecundarios ?? []).includes(userId)) return;
    if (cur.responsavelUserId === userId) return;
    set((s) => ({
      vagas: s.vagas.map((v) =>
        v.id === vagaId
          ? { ...v, responsaveisSecundarios: [...(v.responsaveisSecundarios ?? []), userId] }
          : v,
      ),
    }));
    await db
      .from("vaga_access")
      .upsert([{ vaga_id: vagaId, user_id: userId, papel: "secundario" }] as unknown as Record<
        string,
        unknown
      >);
  },

  removeResponsavelSecundario: async (vagaId, userId) => {
    set((s) => ({
      vagas: s.vagas.map((v) =>
        v.id === vagaId
          ? {
              ...v,
              responsaveisSecundarios: (v.responsaveisSecundarios ?? []).filter(
                (u) => u !== userId,
              ),
            }
          : v,
      ),
    }));
    // delete single row
    await (
      supabase as unknown as {
        from: (t: string) => {
          delete: () => {
            eq: (
              c: string,
              v: string,
            ) => {
              eq: (c: string, v: string) => { eq: (c: string, v: string) => Promise<unknown> };
            };
          };
        };
      }
    )
      .from("vaga_access")
      .delete()
      .eq("vaga_id", vagaId)
      .eq("user_id", userId)
      .eq("papel", "secundario");
  },

  setOverrides: async (id, patch) => {
    const cur = get().vagas.find((v) => v.id === id);
    if (!cur) return;
    const overrides = { ...(cur.overrides ?? {}), ...patch };
    set((s) => ({ vagas: s.vagas.map((v) => (v.id === id ? { ...v, overrides } : v)) }));
    await db.from("vagas").update({ overrides }).eq("id", id);
  },

  addVaga: async (v) => {
    const ordem = v.ordem ?? get().vagas.length;
    set((s) => ({ vagas: [...s.vagas, { ...v, ordem }] }));
    await db.from("vagas").insert({
      id: v.id,
      nome: v.nome,
      area: v.area,
      senioridade: v.senioridade,
      cfg: v.cfg,
      candidatos: v.candidatos,
      overrides: v.overrides ?? {},
      ordem,
      responsavel_user_id: v.responsavelUserId ?? null,
    });
  },

  removeVaga: async (id) => {
    set((s) => ({ vagas: s.vagas.filter((v) => v.id !== id) }));
    await db.from("vagas").delete().eq("id", id);
  },

  upsertVagaFromImport: async (id, data) => {
    const existing = get().vagas.find((v) => v.id === id);
    const merged: Vaga = existing
      ? { ...existing, ...data, candidatos: data.candidatos }
      : {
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
          overrides: {},
          ordem: get().vagas.length,
        };
    set((s) => {
      const idx = s.vagas.findIndex((v) => v.id === id);
      const copy = [...s.vagas];
      if (idx >= 0) copy[idx] = merged;
      else copy.push(merged);
      return { vagas: copy };
    });
    await db.from("vagas").upsert({
      id: merged.id,
      nome: merged.nome,
      area: merged.area,
      senioridade: merged.senioridade,
      cfg: merged.cfg,
      candidatos: merged.candidatos,
      overrides: merged.overrides ?? {},
      ordem: merged.ordem ?? 0,
      responsavel_user_id: merged.responsavelUserId ?? null,
    });
  },

  addCandidato: async (vagaId, c) => {
    const cur = get().vagas.find((v) => v.id === vagaId);
    if (!cur) return;
    const withId = ensureCandidatoId({ ...c, id: c.id ?? newCandidatoId() });
    const candidatos = [...cur.candidatos, withId];
    set((s) => ({ vagas: s.vagas.map((v) => (v.id === vagaId ? { ...v, candidatos } : v)) }));
    await db.from("vagas").update({ candidatos }).eq("id", vagaId);
  },

  updateCandidato: async (vagaId, candId, patch, userEmail) => {
    const cur = get().vagas.find((v) => v.id === vagaId);
    if (!cur) return;
    const candidatos = cur.candidatos.map((c) => {
      if ((c.id ?? "") !== candId) return c;
      const historico: HistoricoEntry[] = c.historico ? [...c.historico] : [];
      const now = new Date().toISOString();
      for (const [k, v] of Object.entries(patch)) {
        if (k === "historico") continue;
        const de = (c as unknown as Record<string, unknown>)[k];
        if (de !== v)
          historico.push({
            ts: now,
            user: userEmail ?? "—",
            campo: k,
            de: String(de ?? ""),
            para: String(v ?? ""),
          });
      }
      const merged = { ...c, ...patch, historico: historico.slice(-50) };
      // Manter status/statusOriginal em sincronia quando editar status
      if (patch.status && !patch.statusOriginal) merged.statusOriginal = patch.status;
      return merged;
    });
    set((s) => ({ vagas: s.vagas.map((v) => (v.id === vagaId ? { ...v, candidatos } : v)) }));
    await db.from("vagas").update({ candidatos }).eq("id", vagaId);
  },

  removeCandidato: async (vagaId, candId) => {
    const cur = get().vagas.find((v) => v.id === vagaId);
    if (!cur) return;
    const candidatos = cur.candidatos.filter((c) => (c.id ?? "") !== candId);
    set((s) => ({ vagas: s.vagas.map((v) => (v.id === vagaId ? { ...v, candidatos } : v)) }));
    await db.from("vagas").update({ candidatos }).eq("id", vagaId);
  },

  appendCandidatosToVaga: async (vagaId, novos) => {
    const cur = get().vagas.find((v) => v.id === vagaId);
    if (!cur) return;
    const candidatos = [...cur.candidatos, ...novos.map((c) => ensureCandidatoId(c))];
    set((s) => ({ vagas: s.vagas.map((v) => (v.id === vagaId ? { ...v, candidatos } : v)) }));
    await db.from("vagas").update({ candidatos }).eq("id", vagaId);
  },

  setTexto: async (key, value) => {
    set((s) => ({ textos: { ...s.textos, [key]: value } }));
    await db.from("textos").upsert({ key, value });
  },

  setStatusVaga: async (id, status) => {
    set((s) => ({ vagas: s.vagas.map((v) => (v.id === id ? { ...v, statusVaga: status } : v)) }));
    await db
      .from("vagas")
      .update({ status_vaga: status } as unknown as Record<string, unknown>)
      .eq("id", id);
  },

  encerrarVaga: async (id, status, motivo) => {
    const hoje = new Date().toISOString().slice(0, 10);
    set((s) => ({
      vagas: s.vagas.map((v) =>
        v.id === id
          ? { ...v, statusVaga: status, dataFechamento: hoje, motivoFechamento: motivo ?? null }
          : v,
      ),
    }));
    await db
      .from("vagas")
      .update({
        status_vaga: status,
        data_fechamento: hoje,
        motivo_fechamento: motivo ?? null,
      } as unknown as Record<string, unknown>)
      .eq("id", id);
  },

  setVagaDates: async (id, patch) => {
    set((s) => ({ vagas: s.vagas.map((v) => (v.id === id ? { ...v, ...patch } : v)) }));
    const row: Record<string, unknown> = {};
    if ("dataAbertura" in patch) row.data_abertura = patch.dataAbertura;
    if ("dataPrevistaShortlist" in patch) row.data_prevista_shortlist = patch.dataPrevistaShortlist;
    if ("dataEnvioShortlist" in patch) row.data_envio_shortlist = patch.dataEnvioShortlist;
    await db.from("vagas").update(row).eq("id", id);
  },

  resetAll: async () => {
    await db.from("vagas").delete().neq("id", "__never__");
    await db.from("textos").delete().neq("key", "__never__");
    set({ vagas: [], textos: {} });
    await seedIfEmpty(true);
  },
}));

let syncStarted = false;
let syncChannel: unknown = null;

export async function initSync() {
  if (syncStarted) return;
  syncStarted = true;

  const [vagasRes, textosRes, accessRes] = await Promise.all([
    db.from("vagas").select("*"),
    db.from("textos").select("*"),
    db.from("vaga_access").select("*"),
  ]);
  const vagasRows = ((vagasRes as unknown as { data: Row[] | null }).data ?? []).sort(
    (a, b) => (a.ordem ?? 0) - (b.ordem ?? 0),
  );
  const textosRows =
    (textosRes as unknown as { data: { key: string; value: string }[] | null }).data ?? [];
  const accessRows =
    (accessRes as unknown as { data: { vaga_id: string; user_id: string; papel: string }[] | null })
      .data ?? [];

  const secundariosPorVaga = new Map<string, string[]>();
  for (const a of accessRows) {
    if (a.papel !== "secundario") continue;
    const arr = secundariosPorVaga.get(a.vaga_id) ?? [];
    if (!arr.includes(a.user_id)) arr.push(a.user_id);
    secundariosPorVaga.set(a.vaga_id, arr);
  }

  useVagasStore.setState({
    vagas: vagasRows
      .map(rowToVaga)
      .map((v) => ({ ...v, responsaveisSecundarios: secundariosPorVaga.get(v.id) ?? [] })),
    textos: Object.fromEntries(textosRows.map((r) => [r.key, r.value])),
    loaded: true,
  });

  await seedIfEmpty(false);

  syncChannel = db
    .channel("dashboard-sync")
    .on(
      "postgres_changes" as never,
      { event: "*", schema: "public", table: "vagas" } as never,
      (payload) => {
        if (payload.eventType === "DELETE") {
          const id = (payload.old as { id: string }).id;
          useVagasStore.setState((s) => ({ vagas: s.vagas.filter((v) => v.id !== id) }));
        } else {
          const row = payload.new as Row;
          useVagasStore.setState((s) => {
            const idx = s.vagas.findIndex((v) => v.id === row.id);
            const incoming = rowToVaga(row);
            const existing = idx >= 0 ? s.vagas[idx] : null;
            if (existing && existing.candidatos.length > incoming.candidatos.length) {
              incoming.candidatos = existing.candidatos;
            }
            // preserve local secundarios list — mantido via canal vaga_access
            incoming.responsaveisSecundarios = existing?.responsaveisSecundarios ?? [];
            const copy = [...s.vagas];
            if (idx >= 0) copy[idx] = incoming;
            else copy.push(incoming);
            copy.sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
            return { vagas: copy };
          });
        }
      },
    )
    .on(
      "postgres_changes" as never,
      { event: "*", schema: "public", table: "vaga_access" } as never,
      (payload) => {
        const applyDelta = (vagaId: string, userId: string, papel: string, remove: boolean) => {
          if (papel !== "secundario") return;
          useVagasStore.setState((s) => ({
            vagas: s.vagas.map((v) => {
              if (v.id !== vagaId) return v;
              const cur = v.responsaveisSecundarios ?? [];
              const next = remove
                ? cur.filter((u) => u !== userId)
                : cur.includes(userId)
                  ? cur
                  : [...cur, userId];
              return { ...v, responsaveisSecundarios: next };
            }),
          }));
        };
        if (payload.eventType === "DELETE") {
          const old = payload.old as { vaga_id: string; user_id: string; papel: string };
          applyDelta(old.vaga_id, old.user_id, old.papel, true);
        } else {
          const row = payload.new as { vaga_id: string; user_id: string; papel: string };
          applyDelta(row.vaga_id, row.user_id, row.papel, false);
        }
      },
    )
    .on(
      "postgres_changes" as never,
      { event: "*", schema: "public", table: "textos" } as never,
      (payload) => {
        if (payload.eventType === "DELETE") {
          const key = (payload.old as { key: string }).key;
          useVagasStore.setState((s) => {
            const t = { ...s.textos };
            delete t[key];
            return { textos: t };
          });
        } else {
          const row = payload.new as { key: string; value: string };
          useVagasStore.setState((s) => ({ textos: { ...s.textos, [row.key]: row.value } }));
        }
      },
    )
    .subscribe();
}

export function teardownSync() {
  if (syncChannel) db.removeChannel(syncChannel);
  syncChannel = null;
  syncStarted = false;
}

async function seedIfEmpty(force: boolean) {
  const s = useVagasStore.getState();
  if (!force && (s.vagas.length > 0 || Object.keys(s.textos).length > 0)) return;
  const vagasIns = SEED_VAGAS.map((v, i) => ({
    id: v.id,
    nome: v.nome,
    area: v.area,
    senioridade: v.senioridade,
    cfg: v.cfg,
    candidatos: v.candidatos,
    overrides: {},
    ordem: i,
  }));
  const textosIns = Object.entries(SEED_TEXTOS).map(([key, value]) => ({ key, value }));
  // Silently fails for non-editors due to RLS — fine.
  await Promise.all([db.from("vagas").upsert(vagasIns), db.from("textos").upsert(textosIns)]);
  const [vagasRes, textosRes] = await Promise.all([
    db.from("vagas").select("*"),
    db.from("textos").select("*"),
  ]);
  const vagasRows = ((vagasRes as unknown as { data: Row[] | null }).data ?? []).sort(
    (a, b) => (a.ordem ?? 0) - (b.ordem ?? 0),
  );
  const textosRows =
    (textosRes as unknown as { data: { key: string; value: string }[] | null }).data ?? [];
  useVagasStore.setState({
    vagas: vagasRows.map(rowToVaga),
    textos: Object.fromEntries(textosRows.map((r) => [r.key, r.value])),
  });
}

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 40) || `vaga-${Date.now()}`
  );
}
