import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { initSync, useVagasStore } from "@/lib/vagas-store";
import { initListsFromTextos } from "@/lib/lists-store";
import { useAuth } from "@/lib/auth-store";
import { useFilters, filtraVagasPorResponsavel, filtraVagasPorSituacao } from "@/lib/filter-store";
import { useProfiles } from "@/lib/profiles-store";
import { Consolidado } from "@/components/dashboard/Consolidado";
import { VagaDetail } from "@/components/dashboard/VagaDetail";

import { AdminUsers } from "@/components/dashboard/AdminUsers";
import { Configuracoes } from "@/components/dashboard/Configuracoes";
import { ImportacaoPage } from "@/components/dashboard/ImportacaoPage";
import { MapeamentoGeral } from "@/components/dashboard/MapeamentoGeral";
import { KanbanVagas } from "@/components/dashboard/KanbanVagas";
import { AppSidebar, type ViewKey } from "@/components/dashboard/AppSidebar";
import { GlobalFilters } from "@/components/dashboard/GlobalFilters";
import { NovaVagaDialog } from "@/components/dashboard/NovaVagaDialog";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Reporte Executivo de Vagas Estratégicas" },
      {
        name: "description",
        content:
          "Dashboard executivo de Talent Acquisition: importe planilhas, filtre por responsável RH e exporte relatórios.",
      },
    ],
  }),
  component: Page,
});

function Page() {
  const navigate = useNavigate();
  const { ready, userId, init, isWriter, isRecruiter } = useAuth();
  const vagas = useVagasStore((s) => s.vagas);
  const loaded = useVagasStore((s) => s.loaded);
  const responsavel = useFilters((s) => s.responsavelRH);
  const modo = useFilters((s) => s.modoEdicao);
  const loadProfiles = useProfiles((s) => s.load);
  const profilesLoaded = useProfiles((s) => s.loaded);

  const [view, setView] = useState<ViewKey>({ kind: "vagas" });
  const [openNova, setOpenNova] = useState(false);

  useEffect(() => {
    init();
  }, [init]);
  // Redireciona a rota antiga "exec" (Painel de Gestão de Vagas) para a tela unificada.
  useEffect(() => {
    if (view.kind === "exec") setView({ kind: "vagas" });
  }, [view]);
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

  if (!ready || !userId || !loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
        Carregando dashboard…
      </div>
    );
  }

  // Se recrutador tentar abrir vaga que não é dele, bloqueia
  const vagaAtiva =
    view.kind === "vaga" ? (vagasFiltradas.find((v) => v.id === view.id) ?? null) : null;
  const vagaBloqueada = view.kind === "vaga" && !vagaAtiva && vagas.some((v) => v.id === view.id);

  return (
    <div className="min-h-screen bg-background flex">
      <AppSidebar view={view} onChange={setView} vagasFiltradas={vagasFiltradas} />
      <div className="flex-1 min-w-0 flex flex-col">
        <GlobalFilters vagasAcessiveis={vagasAcessiveis} />
        <main className="flex-1 px-4 md:px-8 py-6 md:py-8">
          {(view.kind === "exec" || view.kind === "vagas") && (
            <Consolidado
              vagas={vagasFiltradas}
              vagasAcessiveis={vagasAcessiveis}
              onOpenVaga={(id) => setView({ kind: "vaga", id })}
              onGoToImportacao={() => setView({ kind: "importacao" })}
            />
          )}

          {view.kind === "importacao" && <ImportacaoPage vagasFiltradas={vagasFiltradas} />}
          {view.kind === "mapeamento" && <MapeamentoGeral vagas={vagasFiltradas} />}
          {view.kind === "kanban" && <KanbanVagas vagas={vagasFiltradas} />}
          {view.kind === "admin" && <AdminUsers />}
          {view.kind === "config" && <Configuracoes />}
          {view.kind === "vaga" &&
            (vagaAtiva ? (
              <VagaDetail key={vagaAtiva.id} vaga={vagaAtiva} />
            ) : vagaBloqueada ? (
              <div className="card-elev p-10 text-center text-sm text-muted-foreground">
                Você não tem acesso a esta vaga. Ela pertence a outro Responsável RH.
              </div>
            ) : (
              <div className="card-elev p-10 text-center text-sm text-muted-foreground">
                Vaga não encontrada — pode ter sido removida ou está fora do filtro atual.
              </div>
            ))}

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
