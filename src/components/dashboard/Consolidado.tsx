import { contarPorStatus, ativos, descartados } from "@/lib/vagas-data";
import { useVagasStore } from "@/lib/vagas-store";
import { Kpi, Section, StatusBadge, BarChart, EditableText } from "./primitives";

export function Consolidado() {
  const vagas = useVagasStore((s) => s.vagas);
  const totalCand = vagas.reduce((s, v) => s + v.candidatos.length, 0);
  const totalAtivos = vagas.reduce((s, v) => s + ativos(v.candidatos), 0);
  const totalDesc = vagas.reduce((s, v) => s + descartados(v.candidatos), 0);
  const totalSemRet = vagas.reduce((s, v) => s + v.candidatos.filter(c => c.status === "Sem retorno").length, 0);
  const criticas = vagas.filter((v) => v.cfg.criticidade === "Crítica").length;

  return (
    <div className="space-y-8">
      <header className="card-elev navy-grad p-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0 flex-1">
            <EditableText k="header.eyebrow" className="text-xs uppercase tracking-[0.25em] !text-white opacity-70" />
            <div className="mt-2 text-4xl md:text-5xl font-semibold leading-tight">
              <EditableText k="header.title" className="!text-white" />
            </div>
            <p className="mt-3 text-base opacity-80">
              <EditableText k="header.subtitle" className="!text-white" />
            </p>
          </div>
          <div className="text-sm grid grid-cols-2 gap-x-8 gap-y-1">
            <div className="opacity-60 text-[10px] uppercase tracking-wider">Atualização</div>
            <div className="opacity-60 text-[10px] uppercase tracking-wider">Responsável</div>
            <EditableText k="header.atualizacao" className="!text-white" />
            <EditableText k="header.responsavel" className="!text-white" />
          </div>
        </div>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <Kpi label="Vagas analisadas" value={vagas.length} tone="navy" />
        <Kpi label="Vagas críticas" value={criticas} tone="danger" />
        <Kpi label="Candidatos mapeados" value={totalCand} tone="info" />
        <Kpi label="Em andamento" value={totalAtivos} tone="success" />
        <Kpi label="Descartados" value={totalDesc} tone="warn" />
        <Kpi label="Sem retorno" value={totalSemRet} hint={totalCand ? `${((totalSemRet/totalCand)*100).toFixed(0)}% do volume` : "—"} />
      </div>

      <Section title="Quadro comparativo das vagas" subtitle="Visão executiva consolidada">
        <div className="card-elev overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">Vaga</th>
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
                    <td className="px-4 py-3 text-muted-foreground">{v.cfg.solicitante}</td>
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
              {!vagas.length && (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">Nenhuma vaga cadastrada. Importe uma planilha ou clique em "+ Nova vaga".</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Section>

      {vagas.length > 0 && (
        <div className="grid lg:grid-cols-3 gap-6">
          {vagas.map((v) => {
            const st = contarPorStatus(v.candidatos).slice(0, 6);
            return (
              <div key={v.id} className="card-elev p-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{v.nome}</h3>
                  <span className="text-xs text-muted-foreground">{v.candidatos.length} cand.</span>
                </div>
                <p className="text-xs text-muted-foreground mb-4">{v.area}</p>
                {st.length ? <BarChart data={st.map(s => ({ label: s.status, value: s.total }))} /> : <div className="text-xs text-muted-foreground">Sem candidatos.</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
