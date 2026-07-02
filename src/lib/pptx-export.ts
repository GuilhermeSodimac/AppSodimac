import PptxGenJS from "pptxgenjs";
import {
  ativos,
  descartados,
  semRetorno,
  estatPretensao,
  formatBRL,
  calcComparativoSalarial,
  slaCloseStatus,
  diasAbertoDe,
  diasRestantes,
} from "./vagas-data";
import type { Vaga } from "./vagas-store";

const NAVY = "1E2761";
const NAVY_DARK = "0F1A47";
const LIGHT = "F4F6FA";
const TEXT = "1F2937";
const MUTED = "6B7280";

export function exportPptx(vagas: Vaga[], textos: Record<string, string>) {
  const p = new PptxGenJS();
  p.layout = "LAYOUT_WIDE";

  // Cover
  const cover = p.addSlide();
  cover.background = { color: NAVY };
  cover.addText(textos["header.eyebrow"] ?? "People Analytics", {
    x: 0.6,
    y: 2.5,
    w: 12,
    h: 0.4,
    fontSize: 14,
    color: "CADCFC",
    fontFace: "Calibri",
  });
  cover.addText(textos["header.title"] ?? "Reporte Executivo", {
    x: 0.6,
    y: 3.0,
    w: 12,
    h: 1.5,
    fontSize: 44,
    color: "FFFFFF",
    bold: true,
    fontFace: "Calibri",
  });
  cover.addText(textos["header.subtitle"] ?? "", {
    x: 0.6,
    y: 4.5,
    w: 12,
    h: 0.6,
    fontSize: 16,
    color: "CADCFC",
    fontFace: "Calibri",
  });
  cover.addText(
    `${textos["header.atualizacao"] ?? ""}   •   ${textos["header.responsavel"] ?? ""}`,
    { x: 0.6, y: 6.5, w: 12, h: 0.4, fontSize: 12, color: "CADCFC" },
  );

  // Consolidado
  const tot = vagas.reduce((s, v) => s + v.candidatos.length, 0);
  const at = vagas.reduce((s, v) => s + ativos(v.candidatos), 0);
  const des = vagas.reduce((s, v) => s + descartados(v.candidatos), 0);
  const sr = vagas.reduce((s, v) => s + semRetorno(v.candidatos), 0);

  const cs = p.addSlide();
  cs.background = { color: "FFFFFF" };
  slideTitle(cs, "Visão Executiva Consolidada");
  const kpis = [
    { l: "Vagas", v: String(vagas.length) },
    { l: "Mapeados", v: String(tot) },
    { l: "Em andamento", v: String(at) },
    { l: "Descartados", v: String(des) },
    { l: "Sem retorno", v: String(sr) },
  ];
  kpis.forEach((k, i) => {
    cs.addShape("roundRect", {
      x: 0.5 + i * 2.5,
      y: 1.4,
      w: 2.3,
      h: 1.1,
      fill: { color: LIGHT },
      line: { color: LIGHT },
      rectRadius: 0.08,
    });
    cs.addText(k.l, {
      x: 0.5 + i * 2.5,
      y: 1.45,
      w: 2.3,
      h: 0.3,
      fontSize: 10,
      color: MUTED,
      align: "center",
    });
    cs.addText(k.v, {
      x: 0.5 + i * 2.5,
      y: 1.75,
      w: 2.3,
      h: 0.7,
      fontSize: 28,
      bold: true,
      color: NAVY,
      align: "center",
    });
  });
  const head = [
    [
      tHead("Vaga"),
      tHead("Solicitante"),
      tHead("Mapeados"),
      tHead("Ativos"),
      tHead("Sem retorno"),
      tHead("Criticidade"),
      tHead("SLA"),
    ],
  ];
  const body = vagas.map((v) => [
    tCell(v.nome, true),
    tCell(v.cfg.solicitante),
    tCell(String(v.candidatos.length)),
    tCell(String(ativos(v.candidatos))),
    tCell(String(semRetorno(v.candidatos))),
    tCell(v.cfg.criticidade),
    tCell(slaLabel(v)),
  ]);
  cs.addTable([...head, ...body], {
    x: 0.5,
    y: 2.9,
    w: 12.3,
    fontSize: 11,
    fontFace: "Calibri",
    border: { type: "solid", color: "E5E7EB", pt: 0.5 },
  });

  // Per-vaga detail
  for (const v of vagas) {
    const s = p.addSlide();
    s.background = { color: "FFFFFF" };
    slideTitle(s, v.nome, `${v.area} • ${v.senioridade}`);

    const total = v.candidatos.length;
    const a = ativos(v.candidatos);
    const d = descartados(v.candidatos);
    const pret = estatPretensao(v.candidatos);
    const rowK = [
      { l: "Mapeados", v: String(total) },
      { l: "Em andamento", v: String(a) },
      { l: "Descartados", v: String(d) },
      { l: "Sem retorno", v: String(semRetorno(v.candidatos)) },
      { l: "Pretensão mediana", v: pret ? formatBRL(pret.mediana) : "—" },
    ];
    rowK.forEach((k, i) => {
      s.addShape("roundRect", {
        x: 0.5 + i * 2.5,
        y: 1.4,
        w: 2.3,
        h: 1.0,
        fill: { color: LIGHT },
        line: { color: LIGHT },
        rectRadius: 0.08,
      });
      s.addText(k.l, {
        x: 0.5 + i * 2.5,
        y: 1.45,
        w: 2.3,
        h: 0.3,
        fontSize: 9,
        color: MUTED,
        align: "center",
      });
      s.addText(k.v, {
        x: 0.5 + i * 2.5,
        y: 1.75,
        w: 2.3,
        h: 0.6,
        fontSize: 22,
        bold: true,
        color: NAVY,
        align: "center",
      });
    });

    // Informações da vaga (compact)
    s.addText("Informações da Vaga", {
      x: 0.5,
      y: 2.6,
      w: 12.3,
      h: 0.3,
      fontSize: 12,
      bold: true,
      color: NAVY_DARK,
    });
    const info = [
      `Salário: ${v.cfg.salario ? formatBRL(v.cfg.salario) : "—"}  •  Faixa: ${v.cfg.salarioMin ? formatBRL(v.cfg.salarioMin) : "—"} – ${v.cfg.salarioMax ? formatBRL(v.cfg.salarioMax) : "—"}`,
      `Gestor: ${v.cfg.gestor ?? "—"}  •  Modelo: ${v.cfg.modelo || "—"}  •  Contrato: ${v.cfg.tipoContrato ?? "—"}`,
      `Localidade: ${v.cfg.localidade || "—"}  •  SLA: ${slaLabel(v)}`,
    ].join("\n");
    s.addText(info, { x: 0.5, y: 2.9, w: 12.3, h: 0.9, fontSize: 10, color: TEXT });

    // Cenário
    s.addText("Cenário Atual", {
      x: 0.5,
      y: 3.85,
      w: 12.3,
      h: 0.3,
      fontSize: 12,
      bold: true,
      color: NAVY_DARK,
    });
    s.addText(v.cfg.cenario || "—", {
      x: 0.5,
      y: 4.15,
      w: 6.0,
      h: 1.5,
      fontSize: 10,
      color: TEXT,
      valign: "top",
    });

    // Comparativo salarial
    const comp = calcComparativoSalarial(
      { salario: v.cfg.salario, min: v.cfg.salarioMin, max: v.cfg.salarioMax },
      v.candidatos,
    );
    s.addText("Comparativo Salarial", {
      x: 6.8,
      y: 3.85,
      w: 6.0,
      h: 0.3,
      fontSize: 12,
      bold: true,
      color: NAVY_DARK,
    });
    s.addText(
      `${comp.mensagem}\nDentro: ${comp.dentro}   Acima: ${comp.acima}   Abaixo: ${comp.abaixo}\nAderência: ${comp.aderencia}%`,
      { x: 6.8, y: 4.15, w: 6.0, h: 1.5, fontSize: 10, color: TEXT, valign: "top" },
    );

    // Pontos críticos
    s.addText("Pontos Críticos / Atenção", {
      x: 0.5,
      y: 5.7,
      w: 12.3,
      h: 0.3,
      fontSize: 12,
      bold: true,
      color: NAVY_DARK,
    });
    s.addText(v.cfg.pontosAtencao || "—", {
      x: 0.5,
      y: 6.0,
      w: 12.3,
      h: 1.3,
      fontSize: 10,
      color: TEXT,
      valign: "top",
    });
  }

  p.writeFile({ fileName: "Reporte_Vagas_Estrategicas.pptx" });
}

function slaLabel(v: Vaga): string {
  const st = slaCloseStatus(v);
  const map: Record<string, string> = {
    sem_prazo: "Sem prazo",
    dentro: "Dentro do prazo",
    proximo: "Próximo do vencimento",
    atraso: "Em atraso",
    encerrada: "Encerrada",
  };
  const ab = diasAbertoDe(v.cfg.dataAbertura);
  const rest = diasRestantes(v.cfg.dataPrevistaFechamento);
  return `${map[st]}${ab != null ? ` · ${ab}d aberto` : ""}${rest != null ? ` · ${rest}d restantes` : ""}`;
}

function slideTitle(slide: PptxGenJS.Slide, title: string, sub?: string) {
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: 13.33,
    h: 0.9,
    fill: { color: NAVY },
    line: { color: NAVY },
  });
  slide.addText(title, {
    x: 0.5,
    y: 0.15,
    w: 12.3,
    h: 0.5,
    fontSize: 22,
    bold: true,
    color: "FFFFFF",
  });
  if (sub) slide.addText(sub, { x: 0.5, y: 0.55, w: 12.3, h: 0.3, fontSize: 11, color: "CADCFC" });
}
function tHead(t: string) {
  return { text: t, options: { bold: true, color: "FFFFFF", fill: { color: NAVY }, fontSize: 11 } };
}
function tCell(t: string, bold = false) {
  return { text: t, options: { color: TEXT, fontSize: 11, bold } };
}
