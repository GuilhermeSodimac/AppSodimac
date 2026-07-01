import PptxGenJS from "pptxgenjs";
import { ativos, contarPorMotivo, contarPorStatus, descartados, semRetorno, estatPretensao, formatBRL } from "./vagas-data";
import type { Vaga } from "./vagas-store";

const NAVY = "1E2761";
const NAVY_DARK = "0F1A47";
const ACCENT = "4A90E2";
const LIGHT = "F4F6FA";
const TEXT = "1F2937";
const MUTED = "6B7280";

export function exportPptx(vagas: Vaga[], textos: Record<string, string>) {
  const p = new PptxGenJS();
  p.layout = "LAYOUT_WIDE"; // 13.33 x 7.5

  // Cover
  const cover = p.addSlide();
  cover.background = { color: NAVY };
  cover.addText(textos["header.eyebrow"] ?? "People Analytics", { x: 0.6, y: 2.5, w: 12, h: 0.4, fontSize: 14, color: "CADCFC", fontFace: "Calibri" });
  cover.addText(textos["header.title"] ?? "Reporte Executivo", { x: 0.6, y: 3.0, w: 12, h: 1.5, fontSize: 44, color: "FFFFFF", bold: true, fontFace: "Calibri" });
  cover.addText(textos["header.subtitle"] ?? "", { x: 0.6, y: 4.5, w: 12, h: 0.6, fontSize: 16, color: "CADCFC", fontFace: "Calibri" });
  cover.addText(`${textos["header.atualizacao"] ?? ""}   •   ${textos["header.responsavel"] ?? ""}`, { x: 0.6, y: 6.5, w: 12, h: 0.4, fontSize: 12, color: "CADCFC" });

  // Consolidado
  const tot = vagas.reduce((s, v) => s + v.candidatos.length, 0);
  const at = vagas.reduce((s, v) => s + ativos(v.candidatos), 0);
  const des = vagas.reduce((s, v) => s + descartados(v.candidatos), 0);
  const sr = vagas.reduce((s, v) => s + v.candidatos.filter((c) => c.status === "Sem retorno").length, 0);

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
    cs.addShape("roundRect", { x: 0.5 + i * 2.5, y: 1.4, w: 2.3, h: 1.1, fill: { color: LIGHT }, line: { color: LIGHT }, rectRadius: 0.08 });
    cs.addText(k.l, { x: 0.5 + i * 2.5, y: 1.45, w: 2.3, h: 0.3, fontSize: 10, color: MUTED, align: "center" });
    cs.addText(k.v, { x: 0.5 + i * 2.5, y: 1.75, w: 2.3, h: 0.7, fontSize: 28, bold: true, color: NAVY, align: "center" });
  });
  // table
  const head = [
    [
      tHead("Vaga"), tHead("Solicitante"), tHead("Mapeados"), tHead("Ativos"),
      tHead("Sem retorno"), tHead("Criticidade"), tHead("Risco"),
    ],
  ];
  const body = vagas.map((v) => [
    tCell(v.nome, true),
    tCell(v.cfg.solicitante),
    tCell(String(v.candidatos.length)),
    tCell(String(ativos(v.candidatos))),
    tCell(String(v.candidatos.filter((c) => c.status === "Sem retorno").length)),
    tCell(v.cfg.criticidade),
    tCell(v.cfg.risco),
  ]);
  cs.addTable([...head, ...body], {
    x: 0.5, y: 2.9, w: 12.3, fontSize: 11, fontFace: "Calibri",
    border: { type: "solid", color: "E5E7EB", pt: 0.5 },
  });

  // Per-vaga detail
  for (const v of vagas) {
    const s = p.addSlide();
    s.background = { color: "FFFFFF" };
    slideTitle(s, v.nome, `${v.area} • ${v.senioridade}`);

    // KPIs row
    const total = v.candidatos.length;
    const a = ativos(v.candidatos);
    const d = descartados(v.candidatos);
    const pret = estatPretensao(v.candidatos);
    const rowK = [
      { l: "Mapeados", v: String(total) },
      { l: "Em andamento", v: String(a) },
      { l: "Descartados", v: String(d) },
      { l: "Sem retorno", v: String(v.candidatos.filter((c) => c.status === "Sem retorno").length) },
      { l: "Pretensão mediana", v: pret ? formatBRL(pret.mediana) : "—" },
    ];
    rowK.forEach((k, i) => {
      s.addShape("roundRect", { x: 0.5 + i * 2.5, y: 1.4, w: 2.3, h: 1.0, fill: { color: LIGHT }, line: { color: LIGHT }, rectRadius: 0.08 });
      s.addText(k.l, { x: 0.5 + i * 2.5, y: 1.45, w: 2.3, h: 0.3, fontSize: 9, color: MUTED, align: "center" });
      s.addText(k.v, { x: 0.5 + i * 2.5, y: 1.75, w: 2.3, h: 0.6, fontSize: 22, bold: true, color: NAVY, align: "center" });
    });

    // Cenário
    s.addText("Cenário Atual", { x: 0.5, y: 2.6, w: 12.3, h: 0.3, fontSize: 12, bold: true, color: NAVY_DARK });
    s.addText(v.cfg.cenario || "Cenário não informado", { x: 0.5, y: 2.9, w: 12.3, h: 1.0, fontSize: 11, color: TEXT, valign: "top" });

    // Charts side by side
    const statusData = contarPorStatus(v.candidatos).slice(0, 7);
    const motivosData = contarPorMotivo(v.candidatos).slice(0, 6);

    s.addText("Funil do processo", { x: 0.5, y: 4.0, w: 6.0, h: 0.3, fontSize: 12, bold: true, color: NAVY_DARK });
    s.addChart(p.ChartType.bar, [{
      name: "Candidatos",
      labels: statusData.map((x) => x.status),
      values: statusData.map((x) => x.total),
    }], {
      x: 0.5, y: 4.3, w: 6.0, h: 3.0,
      showLegend: false, chartColors: [NAVY],
      catAxisLabelFontSize: 9, valAxisLabelFontSize: 9,
    });

    s.addText("Principais motivos", { x: 6.8, y: 4.0, w: 6.0, h: 0.3, fontSize: 12, bold: true, color: NAVY_DARK });
    s.addChart(p.ChartType.bar, [{
      name: "Ocorrências",
      labels: motivosData.map((x) => x.motivo),
      values: motivosData.map((x) => x.total),
    }], {
      x: 6.8, y: 4.3, w: 6.0, h: 3.0,
      showLegend: false, chartColors: [ACCENT],
      catAxisLabelFontSize: 9, valAxisLabelFontSize: 9,
    });
  }

  // Plano
  const pl = p.addSlide();
  pl.background = { color: "FFFFFF" };
  slideTitle(pl, textos["plano.title"] ?? "Plano de Ação");
  pl.addText(textos["plano.intro"] ?? "", { x: 0.5, y: 1.4, w: 12.3, h: 0.8, fontSize: 12, color: TEXT });
  pl.addText("Recomendações", { x: 0.5, y: 2.3, w: 12.3, h: 0.3, fontSize: 13, bold: true, color: NAVY_DARK });
  pl.addText(textos["plano.recomendacoes"] ?? "", { x: 0.5, y: 2.6, w: 12.3, h: 3.5, fontSize: 12, color: TEXT, valign: "top" });

  // Pontos por vaga
  const pa = p.addSlide();
  pa.background = { color: "FFFFFF" };
  slideTitle(pa, "Pontos Críticos / Atenção por vaga");
  vagas.forEach((v, i) => {
    if (i >= 4) return;
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 0.5 + col * 6.3;
    const y = 1.4 + row * 2.9;
    pa.addShape("roundRect", { x, y, w: 6.0, h: 2.7, fill: { color: LIGHT }, line: { color: "E5E7EB", pt: 0.5 }, rectRadius: 0.08 });
    pa.addText(v.nome, { x: x + 0.2, y: y + 0.15, w: 5.6, h: 0.4, fontSize: 13, bold: true, color: NAVY });
    pa.addText(v.cfg.pontosAtencao, { x: x + 0.2, y: y + 0.55, w: 5.6, h: 2.0, fontSize: 10, color: TEXT, valign: "top" });
  });

  p.writeFile({ fileName: "Reporte_Vagas_Estrategicas.pptx" });
}

function slideTitle(slide: PptxGenJS.Slide, title: string, sub?: string) {
  slide.addShape("rect", { x: 0, y: 0, w: 13.33, h: 0.9, fill: { color: NAVY }, line: { color: NAVY } });
  slide.addText(title, { x: 0.5, y: 0.15, w: 12.3, h: 0.5, fontSize: 22, bold: true, color: "FFFFFF" });
  if (sub) slide.addText(sub, { x: 0.5, y: 0.55, w: 12.3, h: 0.3, fontSize: 11, color: "CADCFC" });
}
function tHead(t: string) {
  return { text: t, options: { bold: true, color: "FFFFFF", fill: { color: NAVY }, fontSize: 11 } };
}
function tCell(t: string, bold = false) {
  return { text: t, options: { color: TEXT, fontSize: 11, bold } };
}
