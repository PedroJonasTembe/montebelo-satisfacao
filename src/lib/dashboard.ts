import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db, areas, responses, answers, questions, questionnaireVersions, userAreas } from "@/db";
import type { Session } from "./auth";
import { isFromAverage, monthRangeUtc, nps, shiftMonth, trafficLight, weightedIs, type Light, type TrafficConfig } from "./metrics";

export async function allowedAreaIds(s: Session): Promise<number[] | null> {
  if (s.role === "ADMIN" || s.role === "DIRECTOR") return null; // todas
  const rows = await db.select({ id: userAreas.areaId }).from(userAreas).where(eq(userAreas.userId, s.uid));
  return rows.map((r) => r.id);
}

type AreaRow = { areaId: number; n: number; avg: number | null; npsScores: number[] };

async function areaStats(month: string, allowed: number[] | null): Promise<Map<number, AreaRow>> {
  const { start, end } = monthRangeUtc(month);
  const filters = [eq(responses.suspicious, false), gte(responses.submittedAt, start), lt(responses.submittedAt, end)];
  if (allowed) filters.push(inArray(responses.areaId, allowed.length ? allowed : [-1]));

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

export type AreaCard = {
  id: number;
  slug: string;
  name: string;
  n: number;
  is: number | null;
  nps: number | null;
  light: Light;
  deltaPrev: number | null;
  deltaYear: number | null;
};

export async function getOverview(month: string, s: Session, traffic: TrafficConfig) {
  const allowed = await allowedAreaIds(s);
  const areaList = (await db.select().from(areas).orderBy(asc(areas.sortOrder))).filter((a) => !allowed || allowed.includes(a.id));
  const [cur, prev, year] = await Promise.all([
    areaStats(month, allowed),
    areaStats(shiftMonth(month, -1), allowed),
    areaStats(shiftMonth(month, -12), allowed),
  ]);
  const isOf = (m: Map<number, AreaRow>, id: number) => isFromAverage(m.get(id)?.avg ?? null);
  const delta = (a: number | null, b: number | null) => (a != null && b != null ? a - b : null);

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
      deltaYear: delta(is, isOf(year, a.id)),
    };
  });

  const globalOf = (m: Map<number, AreaRow>) =>
    weightedIs(areaList.map((a) => ({ is: isOf(m, a.id), n: m.get(a.id)?.n ?? 0 })));
  const gIs = globalOf(cur);
  const gN = cards.reduce((x, c) => x + c.n, 0);
  const allNps = [...cur.values()].flatMap((r) => r.npsScores);
  const global = {
    n: gN,
    is: gIs,
    nps: nps(allNps),
    light: trafficLight(gIs, gN, traffic),
    deltaPrev: delta(gIs, globalOf(prev)),
    deltaYear: delta(gIs, globalOf(year)),
  };
  return { cards, global };
}

/** Resultado por pergunta (perguntas de estrelas) de uma área num mês, do pior para o melhor. */
export async function getQuestionResults(month: string, areaId: number) {
  const { start, end } = monthRangeUtc(month);
  const rows = await db
    .select({
      key: answers.questionKey,
      avg: sql<number>`avg(${answers.rating})::float`,
      n: sql<number>`count(*)::int`,
    })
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

  const [v] = await db
    .select()
    .from(questionnaireVersions)
    .where(eq(questionnaireVersions.areaId, areaId))
    .orderBy(desc(questionnaireVersions.version))
    .limit(1);
  const qs = v ? await db.select().from(questions).where(eq(questions.versionId, v.id)) : [];
  const label = new Map(qs.map((q) => [q.key, q.textPt]));

  return rows
    .map((r) => ({ key: r.key, text: label.get(r.key) ?? r.key, n: r.n, avg: r.avg, is: isFromAverage(r.avg) }))
    .sort((a, b) => (a.is ?? 0) - (b.is ?? 0));
}

/** Últimos 12 meses do IS por área (para o gráfico). */
export async function getTrend(month: string, s: Session) {
  const allowed = await allowedAreaIds(s);
  const months = Array.from({ length: 12 }, (_, i) => shiftMonth(month, i - 11));
  const stats = await Promise.all(months.map((m) => areaStats(m, allowed)));
  return { months, stats };
}
