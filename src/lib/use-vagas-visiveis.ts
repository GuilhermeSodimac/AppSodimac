import { useMemo } from "react";
import { useVagasStore, type Vaga } from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
import { useFilters, filtraVagasPorResponsavel, filtraVagasPorSituacao } from "@/lib/filter-store";

export function useVagasVisiveis(): { vagasAcessiveis: Vaga[]; vagasFiltradas: Vaga[] } {
  const vagas = useVagasStore((s) => s.vagas);
  const { userId, isRecruiter } = useAuth();
  const responsavel = useFilters((s) => s.responsavelRH);
  const situacao = useFilters((s) => s.situacaoVaga);

  const vagasAcessiveis = useMemo(
    () =>
      isRecruiter
        ? vagas.filter(
            (v) =>
              v.responsavelUserId === userId || (v.responsaveisSecundarios ?? []).includes(userId!),
          )
        : vagas,
    [vagas, isRecruiter, userId],
  );

  const vagasFiltradas = useMemo(() => {
    const porResp = filtraVagasPorResponsavel(vagasAcessiveis, responsavel);
    return filtraVagasPorSituacao(porResp, situacao);
  }, [vagasAcessiveis, responsavel, situacao]);

  return { vagasAcessiveis, vagasFiltradas };
}
