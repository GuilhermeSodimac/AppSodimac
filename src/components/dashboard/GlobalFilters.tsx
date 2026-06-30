import { useEffect, useState } from "react";
import { Eye, Pencil } from "lucide-react";
import { useAuth } from "@/lib/auth-store";
import { useFilters, listaResponsaveis, RH_TODOS } from "@/lib/filter-store";
import { useVagasStore } from "@/lib/vagas-store";
import { useProfiles } from "@/lib/profiles-store";

export function GlobalFilters() {
  const vagas = useVagasStore((s) => s.vagas);
  const responsavel = useFilters((s) => s.responsavelRH);
  const setResponsavel = useFilters((s) => s.setResponsavelRH);
  const modo = useFilters((s) => s.modoEdicao);
  const setModo = useFilters((s) => s.setModoEdicao);
  const { email, role, isEditor, signOut } = useAuth();
  const profilesLoaded = useProfiles((s) => s.loaded);
  const loadProfiles = useProfiles((s) => s.load);
  const meProfile = useProfiles((s) => s.profiles.find((p) => p.email === email));
  const [showNotice, setShowNotice] = useState(false);

  useEffect(() => { if (!profilesLoaded) loadProfiles(); }, [profilesLoaded, loadProfiles]);

  const responsaveis = listaResponsaveis(vagas);

  function saveAndShow() {
    setShowNotice(true);
    setTimeout(() => setShowNotice(false), 2200);
  }

  return (
    <div className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <div className="px-4 md:px-8 py-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs">
          <label className="text-muted-foreground uppercase tracking-wider text-[10px]">Responsável RH</label>
          <select
            value={responsavel}
            onChange={(e) => setResponsavel(e.target.value)}
            className="rounded-md border border-input bg-background px-2.5 py-1.5 text-xs outline-none focus:border-primary min-w-[200px]"
          >
            <option value={RH_TODOS}>Todos os responsáveis</option>
            {responsaveis.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          {responsavel !== RH_TODOS && (
            <span className="hidden md:inline text-xs text-muted-foreground">
              Visualizando vagas de: <strong className="text-foreground">{responsavel}</strong>
            </span>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {isEditor && (
            <button
              onClick={() => { setModo(!modo); saveAndShow(); }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${modo ? "bg-primary text-primary-foreground" : "border border-input text-foreground hover:bg-muted"}`}
            >
              {modo ? <Pencil className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {modo ? "Modo Edição" : "Modo Visualização"}
            </button>
          )}
          {email && (
            <div className="text-xs flex items-center gap-2 border-l pl-3">
              <div className="text-right hidden md:block">
                <div className="font-medium leading-tight">{meProfile?.nome || email}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  {role === "admin" ? "Administrador" : role === "editor" ? "Editor" : "Visualizador"}
                </div>
              </div>
              <span className={`text-[10px] rounded-full px-2 py-0.5 ${role === "admin" ? "bg-primary/15 text-primary" : role === "editor" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
                {role}
              </span>
              <button onClick={() => signOut()} className="text-muted-foreground hover:text-foreground text-xs">Sair</button>
            </div>
          )}
        </div>

        {showNotice && (
          <div className="w-full text-[11px] text-success">
            {modo ? "Modo Edição ativado — clique nos textos ou nos lápis para alterar." : "Modo Visualização ativado."}
          </div>
        )}
      </div>
    </div>
  );
}
