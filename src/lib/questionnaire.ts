import { and, asc, desc, eq } from "drizzle-orm";
import { db, areas, questionnaireVersions, questions, settings } from "@/db";
import { DEFAULT_TRAFFIC, type TrafficConfig } from "./metrics";

export async function getActiveAreas() {
  return db.select().from(areas).where(eq(areas.active, true)).orderBy(asc(areas.sortOrder));
}

export async function getPublishedQuestionnaire(slug: string) {
  const [area] = await db.select().from(areas).where(and(eq(areas.slug, slug), eq(areas.active, true)));
  if (!area) return null;
  const [version] = await db
    .select()
    .from(questionnaireVersions)
    .where(and(eq(questionnaireVersions.areaId, area.id), eq(questionnaireVersions.status, "PUBLISHED")))
    .orderBy(desc(questionnaireVersions.version))
    .limit(1);
  if (!version) return null;
  const qs = await db
    .select()
    .from(questions)
    .where(eq(questions.versionId, version.id))
    .orderBy(asc(questions.sortOrder));
  return { area, version, questions: qs };
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const [row] = await db.select().from(settings).where(eq(settings.key, key));
  return (row?.value as T) ?? fallback;
}

export const getTraffic = () => getSetting<TrafficConfig>("traffic_light", DEFAULT_TRAFFIC);
export const getReviewLinks = () =>
  getSetting<{ google: string; tripadvisor: string }>("review_links", { google: "", tripadvisor: "" });
