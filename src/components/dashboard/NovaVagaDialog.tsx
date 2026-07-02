import { useEffect, useState } from "react";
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
    nome: "",
    area: "",
    senioridade: "",
    solicitante: "",
    responsavel: "",
    responsavelUserId: null as string | null,
    modelo: "",
    localidade: "",
    cenario: "",
    pontosAtencao: "",
    criticidade: "Média" as Criticidade,
    risco: "Moderado" as Risco,
    // Informações da vaga
    salario: "",
    salarioMin: "",
    salarioMax: "",
    beneficios: "",
    gestor: "",
    diretoria: "",
    tipoContrato: "",
    nivel: "",
    motivoAbertura: "",
    tipoAbertura: "" as "" | "Substituição" | "Aumento de quadro",
    confidencial: false,
    obsVaga: "",
    dataAbertura: "",
    dataPrevistaFechamento: "",
  });

  useEffect(() => {
    if (open && isRecruiter && userId) {
      setF((cur) => ({ ...cur, responsavelUserId: userId, responsavel: meName }));
    }
  }, [open, isRecruiter, userId, meName]);

  function submit() {
    if (!f.nome.trim()) return;
    let id = slugify(f.nome);
    if (vagas.some((v) => v.id === id)) id = `${id}-${Date.now().toString(36).slice(-4)}`;
    const toNum = (s: string) => {
      const n = Number(s.replace(/\D/g, ""));
      return Number.isFinite(n) && n > 0 ? n : undefined;
    };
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
        prazo: "",
        proximoPasso: "",
        pontosAtencao: f.pontosAtencao || "Adicione os pontos de atenção desta vaga.",
        salario: toNum(f.salario),
        salarioMin: toNum(f.salarioMin),
        salarioMax: toNum(f.salarioMax),
        beneficios: f.beneficios || undefined,
        gestor: f.gestor || undefined,
        area: f.area || undefined,
        diretoria: f.diretoria || undefined,
        tipoContrato: f.tipoContrato || undefined,
        nivel: f.nivel || undefined,
        motivoAbertura: f.motivoAbertura || undefined,
        tipoAbertura: f.tipoAbertura || undefined,
        confidencial: f.confidencial,
        obsVaga: f.obsVaga || undefined,
        dataAbertura: f.dataAbertura || null,
        dataPrevistaFechamento: f.dataPrevistaFechamento || null,
      },
      candidatos: [],
    });
    onClose();
    setF({ ...f, nome: "", cenario: "", pontosAtencao: "" });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova vaga</DialogTitle>
        </DialogHeader>

        <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
          Resumo
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nome da vaga *">
            <Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
          </Field>
          <Field label="Área">
            <Input value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} />
          </Field>
          <Field label="Senioridade / Nível">
            <Input
              value={f.senioridade}
              onChange={(e) => setF({ ...f, senioridade: e.target.value })}
            />
          </Field>
          <Field label="Solicitante">
            <Input
              value={f.solicitante}
              onChange={(e) => setF({ ...f, solicitante: e.target.value })}
            />
          </Field>
          <Field label="Responsável RH">
            {isRecruiter && !isAdmin ? (
              <Input value={meName} disabled />
            ) : (
              <ResponsavelSelect
                userId={f.responsavelUserId}
                fallbackName={f.responsavel}
                onChange={({ userId: uid, nome }) =>
                  setF({ ...f, responsavelUserId: uid, responsavel: nome })
                }
              />
            )}
          </Field>
          <Field label="Gestor imediato">
            <Input value={f.gestor} onChange={(e) => setF({ ...f, gestor: e.target.value })} />
          </Field>
          <Field label="Diretoria">
            <Input
              value={f.diretoria}
              onChange={(e) => setF({ ...f, diretoria: e.target.value })}
            />
          </Field>
          <Field label="Localidade">
            <Input
              value={f.localidade}
              onChange={(e) => setF({ ...f, localidade: e.target.value })}
            />
          </Field>
          <Field label="Modelo de trabalho">
            <Input
              value={f.modelo}
              onChange={(e) => setF({ ...f, modelo: e.target.value })}
              placeholder="Presencial / Híbrido / Remoto"
            />
          </Field>
          <Field label="Tipo de contrato">
            <Input
              value={f.tipoContrato}
              onChange={(e) => setF({ ...f, tipoContrato: e.target.value })}
              placeholder="CLT / PJ / Temporário"
            />
          </Field>
          <Field label="Criticidade">
            <select
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              value={f.criticidade}
              onChange={(e) => setF({ ...f, criticidade: e.target.value as Criticidade })}
            >
              {["Crítica", "Alta", "Média", "Baixa"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          <Field label="Risco">
            <select
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              value={f.risco}
              onChange={(e) => setF({ ...f, risco: e.target.value as Risco })}
            >
              {["Crítico", "Alto", "Moderado", "Baixo"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
        </div>

        <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mt-3">
          Informações da Vaga
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Salário da vaga (R$)">
            <Input
              inputMode="numeric"
              value={f.salario}
              onChange={(e) => setF({ ...f, salario: e.target.value })}
            />
          </Field>
          <Field label="Faixa mínima (R$)">
            <Input
              inputMode="numeric"
              value={f.salarioMin}
              onChange={(e) => setF({ ...f, salarioMin: e.target.value })}
            />
          </Field>
          <Field label="Faixa máxima (R$)">
            <Input
              inputMode="numeric"
              value={f.salarioMax}
              onChange={(e) => setF({ ...f, salarioMax: e.target.value })}
            />
          </Field>
          <div className="col-span-3">
            <Field label="Benefícios">
              <Textarea
                rows={2}
                value={f.beneficios}
                onChange={(e) => setF({ ...f, beneficios: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Motivo da abertura">
            <Input
              value={f.motivoAbertura}
              onChange={(e) => setF({ ...f, motivoAbertura: e.target.value })}
            />
          </Field>
          <Field label="Tipo de abertura">
            <select
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              value={f.tipoAbertura}
              onChange={(e) =>
                setF({
                  ...f,
                  tipoAbertura: e.target.value as "" | "Substituição" | "Aumento de quadro",
                })
              }
            >
              <option value="">—</option>
              <option value="Substituição">Substituição</option>
              <option value="Aumento de quadro">Aumento de quadro</option>
            </select>
          </Field>
          <Field label="Confidencial">
            <label className="h-9 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={f.confidencial}
                onChange={(e) => setF({ ...f, confidencial: e.target.checked })}
              />{" "}
              Vaga confidencial
            </label>
          </Field>
        </div>

        <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mt-3">
          SLA / Prazo de Fechamento
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data de abertura">
            <Input
              type="date"
              value={f.dataAbertura}
              onChange={(e) => setF({ ...f, dataAbertura: e.target.value })}
            />
          </Field>
          <Field label="Data prevista de fechamento">
            <Input
              type="date"
              value={f.dataPrevistaFechamento}
              onChange={(e) => setF({ ...f, dataPrevistaFechamento: e.target.value })}
            />
          </Field>
        </div>

        <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mt-3">
          Contexto
        </div>
        <div className="space-y-3">
          <Field label="Cenário Atual">
            <Textarea
              rows={3}
              value={f.cenario}
              onChange={(e) => setF({ ...f, cenario: e.target.value })}
            />
          </Field>
          <Field label="Pontos Críticos / Atenção (um por linha)">
            <Textarea
              rows={3}
              value={f.pontosAtencao}
              onChange={(e) => setF({ ...f, pontosAtencao: e.target.value })}
            />
          </Field>
          <Field label="Observações gerais">
            <Textarea
              rows={2}
              value={f.obsVaga}
              onChange={(e) => setF({ ...f, obsVaga: e.target.value })}
            />
          </Field>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={!f.nome.trim()}>
            Criar vaga
          </Button>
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
