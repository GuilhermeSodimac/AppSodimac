import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Vaga } from "./vagas-store";
import type { Profile } from "./profiles-store";

export const RH_TODOS = "__todos__";
export const RH_NAO_INFORMADO = "Responsável não informado";

export type SituacaoVaga = "ativas" | "todas" | "congeladas" | "canceladas" | "finalizadas";
export type SituacaoCategoria = "ativa" | "congelada" | "cancelada" | "finalizada";

type FilterState = {
  responsavelRH: string;
  modoEdicao: boolean;
  situacaoVaga: SituacaoVaga;
  setResponsavelRH: (v: string) => void;
  setModoEdicao: (v: boolean) => void;
  setSituacaoVaga: (v: SituacaoVaga) => void;
};

export const useFilters = create<FilterState>()(
  persist(
    (set) => ({
      responsavelRH: RH_TODOS,
      modoEdicao: false,
      situacaoVaga: "ativas",
      setResponsavelRH: (v) => set({ responsavelRH: v }),
      setModoEdicao: (v) => set({ modoEdicao: v }),
      setSituacaoVaga: (v) => set({ situacaoVaga: v }),
    }),
    { name: "talent-filters" },
  ),
);

/** Classifica a vaga em uma categoria de situação, com base no statusVaga ou dataFechamento. */
export function situacaoDaVaga(v: Vaga): SituacaoCategoria {
  const s = v.statusVaga;
  if (s === "Finalizada") return "finalizada";
  if (s === "Congelada") return "congelada";
  if (s === "Cancelada") return "cancelada";
  // Fallback pelo dataFechamento (compat com registros antigos)
  if (v.dataFechamento) return "finalizada";
  return "ativa";
}

export function filtraVagasPorSituacao(vagas: Vaga[], situacao: SituacaoVaga): Vaga[] {
  if (situacao === "todas") return vagas;
  const alvo: SituacaoCategoria =
    situacao === "ativas" ? "ativa" :
    situacao === "congeladas" ? "congelada" :
    situacao === "canceladas" ? "cancelada" : "finalizada";
  return vagas.filter((v) => situacaoDaVaga(v) === alvo);
}

export function contaSituacoes(vagas: Vaga[]): Record<SituacaoCategoria, number> {
  const r: Record<SituacaoCategoria, number> = { ativa: 0, congelada: 0, cancelada: 0, finalizada: 0 };
  for (const v of vagas) r[situacaoDaVaga(v)]++;
  return r;
}

export function normalizaResponsavel(s: string | undefined | null): string {
  const v = (s ?? "").trim();
  if (!v || v === "—" || v === "-" || v.toLowerCase() === "não informado") return RH_NAO_INFORMADO;
  return v;
}

/** Nome legível do responsável: se houver profile vinculado usa o nome; senão usa o snapshot em cfg. */
export function nomeResponsavel(vaga: Vaga, profiles: Profile[]): string {
  if (vaga.responsavelUserId) {
    const p = profiles.find((x) => x.user_id === vaga.responsavelUserId);
    if (p) return p.nome || p.email;
  }
  return normalizaResponsavel(vaga.cfg?.responsavel);
}

export function listaResponsaveisDeProfiles(profiles: Profile[]): Profile[] {
  return profiles.filter((p) => p.status === "ativo").sort((a, b) => (a.nome || a.email).localeCompare(b.nome || b.email, "pt-BR"));
}

/** Fallback: lista responsáveis com base nos snapshots das vagas (para importações antigas). */
export function listaResponsaveisTexto(vagas: Vaga[]): string[] {
  const set = new Set<string>();
  vagas.forEach((v) => set.add(normalizaResponsavel(v.cfg?.responsavel)));
  return Array.from(set).sort((a, b) => {
    if (a === RH_NAO_INFORMADO) return 1;
    if (b === RH_NAO_INFORMADO) return -1;
    return a.localeCompare(b, "pt-BR");
  });
}

// Compat alias
export const listaResponsaveis = listaResponsaveisTexto;

export function filtraVagasPorResponsavel(vagas: Vaga[], responsavel: string): Vaga[] {
  if (responsavel === RH_TODOS) return vagas;
  return vagas.filter((v) => normalizaResponsavel(v.cfg?.responsavel) === responsavel);
}

export function isResponsavelDaVaga(v: Vaga, userId: string): boolean {
  if (v.responsavelUserId === userId) return true;
  return (v.responsaveisSecundarios ?? []).includes(userId);
}

export function filtraVagasPorUserId(vagas: Vaga[], userId: string): Vaga[] {
  return vagas.filter((v) => isResponsavelDaVaga(v, userId));
}
