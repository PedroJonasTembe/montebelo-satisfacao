import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db, comments, responses, areas } from "@/db";
import type { Session } from "./auth";
import { getOverview, getQuestionResults } from "./dashboard";
import { monthRangeUtc, shiftMonth, currentMonthMaputo } from "./metrics";
import { getTraffic } from "./questionnaire";

const SYSTEM: Session = { uid: 0, email: "sistema", name: "Sistema", role: "ADMIN" };
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const monthName = (m: string) => {
  const [y, mm] = m.split("-").map(Number);
  return `${MONTHS[mm - 1]} de ${y}`;
};
/** Mês anterior ao actual (o que o relatório do dia 1 cobre). */
export const previousMonth = () => shiftMonth(currentMonthMaputo(), -1);

export async function getReportData(month: string) {
  const traffic = await getTraffic();
  const { cards, global } = await getOverview(month, SYSTEM, traffic);
  const worst = await Promise.all(cards.map(async (c) => ({ area: c.name, items: (await getQuestionResults(month, c.id)).slice(0, 3) })));
  const { start, end } = monthRangeUtc(month);
  const negatives = await db
    .select({ text: comments.text, area: areas.namePt, avg: responses.ratingAvg })
    .from(comments)
    .innerJoin(responses, eq(comments.responseId, responses.id))
    .innerJoin(areas, eq(responses.areaId, areas.id))
    .where(and(eq(comments.tone, "NEGATIVE"), eq(responses.suspicious, false), gte(responses.submittedAt, start), lt(responses.submittedAt, end)))
    .orderBy(desc(responses.submittedAt))
    .limit(6);
  const [{ n: commentCount }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(comments)
    .innerJoin(responses, eq(comments.responseId, responses.id))
    .where(and(eq(responses.suspicious, false), gte(responses.submittedAt, start), lt(responses.submittedAt, end)));
  return { month, traffic, cards, global, worst, negatives, commentCount };
}

const pct = (v: number | null) => (v == null ? "–" : `${v.toFixed(1).replace(".", ",")}%`);
const delta = (v: number | null) => (v == null ? "–" : `${v > 0 ? "+" : ""}${v.toFixed(1).replace(".", ",")} p.p.`);
const nps = (v: number | null) => (v == null ? "–" : `${v > 0 ? "+" : ""}${Math.round(v)}`);

const C = { brand: "#3e3934", soft: "#7a7068", gold: "#e9be5d", goldDeep: "#a8791f", cream: "#faf3e0", line: "#ece6da", green: "#3f9b6e", red: "#d95c4f", grey: "#b9afa3" };
const lightColor = (is: number | null, n: number, g: number, y: number) => (is == null || n === 0 ? C.grey : is >= g ? C.green : is >= y ? C.gold : C.red);

/** Gera o PDF do relatório mensal. */
export async function buildReportPdf(month: string): Promise<Buffer> {
  const data = await getReportData(month);
  const assets = path.join(process.cwd(), "assets");
  const logo = JSON.parse(fs.readFileSync(path.join(assets, "logo-path.json"), "utf8")) as { viewBox: number[]; d: string };

  const doc = new PDFDocument({ size: "A4", margin: 50, bufferPages: true, info: { Title: `Relatório de satisfação – ${monthName(month)}`, Author: "Montebelo Indy" } });
  doc.registerFont("R", path.join(assets, "fonts/montserrat-latin-400-normal.woff"));
  doc.registerFont("S", path.join(assets, "fonts/montserrat-latin-600-normal.woff"));
  doc.registerFont("B", path.join(assets, "fonts/montserrat-latin-700-normal.woff"));
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((res) => doc.on("end", () => res(Buffer.concat(chunks))));

  const W = doc.page.width - 100;
  const X = 50;

  // cabeçalho com o logótipo vectorial
  const [vx, vy, vw] = logo.viewBox;
  const sc = 170 / vw;
  doc.save().translate(X, 48).scale(sc).translate(-vx, -vy).path(logo.d).fill(C.brand, "even-odd").restore();
  doc.font("S").fontSize(9).fillColor(C.soft).text("RELATÓRIO MENSAL", X, 52, { width: W, align: "right", characterSpacing: 1.5 });
  doc.font("R").fontSize(9).text(monthName(month), X, 66, { width: W, align: "right" });
  doc.rect(X, 92, W, 3).fill(C.gold);

  doc.font("B").fontSize(22).fillColor(C.brand).text("Satisfação dos hóspedes", X, 115);
  doc.font("R").fontSize(11).fillColor(C.soft).text(`Resultados de ${monthName(month)} · ${data.global.n} respostas · ${data.commentCount} comentários`, X, 145);

  // indicadores
  const kpis = [
    { label: "Satisfação global", value: pct(data.global.is) },
    { label: "Respostas", value: String(data.global.n) },
    { label: "NPS", value: nps(data.global.nps) },
    { label: "Vs mês anterior", value: delta(data.global.deltaPrev) },
  ];
  const kw = (W - 30) / 4;
  kpis.forEach((k, i) => {
    const kx = X + i * (kw + 10);
    doc.roundedRect(kx, 175, kw, 70, 10).fillAndStroke(i === 0 ? C.cream : "#ffffff", C.line);
    doc.font("R").fontSize(8.5).fillColor(C.soft).text(k.label, kx + 12, 186, { width: kw - 24 });
    doc.font("B").fontSize(19).fillColor(C.brand).text(k.value, kx + 12, 206, { width: kw - 24 });
  });

  // tabela por área
  let y = 275;
  doc.font("B").fontSize(13).fillColor(C.brand).text("Resultados por área", X, y);
  y += 24;
  const cols = [X, X + 210, X + 290, X + 380, X + 450];
  doc.rect(X, y, W, 24).fill("#fdfbf7");
  doc.font("S").fontSize(8.5).fillColor(C.soft);
  ["ÁREA", "SATISFAÇÃO", "VARIAÇÃO", "RESPOSTAS", "NPS"].forEach((h, i) => doc.text(h, cols[i] + 8, y + 8));
  y += 24;
  for (const c of data.cards) {
    doc.moveTo(X, y).lineTo(X + W, y).strokeColor(C.line).lineWidth(0.8).stroke();
    doc.circle(cols[0] + 12, y + 14, 4).fill(lightColor(c.is, c.n, data.traffic.green, data.traffic.yellow));
    doc.font("S").fontSize(10).fillColor(C.brand).text(c.name, cols[0] + 22, y + 8, { width: 180 });
    doc.font("B").text(pct(c.is), cols[1] + 8, y + 8);
    doc.font("R").fillColor(c.deltaPrev == null ? C.soft : c.deltaPrev >= 0 ? C.green : C.red).text(delta(c.deltaPrev), cols[2] + 8, y + 8);
    doc.fillColor(C.brand).text(String(c.n), cols[3] + 8, y + 8);
    doc.text(nps(c.nps), cols[4] + 8, y + 8);
    y += 28;
  }
  doc.moveTo(X, y).lineTo(X + W, y).strokeColor(C.line).stroke();

  // oportunidades de melhoria
  y += 26;
  doc.font("B").fontSize(13).fillColor(C.brand).text("Oportunidades de melhoria", X, y);
  doc.font("R").fontSize(9).fillColor(C.soft).text("As três perguntas com resultado mais baixo em cada área.", X, y + 18);
  y += 40;
  const colW = (W - 20) / 2;
  data.worst.forEach((w, i) => {
    const bx = X + (i % 2) * (colW + 20);
    const by = y + Math.floor(i / 2) * 110;
    doc.roundedRect(bx, by, colW, 98, 10).strokeColor(C.line).lineWidth(0.8).stroke();
    doc.font("S").fontSize(10).fillColor(C.brand).text(w.area, bx + 12, by + 10, { width: colW - 24 });
    if (w.items.length === 0) {
      doc.font("R").fontSize(9).fillColor(C.soft).text("Sem respostas neste mês.", bx + 12, by + 32);
    }
    w.items.forEach((q, j) => {
      const qy = by + 32 + j * 21;
      doc.font("R").fontSize(8.8).fillColor(C.brand).text(q.text, bx + 12, qy, { width: colW - 80, ellipsis: true, lineBreak: false });
      doc.font("B").fillColor(lightColor(q.is, q.n, data.traffic.green, data.traffic.yellow) === C.red ? C.red : C.goldDeep).text(pct(q.is), bx + colW - 64, qy, { width: 52, align: "right" });
      doc.rect(bx + 12, qy + 12, colW - 24, 2.5).fill("#f3efe7");
      doc.rect(bx + 12, qy + 12, ((colW - 24) * Math.max(0, Math.min(100, q.is ?? 0))) / 100, 2.5).fill(C.gold);
    });
  });
  y += Math.ceil(data.worst.length / 2) * 110 + 10;

  // comentários negativos
  if (data.negatives.length) {
    if (y > doc.page.height - 160) {
      doc.addPage();
      y = 60;
    }
    doc.font("B").fontSize(13).fillColor(C.brand).text("Comentários negativos do mês", X, y);
    y += 26;
    for (const n of data.negatives) {
      const h = doc.font("R").fontSize(9.5).heightOfString(`“${n.text}”`, { width: W - 24 });
      if (y + h + 30 > doc.page.height - 60) {
        doc.addPage();
        y = 60;
      }
      doc.rect(X, y, 3, h + 18).fill(C.gold);
      doc.font("S").fontSize(8.5).fillColor(C.soft).text(`${n.area} · média ${n.avg?.toFixed(1).replace(".", ",") ?? "–"}`, X + 14, y);
      doc.font("R").fontSize(9.5).fillColor(C.brand).text(`“${n.text}”`, X + 14, y + 13, { width: W - 24 });
      y += h + 30;
    }
  }

  // rodapé em todas as páginas
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0;
    const fy = doc.page.height - 36;
    doc.font("R").fontSize(7.5).fillColor(C.soft).text(
      `Montebelo Indy Maputo Congress Hotel · gerado em ${new Date().toLocaleDateString("pt-PT", { timeZone: "Africa/Maputo" })}`,
      X,
      fy,
      { width: W - 40, lineBreak: false },
    );
    doc.text(`${i + 1}/${range.count}`, X, fy, { width: W, align: "right", lineBreak: false });
  }
  doc.end();
  return done;
}

export function reportEmailHtml(month: string, d: Awaited<ReturnType<typeof getReportData>>, baseUrl: string) {
  const rows = d.cards
    .map(
      (c) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #f3efe7;font-size:14px">${c.name}</td><td align="right" style="padding:8px 0;border-bottom:1px solid #f3efe7;font-size:14px;font-weight:700">${pct(c.is)}</td><td align="right" style="padding:8px 0;border-bottom:1px solid #f3efe7;font-size:13px;color:#7a7068">${c.n} resp.</td></tr>`,
    )
    .join("");
  return `
<p style="margin:0 0 16px;font-size:15px;line-height:1.5">Em ${monthName(month)} a satisfação global foi de <b>${pct(d.global.is)}</b> (${delta(d.global.deltaPrev)} face ao mês anterior), com <b>${d.global.n}</b> respostas e NPS de <b>${nps(d.global.nps)}</b>.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
<p style="margin:16px 0 0;font-size:14px;color:#7a7068">O relatório completo segue em anexo (PDF).</p>
<p style="margin:20px 0 0"><a href="${baseUrl}/painel" style="display:inline-block;background:#3e3934;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:700;font-size:14px">Abrir o painel</a></p>`;
}

/** Gera e envia o relatório de um mês aos destinatários configurados. */
export async function sendMonthlyReport(month: string, baseUrl: string) {
  const { defaultRecipients, emailLayout, sendMail } = await import("./mail");
  const { getSetting } = await import("./questionnaire");
  const extra = await getSetting<string[]>("report_recipients", []);
  const [pdf, data] = await Promise.all([buildReportPdf(month), getReportData(month)]);
  return sendMail({
    to: [...defaultRecipients(), ...extra],
    subject: `Relatório de satisfação – ${monthName(month)}`,
    html: emailLayout(`Relatório de ${monthName(month)}`, reportEmailHtml(month, data, baseUrl), baseUrl),
    attachments: [{ filename: `relatorio-satisfacao-${month}.pdf`, content: pdf }],
  });
}
