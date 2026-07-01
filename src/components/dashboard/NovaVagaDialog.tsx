import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { slugify, useVagasStore, type Criticidade, type Risco } from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
import { useProfiles } from "@/lib/profiles-store";
import { ResponsavelSelect } from "./ResponsavelSelect";

export function NovaVagaDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const addVaga = useVagasStore((s) => s.addVaga);
  const vagas = useVagasStore((s) => s.vagas);
  const { isRecruiter, isAdmin, userId, email } = useAuth();
  const profiles = useProfiles((s) => s.profiles);
  const meProfile = profiles.find((p) => p.user_id === userId);
  const meName = meProfile?.nome || meProfile?.email || email || "";
  const [f, setF] = useState({
    nome: "", area: "", senioridade: "",
    solicitante: "", responsavel: "", responsavelUserId: null as string | null,
    modelo: "", localidade: "", prazo: "",
    proximoPasso: "", cenario: "", pontosAtencao: "",
    criticidade: "Média" as Criticidade, risco: "Moderado" as Risco,
  });

  // Recrutador: força a si mesmo como responsável.
  useEffect(() => {
    if (open && isRecruiter && userId) {
      setF((cur) => ({ ...cur, responsavelUserId: userId, responsavel: meName }));
    }
  }, [open, isRecruiter, userId, meName]);


  function submit() {
    if (!f.nome.trim()) return;
    let id = slugify(f.nome);
    if (vagas.some((v) => v.id === id)) id = `${id}-${Date.now().toString(36).slice(-4)}`;
    addVaga({
      id,
      nome: f.nome.trim(),
      area: f.area.trim() || "—",
      senioridade: f.senioridade.trim() || "—",
      responsavelUserId: f.responsavelUserId,
      cfg: {
        cenario: f.cenario || "Cenário a ser preenchido.",
        criticidade: f.criticidade,
        risco: f.risco,
        solicitante: f.solicitante || "—",
        responsavel: f.responsavel || "—",
        modelo: f.modelo || "—",
        localidade: f.localidade || "—",
        prazo: f.prazo || "—",
        proximoPasso: f.proximoPasso || "Definir próximos passos",
        pontosAtencao: f.pontosAtencao || "Adicione os pontos de atenção desta vaga.",
      },
      candidatos: [],
    });
    onClose();
    setF({ ...f, nome: "", cenario: "", pontosAtencao: "" });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova vaga</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nome da vaga *"><Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></Field>
          <Field label="Área"><Input value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} /></Field>
          <Field label="Senioridade"><Input value={f.senioridade} onChange={(e) => setF({ ...f, senioridade: e.target.value })} /></Field>
          <Field label="Solicitante"><Input value={f.solicitante} onChange={(e) => setF({ ...f, solicitante: e.target.value })} /></Field>
          <Field label="Responsável RH">
            {isRecruiter && !isAdmin ? (
              <Input value={meName} disabled title="Recrutador só pode criar vagas em seu próprio nome" />
            ) : (
              <ResponsavelSelect
                userId={f.responsavelUserId}
                fallbackName={f.responsavel}
                onChange={({ userId: uid, nome }) => setF({ ...f, responsavelUserId: uid, responsavel: nome })}
              />
            )}
          </Field>
          <Field label="Modelo"><Input value={f.modelo} onChange={(e) => setF({ ...f, modelo: e.target.value })} /></Field>
          <Field label="Localidade"><Input value={f.localidade} onChange={(e) => setF({ ...f, localidade: e.target.value })} /></Field>
          <Field label="Prazo"><Input value={f.prazo} onChange={(e) => setF({ ...f, prazo: e.target.value })} /></Field>
          <Field label="Criticidade">
            <select className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm" value={f.criticidade} onChange={(e) => setF({ ...f, criticidade: e.target.value as Criticidade })}>
              {["Crítica", "Alta", "Média", "Baixa"].map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
          <Field label="Risco">
            <select className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm" value={f.risco} onChange={(e) => setF({ ...f, risco: e.target.value as Risco })}>
              {["Crítico", "Alto", "Moderado", "Baixo"].map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
          <div className="col-span-2"><Field label="Próximo passo"><Input value={f.proximoPasso} onChange={(e) => setF({ ...f, proximoPasso: e.target.value })} /></Field></div>
          <div className="col-span-2"><Field label="Cenário Atual"><Textarea rows={3} value={f.cenario} onChange={(e) => setF({ ...f, cenario: e.target.value })} /></Field></div>
          <div className="col-span-2"><Field label="Pontos Críticos / Atenção (um por linha)"><Textarea rows={4} value={f.pontosAtencao} onChange={(e) => setF({ ...f, pontosAtencao: e.target.value })} /></Field></div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={submit} disabled={!f.nome.trim()}>Criar vaga</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
