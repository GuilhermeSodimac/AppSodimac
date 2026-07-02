import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { Candidato } from "@/lib/vagas-data";
import { newCandidatoId } from "@/lib/vagas-data";
import { detectDuplicates } from "@/lib/candidato-schema";
import { useLists, isDiscardStatus } from "@/lib/lists-store";
import { useAuth } from "@/lib/auth-store";
import { ChevronDown, ChevronRight, ExternalLink, MessageCircle, Sparkles } from "lucide-react";

type Mode = "add" | "edit";
export type VagaOption = { id: string; nome: string };

export function CandidatoDialog({
  open,
  onClose,
  mode,
  initial,
  existentes,
  onSave,
  onDelete,
  vagaOptions,
  vagaId,
  onVagaChange,
  requireVaga,
}: {
  open: boolean;
  onClose: () => void;
  mode: Mode;
  initial?: Partial<Candidato>;
  existentes: Candidato[];
  onSave: (c: Candidato) => void;
  onDelete?: () => void;
  vagaOptions?: VagaOption[];
  vagaId?: string;
  onVagaChange?: (id: string) => void;
  requireVaga?: boolean;
}) {
  const [f, setF] = useState<Candidato>(() => makeDefault(initial));
  const [showDup, setShowDup] = useState<Candidato[] | null>(null);
  const [advOpen, setAdvOpen] = useState(false);
  const [vagaErr, setVagaErr] = useState(false);
  const [openSug, setOpenSug] = useState<null | { tipo: "status" | "motivo" }>(null);

  const { isAdmin } = useAuth();
  const { statusOptionsFor, motivoOptionsFor } = useLists();
  const statusOptions = useMemo(
    () => statusOptionsFor(f.status ? [f.status] : []),
    [statusOptionsFor, f.status],
  );
  const motivoOptions = useMemo(
    () => motivoOptionsFor(f.motivo ? [f.motivo] : []),
    [motivoOptionsFor, f.motivo],
  );
  const showMotivo = isDiscardStatus(f.status);

  useEffect(() => {
    if (open) {
      setF(makeDefault(initial));
      setShowDup(null);
      setAdvOpen(false);
      setVagaErr(false);
    }
  }, [open, initial]);

  function trySave() {
    if (requireVaga && !vagaId) {
      setVagaErr(true);
      return;
    }
    if (mode === "add") {
      const dups = detectDuplicates(
        existentes.filter((e) => e.id !== f.id),
        f,
      );
      if (dups.length && !showDup) {
        setShowDup(dups);
        return;
      }
    }
    onSave({ ...f, statusOriginal: f.statusOriginal || f.status });
    onClose();
  }

  const wa = f.telefone
    ? `https://wa.me/${(f.telefone.replace(/\D/g, "").length <= 11 ? "55" : "") + f.telefone.replace(/\D/g, "")}`
    : "";
  const linkedinUrl = f.linkedin
    ? /^https?:\/\//i.test(f.linkedin)
      ? f.linkedin
      : `https://${f.linkedin}`
    : "";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "add" ? "Adicionar candidato" : "Editar candidato"}</DialogTitle>
        </DialogHeader>

        {vagaOptions && (
          <div className="rounded-md border border-input bg-muted/30 p-3">
            <Label className="text-xs">
              Vaga {requireVaga && <span className="text-danger">*</span>}
            </Label>
            <select
              className={`mt-1 h-9 w-full rounded-md border ${vagaErr ? "border-danger" : "border-input"} bg-background px-2 text-sm`}
              value={vagaId ?? ""}
              onChange={(e) => {
                setVagaErr(false);
                onVagaChange?.(e.target.value);
              }}
              disabled={mode === "edit"}
            >
              <option value="">— Selecione a vaga —</option>
              {vagaOptions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nome}
                </option>
              ))}
            </select>
            {vagaErr && <div className="text-[11px] text-danger mt-1">Selecione uma vaga.</div>}
            {mode === "edit" && (
              <div className="text-[11px] text-muted-foreground mt-1">
                Para mover o candidato entre vagas, remova e recadastre.
              </div>
            )}
          </div>
        )}

        {showDup && (
          <div className="rounded-md border-l-4 border-l-warn bg-warn/5 p-3 text-sm">
            <div className="font-medium">
              Possível candidato duplicado encontrado ({showDup.length}).
            </div>
            <ul className="mt-1 list-disc pl-5 text-xs text-muted-foreground">
              {showDup.slice(0, 3).map((d, i) => (
                <li key={i}>
                  {d.nome ?? "—"} · {d.empresa_atual ?? "—"} ·{" "}
                  {d.email ?? d.telefone ?? d.linkedin ?? ""}
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <Button
                size="sm"
                onClick={() => {
                  setShowDup(null);
                  trySave();
                }}
              >
                Cadastrar mesmo assim
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowDup(null)}>
                Voltar
              </Button>
            </div>
          </div>
        )}

        {/* Dados principais */}
        <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
          Dados principais
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          <div className="md:col-span-2">
            <Field label="Nome do candidato">
              <Input value={f.nome ?? ""} onChange={(e) => setF({ ...f, nome: e.target.value })} />
            </Field>
          </div>
          <Field label="WhatsApp / Telefone">
            <div className="flex gap-2 items-center">
              <Input
                value={f.telefone ?? ""}
                placeholder="(11) 99999-9999"
                onChange={(e) => setF({ ...f, telefone: e.target.value })}
              />
              {wa && (
                <a
                  href={wa}
                  target="_blank"
                  rel="noreferrer"
                  className="text-success shrink-0"
                  title="Abrir WhatsApp"
                >
                  <MessageCircle className="h-4 w-4" />
                </a>
              )}
            </div>
          </Field>
          <Field label="Link do Currículo / LinkedIn">
            <div className="flex gap-2 items-center">
              <Input
                value={f.linkedin ?? ""}
                placeholder="https://…"
                onChange={(e) => setF({ ...f, linkedin: e.target.value })}
              />
              {linkedinUrl && (
                <a
                  href={linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary shrink-0"
                  title="Abrir perfil"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </Field>
          <Field label="Responsável RH">
            <Input
              value={f.responsavel_rh ?? ""}
              onChange={(e) => setF({ ...f, responsavel_rh: e.target.value })}
            />
          </Field>
        </div>

        {/* Processo */}
        <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mt-2">
          Processo
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          <Field label="Status">
            <div className="flex gap-2 items-center">
              <select
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                value={f.status}
                onChange={(e) => {
                  const v = e.target.value;
                  setF({
                    ...f,
                    status: v,
                    statusOriginal: v,
                    ...(isDiscardStatus(v) ? {} : { motivo: undefined }),
                  });
                }}
              >
                {statusOptions.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
              {!isAdmin && (
                <button
                  type="button"
                  onClick={() => setOpenSug({ tipo: "status" })}
                  className="shrink-0 text-xs inline-flex items-center gap-1 rounded-md border border-input px-2 py-1 hover:bg-muted"
                  title="Sugerir novo status"
                >
                  <Sparkles className="h-3 w-3" /> Sugerir
                </button>
              )}
            </div>
          </Field>
          {showMotivo && (
            <Field label="Motivo do Descarte">
              <div className="flex gap-2 items-center">
                <select
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                  value={f.motivo ?? ""}
                  onChange={(e) => setF({ ...f, motivo: e.target.value })}
                >
                  <option value="">—</option>
                  {motivoOptions.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
                {!isAdmin && (
                  <button
                    type="button"
                    onClick={() => setOpenSug({ tipo: "motivo" })}
                    className="shrink-0 text-xs inline-flex items-center gap-1 rounded-md border border-input px-2 py-1 hover:bg-muted"
                    title="Sugerir novo motivo"
                  >
                    <Sparkles className="h-3 w-3" /> Sugerir
                  </button>
                )}
              </div>
            </Field>
          )}
          <Field label="Data da entrevista com RH">
            <Input
              type="date"
              value={f.data_entrevista_rh ?? ""}
              onChange={(e) => setF({ ...f, data_entrevista_rh: e.target.value || undefined })}
            />
          </Field>
          <Field label="Data da entrevista com Gestão">
            <Input
              type="date"
              value={f.data_entrevista_gestao ?? ""}
              onChange={(e) => setF({ ...f, data_entrevista_gestao: e.target.value || undefined })}
            />
          </Field>
        </div>

        {/* Remuneração + Observações */}
        <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mt-2">
          Remuneração & Observações
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          <Field label="Pretensão salarial (R$)">
            <Input
              type="number"
              value={f.pretensao ?? ""}
              onChange={(e) =>
                setF({ ...f, pretensao: e.target.value ? Number(e.target.value) : undefined })
              }
            />
          </Field>
          <div className="md:col-span-2">
            <Field label="Observações">
              <Textarea
                rows={4}
                value={f.observacoes ?? ""}
                onChange={(e) => setF({ ...f, observacoes: e.target.value })}
              />
            </Field>
          </div>
        </div>

        {/* Avançado */}
        <button
          type="button"
          onClick={() => setAdvOpen((v) => !v)}
          className="mt-2 flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          {advOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}{" "}
          Dados complementares
        </button>

        {advOpen && (
          <div className="grid md:grid-cols-2 gap-3 mt-2 border-t pt-3">
            <Field label="Cargo atual">
              <Input
                value={f.cargo_atual ?? ""}
                onChange={(e) => setF({ ...f, cargo_atual: e.target.value })}
              />
            </Field>
            <Field label="Empresa atual">
              <Input
                value={f.empresa_atual ?? ""}
                onChange={(e) => setF({ ...f, empresa_atual: e.target.value })}
              />
            </Field>
            <Field label="Cidade/UF">
              <Input
                value={f.cidade_uf ?? ""}
                onChange={(e) => setF({ ...f, cidade_uf: e.target.value })}
              />
            </Field>
            <Field label="E-mail">
              <Input
                value={f.email ?? ""}
                onChange={(e) => setF({ ...f, email: e.target.value })}
              />
            </Field>
            <Field label="Fonte">
              <Input
                value={f.fonte ?? ""}
                onChange={(e) => setF({ ...f, fonte: e.target.value })}
              />
            </Field>
            <Field label="Data da abordagem">
              <Input
                type="date"
                value={f.data_abordagem ?? ""}
                onChange={(e) => setF({ ...f, data_abordagem: e.target.value })}
              />
            </Field>
            <Field label="Senioridade">
              <Input
                value={f.senioridade ?? ""}
                onChange={(e) => setF({ ...f, senioridade: e.target.value })}
              />
            </Field>
            <Field label="Fit técnico">
              <Input
                value={f.fit_tecnico ?? ""}
                onChange={(e) => setF({ ...f, fit_tecnico: e.target.value })}
              />
            </Field>
            <Field label="Fit cultural">
              <Input
                value={f.fit_cultural ?? ""}
                onChange={(e) => setF({ ...f, fit_cultural: e.target.value })}
              />
            </Field>
          </div>
        )}

        {mode === "edit" && f.historico && f.historico.length > 0 && (
          <div className="border-t pt-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              Histórico de alterações
            </div>
            <ul className="space-y-1 max-h-40 overflow-y-auto text-xs">
              {[...f.historico].reverse().map((h, i) => (
                <li key={i} className="text-muted-foreground">
                  <span className="tabular-nums">{new Date(h.ts).toLocaleString("pt-BR")}</span> —{" "}
                  <strong>{h.user}</strong> alterou <em>{h.campo}</em> de "{h.de || "—"}" para "
                  {h.para || "—"}"
                </li>
              ))}
            </ul>
          </div>
        )}

        <DialogFooter className="gap-2">
          {mode === "edit" && onDelete && (
            <Button
              variant="ghost"
              className="text-danger mr-auto"
              onClick={() => {
                if (confirm("Remover este candidato?")) {
                  onDelete();
                  onClose();
                }
              }}
            >
              Remover
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={trySave}>{mode === "add" ? "Adicionar" : "Salvar"}</Button>
        </DialogFooter>

        {openSug && <SugerirDialog tipo={openSug.tipo} onClose={() => setOpenSug(null)} />}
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
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function SugerirDialog({ tipo, onClose }: { tipo: "status" | "motivo"; onClose: () => void }) {
  const [nome, setNome] = useState("");
  const [just, setJust] = useState("");
  const { email } = useAuth();
  async function submit() {
    if (!nome.trim()) return;
    // usa store direto para não circular
    const { useVagasStore } = await import("@/lib/vagas-store");
    const store = useVagasStore.getState();
    const key = "config.sugestoes";
    const existing = store.textos[key];
    let list: Array<Record<string, unknown>> = [];
    try {
      list = existing ? JSON.parse(existing) : [];
    } catch {
      list = [];
    }
    list.push({
      id: `s_${Date.now().toString(36)}`,
      tipo,
      nome: nome.trim(),
      justificativa: just.trim(),
      ts: new Date().toISOString(),
      user: email ?? "—",
      status: "pendente",
    });
    await store.setTexto(key, JSON.stringify(list));
    onClose();
    alert("Sugestão enviada — o Administrador poderá aprovar em Parâmetros do Sistema.");
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Sugerir novo {tipo === "status" ? "status" : "motivo de descarte"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Field label={`Nome do ${tipo}`}>
            <Input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder={
                tipo === "status"
                  ? "Ex.: Aguardando teste técnico"
                  : "Ex.: Localização incompatível"
              }
            />
          </Field>
          <Field label="Justificativa">
            <Textarea
              rows={3}
              value={just}
              onChange={(e) => setJust(e.target.value)}
              placeholder="Por que essa opção deveria existir?"
            />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={!nome.trim()}>
            Enviar sugestão
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
