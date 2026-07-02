import { useEffect, useMemo, useState } from "react";
import { Eye, Pencil, Lock } from "lucide-react";
import { useAuth } from "@/lib/auth-store";
import { useFilters, listaResponsaveisDeProfiles, RH_TODOS, contaSituacoes, type SituacaoVaga } from "@/lib/filter-store";
import { useProfiles } from "@/lib/profiles-store";
import type { Vaga } from "@/lib/vagas-store";

export function GlobalFilters({ vagasAcessiveis }: { vagasAcessiveis: Vaga[] }) {
  const situacao = useFilters((s) => s.situacaoVaga);
  const setSituacao = useFilters((s) => s.setSituacaoVaga);
  const counts = useMemo(() => contaSituacoes(vagasAcessiveis), [vagasAcessiveis]);
  const situacoes: { id: SituacaoVaga; label: string; count: number }[] = [
    { id: "ativas", label: "Ativas", count: counts.ativa },
    { id: "todas", label: "Todas", count: vagasAcessiveis.length },
    { id: "congeladas", label: "Congeladas", count: counts.congelada },
    { id: "canceladas", label: "Canceladas", count: counts.cancelada },
    { id: "finalizadas", label: "Finalizadas", count: counts.finalizada },
  ];
  const responsavel = useFilters((s) => s.responsavelRH);
  const setResponsavel = useFilters((s) => s.setResponsavelRH);
  const modo = useFilters((s) => s.modoEdicao);
  const setModo = useFilters((s) => s.setModoEdicao);
  const { email, role, isWriter, isRecruiter, signOut } = useAuth();
  const profilesLoaded = useProfiles((s) => s.loaded);
  const loadProfiles = useProfiles((s) => s.load);
  const profiles = useProfiles((s) => s.profiles);
  const meProfile = profiles.find((p) => p.email === email);
  const [showNotice, setShowNotice] = useState(false);

  useEffect(() => { if (!profilesLoaded) loadProfiles(); }, [profilesLoaded, loadProfiles]);

  const responsaveisAtivos = listaResponsaveisDeProfiles(profiles);

  function saveAndShow() { setShowNotice(true); setTimeout(() => setShowNotice(false), 2200); }

  const roleLabel = role === "admin" ? "Administrador" : role === "editor" ? "Editor" : role === "recrutador" ? "Recrutador" : "Visualizador";

  return (
    <div className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <div className="px-4 md:px-8 py-3 flex flex-wrap items-center gap-3">
        {isRecruiter ? (
          <div className="flex items-center gap-2 text-xs bg-info/10 text-info px-3 py-1.5 rounded-md">
            <Lock className="h-3.5 w-3.5" />
            Você tem gestão completa das vagas em que é Responsável RH.
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs">
            <label className="text-muted-foreground uppercase tracking-wider text-[10px]">Responsável RH</label>
            <select
              value={responsavel}
              onChange={(e) => setResponsavel(e.target.value)}
              className="rounded-md border border-input bg-background px-2.5 py-1.5 text-xs outline-none focus:border-primary min-w-[220px]"
            >
              <option value={RH_TODOS}>Todos os responsáveis</option>
              {responsaveisAtivos.map((p) => <option key={p.user_id} value={p.nome || p.email}>{p.nome || p.email}</option>)}
            </select>
            {responsavel !== RH_TODOS && (
              <span className="hidden md:inline text-xs text-muted-foreground">
                Filtro por: <strong className="text-foreground">{responsavel}</strong>
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-1 flex-wrap" role="group" aria-label="Situação da vaga">
          <span className="text-muted-foreground uppercase tracking-wider text-[10px] mr-1">Situação</span>
          {situacoes.map((s) => {
            const active = situacao === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSituacao(s.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${active ? "bg-primary text-primary-foreground" : "border border-input text-foreground hover:bg-muted"}`}
              >
                {s.label}
                <span className={`tabular-nums text-[10px] rounded-full px-1.5 ${active ? "bg-primary-foreground/20" : "bg-muted-foreground/10 text-muted-foreground"}`}>{s.count}</span>
              </button>
            );
          })}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {isWriter && (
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
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{roleLabel}</div>
              </div>
              <span className={`text-[10px] rounded-full px-2 py-0.5 ${role === "admin" ? "bg-primary/15 text-primary" : role === "editor" ? "bg-success/15 text-success" : role === "recrutador" ? "bg-info/15 text-info" : "bg-muted text-muted-foreground"}`}>{roleLabel}</span>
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
