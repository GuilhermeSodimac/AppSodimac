import { useRef, useState } from "react";
import { useVagasStore, type Vaga } from "@/lib/vagas-store";
import { useAuth } from "@/lib/auth-store";
import { useFilters } from "@/lib/filter-store";
import { useProfiles } from "@/lib/profiles-store";
import { downloadTemplate, exportVagasToXlsx, parseXlsxFile } from "@/lib/xlsx-utils";
import { exportPptx } from "@/lib/pptx-export";
import { Button } from "@/components/ui/button";
import {
  Upload,
  FileSpreadsheet,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

export function ImportacaoPage({ vagasFiltradas }: { vagasFiltradas: Vaga[] }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const upsert = useVagasStore((s) => s.upsertVagaFromImport);
  const textos = useVagasStore((s) => s.textos);
  const reset = useVagasStore((s) => s.resetAll);
  const { isWriter, isAdmin, isRecruiter, userId, email } = useAuth();
  const modo = useFilters((s) => s.modoEdicao);
  const responsavel = useFilters((s) => s.responsavelRH);
  const profiles = useProfiles((s) => s.profiles);
  const meProfile = profiles.find((p) => p.user_id === userId);

  const [preview, setPreview] = useState<{
    vagas: { id: string; nome: string; candidatos: unknown[] }[];
    totalLinhas: number;
  } | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const r = await parseXlsxFile(f);
      if (!r.vagas.length) {
        setMsg({ type: "err", text: "Nenhuma vaga encontrada na planilha." });
        return;
      }
      setPreview(r);
    } catch (err) {
      setMsg({ type: "err", text: `Erro ao ler planilha: ${(err as Error).message}` });
    } finally {
      e.target.value = "";
    }
  }

  async function confirmImport() {
    if (!preview) return;
    const myName = meProfile?.nome || meProfile?.email || email || "";
    for (const v of preview.vagas) {
      const meta = (v as unknown as { meta?: Record<string, unknown> }).meta ?? {};
      const cfgFromMeta: Record<string, unknown> = {
        salario: meta.salario,
        salarioMin: meta.salarioMin,
        salarioMax: meta.salarioMax,
        beneficios: meta.beneficios,
        gestor: meta.gestor,
        dataAbertura: meta.dataAbertura ?? null,
        dataPrevistaFechamento: meta.dataPrevistaFechamento ?? null,
        solicitante: meta.solicitante,
        criticidade: meta.criticidade,
        risco: meta.risco,
      };
      // remove undefined
      for (const k of Object.keys(cfgFromMeta))
        if (cfgFromMeta[k] == null || cfgFromMeta[k] === "") delete cfgFromMeta[k];
      const payload = { ...(v as unknown as Record<string, unknown>) } as Parameters<
        typeof upsert
      >[1];
      const curCfg = ((payload as unknown as { cfg?: Record<string, unknown> }).cfg ??
        {}) as Record<string, unknown>;
      (payload as unknown as { cfg?: Record<string, unknown> }).cfg = { ...curCfg, ...cfgFromMeta };
      if (isRecruiter && userId) {
        (payload as unknown as { responsavelUserId?: string | null }).responsavelUserId = userId;
        (payload as unknown as { cfg: Record<string, unknown> }).cfg = {
          ...(payload as unknown as { cfg: Record<string, unknown> }).cfg,
          responsavel: myName,
        };
        payload.candidatos = (payload.candidatos ?? []).map((c) => ({
          ...c,
          responsavel_rh: myName,
        }));
      }
      await upsert(v.id, payload);
    }
    setMsg({
      type: "ok",
      text: `Planilha importada com sucesso — ${preview.vagas.length} vaga(s).`,
    });
    setPreview(null);
    setTimeout(() => setMsg(null), 4000);
  }

  const exportContext =
    responsavel === "__todos__"
      ? "todas as vagas"
      : `${vagasFiltradas.length} vaga(s) do filtro atual`;

  return (
    <div className="space-y-6">
      <header className="card-elev navy-grad p-6">
        <div className="text-xs uppercase tracking-[0.2em] opacity-70">Dados</div>
        <h1 className="text-3xl font-semibold mt-1">Importação & Exportação</h1>
        <p className="opacity-80 text-sm mt-1">
          Carregue planilhas de mapeamento e exporte relatórios prontos para liderança.
        </p>
      </header>

      <input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={onFile} className="hidden" />

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card-elev p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Importar planilha</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            Carregue um arquivo .xlsx no modelo padrão. Vagas com mesmo identificador serão
            atualizadas; novas serão criadas.
          </p>
          <div className="flex gap-2">
            <Button onClick={() => fileRef.current?.click()} disabled={!isWriter || !modo}>
              <Upload className="h-4 w-4 mr-2" /> Carregar .xlsx
            </Button>
            <Button variant="outline" onClick={() => downloadTemplate()}>
              <FileSpreadsheet className="h-4 w-4 mr-2" /> Baixar modelo
            </Button>
          </div>
          {!isWriter && (
            <p className="text-xs text-muted-foreground">
              Apenas usuários com permissão de escrita podem importar.
            </p>
          )}
          {isWriter && !modo && (
            <p className="text-xs text-muted-foreground">
              Ative o <strong>Modo Edição</strong> no topo para importar.
            </p>
          )}
          {isRecruiter && (
            <p className="text-xs text-info bg-info/10 rounded-md px-3 py-2">
              Você pode importar vagas e candidatos. Os dados importados serão vinculados
              automaticamente ao seu usuário como Responsável RH.
            </p>
          )}
        </div>

        <div className="card-elev p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Download className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Exportar relatórios</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            As exportações respeitam os filtros aplicados (será exportado:{" "}
            <strong>{exportContext}</strong>).
          </p>
          <div className="flex gap-2 flex-wrap">
            <Button onClick={() => exportPptx(vagasFiltradas, textos)}>Exportar PowerPoint</Button>
            <Button variant="outline" onClick={() => exportVagasToXlsx(vagasFiltradas)}>
              Exportar Excel
            </Button>
          </div>
        </div>
      </div>

      {isAdmin && (
        <div className="card-elev p-6 space-y-3 border-l-4 border-l-danger">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-danger" />
            <h3 className="font-semibold">Zona perigosa</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            Restaurar apaga TODAS as vagas e textos do servidor e recria os dados iniciais (seed).
          </p>
          <Button
            variant="ghost"
            className="text-danger"
            onClick={() => {
              if (confirm("Restaurar dados iniciais? Apaga TUDO do servidor.")) reset();
            }}
          >
            Restaurar dados iniciais
          </Button>
        </div>
      )}

      {msg && (
        <div
          className={`card-elev p-4 text-sm flex items-center gap-2 ${msg.type === "ok" ? "border-l-4 border-l-success" : "border-l-4 border-l-danger"}`}
        >
          {msg.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 text-success" />
          ) : (
            <AlertCircle className="h-4 w-4 text-danger" />
          )}
          {msg.text}
        </div>
      )}

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Prévia da importação</DialogTitle>
          </DialogHeader>
          {preview && (
            <div className="space-y-3 text-sm">
              <p className="text-muted-foreground">
                Encontradas <strong>{preview.vagas.length} vaga(s)</strong> em{" "}
                <strong>{preview.totalLinhas}</strong> linha(s).
              </p>
              <div className="max-h-72 overflow-y-auto border rounded-md">
                <table className="w-full text-xs">
                  <thead className="bg-muted text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left">Vaga</th>
                      <th className="px-3 py-2 text-right">Candidatos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.vagas.map((v) => (
                      <tr key={v.id} className="border-t">
                        <td className="px-3 py-2">{v.nome}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{v.candidatos.length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted-foreground">
                Confirmar substitui/atualiza as vagas com mesmo identificador.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPreview(null)}>
              Cancelar
            </Button>
            <Button onClick={confirmImport}>Confirmar importação</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
