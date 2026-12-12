"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, comments, responses } from "@/db";
import { requireSession } from "@/lib/auth";
import { allowedAreaIds } from "@/lib/dashboard";

export async function setHandled(formData: FormData) {
  const s = await requireSession();
  const id = Number(formData.get("id"));
  const handled = formData.get("handled") === "1";
  if (!Number.isFinite(id)) return;
  const allowed = await allowedAreaIds(s);
  if (allowed) {
    const [row] = await db
      .select({ areaId: responses.areaId })
      .from(comments)
      .innerJoin(responses, eq(comments.responseId, responses.id))
      .where(eq(comments.id, id));
    if (!row || !allowed.includes(row.areaId)) return;
  }
  await db.update(comments).set({ handled, handledAt: handled ? new Date() : null }).where(eq(comments.id, id));
  revalidatePath("/painel", "layout");
}
