import { createFileRoute } from "@tanstack/react-router";
import { Consolidado } from "@/components/dashboard/Consolidado";
import { useVagasVisiveis } from "@/lib/use-vagas-visiveis";
import { useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/gestao-de-vagas")({
  head: () => ({
    meta: [
      { title: "Gestão de Vagas — Reporte Executivo" },
      { name: "description", content: "Resumo executivo, overview por recrutador e lista de vagas." },
    ],
  }),
  component: GestaoDeVagasPage,
});

function GestaoDeVagasPage() {
  const navigate = useNavigate();
  const { vagasAcessiveis, vagasFiltradas } = useVagasVisiveis();
  return (
    <Consolidado
      vagas={vagasFiltradas}
      vagasAcessiveis={vagasAcessiveis}
      onOpenVaga={(id) => navigate({ to: "/vaga/$id", params: { id } })}
      onGoToImportacao={() => navigate({ to: "/importacao" })}
    />
  );
}
