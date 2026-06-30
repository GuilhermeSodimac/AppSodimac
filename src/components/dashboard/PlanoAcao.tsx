import { useVagasStore } from "@/lib/vagas-store";
import { EditableText, Section } from "./primitives";

export function PlanoAcao() {
  const vagas = useVagasStore((s) => s.vagas);
  return (
    <div className="space-y-8">
      <header className="card-elev navy-grad p-8">
        <div className="text-xs uppercase tracking-[0.25em] opacity-70">Decisão executiva</div>
        <div className="mt-2 text-4xl font-semibold">
          <EditableText k="plano.title" className="!text-white" />
        </div>
        <p className="mt-3 opacity-80 max-w-3xl">
          <EditableText k="plano.intro" multiline className="!text-white" />
        </p>
      </header>

      <Section title="Pontos de atenção por vaga" subtitle="Editáveis em cada aba de vaga">
        <div className="grid md:grid-cols-2 gap-4">
          {vagas.map((v) => (
            <div key={v.id} className="card-elev p-5 border-l-4 border-l-danger">
              <h3 className="font-semibold">{v.nome}</h3>
              <p className="mt-2 text-sm text-muted-foreground whitespace-pre-line">{v.cfg.pontosAtencao}</p>
            </div>
          ))}
          {!vagas.length && <div className="text-sm text-muted-foreground">Nenhuma vaga cadastrada.</div>}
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
