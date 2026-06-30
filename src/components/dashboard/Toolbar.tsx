import { useRef, useState } from "react";
import { useVagasStore } from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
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

  const { email, isEditor, signOut, claimEditor } = useAuth();

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const r = await parseXlsxFile(f);
      for (const v of r.vagas) await upsert(v.id, v);
      setMsg(`Importadas ${r.vagas.length} vaga(s) — ${r.totalLinhas} linha(s).`);
    } catch (err) {
      setMsg(`Erro ao ler planilha: ${(err as Error).message}`);
    } finally {
      e.target.value = "";
      setTimeout(() => setMsg(null), 4000);
    }
  }

  async function onClaim() {
    const ok = await claimEditor();
    setMsg(ok ? "Você agora é editor." : "Já existe um editor cadastrado.");
    setTimeout(() => setMsg(null), 4000);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={onFile} className="hidden" />

      {isEditor && <Button size="sm" onClick={() => fileRef.current?.click()}>Importar planilha</Button>}
      {isEditor && <Button size="sm" variant="outline" onClick={() => setOpen(true)}>+ Nova vaga</Button>}
      <Button size="sm" variant="outline" onClick={() => downloadTemplate()}>Modelo .xlsx</Button>
      <Button size="sm" variant="outline" onClick={() => exportPptx(vagas, textos)}>Exportar PowerPoint</Button>
      <Button size="sm" variant="outline" onClick={() => exportVagasToXlsx(vagas)}>Exportar Excel</Button>
      {isEditor && (
        <Button size="sm" variant="ghost" onClick={() => { if (confirm("Restaurar dados iniciais? Apaga TUDO do servidor.")) reset(); }}>
          Restaurar
        </Button>
      )}

      <div className="ml-2 flex items-center gap-2 border-l pl-2">
        {email && <span className="text-xs text-muted-foreground hidden md:inline">{email}</span>}
        {!isEditor && (
          <Button size="sm" variant="outline" onClick={onClaim}>Reivindicar editor</Button>
        )}
        {isEditor && <span className="text-xs rounded-full bg-success/15 text-success px-2 py-0.5">Editor</span>}
        <Button size="sm" variant="ghost" onClick={() => signOut()}>Sair</Button>
      </div>

      {msg && <span className="text-xs text-muted-foreground ml-2">{msg}</span>}
      <NovaVagaDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
