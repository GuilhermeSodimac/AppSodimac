import { useMemo, useState } from "react";
import {
  Search,
  ChevronRight,
  LayoutDashboard,
  Upload,
  Users,
  Settings,
  KanbanSquare,
  Table2,
} from "lucide-react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useVagasStore, type Vaga } from "@/lib/vagas-store";
import { useFilters, normalizaResponsavel } from "@/lib/filter-store";
import { ativos } from "@/lib/vagas-data";

type NavPath =
  | "/gestao-de-vagas"
  | "/kanban-de-vagas"
  | "/mapeamento-geral"
  | "/importacao"
  | "/administracao"
  | "/parametros-do-sistema";

const NAV: {
  to: NavPath;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { to: "/gestao-de-vagas", label: "Gestão de Vagas", icon: LayoutDashboard },
  { to: "/kanban-de-vagas", label: "Kanban de Vagas", icon: KanbanSquare },
  { to: "/mapeamento-geral", label: "Mapeamento Geral", icon: Table2 },
  { to: "/importacao", label: "Importação", icon: Upload },
  { to: "/administracao", label: "Administração", icon: Users },
  { to: "/parametros-do-sistema", label: "Parâmetros do Sistema", icon: Settings },
];

function critTone(c: string) {
  if (c === "Crítica") return "bg-danger";
  if (c === "Alta") return "bg-warn";
  if (c === "Média") return "bg-info";
  return "bg-muted-foreground/40";
}

export function AppSidebar({ vagasFiltradas }: { vagasFiltradas: Vaga[] }) {
  const allVagas = useVagasStore((s) => s.vagas);
  const responsavel = useFilters((s) => s.responsavelRH);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const navigate = useNavigate();

  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const vagaMatch = pathname.match(/^\/vaga\/(.+)$/);
  const activeVagaId = vagaMatch ? decodeURIComponent(vagaMatch[1]) : null;

  const listaVagas = useMemo(() => {
    const term = busca.trim().toLowerCase();
    return vagasFiltradas.filter((v) => {
      if (term && !v.nome.toLowerCase().includes(term) && !v.area.toLowerCase().includes(term))
        return false;
      if (filtroStatus !== "todos" && v.cfg.criticidade !== filtroStatus) return false;
      return true;
    });
  }, [vagasFiltradas, busca, filtroStatus]);

  return (
    <aside className="hidden md:flex md:flex-col w-72 shrink-0 border-r border-border bg-card h-screen sticky top-0">
      <div className="px-5 py-5 border-b border-border flex items-center gap-3">
        <div className="h-9 w-9 rounded-lg navy-grad" />
        <div>
          <div className="text-sm font-semibold leading-tight">Talent Analytics</div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Reporte executivo
          </div>
        </div>
      </div>

      <nav className="px-3 py-3 space-y-0.5">
        {NAV.map((n) => {
          const Icon = n.icon;
          const active = pathname === n.to || (n.to === "/gestao-de-vagas" && !!vagaMatch);
          return (
            <Link
              key={n.to}
              to={n.to}
              className={`w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm transition ${active ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-muted"}`}
            >
              <Icon className="h-4 w-4" />
              {n.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-4 pt-3 pb-2 flex items-center justify-between">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
          Vagas {responsavel !== "__todos__" ? "(filtradas)" : ""}
        </div>
        <div className="text-[10px] text-muted-foreground tabular-nums">
          {listaVagas.length}/{allVagas.length}
        </div>
      </div>

      <div className="px-3 space-y-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar vaga..."
            className="w-full rounded-md border border-input bg-background pl-8 pr-2 py-1.5 text-xs outline-none focus:border-primary"
          />
        </div>
        <select
          value={filtroStatus}
          onChange={(e) => setFiltroStatus(e.target.value)}
          className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs outline-none"
        >
          <option value="todos">Toda criticidade</option>
          <option value="Crítica">Crítica</option>
          <option value="Alta">Alta</option>
          <option value="Média">Média</option>
          <option value="Baixa">Baixa</option>
        </select>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1.5">
        {listaVagas.map((v) => {
          const at = ativos(v.candidatos);
          const active = v.id === activeVagaId;
          return (
            <Link
              key={v.id}
              to="/vaga/$id"
              params={{ id: v.id }}
              className={`w-full text-left rounded-md border p-2.5 transition block ${active ? "border-primary bg-primary/5" : "border-border hover:border-primary/40 hover:bg-muted/50"}`}
            >
              <div className="flex items-start gap-2">
                <span className={`mt-1 h-2 w-2 rounded-full ${critTone(v.cfg.criticidade)}`} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{v.nome}</div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {normalizaResponsavel(v.cfg.responsavel)}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground tabular-nums">
                    <span>{v.candidatos.length} map.</span>
                    <span>•</span>
                    <span className="text-success font-medium">{at} ativos</span>
                  </div>
                </div>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground mt-1" />
              </div>
            </Link>
          );
        })}
        {!listaVagas.length && (
          <div className="text-xs text-muted-foreground text-center py-6 px-2">
            Nenhuma vaga encontrada.
          </div>
        )}
      </div>

      <div className="border-t border-border p-3">
        <button
          onClick={() => navigate({ to: "/administracao" })}
          className="w-full flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <Settings className="h-3.5 w-3.5" /> Configurações & Usuários
        </button>
      </div>
    </aside>
  );
}
