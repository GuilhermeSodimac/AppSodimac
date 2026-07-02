import { useMemo, useState } from "react";
import { DndContext, useDraggable, useDroppable, type DragEndEvent, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { useVagasStore, STATUS_VAGA_FLUXO, STATUS_VAGA_FORA_FLUXO, type StatusVaga, type Vaga } from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
import { KanbanSquare, Lock } from "lucide-react";
import { ativos } from "@/lib/vagas-data";
import { nomeResponsavel, useFilters } from "@/lib/filter-store";
import { useProfiles } from "@/lib/profiles-store";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

function tone(c: string) {
  if (c === "Crítica") return "border-l-danger";
  if (c === "Alta") return "border-l-warn";
  if (c === "Média") return "border-l-info";
  return "border-l-muted-foreground/40";
}

function VagaCard({ v, canDrag }: { v: Vaga; canDrag: boolean }) {
  const profiles = useProfiles((s) => s.profiles);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: v.id, disabled: !canDrag });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={`bg-card rounded-md border border-border border-l-4 ${tone(v.cfg.criticidade)} p-2.5 shadow-sm ${canDrag ? "cursor-grab active:cursor-grabbing" : "cursor-default"} ${isDragging ? "opacity-40" : ""}`}
    >
      <div className="text-xs font-semibold leading-tight line-clamp-2">{v.nome}</div>
      <div className="text-[10px] text-muted-foreground mt-0.5 truncate">{nomeResponsavel(v, profiles)}</div>
      <div className="mt-2 flex items-center justify-between text-[10px] tabular-nums text-muted-foreground">
        <span>{v.candidatos.length} map.</span>
        <span className="text-success font-medium">{ativos(v.candidatos)} ativos</span>
      </div>
    </div>
  );
}

function Coluna({ status, vagas, canDrag }: { status: StatusVaga; vagas: Vaga[]; canDrag: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-lg border ${isOver ? "border-primary bg-primary/5" : "border-border bg-muted/30"} min-w-[240px] w-[240px] shrink-0`}
    >
      <div className="px-3 py-2 border-b border-border flex items-center justify-between">
        <div className="text-[11px] font-semibold uppercase tracking-wider">{status}</div>
        <div className="text-[10px] text-muted-foreground tabular-nums">{vagas.length}</div>
      </div>
      <div className="p-2 space-y-2 flex-1 overflow-y-auto max-h-[70vh]">
        {vagas.map((v) => <VagaCard key={v.id} v={v} canDrag={canDrag} />)}
        {!vagas.length && <div className="text-[10px] text-muted-foreground text-center py-6">—</div>}
      </div>
    </div>
  );
}

export function KanbanVagas({ vagas }: { vagas: Vaga[] }) {
  const setStatusVaga = useVagasStore((s) => s.setStatusVaga);
  const encerrarVaga = useVagasStore((s) => s.encerrarVaga);
  const { isWriter, isRecruiter, userId } = useAuth();
  const situacao = useFilters((s) => s.situacaoVaga);
  const mostrarForaFluxo = situacao !== "ativas";
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const [encerrar, setEncerrar] = useState<{ vagaId: string; status: "Finalizada" | "Congelada" | "Cancelada" } | null>(null);
  const [motivo, setMotivo] = useState("");

  const podeArrastar = (v: Vaga) => {
    if (!isWriter) return false;
    if (isRecruiter) return !!userId && (v.responsavelUserId === userId || (v.responsaveisSecundarios ?? []).includes(userId));
    return true;
  };

  const porStatus = useMemo(() => {
    const map: Record<string, Vaga[]> = {};
    for (const s of [...STATUS_VAGA_FLUXO, ...STATUS_VAGA_FORA_FLUXO]) map[s] = [];
    for (const v of vagas) {
      const s = (v.statusVaga ?? "Em prospecção") as StatusVaga;
      (map[s] ?? map["Em prospecção"]).push(v);
    }
    return map;
  }, [vagas]);

  function onDragEnd(e: DragEndEvent) {
    const vagaId = String(e.active.id);
    const dest = e.over?.id ? String(e.over.id) as StatusVaga : null;
    if (!dest) return;
    const v = vagas.find((x) => x.id === vagaId);
    if (!v || !podeArrastar(v)) return;
    if (v.statusVaga === dest) return;
    if (dest === "Finalizada" || dest === "Congelada" || dest === "Cancelada") {
      setEncerrar({ vagaId, status: dest });
      setMotivo("");
    } else {
      setStatusVaga(vagaId, dest);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground flex items-center gap-2">
            <KanbanSquare className="h-3 w-3" /> Fluxo operacional
          </div>
          <h1 className="text-2xl font-semibold mt-1">Kanban de Vagas</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Arraste as vagas entre as colunas para atualizar o status. Ao soltar em Finalizada, Congelada ou Cancelada será solicitado um motivo.
          </p>
        </div>
        {!isWriter && (
          <div className="text-xs bg-info/10 text-info px-3 py-1.5 rounded-md flex items-center gap-2">
            <Lock className="h-3.5 w-3.5" /> Somente leitura
          </div>
        )}
      </div>

      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="overflow-x-auto pb-2">
          <div className="flex gap-3">
            {STATUS_VAGA_FLUXO.map((s) => (
              <Coluna key={s} status={s} vagas={porStatus[s] ?? []} canDrag={isWriter} />
            ))}
            {mostrarForaFluxo && <div className="w-px bg-border mx-2" />}
            {mostrarForaFluxo && STATUS_VAGA_FORA_FLUXO.map((s) => (
              <Coluna key={s} status={s} vagas={porStatus[s] ?? []} canDrag={isWriter} />
            ))}
          </div>
        </div>
      </DndContext>

      <Dialog open={!!encerrar} onOpenChange={(o) => { if (!o) setEncerrar(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Encerrar vaga como {encerrar?.status}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">Motivo (opcional)</label>
            <Textarea rows={4} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Explique brevemente o motivo do encerramento…" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEncerrar(null)}>Cancelar</Button>
            <Button
              onClick={async () => {
                if (!encerrar) return;
                await encerrarVaga(encerrar.vagaId, encerrar.status, motivo.trim() || undefined);
                setEncerrar(null);
              }}
            >Confirmar encerramento</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
