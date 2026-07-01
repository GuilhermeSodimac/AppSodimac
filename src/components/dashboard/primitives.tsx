import { useEffect, useRef, useState, type ReactNode } from "react";
import { useVagasStore } from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
import { useFilters } from "@/lib/filter-store";

export function Kpi({
  label, value, hint, tone = "default",
}: { label: string; value: ReactNode; hint?: string; tone?: "default" | "success" | "warn" | "danger" | "info" | "navy" }) {
  const toneClass = {
    default: "bg-card text-foreground",
    success: "bg-card text-foreground border-l-4 border-l-success",
    warn: "bg-card text-foreground border-l-4 border-l-warn",
    danger: "bg-card text-foreground border-l-4 border-l-danger",
    info: "bg-card text-foreground border-l-4 border-l-info",
    navy: "navy-grad",
  }[tone];
  return (
    <div className={`card-elev p-5 ${toneClass} min-w-0`}>
      <div className="text-xs uppercase tracking-wider opacity-70">{label}</div>
      <div className="mt-2 text-2xl md:text-3xl font-semibold leading-none break-words">{value}</div>
      {hint && <div className="mt-2 text-xs opacity-70">{hint}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  let tone = "bg-muted text-muted-foreground";
  if (s.includes("entrevista")) tone = "bg-success/15 text-success";
  else if (s.includes("agendar") || s.includes("pendente")) tone = "bg-info/15 text-info";
  else if (s.includes("reprovado") || s.includes("declinou") || s.includes("não recomendado")) tone = "bg-danger/15 text-danger";
  else if (s.includes("fora do perfil") || s.includes("sem interesse") || s.includes("verificar")) tone = "bg-warn/15 text-[oklch(0.42_0.12_70)]";
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}>{status}</span>;
}

export function BarChart({
  data, max, colorVar = "--color-primary",
}: { data: { label: string; value: number }[]; max?: number; colorVar?: string }) {
  const m = max ?? Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="space-y-2.5">
      {data.map((d) => {
        const pct = (d.value / m) * 100;
        return (
          <div key={d.label}>
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-foreground/80">{d.label}</span>
              <span className="font-semibold tabular-nums">{d.value}</span>
            </div>
            <div className="mt-1 h-2.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${pct}%`, background: `var(${colorVar})` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Funnel({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="space-y-1.5">
      {data.map((d, i) => {
        const pct = Math.max(8, (d.value / max) * 100);
        const hue = 260 - i * 8;
        return (
          <div key={d.label} className="flex items-center gap-3">
            <div className="w-40 shrink-0 text-sm text-foreground/80 truncate">{d.label}</div>
            <div className="relative h-9 flex-1 rounded-md bg-muted overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 flex items-center justify-end px-3 text-xs font-semibold text-white"
                style={{ width: `${pct}%`, background: `linear-gradient(90deg, oklch(0.32 0.1 ${hue}), oklch(0.5 0.16 ${hue + 10}))` }}
              >
                {d.value}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Editable field — click-to-edit UX. In visualização normal renders plain text
 * (no borders, no input chrome). Writers com Modo Edição ativo veem um lápis
 * pequeno no hover; ao clicar, o campo vira input/textarea com borda discreta
 * e botões Salvar/Cancelar. Enter salva (single-line), Escape cancela.
 */
export function EditableField({
  value, onChange, multiline = false, className = "", placeholder,
}: { value: string; onChange?: (v: string) => void; multiline?: boolean; className?: string; placeholder?: string }) {
  const isWriter = useAuth((s) => s.isWriter);
  const modo = useFilters((s) => s.modoEdicao);
  const canEdit = Boolean(onChange) && isWriter && modo;

  const [editing, setEditing] = useState(false);
  const [local, setLocal] = useState(value);
  useEffect(() => { if (!editing) setLocal(value); }, [value, editing]);

  const displayText = value || placeholder;
  const displayCls = value ? "" : "italic text-muted-foreground";

  if (!canEdit) {
    return multiline
      ? <div className={`whitespace-pre-wrap ${displayCls} ${className}`}>{displayText}</div>
      : <span className={`${displayCls} ${className}`}>{displayText}</span>;
  }

  if (!editing) {
    return (
      <span className={`group/edit relative inline-flex items-start gap-1.5 ${multiline ? "w-full" : ""}`}>
        {multiline
          ? <span className={`whitespace-pre-wrap ${displayCls} ${className}`}>{displayText}</span>
          : <span className={`${displayCls} ${className}`}>{displayText}</span>}
        <button
          type="button"
          onClick={() => { setLocal(value); setEditing(true); }}
          title="Editar"
          className="opacity-0 group-hover/edit:opacity-100 focus:opacity-100 transition inline-flex h-5 w-5 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted shrink-0 mt-0.5"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        </button>
      </span>
    );
  }

  const save = () => { setEditing(false); if (local !== value) onChange!(local); };
  const cancel = () => { setLocal(value); setEditing(false); };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); cancel(); }
    else if (e.key === "Enter" && !multiline) { e.preventDefault(); save(); }
    else if (e.key === "Enter" && multiline && (e.ctrlKey || e.metaKey)) { e.preventDefault(); save(); }
  };

  return (
    <span className="inline-flex w-full flex-col gap-1.5">
      {multiline ? (
        <textarea
          autoFocus
          value={local}
          placeholder={placeholder}
          onChange={(e) => setLocal(e.target.value)}
          onKeyDown={onKeyDown}
          className={`w-full resize-none rounded-md border border-primary/50 bg-background p-2 text-sm leading-relaxed outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 ${className}`}
          rows={Math.max(3, local.split("\n").length)}
        />
      ) : (
        <input
          autoFocus
          value={local}
          placeholder={placeholder}
          onChange={(e) => setLocal(e.target.value)}
          onKeyDown={onKeyDown}
          className={`w-full rounded-md border border-primary/50 bg-background px-2 py-1 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 ${className}`}
        />
      )}
      <span className="inline-flex gap-1.5">
        <button type="button" onClick={save} className="rounded-md bg-primary text-primary-foreground text-xs font-medium px-2.5 py-1 hover:opacity-90">Salvar</button>
        <button type="button" onClick={cancel} className="rounded-md border border-border text-xs font-medium px-2.5 py-1 hover:bg-muted">Cancelar</button>
      </span>
    </span>
  );
}

export function EditableText({
  k, multiline, className, placeholder,
}: { k: string; multiline?: boolean; className?: string; placeholder?: string }) {
  const value = useVagasStore((s) => s.textos[k] ?? "");
  const setTexto = useVagasStore((s) => s.setTexto);
  return <EditableField value={value} onChange={(v) => setTexto(k, v)} multiline={multiline} className={className} placeholder={placeholder} />;
}

export function Section({ title, subtitle, children, action }: { title: string; subtitle?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">{title}</h2>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
