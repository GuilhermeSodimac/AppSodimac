import { createFileRoute } from "@tanstack/react-router";
import { KanbanVagas } from "@/components/dashboard/KanbanVagas";
import { useVagasVisiveis } from "@/lib/use-vagas-visiveis";

export const Route = createFileRoute("/_app/kanban-de-vagas")({
  head: () => ({
    meta: [
      { title: "Kanban de Vagas — Reporte Executivo" },
      { name: "description", content: "Fluxo operacional das vagas em formato Kanban." },
    ],
  }),
  component: KanbanPage,
});

function KanbanPage() {
  const { vagasFiltradas } = useVagasVisiveis();
  return <KanbanVagas vagas={vagasFiltradas} />;
}
