import { useEffect } from "react";
import { useProfiles } from "@/lib/profiles-store";

type Props = {
  userId?: string | null;
  fallbackName?: string;
  onChange: (opts: { userId: string | null; nome: string }) => void;
  className?: string;
  includeUnassigned?: boolean;
  disabled?: boolean;
};

export function ResponsavelSelect({ userId, fallbackName, onChange, className, includeUnassigned = true, disabled }: Props) {
  const profiles = useProfiles((s) => s.profiles);
  const loaded = useProfiles((s) => s.loaded);
  const load = useProfiles((s) => s.load);
  useEffect(() => { if (!loaded) load(); }, [loaded, load]);

  const ativos = profiles.filter((p) => p.status === "ativo");
  const currentInList = userId && ativos.some((p) => p.user_id === userId);
  const orphanLabel = !currentInList && fallbackName ? `${fallbackName} (não vinculado)` : null;

  return (
    <select
      disabled={disabled}
      value={userId ?? ""}
      onChange={(e) => {
        const uid = e.target.value || null;
        if (!uid) { onChange({ userId: null, nome: "" }); return; }
        const prof = ativos.find((p) => p.user_id === uid);
        onChange({ userId: uid, nome: prof?.nome || prof?.email || "" });
      }}
      className={className ?? "h-9 w-full rounded-md border border-input bg-background px-2 text-sm"}
    >
      {includeUnassigned && <option value="">— Sem responsável —</option>}
      {orphanLabel && <option value="" disabled>{orphanLabel}</option>}
      {ativos.map((p) => (
        <option key={p.user_id} value={p.user_id}>
          {p.nome || p.email} {p.role === "recrutador" ? "(Recrutador)" : p.role === "admin" ? "(Admin)" : p.role === "editor" ? "(Editor)" : ""}
        </option>
      ))}
    </select>
  );
}
