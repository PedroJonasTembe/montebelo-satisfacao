import ExcelJS from "exceljs";
import { and, asc, desc, eq, gte, inArray, lt } from "drizzle-orm";
import { db, responses, answers, comments, areas, touchpoints, questions } from "@/db";
import { getSession } from "@/lib/auth";
import { allowedAreaIds } from "@/lib/dashboard";
import { currentMonthMaputo, monthRangeUtc } from "@/lib/metrics";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const s = await getSession();
  if (!s) return new Response("unauthorized", { status: 401 });
  const url = new URL(req.url);
  const m = url.searchParams.get("m");
  const month = m && /^\d{4}-\d{2}$/.test(m) ? m : currentMonthMaputo();
  const { start, end } = monthRangeUtc(month);
  const allowed = await allowedAreaIds(s);

  const rows = await db
    .select({
      id: responses.id,
      at: responses.submittedAt,
      area: areas.namePt,
      areaId: areas.id,
      tp: touchpoints.name,
      locale: responses.locale,
      avg: responses.ratingAvg,
      nps: responses.npsScore,
      negative: responses.isNegative,
      suspicious: responses.suspicious,
      comment: comments.text,
    })
    .from(responses)
    .innerJoin(areas, eq(responses.areaId, areas.id))
    .leftJoin(touchpoints, eq(responses.touchpointId, touchpoints.id))
    .leftJoin(comments, eq(comments.responseId, responses.id))
    .where(and(gte(responses.submittedAt, start), lt(responses.submittedAt, end), allowed ? inArray(responses.areaId, allowed.length ? allowed : [-1]) : undefined))
    .orderBy(asc(areas.sortOrder), desc(responses.submittedAt));

  const ids = rows.map((r) => r.id);
  const ans = ids.length
    ? await db
        .select({ rid: answers.responseId, key: answers.questionKey, rating: answers.rating, nps: answers.nps, choice: answers.choice, label: questions.textPt })
        .from(answers)
        .innerJoin(questions, eq(answers.questionId, questions.id))
        .where(inArray(answers.responseId, ids))
    : [];

  // uma folha por área, com uma coluna por pergunta
  const wb = new ExcelJS.Workbook();
  wb.creator = "Montebelo Indy · Satisfação";
  const byArea = new Map<string, typeof rows>();
  for (const r of rows) byArea.set(r.area, [...(byArea.get(r.area) ?? []), r]);
  if (byArea.size === 0) wb.addWorksheet("Sem respostas").addRow(["Sem respostas neste mês"]);

  for (const [area, list] of byArea) {
    const ws = wb.addWorksheet(area.slice(0, 31));
    const keys: { key: string; label: string }[] = [];
    const seen = new Set<string>();
    const set = new Set(list.map((r) => r.id));
    for (const a of ans) if (set.has(a.rid) && !seen.has(a.key)) { seen.add(a.key); keys.push({ key: a.key, label: a.label }); }
    ws.columns = [
      { header: "Data", key: "at", width: 18 },
      { header: "Ponto de contacto", key: "tp", width: 20 },
      { header: "Idioma", key: "locale", width: 8 },
      ...keys.map((k) => ({ header: k.label, key: k.key, width: 22 })),
      { header: "Média (1-5)", key: "avg", width: 11 },
      { header: "Negativa", key: "negative", width: 10 },
      { header: "Suspeita", key: "suspicious", width: 10 },
      { header: "Comentário", key: "comment", width: 60 },
    ];
    ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF3E3934" } };
    for (const r of list) {
      const row: Record<string, unknown> = {
        at: r.at.toLocaleString("pt-PT", { timeZone: "Africa/Maputo" }),
        tp: r.tp ?? "",
        locale: r.locale.toUpperCase(),
        avg: r.avg != null ? Math.round(r.avg * 100) / 100 : "",
        negative: r.negative ? "Sim" : "",
        suspicious: r.suspicious ? "Sim" : "",
        comment: r.comment ?? "",
      };
      for (const a of ans) if (a.rid === r.id) row[a.key] = a.rating ?? a.nps ?? a.choice ?? "";
      ws.addRow(row);
    }
    ws.views = [{ state: "frozen", ySplit: 1 }];
  }

  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as ArrayBuffer, {
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": `attachment; filename="respostas-${month}.xlsx"`,
    },
  });
}
