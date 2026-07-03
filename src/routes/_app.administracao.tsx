import { createFileRoute } from "@tanstack/react-router";
import { AdminUsers } from "@/components/dashboard/AdminUsers";

export const Route = createFileRoute("/_app/administracao")({
  head: () => ({
    meta: [
      { title: "Administração — Reporte Executivo" },
      { name: "description", content: "Administração de usuários e permissões." },
    ],
  }),
  component: AdminUsers,
});
