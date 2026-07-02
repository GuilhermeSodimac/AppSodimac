import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useVagasStore } from "@/lib/vagas-store";

type Kind = "Finalizada" | "Congelada" | "Cancelada";

export function EncerrarVagaDialog({
  open, onOpenChange, vagaId, vagaNome,
}: { open: boolean; onOpenChange: (v: boolean) => void; vagaId: string; vagaNome: string }) {
  const encerrarVaga = useVagasStore((s) => s.encerrarVaga);
  const [kind, setKind] = useState<Kind>("Finalizada");
  const [motivo, setMotivo] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      await encerrarVaga(vagaId, kind, motivo || undefined);
      onOpenChange(false);
      setMotivo("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Encerrar vaga — {vagaNome}</DialogTitle></DialogHeader>
        <div className="space-y-3 text-sm">
          <div>
            <Label className="text-xs">Como deseja encerrar?</Label>
            <div className="mt-1 grid grid-cols-3 gap-2">
              {(["Finalizada", "Congelada", "Cancelada"] as Kind[]).map((k) => (
                <button
                  key={k}
                  onClick={() => setKind(k)}
                  className={`rounded-md border px-3 py-2 text-sm ${kind === k ? "border-primary bg-primary/10 font-semibold" : "border-input hover:bg-muted"}`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label className="text-xs">Motivo (opcional)</Label>
            <Textarea rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Descreva o motivo do encerramento…" />
          </div>
          <p className="text-[11px] text-muted-foreground">
            A vaga não será excluída — apenas seu status será alterado. Data e usuário serão registrados.
          </p>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={busy}>Encerrar como {kind}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SlaBadge({
  status, className,
}: { status: "em_atraso" | "no_prazo" | "sem_prazo" | "encerrada"; className?: string }) {
  if (status === "sem_prazo") return null;
  const map = {
    em_atraso: { c: "bg-danger/15 text-danger", t: "🔴 Em atraso" },
    no_prazo: { c: "bg-success/15 text-success", t: "🟢 No prazo" },
    encerrada: { c: "bg-muted text-muted-foreground", t: "Encerrada" },
  } as const;
  const m = map[status];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${m.c} ${className ?? ""}`}>{m.t}</span>;
}
