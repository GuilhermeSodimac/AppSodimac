import { useRef, useState } from "react";
import { useVagasStore } from "@/lib/vagas-store";
import { downloadTemplate, exportVagasToXlsx, parseXlsxFile } from "@/lib/xlsx-utils";
import { exportPptx } from "@/lib/pptx-export";
import { Button } from "@/components/ui/button";
import { NovaVagaDialog } from "./NovaVagaDialog";

export function Toolbar() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const upsert = useVagasStore((s) => s.upsertVagaFromImport);
  const vagas = useVagasStore((s) => s.vagas);
  const textos = useVagasStore((s) => s.textos);
  const reset = useVagasStore((s) => s.resetAll);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const r = await parseXlsxFile(f);
      r.vagas.forEach((v) => upsert(v.id, v));
      setMsg(`Importadas ${r.vagas.length} vaga(s) — ${r.totalLinhas} linha(s).`);
    } catch (err) {
      setMsg(`Erro ao ler planilha: ${(err as Error).message}`);
    } finally {
      e.target.value = "";
      setTimeout(() => setMsg(null), 4000);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={onFile} className="hidden" />
      <Button size="sm" onClick={() => fileRef.current?.click()}>Importar planilha</Button>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>+ Nova vaga</Button>
      <Button size="sm" variant="outline" onClick={() => downloadTemplate()}>Modelo .xlsx</Button>
      <Button size="sm" variant="outline" onClick={() => exportPptx(vagas, textos)}>Exportar PowerPoint</Button>
      <Button size="sm" variant="outline" onClick={() => exportVagasToXlsx(vagas)}>Exportar Excel</Button>
      <Button size="sm" variant="ghost" onClick={() => { if (confirm("Restaurar dados iniciais? Suas edições serão perdidas.")) reset(); }}>Restaurar</Button>
      {msg && <span className="text-xs text-muted-foreground ml-2">{msg}</span>}
      <NovaVagaDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
