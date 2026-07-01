import { contarPorStatus, ativos, descartados } from "@/lib/vagas-data";
import { useVagasStore, type Vaga } from "@/lib/vagas-store";
import { useFilters, RH_TODOS } from "@/lib/filter-store";
import { Kpi, Section, StatusBadge, EditableText } from "./primitives";

export function Consolidado({ vagas }: { vagas: Vaga[] }) {
  const todasVagas = useVagasStore((s) => s.vagas);
  const responsavel = useFilters((s) => s.responsavelRH);
  const totalCand = vagas.reduce((s, v) => s + v.candidatos.length, 0);
  const totalAtivos = vagas.reduce((s, v) => s + ativos(v.candidatos), 0);
  const totalDesc = vagas.reduce((s, v) => s + descartados(v.candidatos), 0);
  const totalSemRet = vagas.reduce((s, v) => s + v.candidatos.filter(c => c.status === "Sem retorno").length, 0);
  const criticas = vagas.filter((v) => v.cfg.criticidade === "Crítica").length;
  const atencao = vagas.filter((v) => v.cfg.criticidade === "Alta").length;
  const conv = totalCand ? `${((totalAtivos / totalCand) * 100).toFixed(1)}%` : "—";

  return (
    <div className="space-y-8">
      <header className="card-elev navy-grad p-7 md:p-9">
        <div className="grid lg:grid-cols-[1fr,auto] gap-8 items-end">
          <div className="min-w-0">
            <EditableText k="header.eyebrow" className="text-xs uppercase tracking-[0.25em] !text-white opacity-70" />
            <div className="mt-2 text-3xl md:text-4xl font-semibold leading-tight">
              <EditableText k="header.title" className="!text-white" />
            </div>
            <p className="mt-2 text-sm md:text-base opacity-80 max-w-3xl">
              <EditableText k="header.subtitle" multiline className="!text-white" />
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
              <span className="rounded-full bg-white/10 px-3 py-1">
                {vagas.length} de {todasVagas.length} vagas
              </span>
              {responsavel !== RH_TODOS && (
                <span className="rounded-full bg-warn/30 px-3 py-1">
                  Filtro: {responsavel}
                </span>
              )}
              <span className="rounded-full bg-white/10 px-3 py-1">
                Atualização: <EditableText k="header.atualizacao" className="!text-white" />
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1">
                Responsável: <EditableText k="header.responsavel" className="!text-white" />
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center min-w-[320px]">
            <div className="rounded-lg bg-white/10 px-4 py-3">
              <div className="text-3xl font-semibold">{vagas.length}</div>
              <div className="text-[10px] uppercase tracking-wider opacity-70 mt-1">Vagas</div>
            </div>
            <div className="rounded-lg bg-white/10 px-4 py-3">
              <div className="text-3xl font-semibold">{totalCand}</div>
              <div className="text-[10px] uppercase tracking-wider opacity-70 mt-1">Candidatos</div>
            </div>
            <div className="rounded-lg bg-danger/30 px-4 py-3">
              <div className="text-3xl font-semibold">{criticas}</div>
              <div className="text-[10px] uppercase tracking-wider opacity-90 mt-1">Críticas</div>
            </div>
            <div className="rounded-lg bg-warn/30 px-4 py-3">
              <div className="text-3xl font-semibold">{atencao}</div>
              <div className="text-[10px] uppercase tracking-wider opacity-90 mt-1">Atenção</div>
            </div>
          </div>

        </div>
      </header>

      {!vagas.length ? (
        <div className="card-elev p-12 text-center">
          <h3 className="text-lg font-semibold">Nenhuma vaga encontrada para este filtro</h3>
          <p className="text-sm text-muted-foreground mt-2">
            {responsavel !== RH_TODOS ? "Nenhuma vaga encontrada para este responsável RH." : "Importe uma planilha ou cadastre uma vaga em Gestão de Vagas."}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
            <Kpi label="Vagas analisadas" value={vagas.length} tone="navy" />
            <Kpi label="Vagas críticas" value={criticas} tone="danger" />
            <Kpi label="Em atenção" value={atencao} tone="warn" />
            <Kpi label="Mapeados" value={totalCand} tone="info" />
            <Kpi label="Em andamento" value={totalAtivos} tone="success" />
            <Kpi label="Descartados" value={totalDesc} />
            <Kpi label="Sem retorno" value={totalSemRet} tone="warn" hint={totalCand ? `${((totalSemRet/totalCand)*100).toFixed(0)}% do volume` : "—"} />
            <Kpi label="Conversão entrev." value={conv} tone="info" />
          </div>

          <Section title="Quadro comparativo das vagas" subtitle="Visão executiva consolidada">
            <div className="card-elev overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left">Vaga</th>
                    <th className="px-4 py-3 text-left">Responsável RH</th>
                    <th className="px-4 py-3 text-left">Solicitante</th>
                    <th className="px-4 py-3 text-right">Mapeados</th>
                    <th className="px-4 py-3 text-right">Em andamento</th>
                    <th className="px-4 py-3 text-right">Sem retorno</th>
                    <th className="px-4 py-3 text-left">Etapa avançada</th>
                    <th className="px-4 py-3 text-left">Criticidade</th>
                    <th className="px-4 py-3 text-left">Risco</th>
                    <th className="px-4 py-3 text-left">Próximo passo</th>
                  </tr>
                </thead>
                <tbody>
                  {vagas.map((v) => {
                    const st = contarPorStatus(v.candidatos);
                    const etapa = ["Entrevista Gestor","Entrevista RH","Pendente feedback Gestor","Agendar com RH","Verificar pretensão"]
                      .find(e => st.some(s => s.status === e)) ?? "Mapeamento";
                    return (
                      <tr key={v.id} className="border-t">
                        <td className="px-4 py-3 font-medium">{v.nome}</td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">{v.cfg.responsavel}</td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">{v.cfg.solicitante}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{v.candidatos.length}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-success font-semibold">{ativos(v.candidatos)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{v.candidatos.filter(c=>c.status==="Sem retorno").length}</td>
                        <td className="px-4 py-3"><StatusBadge status={etapa} /></td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-semibold ${v.cfg.criticidade==="Crítica"?"text-danger":"text-warn-foreground"}`}>{v.cfg.criticidade}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-semibold ${v.cfg.risco==="Crítico"?"text-danger":v.cfg.risco==="Alto"?"text-[oklch(0.55_0.18_50)]":"text-info"}`}>{v.cfg.risco}</span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">{v.cfg.proximoPasso}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}
