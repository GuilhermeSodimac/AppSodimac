import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ChartRow } from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
import { useFilters } from "@/lib/filter-store";

export function EditableCard({
  className = "",
  children,
  onOpenEditor,
  title = "Editar",
}: { className?: string; children: ReactNode; onOpenEditor: () => void; title?: string }) {
  const isWriter = useAuth((s) => s.isWriter);
  const modo = useFilters((s) => s.modoEdicao);
  return (
    <div className={`relative group ${className}`}>
      {children}
      {isWriter && modo && (
        <button
          type="button"
          onClick={onOpenEditor}
          title={title}
          className="absolute bottom-2 right-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md opacity-90 transition hover:opacity-100 hover:scale-105"
        >
          <Pencil className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function CardEditDialog({
  open, onOpenChange, title, children, onSave,
}: { open: boolean; onOpenChange: (v: boolean) => void; title: string; children: ReactNode; onSave?: () => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">{children}</div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Fechar</Button>
          {onSave && <Button onClick={() => { onSave(); onOpenChange(false); }}>Salvar</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function FieldRow({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [local, setLocal] = useState(value);
  const editingRef = useRef(false);
  useEffect(() => { if (!editingRef.current) setLocal(value); }, [value]);
  const commit = () => { editingRef.current = false; if (local !== value) onChange(local); };
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input
        value={local}
        placeholder={placeholder}
        onFocus={() => { editingRef.current = true; }}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLElement).blur(); if (e.key === "Escape") { setLocal(value); editingRef.current = false; (e.target as HTMLElement).blur(); } }}
      />
    </div>
  );
}

export function RowsEditor({
  rows, setRows,
}: { rows: ChartRow[]; setRows: (r: ChartRow[]) => void }) {
  const update = (i: number, patch: Partial<ChartRow>) => setRows(rows.map((r, idx) => idx === i ? { ...r, ...patch } : r));
  const remove = (i: number) => setRows(rows.filter((_, idx) => idx !== i));
  const add = () => setRows([...rows, { label: "Nova linha", value: 0 }]);
  return (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div key={i} className="flex gap-2 items-center">
          <Input className="flex-1" value={r.label} onChange={(e) => update(i, { label: e.target.value })} placeholder="Rótulo" />
          <Input className="w-24" type="number" value={r.value} onChange={(e) => update(i, { value: Number(e.target.value) || 0 })} />
          <Button variant="ghost" size="icon" onClick={() => remove(i)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={add}><Plus className="h-4 w-4 mr-1" /> Adicionar linha</Button>
    </div>
  );
}

export function useEditor() {
  const [open, setOpen] = useState(false);
  return { open, setOpen, openIt: () => setOpen(true) };
}
