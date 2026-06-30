import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useVagasStore } from "@/lib/vagas-store";
import { Consolidado } from "@/components/dashboard/Consolidado";
import { VagaDetail } from "@/components/dashboard/VagaDetail";
import { PlanoAcao } from "@/components/dashboard/PlanoAcao";
import { Toolbar } from "@/components/dashboard/Toolbar";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Reporte Executivo de Vagas Estratégicas" },
      { name: "description", content: "Dashboard editável de Talent Acquisition: importe sua planilha e gere relatórios em PowerPoint." },
      { property: "og:title", content: "Reporte Executivo de Vagas Estratégicas" },
      { property: "og:description", content: "Dashboard executivo de People Analytics — importe planilhas, edite e exporte." },
    ],
  }),
  component: Page,
});

function Page() {
  const vagas = useVagasStore((s) => s.vagas);
  const [tab, setTab] = useState<string>("consolidado");

  const tabs = [
    { id: "consolidado", label: "Visão Executiva" },
    ...vagas.map((v) => ({ id: v.id, label: v.nome })),
    { id: "plano", label: "Plano de Ação" },
  ];

  const active = tabs.find((t) => t.id === tab) ? tab : "consolidado";
  const vagaAtiva = vagas.find((v) => v.id === active);

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="flex items-center justify-between py-3 gap-4">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg navy-grad" />
              <div>
                <div className="text-sm font-semibold leading-tight">Talent Analytics</div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Reporte executivo</div>
              </div>
            </div>
            <Toolbar />
          </div>
          <div className="flex gap-1 overflow-x-auto pb-2">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`shrink-0 rounded-md px-3 py-1.5 text-sm transition ${active === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 md:px-8 py-8 md:py-10">
        {active === "consolidado" && <Consolidado />}
        {active === "plano" && <PlanoAcao />}
        {vagaAtiva && <VagaDetail key={vagaAtiva.id} vaga={vagaAtiva} />}

        <footer className="mt-16 border-t border-border pt-6 text-xs text-muted-foreground">
          Os dados ficam salvos no seu navegador. Use "Importar planilha" para atualizar a partir de um Excel, ou "Exportar PowerPoint" para gerar o reporte editável.
        </footer>
      </main>
    </div>
  );
}
