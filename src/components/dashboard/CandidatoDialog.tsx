import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { Candidato } from "@/lib/vagas-data";
import { newCandidatoId } from "@/lib/vagas-data";
import { STATUS_OPTIONS, ETAPA_OPTIONS, INTERESSE_OPTIONS, MOTIVO_DESCARTE_OPTIONS, detectDuplicates } from "@/lib/candidato-schema";

type Mode = "add" | "edit";

export function CandidatoDialog({
  open, onClose, mode, initial, existentes, onSave, onDelete,
}: {
  open: boolean;
  onClose: () => void;
  mode: Mode;
  initial?: Partial<Candidato>;
  existentes: Candidato[];
  onSave: (c: Candidato) => void;
  onDelete?: () => void;
}) {
  const [f, setF] = useState<Candidato>(() => makeDefault(initial));
  const [showDup, setShowDup] = useState<Candidato[] | null>(null);

  useEffect(() => { if (open) { setF(makeDefault(initial)); setShowDup(null); } }, [open, initial]);

  function trySave() {
    if (mode === "add") {
      const dups = detectDuplicates(existentes.filter((e) => e.id !== f.id), f);
      if (dups.length && !showDup) { setShowDup(dups); return; }
    }
    onSave({ ...f, statusOriginal: f.statusOriginal || f.status });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{mode === "add" ? "Adicionar candidato" : "Editar candidato"}</DialogTitle></DialogHeader>

        {showDup && (
          <div className="rounded-md border-l-4 border-l-warn bg-warn/5 p-3 text-sm">
            <div className="font-medium">Possível candidato duplicado encontrado ({showDup.length}).</div>
            <ul className="mt-1 list-disc pl-5 text-xs text-muted-foreground">
              {showDup.slice(0, 3).map((d, i) => (
                <li key={i}>{d.nome ?? "—"} · {d.empresa_atual ?? "—"} · {d.email ?? d.telefone ?? d.linkedin ?? ""}</li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <Button size="sm" onClick={() => { setShowDup(null); trySave(); }}>Cadastrar mesmo assim</Button>
              <Button size="sm" variant="ghost" onClick={() => setShowDup(null)}>Voltar</Button>
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-3">
          <Field label="Nome do candidato"><Input value={f.nome ?? ""} onChange={(e) => setF({ ...f, nome: e.target.value })} /></Field>
          <Field label="Cargo atual"><Input value={f.cargo_atual ?? ""} onChange={(e) => setF({ ...f, cargo_atual: e.target.value })} /></Field>
          <Field label="Empresa atual"><Input value={f.empresa_atual ?? ""} onChange={(e) => setF({ ...f, empresa_atual: e.target.value })} /></Field>
          <Field label="Cidade/UF"><Input value={f.cidade_uf ?? ""} onChange={(e) => setF({ ...f, cidade_uf: e.target.value })} /></Field>
          <Field label="E-mail"><Input value={f.email ?? ""} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Telefone"><Input value={f.telefone ?? ""} onChange={(e) => setF({ ...f, telefone: e.target.value })} /></Field>
          <Field label="LinkedIn"><Input value={f.linkedin ?? ""} onChange={(e) => setF({ ...f, linkedin: e.target.value })} /></Field>
          <Field label="Fonte"><Input value={f.fonte ?? ""} onChange={(e) => setF({ ...f, fonte: e.target.value })} /></Field>

          <Field label="Status"><Sel value={f.status} onChange={(v) => setF({ ...f, status: v, statusOriginal: v })} options={STATUS_OPTIONS} /></Field>
          <Field label="Etapa"><Sel value={f.etapa ?? ""} onChange={(v) => setF({ ...f, etapa: v })} options={ETAPA_OPTIONS} allowEmpty /></Field>
          <Field label="Interesse"><Sel value={f.interesse ?? ""} onChange={(v) => setF({ ...f, interesse: v })} options={INTERESSE_OPTIONS} allowEmpty /></Field>
          <Field label="Motivo de descarte"><Sel value={f.motivo ?? ""} onChange={(v) => setF({ ...f, motivo: v })} options={MOTIVO_DESCARTE_OPTIONS} allowEmpty /></Field>

          <Field label="Pretensão salarial (R$)">
            <Input type="number" value={f.pretensao ?? ""} onChange={(e) => setF({ ...f, pretensao: e.target.value ? Number(e.target.value) : undefined })} />
          </Field>
          <Field label="Senioridade"><Input value={f.senioridade ?? ""} onChange={(e) => setF({ ...f, senioridade: e.target.value })} /></Field>
          <Field label="Fit técnico"><Input value={f.fit_tecnico ?? ""} onChange={(e) => setF({ ...f, fit_tecnico: e.target.value })} /></Field>
          <Field label="Fit cultural"><Input value={f.fit_cultural ?? ""} onChange={(e) => setF({ ...f, fit_cultural: e.target.value })} /></Field>

          <Field label="Responsável RH"><Input value={f.responsavel_rh ?? ""} onChange={(e) => setF({ ...f, responsavel_rh: e.target.value })} /></Field>
          <Field label="Próxima ação"><Input value={f.proxima_acao ?? ""} onChange={(e) => setF({ ...f, proxima_acao: e.target.value })} /></Field>
          <Field label="Data abordagem"><Input type="date" value={f.data_abordagem ?? ""} onChange={(e) => setF({ ...f, data_abordagem: e.target.value })} /></Field>
          <Field label="Data último retorno"><Input type="date" value={f.data_ultimo_retorno ?? ""} onChange={(e) => setF({ ...f, data_ultimo_retorno: e.target.value })} /></Field>
          <Field label="Data próxima ação"><Input type="date" value={f.data_proxima_acao ?? ""} onChange={(e) => setF({ ...f, data_proxima_acao: e.target.value })} /></Field>

          <div className="md:col-span-2"><Field label="Observações"><Textarea rows={3} value={f.observacoes ?? ""} onChange={(e) => setF({ ...f, observacoes: e.target.value })} /></Field></div>
        </div>

        {mode === "edit" && f.historico && f.historico.length > 0 && (
          <div className="border-t pt-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Histórico de alterações</div>
            <ul className="space-y-1 max-h-40 overflow-y-auto text-xs">
              {[...f.historico].reverse().map((h, i) => (
                <li key={i} className="text-muted-foreground">
                  <span className="tabular-nums">{new Date(h.ts).toLocaleString("pt-BR")}</span> — <strong>{h.user}</strong> alterou <em>{h.campo}</em> de "{h.de || "—"}" para "{h.para || "—"}"
                </li>
              ))}
            </ul>
          </div>
        )}

        <DialogFooter className="gap-2">
          {mode === "edit" && onDelete && (
            <Button variant="ghost" className="text-danger mr-auto" onClick={() => { if (confirm("Remover este candidato?")) { onDelete(); onClose(); } }}>
              Remover
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={trySave}>{mode === "add" ? "Adicionar" : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function makeDefault(initial?: Partial<Candidato>): Candidato {
  return {
    id: initial?.id ?? newCandidatoId(),
    status: initial?.status ?? "Mapeado",
    statusOriginal: initial?.statusOriginal ?? initial?.status ?? "Mapeado",
    ...initial,
  };
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1"><Label className="text-xs">{label}</Label>{children}</div>;
}

function Sel({ value, onChange, options, allowEmpty }: { value: string; onChange: (v: string) => void; options: string[]; allowEmpty?: boolean }) {
  return (
    <select className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm" value={value} onChange={(e) => onChange(e.target.value)}>
      {allowEmpty && <option value="">—</option>}
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}
