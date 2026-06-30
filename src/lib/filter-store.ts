import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Vaga } from "./vagas-store";

export const RH_TODOS = "__todos__";
export const RH_NAO_INFORMADO = "Responsável não informado";

type FilterState = {
  responsavelRH: string; // RH_TODOS or specific name
  modoEdicao: boolean;
  setResponsavelRH: (v: string) => void;
  setModoEdicao: (v: boolean) => void;
};

export const useFilters = create<FilterState>()(
  persist(
    (set) => ({
      responsavelRH: RH_TODOS,
      modoEdicao: false,
      setResponsavelRH: (v) => set({ responsavelRH: v }),
      setModoEdicao: (v) => set({ modoEdicao: v }),
    }),
    { name: "talent-filters" },
  ),
);

export function normalizaResponsavel(s: string | undefined | null): string {
  const v = (s ?? "").trim();
  if (!v || v === "—" || v === "-" || v.toLowerCase() === "não informado") {
    return RH_NAO_INFORMADO;
  }
  return v;
}

export function listaResponsaveis(vagas: Vaga[]): string[] {
  const set = new Set<string>();
  vagas.forEach((v) => set.add(normalizaResponsavel(v.cfg.responsavel)));
  return Array.from(set).sort((a, b) => {
    if (a === RH_NAO_INFORMADO) return 1;
    if (b === RH_NAO_INFORMADO) return -1;
    return a.localeCompare(b, "pt-BR");
  });
}

export function filtraVagasPorResponsavel(vagas: Vaga[], responsavel: string): Vaga[] {
  if (responsavel === RH_TODOS) return vagas;
  return vagas.filter((v) => normalizaResponsavel(v.cfg.responsavel) === responsavel);
}
