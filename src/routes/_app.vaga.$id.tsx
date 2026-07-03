import { createFileRoute } from "@tanstack/react-router";
import { VagaDetail } from "@/components/dashboard/VagaDetail";
import { useVagasStore } from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
import { useVagasVisiveis } from "@/lib/use-vagas-visiveis";

export const Route = createFileRoute("/_app/vaga/$id")({
  component: VagaRoute,
});

function VagaRoute() {
  const { id } = Route.useParams();
  const { vagasFiltradas } = useVagasVisiveis();
  const allVagas = useVagasStore((s) => s.vagas);
  const { isRecruiter, userId } = useAuth();

  const vagaAtiva = vagasFiltradas.find((v) => v.id === id) ?? null;
  const existe = allVagas.some((v) => v.id === id);
  const bloqueada =
    !vagaAtiva &&
    existe &&
    isRecruiter &&
    !allVagas.some(
      (v) =>
        v.id === id &&
        (v.responsavelUserId === userId || (v.responsaveisSecundarios ?? []).includes(userId!)),
    );

  if (vagaAtiva) return <VagaDetail key={vagaAtiva.id} vaga={vagaAtiva} />;
  if (bloqueada) {
    return (
      <div className="card-elev p-10 text-center text-sm text-muted-foreground">
        Você não tem acesso a esta vaga. Ela pertence a outro Responsável RH.
      </div>
    );
  }
  // pode existir mas estar fora do filtro atual (ou não existir)
  const outroEscopo = existe;
  return (
    <div className="card-elev p-10 text-center text-sm text-muted-foreground">
      {outroEscopo
        ? "Esta vaga existe mas está fora do filtro atual (situação/responsável). Ajuste os filtros para visualizá-la."
        : "Vaga não encontrada — pode ter sido removida."}
    </div>
  );
}
