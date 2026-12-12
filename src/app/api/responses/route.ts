import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createHash } from "crypto";
import { and, eq, gte, sql } from "drizzle-orm";
import { db, responses, answers, comments, touchpoints } from "@/db";
import { getPublishedQuestionnaire } from "@/lib/questionnaire";
import { average, isNegativeResponse, toneFromAverage } from "@/lib/metrics";
import { sendNegativeAlert } from "@/lib/alerts";
import { baseUrlFrom } from "@/lib/base-url";

export const runtime = "nodejs";

const Body = z.object({
  areaSlug: z.string().min(1).max(40),
  locale: z.enum(["pt", "en"]),
  touchpointCode: z.string().max(40).optional().nullable(),
  deviceId: z.string().min(8).max(80),
  startedAt: z.number().int(),
  answers: z
    .array(
      z.object({
        questionKey: z.string().max(60),
        rating: z.number().int().min(1).max(5).optional(),
        nps: z.number().int().min(0).max(10).optional(),
        choice: z.string().max(60).optional(),
      }),
    )
    .max(40),
  comment: z.string().max(3000).optional(),
  contact: z
    .object({
      consent: z.boolean(),
      name: z.string().max(120).optional(),
      email: z.string().max(160).optional(),
      room: z.string().max(20).optional(),
    })
    .optional(),
  website: z.string().optional(), // honeypot
});

const DEVICE_WINDOW_H = 12;
const IP_LIMIT_PER_HOUR = 30;
const MIN_DURATION_MS = 8000;

export async function POST(req: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ code: "invalid" }, { status: 400 });
  }
  if (body.website) return NextResponse.json({ code: "invalid" }, { status: 400 });

  const q = await getPublishedQuestionnaire(body.areaSlug);
  if (!q) return NextResponse.json({ code: "area_not_found" }, { status: 404 });

  const byKey = new Map(q.questions.map((x) => [x.key, x]));
  const given = new Map(body.answers.map((a) => [a.questionKey, a]));

  // validação das perguntas obrigatórias e do tipo de cada resposta
  for (const question of q.questions) {
    const a = given.get(question.key);
    if (question.type === "TEXT") continue;
    const has =
      (question.type === "RATING" && a?.rating != null) ||
      (question.type === "NPS" && a?.nps != null) ||
      (question.type === "CHOICE" && !!a?.choice && (question.options ?? []).some((o) => o.value === a.choice));
    if (question.required && !has) {
      return NextResponse.json({ code: "missing", key: question.key }, { status: 422 });
    }
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "0.0.0.0";
  const ipHash = createHash("sha256")
    .update(ip + (process.env.IP_HASH_SALT ?? ""))
    .digest("hex");

  const since12h = new Date(Date.now() - DEVICE_WINDOW_H * 3600 * 1000);
  const [dup] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(responses)
    .where(
      and(eq(responses.deviceId, body.deviceId), eq(responses.areaId, q.area.id), gte(responses.submittedAt, since12h)),
    );
  if (dup.n > 0) return NextResponse.json({ code: "limit" }, { status: 429 });

  const since1h = new Date(Date.now() - 3600 * 1000);
  const [ipCount] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(responses)
    .where(and(eq(responses.ipHash, ipHash), gte(responses.submittedAt, since1h)));
  if (ipCount.n >= IP_LIMIT_PER_HOUR) return NextResponse.json({ code: "limit" }, { status: 429 });

  const ratings: number[] = [];
  let overall: number | null = null;
  let npsScore: number | null = null;
  for (const a of body.answers) {
    const question = byKey.get(a.questionKey);
    if (!question) continue;
    if (question.type === "RATING" && a.rating != null) {
      ratings.push(a.rating);
      if (question.isOverall) overall = a.rating;
    }
    if (question.type === "NPS" && a.nps != null) npsScore = a.nps;
  }
  const avg = average(ratings);
  const durationMs = Math.max(0, Date.now() - body.startedAt);

  let touchpointId: number | null = null;
  if (body.touchpointCode) {
    const [tp] = await db.select().from(touchpoints).where(eq(touchpoints.code, body.touchpointCode));
    touchpointId = tp?.id ?? null;
  }

  const consent = !!body.contact?.consent;
  const commentText = body.comment?.trim();

  const negative = isNegativeResponse(avg, overall, q.area.alertThreshold);
  const suspicious = durationMs < MIN_DURATION_MS;
  const newId = await db.transaction(async (tx) => {
    const [r] = await tx
      .insert(responses)
      .values({
        areaId: q.area.id,
        versionId: q.version.id,
        touchpointId,
        locale: body.locale,
        deviceId: body.deviceId,
        ipHash,
        durationMs,
        suspicious,
        ratingAvg: avg,
        npsScore,
        isNegative: negative,
        contactConsent: consent,
        contactName: consent ? body.contact?.name?.trim() || null : null,
        contactEmail: consent ? body.contact?.email?.trim() || null : null,
        contactRoom: consent ? body.contact?.room?.trim() || null : null,
      })
      .returning({ id: responses.id });

    const rows = body.answers
      .filter((a) => byKey.has(a.questionKey) && byKey.get(a.questionKey)!.type !== "TEXT")
      .map((a) => ({
        responseId: r.id,
        questionId: byKey.get(a.questionKey)!.id,
        questionKey: a.questionKey,
        rating: a.rating ?? null,
        nps: a.nps ?? null,
        choice: a.choice ?? null,
      }));
    if (rows.length) await tx.insert(answers).values(rows);
    if (commentText) await tx.insert(comments).values({ responseId: r.id, text: commentText, tone: toneFromAverage(avg) });
    return r.id;
  });

  // alerta por e-mail depois de responder ao cliente (não atrasa o envio)
  if (negative && !suspicious) {
    const base = baseUrlFrom(req);
    after(() => sendNegativeAlert(newId, base));
  }

  return NextResponse.json({ ok: true, showReviewLinks: (overall ?? avg ?? 0) >= 4 }, { status: 201 });
}
