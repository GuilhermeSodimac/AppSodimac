import { createFileRoute } from "@tanstack/react-router";
import { Configuracoes } from "@/components/dashboard/Configuracoes";

export const Route = createFileRoute("/_app/parametros-do-sistema")({
  head: () => ({
    meta: [
      { title: "Parâmetros do Sistema — Reporte Executivo" },
      { name: "description", content: "Configurações e parâmetros do sistema." },
    ],
  }),
  component: Configuracoes,
});
