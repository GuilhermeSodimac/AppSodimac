import * as XLSX from "xlsx";
import type { Candidato } from "./vagas-data";
import type { Vaga } from "./vagas-store";
import { slugify } from "./vagas-store";

const HEADERS = ["Vaga", "Area", "Senioridade", "Candidato", "Status", "Motivo", "Pretensao", "Observacoes"];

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
  };
  return map[s] ?? raw.trim();
}

export type ImportResult = {
  vagas: { id: string; nome: string; area: string; senioridade: string; candidatos: Candidato[] }[];
  totalLinhas: number;
};

export async function parseXlsxFile(file: File): Promise<ImportResult> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "" });

  const grupos = new Map<string, { nome: string; area: string; senioridade: string; candidatos: Candidato[] }>();
  for (const r of rows) {
    const nomeVaga = String(r["Vaga"] ?? r["vaga"] ?? "").trim();
    if (!nomeVaga) continue;
    const id = slugify(nomeVaga);
    if (!grupos.has(id)) {
      grupos.set(id, {
        nome: nomeVaga,
        area: String(r["Area"] ?? r["Área"] ?? "—").trim() || "—",
        senioridade: String(r["Senioridade"] ?? "—").trim() || "—",
        candidatos: [],
      });
    }
    const statusRaw = String(r["Status"] ?? "").trim();
    if (!statusRaw) continue;
    const pretensaoRaw = r["Pretensao"] ?? r["Pretensão"];
    const pretensaoNum = typeof pretensaoRaw === "number" ? pretensaoRaw : Number(String(pretensaoRaw).replace(/[^\d,.-]/g, "").replace(",", "."));
    const motivo = String(r["Motivo"] ?? "").trim();
    grupos.get(id)!.candidatos.push({
      status: normalizarStatus(statusRaw),
      statusOriginal: statusRaw,
      motivo: motivo || undefined,
      pretensao: Number.isFinite(pretensaoNum) && pretensaoNum > 0 ? pretensaoNum : undefined,
    });
  }

  return {
    totalLinhas: rows.length,
    vagas: Array.from(grupos.entries()).map(([id, g]) => ({ id, ...g })),
  };
}

export function downloadTemplate() {
  const data = [
    HEADERS,
    ["GG Financeiro", "Financeiro", "Gerência Geral", "João Exemplo", "Entrevista RH", "", 22000, "Disponível em 30 dias"],
    ["GG Financeiro", "Financeiro", "Gerência Geral", "Maria Exemplo", "Sem retorno", "", "", ""],
    ["Analista R&S Sr", "RH", "Sênior", "Carlos Exemplo", "Reprovado pelo RH", "Pretensão acima / remuneração", 12000, ""],
  ];
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws["!cols"] = HEADERS.map(() => ({ wch: 22 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Mapeamento");
  XLSX.writeFile(wb, "modelo-mapeamento-vagas.xlsx");
}

export function exportVagasToXlsx(vagas: Vaga[]) {
  const rows: (string | number)[][] = [HEADERS];
  for (const v of vagas) {
    for (const c of v.candidatos) {
      rows.push([
        v.nome,
        v.area,
        v.senioridade,
        "",
        c.statusOriginal || c.status,
        c.motivo ?? "",
        c.pretensao ?? "",
        "",
      ]);
    }
  }
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Mapeamento");
  XLSX.writeFile(wb, "mapeamento-vagas-export.xlsx");
}
