import * as XLSX from "xlsx";
import type { Candidato } from "./vagas-data";
import { newCandidatoId } from "./vagas-data";
import type { Vaga } from "./vagas-store";
import { slugify } from "./vagas-store";
// (candidato-schema is used elsewhere; nothing needed here)

/** sinônimos → chave interna do Candidato */
const SYNONYMS: Record<string, keyof Candidato | "__vaga" | "__area" | "__senioridade_vaga"> = {
  "vaga": "__vaga", "posicao": "__vaga", "posição": "__vaga", "cargo da vaga": "__vaga",
  "area": "__area", "área": "__area", "departamento": "__area",
  "senioridade da vaga": "__senioridade_vaga",
  "nome": "nome", "candidato": "nome", "nome do candidato": "nome", "nome candidato": "nome",
  "cargo": "cargo_atual", "cargo atual": "cargo_atual",
  "empresa": "empresa_atual", "empresa atual": "empresa_atual", "companhia": "empresa_atual",
  "linkedin": "linkedin", "url linkedin": "linkedin",
  "telefone": "telefone", "celular": "telefone", "whatsapp": "telefone", "fone": "telefone",
  "email": "email", "e-mail": "email",
  "cidade": "cidade_uf", "cidade/uf": "cidade_uf", "cidade uf": "cidade_uf", "localidade": "cidade_uf",
  "pretensao": "pretensao", "pretensão": "pretensao", "pretensao salarial": "pretensao",
  "pretensão salarial": "pretensao", "salario": "pretensao", "salário": "pretensao",
  "status": "status", "status candidato": "status", "status do candidato": "status",
  "etapa": "etapa", "etapa do processo": "etapa", "fase": "etapa",
  "interesse": "interesse",
  "senioridade candidato": "senioridade", "senioridade": "senioridade",
  "fit tecnico": "fit_tecnico", "fit técnico": "fit_tecnico",
  "fit cultural": "fit_cultural",
  "responsavel rh": "responsavel_rh", "responsável rh": "responsavel_rh", "responsavel": "responsavel_rh",
  "responsável": "responsavel_rh", "recrutador": "responsavel_rh",
  "fonte": "fonte", "fonte de mapeamento": "fonte", "origem": "fonte",
  "observacoes": "observacoes", "observações": "observacoes", "observacao": "observacoes",
  "obs": "observacoes", "notas": "observacoes", "comentarios": "observacoes",
  "proxima acao": "proxima_acao", "próxima ação": "proxima_acao", "proximos passos": "proxima_acao",
  "data abordagem": "data_abordagem", "data da abordagem": "data_abordagem",
  "data ultimo retorno": "data_ultimo_retorno", "data do último retorno": "data_ultimo_retorno",
  "data proxima acao": "data_proxima_acao", "data próxima ação": "data_proxima_acao",
  "motivo": "motivo", "motivo de descarte": "motivo", "motivo descarte": "motivo",
};

const CORE_KEYS = new Set(CORE_COLUMNS.map((c) => c.key as string));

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

function rowToCandidato(row: RawRow): { cand: Candidato; vaga?: string; area?: string; senioridadeVaga?: string } {
  const cand: Candidato = { id: newCandidatoId(), status: "Mapeado", statusOriginal: "Mapeado" };
  const extras: Record<string, string> = {};
  let vaga: string | undefined;
  let area: string | undefined;
  let senioridadeVaga: string | undefined;

  for (const [header, value] of Object.entries(row)) {
    if (value === "" || value == null) continue;
    const key = SYNONYMS[normHeader(header)];
    if (!key) {
      extras[header] = String(value);
      continue;
    }
    if (key === "__vaga") vaga = String(value).trim();
    else if (key === "__area") area = String(value).trim();
    else if (key === "__senioridade_vaga") senioridadeVaga = String(value).trim();
    else if (key === "pretensao") cand.pretensao = parseNumber(value);
    else if (key === "status") {
      const raw = String(value).trim();
      cand.statusOriginal = raw;
      cand.status = normalizarStatus(raw);
    } else {
      (cand as unknown as Record<string, string>)[key as string] = String(value).trim();
    }
  }
  if (Object.keys(extras).length) cand.extras = extras;
  return { cand, vaga, area, senioridadeVaga };
}

export type ParsedVaga = { id: string; nome: string; area: string; senioridade: string; candidatos: Candidato[] };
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
        area: parsed.area || "—",
        senioridade: parsed.senioridadeVaga || "—",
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

const TEMPLATE_HEADERS = [
  "Vaga", "Área", "Senioridade",
  "Nome", "Cargo atual", "Empresa atual", "Cidade/UF",
  "Status", "Etapa", "Interesse", "Pretensão",
  "Motivo", "Responsável RH", "Próxima ação",
  "Data abordagem", "Data último retorno",
  "E-mail", "Telefone", "LinkedIn", "Fonte",
  "Senioridade candidato", "Fit técnico", "Fit cultural", "Observações",
];

export function downloadTemplate() {
  const data = [
    TEMPLATE_HEADERS,
    ["GG Financeiro", "Financeiro", "Gerência Geral", "João Exemplo", "Diretor Financeiro", "Empresa X", "São Paulo/SP",
      "Entrevista RH", "Entrevista RH", "Sim", 22000, "", "Ana", "Agendar entrevista com gestor",
      "2026-06-20", "2026-06-25", "joao@example.com", "(11) 99999-9999", "linkedin.com/in/joao", "LinkedIn",
      "Sênior", "Alto", "Alto", "Disponibilidade em 30 dias"],
    ["Analista R&S Sr", "RH", "Sênior", "Maria Exemplo", "Analista R&S", "Empresa Y", "Curitiba/PR",
      "Sem retorno", "Abordagem", "Sem retorno", "", "", "Bruno", "",
      "2026-06-18", "", "", "", "linkedin.com/in/maria", "Referência", "Pleno", "", "", ""],
  ];
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws["!cols"] = TEMPLATE_HEADERS.map(() => ({ wch: 22 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Mapeamento");
  XLSX.writeFile(wb, "modelo-mapeamento-vagas.xlsx");
}

function candidatoToRow(v: Vaga, c: Candidato, extraCols: string[]): (string | number)[] {
  const base = [
    v.nome, v.area, v.senioridade,
    c.nome ?? "", c.cargo_atual ?? "", c.empresa_atual ?? "", c.cidade_uf ?? "",
    c.statusOriginal || c.status || "", c.etapa ?? "", c.interesse ?? "", c.pretensao ?? "",
    c.motivo ?? "", c.responsavel_rh ?? "", c.proxima_acao ?? "",
    c.data_abordagem ?? "", c.data_ultimo_retorno ?? "",
    c.email ?? "", c.telefone ?? "", c.linkedin ?? "", c.fonte ?? "",
    c.senioridade ?? "", c.fit_tecnico ?? "", c.fit_cultural ?? "", c.observacoes ?? "",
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

// referenced by store; empty set = every column shown
export { CORE_KEYS };
