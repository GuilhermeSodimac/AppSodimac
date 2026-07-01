import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export type NewOptionsPayload = { novosStatus: string[]; novosMotivos: string[] };

export function NewOptionsDialog({
  open, payload, onDecide,
}: {
  open: boolean;
  payload: NewOptionsPayload;
  onDecide: (action: "add" | "keep" | "ignore") => void;
}) {
  const hasStatus = payload.novosStatus.length > 0;
  const hasMotivos = payload.novosMotivos.length > 0;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onDecide("keep"); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Novos valores encontrados na planilha</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          {hasStatus && (
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">Novos status</div>
              <ul className="list-disc pl-5 text-sm">
                {payload.novosStatus.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </div>
          )}
          {hasMotivos && (
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">Novos motivos de descarte</div>
              <ul className="list-disc pl-5 text-sm">
                {payload.novosMotivos.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            Deseja adicionar estes valores às listas configuráveis do sistema?
            Se optar por "Manter apenas neste candidato", eles ficam gravados no candidato,
            mas não entram nos dropdowns padrão.
          </p>
        </div>
        <DialogFooter className="gap-2 flex-wrap">
          <Button variant="ghost" onClick={() => onDecide("ignore")}>Ignorar</Button>
          <Button variant="outline" onClick={() => onDecide("keep")}>Manter apenas neste candidato</Button>
          <Button onClick={() => onDecide("add")}>Adicionar à lista</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
