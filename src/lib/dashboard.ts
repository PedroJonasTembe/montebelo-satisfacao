import { and, asc, desc, eq, gte, inArray, lt, or, sql, type SQL } from "drizzle-orm";
import { db, areas, responses, answers, questions, questionnaireVersions, userAreas, comments, touchpoints } from "@/db";
import type { Session } from "./auth";
import { isFromAverage, monthRangeUtc, nps, shiftMonth, trafficLight, weightedIs, type Light, type TrafficConfig } from "./metrics";

export async function allowedAreaIds(s: Session): Promise<number[] | null> {
  if (s.role === "ADMIN" || s.role === "DIRECTOR") return null; // todas
  const rows = await db.select({ id: userAreas.areaId }).from(userAreas).where(eq(userAreas.userId, s.uid));
  return rows.map((r) => r.id);
}

const areaFilter = (allowed: number[] | null): SQL | undefined =>
  allowed ? inArray(responses.areaId, allowed.length ? allowed : [-1]) : undefined;

/** Por tratar = comentários negativos ou com pedido de contacto, ainda não tratados. */
const pendingWhere = (allowed: number[] | null) =>
  and(
    eq(comments.handled, false),
    eq(responses.suspicious, false),
    or(eq(comments.tone, "NEGATIVE"), eq(responses.contactConsent, true)),
    areaFilter(allowed),
  );

export async function pendingCount(allowed: number[] | null) {
  const [r] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(comments)
    .innerJoin(responses, eq(comments.responseId, responses.id))
    .where(pendingWhere(allowed));
  return r.n;
}

export async function pendingItems(allowed: number[] | null, limit = 5) {
  return db
    .select({
      id: comments.id,
      text: comments.text,
      tone: comments.tone,
      avg: responses.ratingAvg,
      at: responses.submittedAt,
      area: areas.namePt,
      slug: areas.slug,
      consent: responses.contactConsent,
      cName: responses.contactName,
    })
    .from(comments)
    .innerJoin(responses, eq(comments.responseId, responses.id))
    .innerJoin(areas, eq(responses.areaId, areas.id))
    .where(pendingWhere(allowed))
    .orderBy(desc(responses.submittedAt))
    .limit(limit);
}

type AreaRow = { areaId: number; n: number; avg: number | null; npsScores: number[] };

async function areaStats(month: string, allowed: number[] | null): Promise<Map<number, AreaRow>> {
  const { start, end } = monthRangeUtc(month);
  const filters = [eq(responses.suspicious, false), gte(responses.submittedAt, start), lt(responses.submittedAt, end)];
  const af = areaFilter(allowed);
  if (af) filters.push(af);

  const counts = await db
    .select({
      areaId: responses.areaId,
      n: sql<number>`count(*)::int`,
      nps: sql<number[]>`coalesce(array_agg(${responses.npsScore}) filter (where ${responses.npsScore} is not null), '{}')`,
    })
    .from(responses)
    .where(and(...filters))
    .groupBy(responses.areaId);

  const avgs = await db
    .select({ areaId: responses.areaId, avg: sql<number>`avg(${answers.rating})::float` })
    .from(answers)
    .innerJoin(responses, eq(answers.responseId, responses.id))
    .where(and(...filters, sql`${answers.rating} is not null`))
    .groupBy(responses.areaId);

  const m = new Map<number, AreaRow>();
  for (const c of counts) m.set(c.areaId, { areaId: c.areaId, n: c.n, avg: null, npsScores: c.nps ?? [] });
  for (const a of avgs) {
    const row = m.get(a.areaId);
    if (row) row.avg = a.avg;
  }
  return m;
}

const promoterShare = (scores: number[]) => (scores.length ? (scores.filter((s) => s >= 9).length / scores.length) * 100 : null);
const delta = (a: number | null, b: number | null) => (a != null && b != null ? a - b : null);

export type AreaCard = {
  id: number;
  slug: string;
  name: string;
  n: number;
  is: number | null;
  nps: number | null;
  light: Light;
  deltaPrev: number | null;
};

export async function getOverview(month: string, s: Session, traffic: TrafficConfig) {
  const allowed = await allowedAreaIds(s);
  const areaList = (await db.select().from(areas).orderBy(asc(areas.sortOrder))).filter((a) => !allowed || allowed.includes(a.id));
  const [cur, prev] = await Promise.all([areaStats(month, allowed), areaStats(shiftMonth(month, -1), allowed)]);
  const isOf = (m: Map<number, AreaRow>, id: number) => isFromAverage(m.get(id)?.avg ?? null);

  const cards: AreaCard[] = areaList.map((a) => {
    const row = cur.get(a.id);
    const is = isOf(cur, a.id);
    const n = row?.n ?? 0;
    return {
      id: a.id,
      slug: a.slug,
      name: a.namePt,
      n,
      is,
      nps: nps(row?.npsScores ?? []),
      light: trafficLight(is, n, traffic),
      deltaPrev: delta(is, isOf(prev, a.id)),
    };
  });

  const globalOf = (m: Map<number, AreaRow>) => weightedIs(areaList.map((a) => ({ is: isOf(m, a.id), n: m.get(a.id)?.n ?? 0 })));
  const gIs = globalOf(cur);
  const gN = cards.reduce((x, c) => x + c.n, 0);
  const prevN = [...prev.values()].reduce((x, r) => x + r.n, 0);
  const allNps = [...cur.values()].flatMap((r) => r.npsScores);
  return {
    cards,
    global: {
      n: gN,
      prevN,
      is: gIs,
      nps: nps(allNps),
      promoters: promoterShare(allNps),
      light: trafficLight(gIs, gN, traffic),
      deltaPrev: delta(gIs, globalOf(prev)),
    },
  };
}

/** Últimos 12 meses do IS por área. */
export async function getTrend(month: string, s: Session) {
  const allowed = await allowedAreaIds(s);
  const months = Array.from({ length: 12 }, (_, i) => shiftMonth(month, i - 11));
  const stats = await Promise.all(months.map((m) => areaStats(m, allowed)));
  return { months, stats };
}

async function latestQuestions(areaId: number) {
  const [v] = await db
    .select()
    .from(questionnaireVersions)
    .where(eq(questionnaireVersions.areaId, areaId))
    .orderBy(desc(questionnaireVersions.version))
    .limit(1);
  return v ? db.select().from(questions).where(eq(questions.versionId, v.id)).orderBy(asc(questions.sortOrder)) : [];
}

/** Resultado por pergunta (estrelas) de uma área num mês, do pior para o melhor. */
export async function getQuestionResults(month: string, areaId: number) {
  const { start, end } = monthRangeUtc(month);
  const rows = await db
    .select({ key: answers.questionKey, avg: sql<number>`avg(${answers.rating})::float`, n: sql<number>`count(*)::int` })
    .from(answers)
    .innerJoin(responses, eq(answers.responseId, responses.id))
    .where(
      and(
        eq(responses.areaId, areaId),
        eq(responses.suspicious, false),
        gte(responses.submittedAt, start),
        lt(responses.submittedAt, end),
        sql`${answers.rating} is not null`,
      ),
    )
    .groupBy(answers.questionKey);
  const qs = await latestQuestions(areaId);
  const label = new Map(qs.map((q) => [q.key, q.textPt]));
  return rows
    .map((r) => ({ key: r.key, text: label.get(r.key) ?? r.key, n: r.n, avg: r.avg, is: isFromAverage(r.avg) }))
    .sort((a, b) => (a.is ?? 0) - (b.is ?? 0));
}

/** Respostas e IS médio por opção da pergunta de serviço (a primeira pergunta de escolha). */
export async function getChoiceBreakdown(month: string, areaId: number) {
  const qs = await latestQuestions(areaId);
  const q = qs.find((x) => x.type === "CHOICE" && x.key !== "motivo");
  if (!q) return null;
  const { start, end } = monthRangeUtc(month);
  const rows = await db
    .select({ choice: answers.choice, n: sql<number>`count(*)::int`, avg: sql<number>`avg(${responses.ratingAvg})::float` })
    .from(answers)
    .innerJoin(responses, eq(answers.responseId, responses.id))
    .where(
      and(
        eq(responses.areaId, areaId),
        eq(answers.questionKey, q.key),
        eq(responses.suspicious, false),
        gte(responses.submittedAt, start),
        lt(responses.submittedAt, end),
      ),
    )
    .groupBy(answers.choice);
  const total = rows.reduce((x, r) => x + r.n, 0);
  const byVal = new Map(rows.map((r) => [r.choice, r]));
  return {
    question: q.textPt,
    total,
    items: (q.options ?? []).map((o) => {
      const r = byVal.get(o.value);
      return { label: o.pt, n: r?.n ?? 0, share: total ? ((r?.n ?? 0) / total) * 100 : 0, is: isFromAverage(r?.avg ?? null) };
    }),
  };
}

export async function getAreaDetail(month: string, slug: string, s: Session, traffic: TrafficConfig) {
  const allowed = await allowedAreaIds(s);
  const [area] = await db.select().from(areas).where(eq(areas.slug, slug));
  if (!area || (allowed && !allowed.includes(area.id))) return null;
  const only = [area.id];
  const [cur, prev, questionsRes, choice, trend] = await Promise.all([
    areaStats(month, only),
    areaStats(shiftMonth(month, -1), only),
    getQuestionResults(month, area.id),
    getChoiceBreakdown(month, area.id),
    Promise.all(Array.from({ length: 12 }, (_, i) => shiftMonth(month, i - 11)).map(async (m) => ({ m, st: (await areaStats(m, only)).get(area.id) }))),
  ]);
  const row = cur.get(area.id);
  const is = isFromAverage(row?.avg ?? null);
  const n = row?.n ?? 0;
  const { start, end } = monthRangeUtc(month);
  const recent = await db
    .select({ id: comments.id, text: comments.text, tone: comments.tone, handled: comments.handled, avg: responses.ratingAvg, at: responses.submittedAt, tp: touchpoints.name })
    .from(comments)
    .innerJoin(responses, eq(comments.responseId, responses.id))
    .leftJoin(touchpoints, eq(responses.touchpointId, touchpoints.id))
    .where(and(eq(responses.areaId, area.id), eq(responses.suspicious, false), gte(responses.submittedAt, start), lt(responses.submittedAt, end)))
    .orderBy(desc(responses.submittedAt))
    .limit(6);

  return {
    area,
    n,
    prevN: prev.get(area.id)?.n ?? 0,
    is,
    light: trafficLight(is, n, traffic),
    nps: nps(row?.npsScores ?? []),
    promoters: promoterShare(row?.npsScores ?? []),
    deltaPrev: delta(is, isFromAverage(prev.get(area.id)?.avg ?? null)),
    questions: questionsRes,
    choice,
    trend: trend.map((t) => ({ m: t.m, is: isFromAverage(t.st?.avg ?? null) })),
    recent,
  };
}

/** Últimas avaliações recebidas (para a lista da visão geral). */
export async function latestResponses(allowed: number[] | null, limit = 6) {
  return db
    .select({
      id: responses.id,
      at: responses.submittedAt,
      avg: responses.ratingAvg,
      locale: responses.locale,
      negative: responses.isNegative,
      area: areas.namePt,
      slug: areas.slug,
      tp: touchpoints.name,
    })
    .from(responses)
    .innerJoin(areas, eq(responses.areaId, areas.id))
    .leftJoin(touchpoints, eq(responses.touchpointId, touchpoints.id))
    .where(and(eq(responses.suspicious, false), areaFilter(allowed)))
    .orderBy(desc(responses.submittedAt))
    .limit(limit);
}

/** Por tratar agrupado por área, com a data do último. */
export async function pendingByArea(allowed: number[] | null) {
  return db
    .select({
      slug: areas.slug,
      area: areas.namePt,
      n: sql<number>`count(*)::int`,
      last: sql<Date>`max(${responses.submittedAt})`,
    })
    .from(comments)
    .innerJoin(responses, eq(comments.responseId, responses.id))
    .innerJoin(areas, eq(responses.areaId, areas.id))
    .where(pendingWhere(allowed))
    .groupBy(areas.slug, areas.namePt)
    .orderBy(desc(sql`count(*)`));
}
