import * as XLSX from "xlsx";
import type { Candidato } from "./vagas-data";
import { newCandidatoId } from "./vagas-data";
import type { Vaga } from "./vagas-store";
import { slugify } from "./vagas-store";

/** sinônimos → chave interna do Candidato */
const SYNONYMS: Record<string, keyof Candidato | "__vaga" | "__area" | "__senioridade_vaga" | "__criticidade" | "__risco" | "__solicitante" | "__proximo_passo" | "__data_atualizacao"> = {
  "vaga": "__vaga", "posicao": "__vaga", "posição": "__vaga", "cargo da vaga": "__vaga",
  "area": "__area", "área": "__area", "departamento": "__area",
  "senioridade da vaga": "__senioridade_vaga",
  "criticidade": "__criticidade",
  "risco": "__risco",
  "solicitante": "__solicitante", "solicitante/comprador": "__solicitante", "comprador": "__solicitante",
  "próximo passo": "__proximo_passo", "proximo passo": "__proximo_passo",
  "data de atualização": "__data_atualizacao", "data de atualizacao": "__data_atualizacao", "data atualização": "__data_atualizacao",
  "nome": "nome", "candidato": "nome", "nome do candidato": "nome", "nome candidato": "nome",
  "cargo": "cargo_atual", "cargo atual": "cargo_atual",
  "empresa": "empresa_atual", "empresa atual": "empresa_atual", "companhia": "empresa_atual",
  // LinkedIn / Currículo
  "linkedin": "linkedin", "url linkedin": "linkedin", "link linkedin": "linkedin",
  "perfil linkedin": "linkedin", "curriculo": "linkedin", "currículo": "linkedin",
  "link do curriculo": "linkedin", "link do currículo": "linkedin",
  "link curriculo": "linkedin", "link currículo": "linkedin",
  "link do curriculo/linkedin": "linkedin", "link do currículo/linkedin": "linkedin",
  "link do perfil": "linkedin", "url": "linkedin",
  // WhatsApp / telefone
  "whatsapp": "telefone", "wpp": "telefone", "zap": "telefone",
  "telefone": "telefone", "celular": "telefone", "fone": "telefone",
  "contato": "telefone", "numero": "telefone", "número": "telefone",
  "numero de contato": "telefone", "número de contato": "telefone",
  "email": "email", "e-mail": "email",
  "cidade": "cidade_uf", "cidade/uf": "cidade_uf", "cidade uf": "cidade_uf", "localidade": "cidade_uf",
  // Pretensão
  "pretensao": "pretensao", "pretensão": "pretensao", "pretensao salarial": "pretensao",
  "pretensão salarial": "pretensao", "salario": "pretensao", "salário": "pretensao",
  "salario desejado": "pretensao", "salário desejado": "pretensao",
  "remuneracao desejada": "pretensao", "remuneração desejada": "pretensao",
  "expectativa salarial": "pretensao",
  "status": "status", "status candidato": "status", "status do candidato": "status",
  "etapa": "etapa", "etapa do processo": "etapa", "fase": "etapa",
  "interesse": "interesse",
  "senioridade candidato": "senioridade", "senioridade": "senioridade",
  "fit tecnico": "fit_tecnico", "fit técnico": "fit_tecnico",
  "fit cultural": "fit_cultural",
  "responsavel rh": "responsavel_rh", "responsável rh": "responsavel_rh", "responsavel": "responsavel_rh",
  "responsável": "responsavel_rh", "recrutador": "responsavel_rh",
  "fonte": "fonte", "fonte de mapeamento": "fonte", "origem": "fonte",
  // Observações
  "observacoes": "observacoes", "observações": "observacoes", "observacao": "observacoes",
  "observação": "observacoes", "obs": "observacoes", "notas": "observacoes",
  "comentarios": "observacoes", "comentários": "observacoes", "anotacoes": "observacoes",
  "anotações": "observacoes", "consideracoes": "observacoes", "considerações": "observacoes",
  "proxima acao": "proxima_acao", "próxima ação": "proxima_acao", "proximos passos": "proxima_acao",
  "data abordagem": "data_abordagem", "data da abordagem": "data_abordagem",
  "data ultimo retorno": "data_ultimo_retorno", "data do último retorno": "data_ultimo_retorno",
  "data proxima acao": "data_proxima_acao", "data próxima ação": "data_proxima_acao",
  // Motivo de descarte — sinônimos expandidos
  "motivo": "motivo",
  "motivo do descarte": "motivo", "motivo descarte": "motivo", "motivo de descarte": "motivo",
  "justificativa de descarte": "motivo", "justificativa do descarte": "motivo",
  "razao do descarte": "motivo", "razão do descarte": "motivo",
  "observacao de descarte": "motivo", "observação de descarte": "motivo",
  "motivo reprovacao": "motivo", "motivo reprovação": "motivo",
  "motivo da reprovacao": "motivo", "motivo da reprovação": "motivo",
};

function normHeader(h: string) {
  return h.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function normalizarStatus(raw: string): string {
  const s = raw.trim().toLowerCase();
  const map: Record<string, string> = {
    "sem retorno": "Sem retorno",
    "sem interesse": "Sem interesse",
    "fora do perfil": "Fora do perfil",
    "reprovado pelo rh": "Reprovado pelo RH",
    "reprovado pelo gestor": "Reprovado pelo Gestor",
    "entrevista rh": "Entrevista RH",
    "entrevista gestor": "Entrevista Gestor",
    "agendar com rh": "Agendar com RH",
    "pendente feedback do gestor": "Pendente feedback Gestor",
    "pendente feedback gestor": "Pendente feedback Gestor",
    "declinou": "Declinou",
    "não recomendado": "Não recomendado",
    "nao recomendado": "Não recomendado",
    "verificar pretensão": "Verificar pretensão",
    "verificar pretensao": "Verificar pretensão",
    "mapeado": "Mapeado",
    "abordado": "Abordado",
    "interessado": "Interessado",
    "contratado": "Contratado",
    "aprovado": "Aprovado",
    "shortlist": "Shortlist",
    "finalista": "Finalista",
    "proposta": "Proposta",
    "descartado": "Descartado",
  };
  return map[s] ?? raw.trim();
}

function parseNumber(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v > 0 ? v : undefined;
  const s = String(v ?? "").replace(/[^\d,.-]/g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

type RawRow = Record<string, unknown>;
type VagaMeta = { area?: string; senioridade?: string; criticidade?: string; risco?: string; solicitante?: string; proximoPasso?: string; dataAtualizacao?: string };

function rowToCandidato(row: RawRow): { cand: Candidato; vaga?: string; meta: VagaMeta } {
  const cand: Candidato = { id: newCandidatoId(), status: "Mapeado", statusOriginal: "Mapeado" };
  const extras: Record<string, string> = {};
  const meta: VagaMeta = {};
  let vaga: string | undefined;

  for (const [header, value] of Object.entries(row)) {
    if (value === "" || value == null) continue;
    const key = SYNONYMS[normHeader(header)];
    if (!key) { extras[header] = String(value); continue; }
    const sval = String(value).trim();
    switch (key) {
      case "__vaga": vaga = sval; break;
      case "__area": meta.area = sval; break;
      case "__senioridade_vaga": meta.senioridade = sval; break;
      case "__criticidade": meta.criticidade = sval; break;
      case "__risco": meta.risco = sval; break;
      case "__solicitante": meta.solicitante = sval; break;
      case "__proximo_passo": meta.proximoPasso = sval; break;
      case "__data_atualizacao": meta.dataAtualizacao = sval; break;
      case "pretensao": cand.pretensao = parseNumber(value); break;
      case "status": {
        cand.statusOriginal = sval;
        cand.status = normalizarStatus(sval);
        break;
      }
      default:
        (cand as unknown as Record<string, string>)[key as string] = sval;
    }
  }
  if (Object.keys(extras).length) cand.extras = extras;
  return { cand, vaga, meta };
}

export type ParsedVaga = { id: string; nome: string; area: string; senioridade: string; meta: VagaMeta; candidatos: Candidato[] };
export type ImportResult = { vagas: ParsedVaga[]; totalLinhas: number; extraColumns: string[] };

export async function parseXlsxFile(file: File): Promise<ImportResult> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<RawRow>(ws, { defval: "" });

  const grupos = new Map<string, ParsedVaga>();
  const extraCols = new Set<string>();

  for (const r of rows) {
    const parsed = rowToCandidato(r);
    const nomeVaga = parsed.vaga;
    if (!nomeVaga) continue;
    const id = slugify(nomeVaga);
    if (!grupos.has(id)) {
      grupos.set(id, {
        id,
        nome: nomeVaga,
        area: parsed.meta.area || "—",
        senioridade: parsed.meta.senioridade || "—",
        meta: parsed.meta,
        candidatos: [],
      });
    }
    if (parsed.cand.extras) for (const k of Object.keys(parsed.cand.extras)) extraCols.add(k);
    grupos.get(id)!.candidatos.push(parsed.cand);
  }

  return {
    totalLinhas: rows.length,
    vagas: Array.from(grupos.values()),
    extraColumns: Array.from(extraCols),
  };
}

/** Importa uma planilha específica para uma única vaga (ignora coluna Vaga). */
export async function parseXlsxForVaga(file: File): Promise<{ candidatos: Candidato[]; totalLinhas: number; extraColumns: string[] }> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<RawRow>(ws, { defval: "" });
  const candidatos: Candidato[] = [];
  const extraCols = new Set<string>();
  for (const r of rows) {
    const { cand } = rowToCandidato(r);
    if (!cand.nome && !cand.email && !cand.telefone && !cand.linkedin) continue;
    if (cand.extras) for (const k of Object.keys(cand.extras)) extraCols.add(k);
    candidatos.push(cand);
  }
  return { candidatos, totalLinhas: rows.length, extraColumns: Array.from(extraCols) };
}

/** Nova ordem de colunas do template: Nome / WhatsApp / Link do Currículo/LinkedIn primeiro,
 * Motivo do Descarte logo após Status. */
const TEMPLATE_HEADERS = [
  "Nome", "WhatsApp", "Link do Currículo/LinkedIn",
  "Vaga", "Status", "Motivo do Descarte", "Pretensão", "Observações",
  "Responsável RH", "Área", "Solicitante/Comprador",
  "Criticidade", "Risco",
  "Cenário Atual", "Pontos Críticos / Atenção",
  "Próximo Passo", "Data de Atualização",
];

export function downloadTemplate() {
  const data = [
    TEMPLATE_HEADERS,
    [
      "João Exemplo", "(11) 99999-9999", "https://linkedin.com/in/joao",
      "GG Financeiro", "Entrevista RH", "", 22000, "Disponibilidade em 30 dias",
      "Ana", "Financeiro", "Diretoria Financeira",
      "Crítica", "Alto",
      "Processo em fase final de entrevistas com finalistas.", "Pretensão média acima do budget; risco de perder para concorrente.",
      "Agendar entrevista com gestor", "2026-06-25",
    ],
    [
      "Maria Exemplo", "(41) 98888-8888", "https://linkedin.com/in/maria",
      "Analista R&S Sr", "Sem interesse", "Pretensão salarial acima da faixa", "", "Sem retorno após 3 tentativas",
      "Bruno", "RH", "Gerência de RH",
      "Alta", "Moderado",
      "Mapeamento em curso, hunting ativo.", "Alta taxa de recusa por localidade.",
      "Reforçar hunting", "2026-06-20",
    ],
  ];
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws["!cols"] = TEMPLATE_HEADERS.map(() => ({ wch: 22 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Mapeamento");
  XLSX.writeFile(wb, "modelo-mapeamento-vagas.xlsx");
}

function candidatoToRow(v: Vaga, c: Candidato, extraCols: string[]): (string | number)[] {
  const base = [
    c.nome ?? "",
    c.telefone ?? "",
    c.linkedin ?? "",
    v.nome,
    c.statusOriginal || c.status || "",
    c.motivo ?? "",
    c.pretensao ?? "",
    c.observacoes ?? "",
    c.responsavel_rh ?? v.cfg?.responsavel ?? "",
    v.area,
    v.cfg?.solicitante ?? "",
    v.cfg?.criticidade ?? "",
    v.cfg?.risco ?? "",
    v.cfg?.cenario ?? "",
    v.cfg?.pontosAtencao ?? "",
    v.cfg?.proximoPasso ?? "",
    c.data_ultimo_retorno ?? c.data_abordagem ?? "",
  ];
  for (const k of extraCols) base.push((c.extras?.[k] ?? "") as string);
  return base;
}

export function exportVagasToXlsx(vagas: Vaga[]) {
  const extraCols = Array.from(new Set(vagas.flatMap((v) => v.candidatos.flatMap((c) => Object.keys(c.extras ?? {})))));
  const headers = [...TEMPLATE_HEADERS, ...extraCols];
  const rows: (string | number)[][] = [headers];
  for (const v of vagas) for (const c of v.candidatos) rows.push(candidatoToRow(v, c, extraCols));
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Mapeamento");
  XLSX.writeFile(wb, "mapeamento-vagas-export.xlsx");
}

export function exportVagaBase(vaga: Vaga, candidatos: Candidato[]) {
  const extraCols = Array.from(new Set(candidatos.flatMap((c) => Object.keys(c.extras ?? {}))));
  const headers = [...TEMPLATE_HEADERS, ...extraCols];
  const rows: (string | number)[][] = [headers];
  for (const c of candidatos) rows.push(candidatoToRow(vaga, c, extraCols));
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Candidatos");
  const safe = vaga.nome.replace(/[^\w\-]+/g, "_").slice(0, 40);
  XLSX.writeFile(wb, `mapeamento-${safe}.xlsx`);
}
