import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { initSync, useVagasStore } from "@/lib/vagas-store";
import { initListsFromTextos } from "@/lib/lists-store";
import { useAuth } from "@/lib/auth-store";
import { useFilters } from "@/lib/filter-store";
import { useProfiles } from "@/lib/profiles-store";
import { AppSidebar } from "@/components/dashboard/AppSidebar";
import { GlobalFilters } from "@/components/dashboard/GlobalFilters";
import { NovaVagaDialog } from "@/components/dashboard/NovaVagaDialog";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useVagasVisiveis } from "@/lib/use-vagas-visiveis";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  const navigate = useNavigate();
  const { ready, userId, init, isWriter } = useAuth();
  const loaded = useVagasStore((s) => s.loaded);
  const modo = useFilters((s) => s.modoEdicao);
  const loadProfiles = useProfiles((s) => s.load);
  const profilesLoaded = useProfiles((s) => s.loaded);

  const [openNova, setOpenNova] = useState(false);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (!ready) return;
    if (!userId) {
      navigate({ to: "/auth" });
      return;
    }
    initSync();
    if (!profilesLoaded) loadProfiles();
  }, [ready, userId, navigate, profilesLoaded, loadProfiles]);

  useEffect(() => {
    if (loaded) initListsFromTextos();
  }, [loaded]);

  const { vagasAcessiveis, vagasFiltradas } = useVagasVisiveis();

  if (!ready || !userId || !loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
        Carregando dashboard…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      <AppSidebar vagasFiltradas={vagasFiltradas} />
      <div className="flex-1 min-w-0 flex flex-col">
        <GlobalFilters vagasAcessiveis={vagasAcessiveis} />
        <main className="flex-1 px-4 md:px-8 py-6 md:py-8">
          <Outlet />
          <footer className="mt-16 border-t border-border pt-6 text-xs text-muted-foreground flex justify-between gap-3 flex-wrap">
            <span>
              Dados sincronizados em tempo real. Filtros e modo edição persistem por usuário.
            </span>
            {isWriter && modo && (
              <Button size="sm" variant="outline" onClick={() => setOpenNova(true)}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Nova vaga
              </Button>
            )}
          </footer>
        </main>
      </div>
      <NovaVagaDialog open={openNova} onClose={() => setOpenNova(false)} />
    </div>
  );
}
