import type { Vaga } from "@/lib/vagas-store";
import { EditableText, Section } from "./primitives";
import { useFilters, RH_TODOS } from "@/lib/filter-store";

export function PlanoAcao({ vagas }: { vagas: Vaga[] }) {
  const responsavel = useFilters((s) => s.responsavelRH);
  return (
    <div className="space-y-8">
      <header className="card-elev navy-grad p-8">
        <div className="text-xs uppercase tracking-[0.25em] opacity-70">Decisão executiva</div>
        <div className="mt-2 text-3xl md:text-4xl font-semibold">
          <EditableText k="plano.title" className="!text-white" />
        </div>
        <p className="mt-3 opacity-80 max-w-3xl">
          <EditableText k="plano.intro" multiline className="!text-white" />
        </p>
        {responsavel !== RH_TODOS && (
          <div className="mt-3 text-xs opacity-80">Filtrado por responsável: <strong>{responsavel}</strong></div>
        )}
      </header>

      <Section title="Pontos Críticos / Atenção por vaga" subtitle="Editáveis na página individual de cada vaga">
        <div className="grid md:grid-cols-2 gap-4">
          {vagas.map((v) => (
            <div key={v.id} className="card-elev p-5 border-l-4 border-l-danger">
              <h3 className="font-semibold">{v.nome}</h3>
              <p className="text-xs text-muted-foreground mb-2">{v.cfg.responsavel}</p>
              <p className="mt-1 text-sm text-muted-foreground whitespace-pre-line">{v.cfg.pontosAtencao}</p>
            </div>
          ))}
          {!vagas.length && <div className="text-sm text-muted-foreground">Nenhuma vaga para o filtro atual.</div>}
        </div>
      </Section>

      <Section title="Recomendações estratégicas" subtitle="Editável">
        <div className="card-elev p-6 text-sm text-foreground/85">
          <EditableText k="plano.recomendacoes" multiline />
        </div>
      </Section>
    </div>
  );
}
