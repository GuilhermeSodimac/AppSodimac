import * as XLSX from "xlsx";
import type { Candidato } from "./vagas-data";
import { newCandidatoId } from "./vagas-data";
import type { Vaga } from "./vagas-store";
import { slugify } from "./vagas-store";
import { useLists } from "./lists-store";

type MetaKey =
  | "__vaga"
  | "__area"
  | "__senioridade_vaga"
  | "__criticidade"
  | "__risco"
  | "__solicitante"
  | "__data_atualizacao"
  | "__salario"
  | "__salario_min"
  | "__salario_max"
  | "__beneficios"
  | "__gestor"
  | "__data_abertura"
  | "__data_prev_fechamento";

const SYNONYMS: Record<string, keyof Candidato | MetaKey> = {
  // Vaga / meta
  vaga: "__vaga",
  posicao: "__vaga",
  posição: "__vaga",
  "cargo da vaga": "__vaga",
  area: "__area",
  área: "__area",
  departamento: "__area",
  "senioridade da vaga": "__senioridade_vaga",
  criticidade: "__criticidade",
  risco: "__risco",
  solicitante: "__solicitante",
  "solicitante/comprador": "__solicitante",
  comprador: "__solicitante",
  "data de atualização": "__data_atualizacao",
  "data de atualizacao": "__data_atualizacao",
  // Informações da vaga
  salario: "__salario",
  salário: "__salario",
  "salario da vaga": "__salario",
  "salário da vaga": "__salario",
  "remuneracao da vaga": "__salario",
  "remuneração da vaga": "__salario",
  budget: "__salario",
  "faixa salarial minima": "__salario_min",
  "faixa salarial mínima": "__salario_min",
  "salario minimo": "__salario_min",
  "salário mínimo": "__salario_min",
  "faixa salarial maxima": "__salario_max",
  "faixa salarial máxima": "__salario_max",
  "salario maximo": "__salario_max",
  "salário máximo": "__salario_max",
  beneficios: "__beneficios",
  benefícios: "__beneficios",
  "pacote de beneficios": "__beneficios",
  "beneficios da vaga": "__beneficios",
  gestor: "__gestor",
  "gestor imediato": "__gestor",
  lider: "__gestor",
  líder: "__gestor",
  "hiring manager": "__gestor",
  "data de abertura": "__data_abertura",
  "data abertura": "__data_abertura",
  abertura: "__data_abertura",
  "data de abertura da vaga": "__data_abertura",
  prazo: "__data_prev_fechamento",
  "prazo de fechamento": "__data_prev_fechamento",
  "data prevista": "__data_prev_fechamento",
  "data prevista de fechamento": "__data_prev_fechamento",
  sla: "__data_prev_fechamento",
  "sla / prazo de fechamento": "__data_prev_fechamento",
  // Candidato
  nome: "nome",
  candidato: "nome",
  "nome do candidato": "nome",
  "nome candidato": "nome",
  cargo: "cargo_atual",
  "cargo atual": "cargo_atual",
  empresa: "empresa_atual",
  "empresa atual": "empresa_atual",
  companhia: "empresa_atual",
  linkedin: "linkedin",
  "url linkedin": "linkedin",
  "link linkedin": "linkedin",
  "perfil linkedin": "linkedin",
  curriculo: "linkedin",
  currículo: "linkedin",
  "link do curriculo": "linkedin",
  "link do currículo": "linkedin",
  "link curriculo": "linkedin",
  "link currículo": "linkedin",
  "link do curriculo/linkedin": "linkedin",
  "link do currículo/linkedin": "linkedin",
  "link do perfil": "linkedin",
  url: "linkedin",
  whatsapp: "telefone",
  wpp: "telefone",
  zap: "telefone",
  telefone: "telefone",
  celular: "telefone",
  fone: "telefone",
  contato: "telefone",
  numero: "telefone",
  número: "telefone",
  "numero de contato": "telefone",
  "número de contato": "telefone",
  email: "email",
  "e-mail": "email",
  cidade: "cidade_uf",
  "cidade/uf": "cidade_uf",
  "cidade uf": "cidade_uf",
  localidade: "cidade_uf",
  pretensao: "pretensao",
  pretensão: "pretensao",
  "pretensao salarial": "pretensao",
  "pretensão salarial": "pretensao",
  "salario desejado": "pretensao",
  "salário desejado": "pretensao",
  "remuneracao desejada": "pretensao",
  "remuneração desejada": "pretensao",
  "expectativa salarial": "pretensao",
  status: "status",
  "status candidato": "status",
  "status do candidato": "status",
  "responsavel rh": "responsavel_rh",
  "responsável rh": "responsavel_rh",
  responsavel: "responsavel_rh",
  responsável: "responsavel_rh",
  recrutador: "responsavel_rh",
  fonte: "fonte",
  "fonte de mapeamento": "fonte",
  origem: "fonte",
  observacoes: "observacoes",
  observações: "observacoes",
  observacao: "observacoes",
  observação: "observacoes",
  obs: "observacoes",
  notas: "observacoes",
  comentarios: "observacoes",
  comentários: "observacoes",
  "data abordagem": "data_abordagem",
  "data da abordagem": "data_abordagem",
  "data entrevista rh": "data_entrevista_rh",
  "data da entrevista com rh": "data_entrevista_rh",
  "entrevista rh": "data_entrevista_rh",
  "data rh": "data_entrevista_rh",
  "data entrevista gestao": "data_entrevista_gestao",
  "data entrevista gestor": "data_entrevista_gestao",
  "entrevista gestor": "data_entrevista_gestao",
  "entrevista gestão": "data_entrevista_gestao",
  "data da entrevista com gestao": "data_entrevista_gestao",
  "data da entrevista com gestão": "data_entrevista_gestao",
  "data da entrevista com gestor": "data_entrevista_gestao",
  // Motivo
  motivo: "motivo",
  "motivo do descarte": "motivo",
  "motivo descarte": "motivo",
  "motivo de descarte": "motivo",
  "justificativa de descarte": "motivo",
  "justificativa do descarte": "motivo",
  "razao do descarte": "motivo",
  "razão do descarte": "motivo",
  "observacao de descarte": "motivo",
  "observação de descarte": "motivo",
  "motivo reprovacao": "motivo",
  "motivo reprovação": "motivo",
  "motivo da reprovacao": "motivo",
  "motivo da reprovação": "motivo",
};

function normHeader(h: string) {
  return h
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function normalizarStatus(raw: string): string {
  const s = raw.trim().toLowerCase();
  const map: Record<string, string> = {
    "em oferta": "Proposta",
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
    declinou: "Declinou",
    "não recomendado": "Não recomendado",
    "nao recomendado": "Não recomendado",
    "verificar pretensão": "Verificar pretensão",
    "verificar pretensao": "Verificar pretensão",
    mapeado: "Mapeado",
    abordado: "Abordado",
    interessado: "Interessado",
    contratado: "Contratado",
    aprovado: "Aprovado",
    shortlist: "Shortlist",
    finalista: "Finalista",
    proposta: "Proposta",
    descartado: "Descartado",
  };
  return map[s] ?? raw.trim();
}

function parseNumber(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v > 0 ? v : undefined;
  const s = String(v ?? "")
    .replace(/[^\d,.-]/g, "")
    .replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function parseDate(v: unknown): string | undefined {
  if (v == null || v === "") return undefined;
  if (typeof v === "number") {
    // Excel serial date
    const d = new Date(Math.round((v - 25569) * 86400 * 1000));
    if (Number.isFinite(d.getTime())) return d.toISOString().slice(0, 10);
  }
  const s = String(v).trim();
  if (!s) return undefined;
  const d = new Date(s);
  if (Number.isFinite(d.getTime())) return d.toISOString().slice(0, 10);
  return undefined;
}

type RawRow = Record<string, unknown>;
type VagaMeta = {
  area?: string;
  senioridade?: string;
  criticidade?: string;
  risco?: string;
  solicitante?: string;
  dataAtualizacao?: string;
  salario?: number;
  salarioMin?: number;
  salarioMax?: number;
  beneficios?: string;
  gestor?: string;
  dataAbertura?: string;
  dataPrevistaFechamento?: string;
};

const IGNORED_COLUMNS = new Set([
  "etapa",
  "interesse",
  "proxima acao",
  "próxima ação",
  "proximos passos",
  "proximo passo",
  "próximo passo",
  "data ultimo retorno",
  "data do último retorno",
  "data proxima acao",
  "data próxima ação",
]);

function rowToCandidato(row: RawRow): { cand: Candidato; vaga?: string; meta: VagaMeta } {
  const cand: Candidato = { id: newCandidatoId(), status: "Mapeado", statusOriginal: "Mapeado" };
  const extras: Record<string, string> = {};
  const meta: VagaMeta = {};
  let vaga: string | undefined;

  for (const [header, value] of Object.entries(row)) {
    if (value === "" || value == null) continue;
    const nh = normHeader(header);
    if (IGNORED_COLUMNS.has(nh)) continue;
    const key = SYNONYMS[nh];
    if (!key) {
      extras[header] = String(value);
      continue;
    }
    const sval = String(value).trim();
    switch (key) {
      case "__vaga":
        vaga = sval;
        break;
      case "__area":
        meta.area = sval;
        break;
      case "__senioridade_vaga":
        meta.senioridade = sval;
        break;
      case "__criticidade":
        meta.criticidade = sval;
        break;
      case "__risco":
        meta.risco = sval;
        break;
      case "__solicitante":
        meta.solicitante = sval;
        break;
      case "__data_atualizacao":
        meta.dataAtualizacao = sval;
        break;
      case "__salario":
        meta.salario = parseNumber(value);
        break;
      case "__salario_min":
        meta.salarioMin = parseNumber(value);
        break;
      case "__salario_max":
        meta.salarioMax = parseNumber(value);
        break;
      case "__beneficios":
        meta.beneficios = sval;
        break;
      case "__gestor":
        meta.gestor = sval;
        break;
      case "__data_abertura":
        meta.dataAbertura = parseDate(value);
        break;
      case "__data_prev_fechamento":
        meta.dataPrevistaFechamento = parseDate(value);
        break;
      case "pretensao":
        cand.pretensao = parseNumber(value);
        break;
      case "data_entrevista_rh":
        cand.data_entrevista_rh = parseDate(value);
        break;
      case "data_entrevista_gestao":
        cand.data_entrevista_gestao = parseDate(value);
        break;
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

export type ParsedVaga = {
  id: string;
  nome: string;
  area: string;
  senioridade: string;
  meta: VagaMeta;
  candidatos: Candidato[];
};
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
    } else {
      // Mescla metadados novos preenchidos
      const g = grupos.get(id)!;
      g.meta = {
        ...g.meta,
        ...Object.fromEntries(
          Object.entries(parsed.meta).filter(([, vv]) => vv != null && vv !== ""),
        ),
      };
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

export async function parseXlsxForVaga(
  file: File,
): Promise<{ candidatos: Candidato[]; totalLinhas: number; extraColumns: string[] }> {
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
  "Nome",
  "WhatsApp",
  "Link do Currículo/LinkedIn",
  "Vaga",
  "Status",
  "Motivo do Descarte",
  "Pretensão",
  "Data da Entrevista com RH",
  "Data da Entrevista com Gestão",
  "Observações",
  "Responsável RH",
  // Vaga
  "Área",
  "Salário da Vaga",
  "Faixa Salarial Mínima",
  "Faixa Salarial Máxima",
  "Benefícios",
  "Gestor Imediato",
  "Localidade",
  "Modelo de Trabalho",
  "Data de Abertura da Vaga",
  "Data Prevista de Fechamento",
  "SLA / Prazo de Fechamento",
];

export function downloadTemplate() {
  const { status, motivos } = useLists.getState();
  const statusAtivos = status.filter((s) => s.ativo).map((s) => s.nome);
  const motivosAtivos = motivos.filter((s) => s.ativo).map((s) => s.nome);

  const data: (string | number)[][] = [
    TEMPLATE_HEADERS,
    [
      "João Exemplo",
      "(11) 99999-9999",
      "https://linkedin.com/in/joao",
      "GG Financeiro",
      "Entrevista RH",
      "",
      22000,
      "2026-07-05",
      "",
      "Disponibilidade em 30 dias",
      "Ana",
      "Financeiro",
      25000,
      22000,
      28000,
      "VR, VA, PLR",
      "Diretor Financeiro",
      "São Paulo/SP",
      "Híbrido",
      "2026-06-20",
      "2026-08-20",
      "60 dias úteis",
    ],
    [
      "Maria Exemplo",
      "(41) 98888-8888",
      "https://linkedin.com/in/maria",
      "Analista R&S Sr",
      "Sem interesse",
      "Pretensão salarial acima da faixa",
      "",
      "",
      "",
      "Sem retorno após 3 tentativas",
      "Bruno",
      "RH",
      9000,
      8000,
      10000,
      "VR",
      "Gerente de RH",
      "Curitiba/PR",
      "Presencial",
      "2026-06-10",
      "2026-07-30",
      "45 dias",
    ],
  ];
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws["!cols"] = TEMPLATE_HEADERS.map(() => ({ wch: 22 }));

  // Data validation (best-effort — SheetJS Community suporta escrita do bloco !dataValidation em .xlsx)
  const statusColIdx = TEMPLATE_HEADERS.indexOf("Status");
  const motivoColIdx = TEMPLATE_HEADERS.indexOf("Motivo do Descarte");
  const dv: unknown[] = [];
  if (statusAtivos.length)
    dv.push({
      sqref: `${XLSX.utils.encode_col(statusColIdx)}2:${XLSX.utils.encode_col(statusColIdx)}1000`,
      type: "list",
      formula1: `"${statusAtivos.join(",").slice(0, 250)}"`,
    });
  if (motivosAtivos.length)
    dv.push({
      sqref: `${XLSX.utils.encode_col(motivoColIdx)}2:${XLSX.utils.encode_col(motivoColIdx)}1000`,
      type: "list",
      formula1: `"${motivosAtivos.join(",").slice(0, 250)}"`,
    });
  (ws as unknown as { "!dataValidation"?: unknown[] })["!dataValidation"] = dv;

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Mapeamento");

  // Sheet "Listas" com valores oficiais
  const listasRows: (string | number)[][] = [["Status", "Motivo do Descarte"]];
  const maxLen = Math.max(statusAtivos.length, motivosAtivos.length);
  for (let i = 0; i < maxLen; i++) listasRows.push([statusAtivos[i] ?? "", motivosAtivos[i] ?? ""]);
  const wsListas = XLSX.utils.aoa_to_sheet(listasRows);
  wsListas["!cols"] = [{ wch: 30 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, wsListas, "Listas");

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
    c.data_entrevista_rh ?? "",
    c.data_entrevista_gestao ?? "",
    c.observacoes ?? "",
    c.responsavel_rh ?? v.cfg?.responsavel ?? "",
    v.cfg?.area ?? v.area,
    v.cfg?.salario ?? "",
    v.cfg?.salarioMin ?? "",
    v.cfg?.salarioMax ?? "",
    v.cfg?.beneficios ?? "",
    v.cfg?.gestor ?? "",
    v.cfg?.localidade ?? "",
    v.cfg?.modelo ?? "",
    v.cfg?.dataAbertura ?? "",
    v.cfg?.dataPrevistaFechamento ?? "",
    v.cfg?.dataPrevistaFechamento ?? "",
  ];
  for (const k of extraCols) base.push((c.extras?.[k] ?? "") as string);
  return base;
}

export function exportVagasToXlsx(vagas: Vaga[]) {
  const extraCols = Array.from(
    new Set(vagas.flatMap((v) => v.candidatos.flatMap((c) => Object.keys(c.extras ?? {})))),
  );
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
