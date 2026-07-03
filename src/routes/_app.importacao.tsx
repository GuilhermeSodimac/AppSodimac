import { createFileRoute } from "@tanstack/react-router";
import { ImportacaoPage } from "@/components/dashboard/ImportacaoPage";
import { useVagasVisiveis } from "@/lib/use-vagas-visiveis";

export const Route = createFileRoute("/_app/importacao")({
  head: () => ({
    meta: [
      { title: "Importação — Reporte Executivo" },
      { name: "description", content: "Importação de planilhas de vagas e candidatos." },
    ],
  }),
  component: ImportacaoRoute,
});

function ImportacaoRoute() {
  const { vagasFiltradas } = useVagasVisiveis();
  return <ImportacaoPage vagasFiltradas={vagasFiltradas} />;
}
