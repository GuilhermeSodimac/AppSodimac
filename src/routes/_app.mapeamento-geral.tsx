import { createFileRoute } from "@tanstack/react-router";
import { MapeamentoGeral } from "@/components/dashboard/MapeamentoGeral";
import { useVagasVisiveis } from "@/lib/use-vagas-visiveis";

export const Route = createFileRoute("/_app/mapeamento-geral")({
  head: () => ({
    meta: [
      { title: "Mapeamento Geral — Reporte Executivo" },
      { name: "description", content: "Mapeamento consolidado de candidatos por vaga." },
    ],
  }),
  component: MapeamentoPage,
});

function MapeamentoPage() {
  const { vagasFiltradas } = useVagasVisiveis();
  return <MapeamentoGeral vagas={vagasFiltradas} />;
}
