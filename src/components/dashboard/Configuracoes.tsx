import { useEffect, useRef, useState } from "react";
import { useLists, type ListItem } from "@/lib/lists-store";
import { useAuth } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, ArrowUp, ArrowDown, Save } from "lucide-react";

export function Configuracoes() {
  const { isAdmin, role } = useAuth();
  const { status, motivos, setStatusList, setMotivosList } = useLists();

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <header className="card-elev navy-grad p-6">
          <div className="text-xs uppercase tracking-[0.2em] opacity-70">Administração</div>
          <h1 className="text-2xl font-semibold mt-1">Parâmetros do Sistema</h1>
          <p className="opacity-80 text-sm mt-1">
            Área restrita a administradores. Seu perfil atual: <strong>{role}</strong>.
          </p>
        </header>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="card-elev navy-grad p-6">
        <div className="text-xs uppercase tracking-[0.2em] opacity-70">Administração</div>
        <h1 className="text-3xl font-semibold mt-1">Parâmetros do Sistema</h1>
        <p className="opacity-80 text-sm mt-1">Gerencie as listas usadas nos dropdowns da base de candidatos.</p>
      </header>

      <ListEditor
        title="Status de Candidatos"
        subtitle="Opções que aparecem no dropdown de Status. Status inativos permanecem visíveis em candidatos antigos."
        items={status}
        onSave={setStatusList}
        showCategoria
      />

      <ListEditor
        title="Motivos de Descarte"
        subtitle="Opções que aparecem quando o candidato está com status de descarte, reprovação ou não continuidade."
        items={motivos}
        onSave={setMotivosList}
        showDescricao
      />
    </div>
  );
}

function ListEditor({
  title, subtitle, items, onSave, showCategoria, showDescricao,
}: {
  title: string;
  subtitle: string;
  items: ListItem[];
  onSave: (items: ListItem[]) => Promise<void>;
  showCategoria?: boolean;
  showDescricao?: boolean;
}) {
  const [draft, setDraft] = useState<ListItem[]>(items);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const initedRef = useRef(false);

  useEffect(() => {
    if (!dirty) setDraft(items);
    if (!initedRef.current && items.length) initedRef.current = true;
  }, [items, dirty]);

  const patch = (i: number, p: Partial<ListItem>) => {
    setDraft((d) => d.map((it, idx) => (idx === i ? { ...it, ...p } : it)));
    setDirty(true);
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= draft.length) return;
    const copy = [...draft];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    setDraft(copy.map((it, idx) => ({ ...it, ordem: idx })));
    setDirty(true);
  };
  const remove = (i: number) => {
    if (!confirm(`Remover "${draft[i].nome}" da lista?`)) return;
    setDraft(draft.filter((_, idx) => idx !== i).map((it, idx) => ({ ...it, ordem: idx })));
    setDirty(true);
  };
  const add = () => {
    setDraft([...draft, { nome: "Novo item", ativo: true, ordem: draft.length }]);
    setDirty(true);
  };
  const save = async () => {
    setSaving(true);
    try {
      const cleaned = draft
        .map((it, i) => ({ ...it, nome: it.nome.trim(), ordem: i }))
        .filter((it) => it.nome.length > 0);
      await onSave(cleaned);
      setDirty(false);
    } finally { setSaving(false); }
  };

  return (
    <div className="card-elev p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl">{subtitle}</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={add}><Plus className="h-3.5 w-3.5 mr-1" /> Adicionar</Button>
          <Button size="sm" onClick={save} disabled={!dirty || saving}>
            <Save className="h-3.5 w-3.5 mr-1" /> {saving ? "Salvando..." : "Salvar alterações"}
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left w-12">Ordem</th>
              <th className="px-3 py-2 text-left">Nome</th>
              {showCategoria && <th className="px-3 py-2 text-left">Categoria</th>}
              {showDescricao && <th className="px-3 py-2 text-left">Descrição</th>}
              <th className="px-3 py-2 text-left w-24">Ativo</th>
              <th className="px-3 py-2 text-right w-32">Ações</th>
            </tr>
          </thead>
          <tbody>
            {draft.map((it, i) => (
              <tr key={i} className="border-t border-border">
                <td className="px-3 py-2 tabular-nums text-muted-foreground">{i + 1}</td>
                <td className="px-3 py-2">
                  <Input value={it.nome} onChange={(e) => patch(i, { nome: e.target.value })} />
                </td>
                {showCategoria && (
                  <td className="px-3 py-2">
                    <Input value={it.categoria ?? ""} placeholder="Ex: Avanço, Descarte…" onChange={(e) => patch(i, { categoria: e.target.value })} />
                  </td>
                )}
                {showDescricao && (
                  <td className="px-3 py-2">
                    <Input value={it.descricao ?? ""} placeholder="Descrição opcional" onChange={(e) => patch(i, { descricao: e.target.value })} />
                  </td>
                )}
                <td className="px-3 py-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs">
                    <input type="checkbox" checked={it.ativo} onChange={(e) => patch(i, { ativo: e.target.checked })} />
                    {it.ativo ? "Ativo" : "Inativo"}
                  </label>
                </td>
                <td className="px-3 py-2 text-right">
                  <div className="inline-flex gap-1">
                    <button className="p-1 hover:bg-muted rounded" onClick={() => move(i, -1)} title="Subir"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button className="p-1 hover:bg-muted rounded" onClick={() => move(i, 1)} title="Descer"><ArrowDown className="h-3.5 w-3.5" /></button>
                    <button className="p-1 hover:bg-danger/10 rounded" onClick={() => remove(i)} title="Excluir"><Trash2 className="h-3.5 w-3.5 text-danger" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {!draft.length && (
              <tr><td colSpan={showCategoria || showDescricao ? 5 : 4} className="px-3 py-8 text-center text-xs text-muted-foreground">Lista vazia — clique em "Adicionar".</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {dirty && (
        <Label className="text-xs text-warn">Alterações não salvas — clique em "Salvar alterações".</Label>
      )}
    </div>
  );
}
