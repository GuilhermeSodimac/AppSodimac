import { useEffect, useMemo, useRef, useState } from "react";
import { useLists, type ListItem } from "@/lib/lists-store";
import { useAuth } from "@/lib/auth-store";
import { useVagasStore } from "@/lib/vagas-store";
import { classifyStatus, corDaCategoria, type StatusClass } from "@/lib/vagas-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, ArrowUp, ArrowDown, Save, AlertCircle, Info } from "lucide-react";

// ---------------------- Configuração das categorias ----------------------
const CATEGORIAS: Array<{ value: StatusClass; label: string; cor: string; desc: string }> = [
  { value: "ativo", label: "Ativo", cor: "success", desc: "Candidatos em andamento no processo" },
  {
    value: "sem_retorno",
    label: "Sem Retorno",
    cor: "warn",
    desc: "Candidatos sem resposta / retorno",
  },
  { value: "descartado", label: "Descartado", cor: "danger", desc: "Candidatos fora do processo" },
  {
    value: "contratado",
    label: "Contratado",
    cor: "navy",
    desc: "Processo fechado / candidato admitido",
  },
  {
    value: "nao_contabilizar",
    label: "Não Contabilizar",
    cor: "muted",
    desc: "Não entra nos KPIs principais",
  },
  { value: "outro", label: "Pendente", cor: "muted", desc: "Ainda não classificado" },
];

const CATEGORIA_LABEL: Record<StatusClass, string> = Object.fromEntries(
  CATEGORIAS.map((c) => [c.value, c.label]),
) as Record<StatusClass, string>;

const CORES = ["success", "warn", "danger", "navy", "muted"] as const;
const COR_HEX: Record<string, string> = {
  success: "hsl(142 71% 45%)",
  warn: "hsl(38 92% 50%)",
  danger: "hsl(0 72% 51%)",
  navy: "hsl(217 55% 25%)",
  muted: "hsl(215 16% 65%)",
};

function CategoriaBadge({ c }: { c: StatusClass }) {
  const cat = CATEGORIAS.find((x) => x.value === c) ?? CATEGORIAS[5];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium">
      <span className="h-2 w-2 rounded-full" style={{ background: COR_HEX[cat.cor] }} />
      {cat.label}
    </span>
  );
}

function CorDot({ token }: { token: string }) {
  return (
    <span
      className="inline-block h-3 w-3 rounded-full border border-border"
      style={{ background: COR_HEX[token] ?? COR_HEX.muted }}
    />
  );
}

// ---------------------- Página raiz ----------------------
export function Configuracoes() {
  const { isAdmin, role } = useAuth();

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <header className="card-elev navy-grad p-6">
          <div className="text-xs uppercase tracking-wider opacity-70">Administração</div>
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
        <div className="text-xs uppercase tracking-wider opacity-70">Administração</div>
        <h1 className="text-3xl font-semibold mt-1">Parâmetros do Sistema</h1>
        <p className="opacity-80 text-sm mt-1 max-w-3xl">
          Central de configuração do site. Ajustes feitos aqui refletem automaticamente nos cards,
          KPIs, funis, dashboards e exportações — para todos os usuários.
        </p>
      </header>

      <Tabs defaultValue="status" className="space-y-4">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="status">Classificação dos Status</TabsTrigger>
          <TabsTrigger value="motivos">Motivos de Descarte</TabsTrigger>
          <TabsTrigger value="sugestoes">Sugestões de Recrutadores</TabsTrigger>
          <TabsTrigger value="pendencias">Pendências de Parametrização</TabsTrigger>
        </TabsList>

        <TabsContent value="status" className="space-y-4">
          <StatusEditor />
        </TabsContent>
        <TabsContent value="motivos" className="space-y-4">
          <MotivosEditor />
        </TabsContent>
        <TabsContent value="sugestoes" className="space-y-4">
          <SugestoesRecrutadores />
        </TabsContent>
        <TabsContent value="pendencias" className="space-y-4">
          <Pendencias />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ---------------------- Aba: Status ----------------------
function StatusEditor() {
  const { status, setStatusList } = useLists();
  const vagas = useVagasStore((s) => s.vagas);

  // Contagem de uso: quantos candidatos usam cada status (case-insensitive).
  const uso = useMemo(() => {
    const m = new Map<string, number>();
    for (const v of vagas)
      for (const c of v.candidatos) {
        const k = (c.status ?? "").trim().toLowerCase();
        if (!k) continue;
        m.set(k, (m.get(k) ?? 0) + 1);
      }
    return m;
  }, [vagas]);

  const [draft, setDraft] = useState<ListItem[]>(status);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const initedRef = useRef(false);

  useEffect(() => {
    if (!dirty) setDraft(status);
    if (!initedRef.current && status.length) initedRef.current = true;
  }, [status, dirty]);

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
    const it = draft[i];
    const usados = uso.get(it.nome.toLowerCase()) ?? 0;
    if (usados > 0) {
      alert(
        `Não é possível excluir "${it.nome}": ${usados} candidato(s) usam este status. Você pode inativá-lo.`,
      );
      return;
    }
    if (!confirm(`Remover "${it.nome}" da lista?`)) return;
    setDraft(draft.filter((_, idx) => idx !== i).map((x, idx) => ({ ...x, ordem: idx })));
    setDirty(true);
  };
  const add = () => {
    setDraft([
      ...draft,
      {
        nome: "Novo status",
        ativo: true,
        ordem: draft.length,
        categoria: "ativo",
        cor: corDaCategoria("ativo"),
      },
    ]);
    setDirty(true);
  };
  const save = async () => {
    setSaving(true);
    try {
      const cleaned = draft
        .map((it, i) => ({ ...it, nome: it.nome.trim(), ordem: i }))
        .filter((it) => it.nome.length > 0);
      await setStatusList(cleaned);
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card-elev p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">Classificação dos Status</h3>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-3xl">
            Define como cada status é contabilizado nos indicadores. A categoria escolhida controla
            se o candidato entra em <strong>Ativos</strong>, <strong>Sem Retorno</strong>,{" "}
            <strong>Descartados</strong>,<strong> Contratados</strong> ou é ignorado (
            <strong>Não Contabilizar</strong>).
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={add}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar status
          </Button>
          <Button size="sm" onClick={save} disabled={!dirty || saving}>
            <Save className="h-3.5 w-3.5 mr-1" /> {saving ? "Salvando..." : "Salvar alterações"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        {CATEGORIAS.filter((c) => c.value !== "outro").map((c) => (
          <div key={c.value} className="rounded-md border border-border bg-muted/30 p-2 text-xs">
            <div className="flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full" style={{ background: COR_HEX[c.cor] }} />
              {c.label}
            </div>
            <div className="text-muted-foreground mt-0.5">{c.desc}</div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left w-12">Ordem</th>
              <th className="px-3 py-2 text-left">Nome do status</th>
              <th className="px-3 py-2 text-left w-52">Categoria de contagem</th>
              <th className="px-3 py-2 text-left w-32">Cor / Tag</th>
              <th className="px-3 py-2 text-left w-20">Ativo</th>
              <th className="px-3 py-2 text-right w-24">Em uso</th>
              <th className="px-3 py-2 text-right w-28">Ações</th>
            </tr>
          </thead>
          <tbody>
            {draft.map((it, i) => {
              const usados = uso.get(it.nome.toLowerCase()) ?? 0;
              const catAtual: StatusClass = it.categoria ?? classifyStatus(it.nome);
              return (
                <tr key={i} className="border-t border-border">
                  <td className="px-3 py-2 tabular-nums text-muted-foreground">{i + 1}</td>
                  <td className="px-3 py-2">
                    <Input value={it.nome} onChange={(e) => patch(i, { nome: e.target.value })} />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={catAtual}
                      onChange={(e) => {
                        const nova = e.target.value as StatusClass;
                        patch(i, { categoria: nova, cor: it.cor ?? corDaCategoria(nova) });
                      }}
                      className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm"
                    >
                      {CATEGORIAS.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <CorDot token={it.cor ?? corDaCategoria(catAtual)} />
                      <select
                        value={it.cor ?? corDaCategoria(catAtual)}
                        onChange={(e) => patch(i, { cor: e.target.value })}
                        className="flex-1 h-9 rounded-md border border-input bg-background px-2 text-xs"
                      >
                        {CORES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs">
                      <input
                        type="checkbox"
                        checked={it.ativo}
                        onChange={(e) => patch(i, { ativo: e.target.checked })}
                      />
                      {it.ativo ? "Ativo" : "Inativo"}
                    </label>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {usados > 0 ? (
                      <Badge variant="secondary">{usados}</Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        className="p-1 hover:bg-muted rounded"
                        onClick={() => move(i, -1)}
                        title="Subir"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        className="p-1 hover:bg-muted rounded"
                        onClick={() => move(i, 1)}
                        title="Descer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        className="p-1 hover:bg-danger/10 rounded disabled:opacity-40"
                        onClick={() => remove(i)}
                        title={usados > 0 ? "Não pode excluir (em uso)" : "Excluir"}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-danger" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!draft.length && (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-xs text-muted-foreground">
                  Lista vazia — clique em "Adicionar status".
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {dirty && (
        <Label className="text-xs text-warn flex items-center gap-1">
          <AlertCircle className="h-3.5 w-3.5" /> Alterações não salvas — clique em "Salvar
          alterações".
        </Label>
      )}

      <div className="rounded-md border border-border bg-muted/20 p-3 text-xs text-muted-foreground flex gap-2">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <div>
          Ao salvar, os cards de vagas, funis, KPIs consolidados, visão individual, Base de
          Mapeamento e exportações (PowerPoint / Excel) são recalculados automaticamente com a nova
          classificação. Status inativos deixam de aparecer no dropdown de novos candidatos, mas
          permanecem visíveis em candidatos antigos.
        </div>
      </div>
    </div>
  );
}

// ---------------------- Aba: Motivos ----------------------
function MotivosEditor() {
  const { motivos, setMotivosList } = useLists();
  const vagas = useVagasStore((s) => s.vagas);

  const uso = useMemo(() => {
    const m = new Map<string, number>();
    for (const v of vagas)
      for (const c of v.candidatos) {
        const k = (c.motivo ?? "").trim().toLowerCase();
        if (!k || k === "—") continue;
        m.set(k, (m.get(k) ?? 0) + 1);
      }
    return m;
  }, [vagas]);

  const [draft, setDraft] = useState<ListItem[]>(motivos);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!dirty) setDraft(motivos);
  }, [motivos, dirty]);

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
    const it = draft[i];
    const usados = uso.get(it.nome.toLowerCase()) ?? 0;
    if (usados > 0) {
      alert(
        `Não é possível excluir "${it.nome}": ${usados} candidato(s) usam este motivo. Você pode inativá-lo.`,
      );
      return;
    }
    if (!confirm(`Remover "${it.nome}" da lista?`)) return;
    setDraft(draft.filter((_, idx) => idx !== i).map((x, idx) => ({ ...x, ordem: idx })));
    setDirty(true);
  };
  const add = () => {
    setDraft([...draft, { nome: "Novo motivo", ativo: true, ordem: draft.length }]);
    setDirty(true);
  };
  const save = async () => {
    setSaving(true);
    try {
      const cleaned = draft
        .map((it, i) => ({ ...it, nome: it.nome.trim(), ordem: i }))
        .filter((it) => it.nome.length > 0);
      await setMotivosList(cleaned);
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card-elev p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">Motivos de Descarte</h3>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-3xl">
            Opções que aparecem no dropdown "Motivo do Descarte" para candidatos com status de
            descarte, reprovação ou não continuidade.
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={add}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar motivo
          </Button>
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
              <th className="px-3 py-2 text-left">Motivo</th>
              <th className="px-3 py-2 text-left">Descrição</th>
              <th className="px-3 py-2 text-left w-20">Ativo</th>
              <th className="px-3 py-2 text-right w-24">Em uso</th>
              <th className="px-3 py-2 text-right w-28">Ações</th>
            </tr>
          </thead>
          <tbody>
            {draft.map((it, i) => {
              const usados = uso.get(it.nome.toLowerCase()) ?? 0;
              return (
                <tr key={i} className="border-t border-border">
                  <td className="px-3 py-2 tabular-nums text-muted-foreground">{i + 1}</td>
                  <td className="px-3 py-2">
                    <Input value={it.nome} onChange={(e) => patch(i, { nome: e.target.value })} />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      value={it.descricao ?? ""}
                      placeholder="Descrição opcional"
                      onChange={(e) => patch(i, { descricao: e.target.value })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs">
                      <input
                        type="checkbox"
                        checked={it.ativo}
                        onChange={(e) => patch(i, { ativo: e.target.checked })}
                      />
                      {it.ativo ? "Ativo" : "Inativo"}
                    </label>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {usados > 0 ? (
                      <Badge variant="secondary">{usados}</Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        className="p-1 hover:bg-muted rounded"
                        onClick={() => move(i, -1)}
                        title="Subir"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        className="p-1 hover:bg-muted rounded"
                        onClick={() => move(i, 1)}
                        title="Descer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        className="p-1 hover:bg-danger/10 rounded"
                        onClick={() => remove(i)}
                        title={usados > 0 ? "Não pode excluir (em uso)" : "Excluir"}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-danger" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!draft.length && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-xs text-muted-foreground">
                  Lista vazia — clique em "Adicionar motivo".
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {dirty && (
        <Label className="text-xs text-warn flex items-center gap-1">
          <AlertCircle className="h-3.5 w-3.5" /> Alterações não salvas — clique em "Salvar
          alterações".
        </Label>
      )}

      <div className="rounded-md border border-border bg-muted/20 p-3 text-xs text-muted-foreground flex gap-2">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <div>
          Regra especial: um candidato só entra em "Não informou motivo" quando o status é
          <strong> Sem interesse</strong> ou <strong>Declinou</strong> e o motivo está vazio ou "—".
        </div>
      </div>
    </div>
  );
}

// ---------------------- Aba: Pendências ----------------------
function Pendencias() {
  const { status, motivos, setStatusList, setMotivosList } = useLists();
  const vagas = useVagasStore((s) => s.vagas);

  const statusNaBase = useMemo(() => {
    const m = new Map<string, { nome: string; total: number }>();
    for (const v of vagas)
      for (const c of v.candidatos) {
        const raw = (c.status ?? "").trim();
        if (!raw) continue;
        const k = raw.toLowerCase();
        const cur = m.get(k);
        if (cur) cur.total++;
        else m.set(k, { nome: raw, total: 1 });
      }
    return m;
  }, [vagas]);

  const motivosNaBase = useMemo(() => {
    const m = new Map<string, { nome: string; total: number }>();
    for (const v of vagas)
      for (const c of v.candidatos) {
        const raw = (c.motivo ?? "").trim();
        if (!raw || raw === "—") continue;
        const k = raw.toLowerCase();
        const cur = m.get(k);
        if (cur) cur.total++;
        else m.set(k, { nome: raw, total: 1 });
      }
    return m;
  }, [vagas]);

  const statusPend = useMemo(() => {
    const cad = new Set(status.map((s) => s.nome.toLowerCase()));
    const naoCad = Array.from(statusNaBase.values()).filter((x) => !cad.has(x.nome.toLowerCase()));
    const semCat = status
      .filter((s) => !s.categoria || s.categoria === "outro")
      .map((s) => ({
        nome: s.nome,
        total: statusNaBase.get(s.nome.toLowerCase())?.total ?? 0,
        ref: s,
      }));
    return { naoCad, semCat };
  }, [status, statusNaBase]);

  const motivosPend = useMemo(() => {
    const cad = new Set(motivos.map((s) => s.nome.toLowerCase()));
    return Array.from(motivosNaBase.values()).filter((x) => !cad.has(x.nome.toLowerCase()));
  }, [motivos, motivosNaBase]);

  const cadastrarStatus = async (nome: string, categoria: StatusClass) => {
    const items: ListItem[] = [
      ...status,
      { nome, ativo: true, ordem: status.length, categoria, cor: corDaCategoria(categoria) },
    ];
    await setStatusList(items);
  };

  const classificarExistente = async (nome: string, categoria: StatusClass) => {
    const items: ListItem[] = status.map((s) =>
      s.nome === nome ? { ...s, categoria, cor: s.cor ?? corDaCategoria(categoria) } : s,
    );
    await setStatusList(items);
  };

  const cadastrarMotivo = async (nome: string) => {
    const items: ListItem[] = [...motivos, { nome, ativo: true, ordem: motivos.length }];
    await setMotivosList(items);
  };

  const nada = !statusPend.naoCad.length && !statusPend.semCat.length && !motivosPend.length;

  return (
    <div className="space-y-4">
      <div className="card-elev p-5 space-y-4">
        <div>
          <h3 className="font-semibold">Pendências de Parametrização</h3>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-3xl">
            Itens encontrados na base de candidatos que ainda precisam ser classificados ou
            cadastrados em Parâmetros do Sistema.
          </p>
        </div>

        {nada && (
          <div className="rounded-md border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
            Nenhuma pendência. Todos os status e motivos usados na base estão cadastrados e
            classificados.
          </div>
        )}

        {!!statusPend.naoCad.length && (
          <PendSection title="Status usados na base mas não cadastrados">
            {statusPend.naoCad
              .sort((a, b) => b.total - a.total)
              .map((x) => (
                <PendRow key={x.nome} nome={x.nome} total={x.total}>
                  <ClassifySelect
                    onPick={(cat) => cadastrarStatus(x.nome, cat)}
                    label="Cadastrar como"
                  />
                </PendRow>
              ))}
          </PendSection>
        )}

        {!!statusPend.semCat.length && (
          <PendSection title="Status cadastrados sem categoria (pendente)">
            {statusPend.semCat.map((x) => (
              <PendRow key={x.nome} nome={x.nome} total={x.total}>
                <ClassifySelect
                  onPick={(cat) => classificarExistente(x.nome, cat)}
                  label="Classificar como"
                />
              </PendRow>
            ))}
          </PendSection>
        )}

        {!!motivosPend.length && (
          <PendSection title="Motivos de descarte usados mas não cadastrados">
            {motivosPend
              .sort((a, b) => b.total - a.total)
              .map((x) => (
                <PendRow key={x.nome} nome={x.nome} total={x.total}>
                  <Button size="sm" onClick={() => cadastrarMotivo(x.nome)}>
                    <Plus className="h-3.5 w-3.5 mr-1" /> Cadastrar motivo
                  </Button>
                </PendRow>
              ))}
          </PendSection>
        )}
      </div>
    </div>
  );
}

function PendSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
        {title}
      </div>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function PendRow({
  nome,
  total,
  children,
}: {
  nome: string;
  total: number;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-muted/20 px-3 py-2">
      <div className="flex items-center gap-3 min-w-0">
        <span className="font-medium text-sm truncate">{nome}</span>
        <Badge variant="secondary" className="text-[10px]">
          {total} candidato(s)
        </Badge>
        <CategoriaBadge c={classifyStatus(nome)} />
      </div>
      <div>{children}</div>
    </div>
  );
}

function ClassifySelect({ onPick, label }: { onPick: (c: StatusClass) => void; label: string }) {
  const [val, setVal] = useState<StatusClass | "">("");
  return (
    <div className="flex items-center gap-2">
      <select
        value={val}
        onChange={(e) => setVal(e.target.value as StatusClass)}
        className="h-9 rounded-md border border-input bg-background px-2 text-xs"
      >
        <option value="">{label}…</option>
        {CATEGORIAS.filter((c) => c.value !== "outro").map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
      <Button size="sm" disabled={!val} onClick={() => val && onPick(val)}>
        Aplicar
      </Button>
    </div>
  );
}

// ---------------------- Aba: Sugestões de Recrutadores ----------------------
type Sugestao = {
  id: string;
  tipo: "status" | "motivo";
  nome: string;
  justificativa?: string;
  ts: string;
  user: string;
  status: "pendente" | "aprovada" | "rejeitada";
};

function SugestoesRecrutadores() {
  const textos = useVagasStore((s) => s.textos);
  const setTexto = useVagasStore((s) => s.setTexto);
  const { status, setStatusList, motivos, setMotivosList } = useLists();
  const key = "config.sugestoes";
  const list: Sugestao[] = useMemo(() => {
    try {
      return textos[key] ? JSON.parse(textos[key]) : [];
    } catch {
      return [];
    }
  }, [textos]);

  const pendentes = list.filter((s) => s.status === "pendente");
  const historico = list.filter((s) => s.status !== "pendente");

  async function persist(next: Sugestao[]) {
    await setTexto(key, JSON.stringify(next));
  }

  async function aprovar(s: Sugestao, nomeFinal?: string) {
    const nome = (nomeFinal ?? s.nome).trim();
    if (!nome) return;
    if (s.tipo === "status") {
      await setStatusList([
        ...status,
        { nome, ativo: true, ordem: status.length, categoria: "outro", cor: "muted" },
      ]);
    } else {
      await setMotivosList([...motivos, { nome, ativo: true, ordem: motivos.length }]);
    }
    await persist(list.map((x) => (x.id === s.id ? { ...x, status: "aprovada", nome } : x)));
  }
  async function rejeitar(s: Sugestao) {
    await persist(list.map((x) => (x.id === s.id ? { ...x, status: "rejeitada" } : x)));
  }

  return (
    <div className="card-elev p-5 space-y-4">
      <div>
        <h3 className="font-semibold">Sugestões de Recrutadores</h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Recrutadores podem sugerir novos status/motivos. Aprove, edite antes de aprovar, ou
          rejeite.
        </p>
      </div>

      {!pendentes.length ? (
        <div className="rounded-md border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
          Nenhuma sugestão pendente.
        </div>
      ) : (
        <div className="space-y-2">
          {pendentes.map((s) => (
            <SugestaoRow key={s.id} s={s} onAprovar={aprovar} onRejeitar={rejeitar} />
          ))}
        </div>
      )}

      {historico.length > 0 && (
        <div className="pt-3 border-t space-y-1">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
            Histórico
          </div>
          {historico
            .slice(-30)
            .reverse()
            .map((s) => (
              <div
                key={s.id}
                className="text-xs flex items-center justify-between gap-2 border-b border-border/60 py-1"
              >
                <span>
                  <strong>{s.tipo === "status" ? "Status" : "Motivo"}:</strong> {s.nome}
                  <span className="text-muted-foreground">
                    {" "}
                    · por {s.user} em {new Date(s.ts).toLocaleDateString("pt-BR")}
                  </span>
                </span>
                <span
                  className={`text-[10px] rounded-full px-2 py-0.5 ${s.status === "aprovada" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}
                >
                  {s.status}
                </span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

function SugestaoRow({
  s,
  onAprovar,
  onRejeitar,
}: {
  s: Sugestao;
  onAprovar: (s: Sugestao, nomeFinal?: string) => void;
  onRejeitar: (s: Sugestao) => void;
}) {
  const [edit, setEdit] = useState(s.nome);
  return (
    <div className="rounded-md border border-border bg-muted/20 p-3 flex flex-wrap items-center gap-3">
      <div className="flex-1 min-w-[220px]">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
          {s.tipo === "status" ? "Novo status" : "Novo motivo"} · {s.user} ·{" "}
          {new Date(s.ts).toLocaleDateString("pt-BR")}
        </div>
        <Input value={edit} onChange={(e) => setEdit(e.target.value)} className="mt-1" />
        {s.justificativa && (
          <div className="text-xs text-muted-foreground mt-1 italic">"{s.justificativa}"</div>
        )}
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => onAprovar(s, edit)}>
          Aprovar
        </Button>
        <Button size="sm" variant="ghost" className="text-danger" onClick={() => onRejeitar(s)}>
          Rejeitar
        </Button>
      </div>
    </div>
  );
}
