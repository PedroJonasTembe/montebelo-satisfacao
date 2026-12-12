import { revalidatePath } from "next/cache";
import { and, asc, desc, eq, gte, ilike, inArray, lt, type SQL } from "drizzle-orm";
import { db, comments, responses, areas, touchpoints } from "@/db";
import { requireSession } from "@/lib/auth";
import { allowedAreaIds } from "@/lib/dashboard";
import { currentMonthMaputo, monthRangeUtc, shiftMonth } from "@/lib/metrics";
import { AdminShell, MonthNav } from "@/components/admin";

export const dynamic = "force-dynamic";

async function toggleHandled(formData: FormData) {
  "use server";
  const s = await requireSession();
  const id = Number(formData.get("id"));
  const handled = formData.get("handled") === "1";
  const allowed = await allowedAreaIds(s);
  if (allowed) {
    const [row] = await db.select({ areaId: responses.areaId }).from(comments).innerJoin(responses, eq(comments.responseId, responses.id)).where(eq(comments.id, id));
    if (!row || !allowed.includes(row.areaId)) return;
  }
  await db.update(comments).set({ handled, handledAt: handled ? new Date() : null }).where(eq(comments.id, id));
  revalidatePath("/painel/comentarios");
}

const TONE: Record<string, { label: string; cls: string }> = {
  POSITIVE: { label: "Positivo", cls: "bg-emerald-50 text-emerald-800" },
  NEUTRAL: { label: "Neutro", cls: "bg-stone-100 text-stone-700" },
  NEGATIVE: { label: "Negativo", cls: "bg-red-50 text-red-700" },
};

export default async function Comments({
  searchParams,
}: {
  searchParams: Promise<{ m?: string; area?: string; tom?: string; estado?: string; q?: string }>;
}) {
  const s = await requireSession();
  const sp = await searchParams;
  const now = currentMonthMaputo();
  const month = sp.m && /^\d{4}-\d{2}$/.test(sp.m) && sp.m <= now ? sp.m : now;
  const { start, end } = monthRangeUtc(month);
  const allowed = await allowedAreaIds(s);
  const areaList = (await db.select().from(areas).orderBy(asc(areas.sortOrder))).filter((a) => !allowed || allowed.includes(a.id));

  const where: SQL[] = [gte(responses.submittedAt, start), lt(responses.submittedAt, end), eq(responses.suspicious, false)];
  if (allowed) where.push(inArray(responses.areaId, allowed.length ? allowed : [-1]));
  if (sp.area) where.push(eq(areas.slug, sp.area));
  if (sp.tom && TONE[sp.tom]) where.push(eq(comments.tone, sp.tom));
  if (sp.estado === "aberto") where.push(eq(comments.handled, false));
  if (sp.estado === "tratado") where.push(eq(comments.handled, true));
  if (sp.q) where.push(ilike(comments.text, `%${sp.q}%`));

  const rows = await db
    .select({
      id: comments.id,
      text: comments.text,
      tone: comments.tone,
      handled: comments.handled,
      avg: responses.ratingAvg,
      nps: responses.npsScore,
      at: responses.submittedAt,
      locale: responses.locale,
      area: areas.namePt,
      tp: touchpoints.name,
      consent: responses.contactConsent,
      cName: responses.contactName,
      cEmail: responses.contactEmail,
      cRoom: responses.contactRoom,
    })
    .from(comments)
    .innerJoin(responses, eq(comments.responseId, responses.id))
    .innerJoin(areas, eq(responses.areaId, areas.id))
    .leftJoin(touchpoints, eq(responses.touchpointId, touchpoints.id))
    .where(and(...where))
    .orderBy(desc(responses.submittedAt))
    .limit(300);

  const keep = new URLSearchParams(Object.entries({ area: sp.area, tom: sp.tom, estado: sp.estado, q: sp.q }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <AdminShell name={s.name} active="/painel/comentarios">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-brand">Comentários</h1>
          <p className="text-sm text-brand-soft">{rows.length} comentário(s) com os filtros actuais.</p>
        </div>
        <MonthNav month={month} prev={shiftMonth(month, -1)} next={month < now ? shiftMonth(month, 1) : null} basePath="/painel/comentarios" extra={keep ? `&${keep}` : ""} />
      </div>

      <form className="mt-5 flex flex-wrap gap-2 items-end rounded-2xl bg-white p-4 border border-sand-dark shadow-sm text-sm">
        <input type="hidden" name="m" value={month} />
        <label className="grid gap-1 text-brand-soft">Área
          <select name="area" defaultValue={sp.area ?? ""} className="rounded-lg border border-sand-dark px-3 py-2 text-brand bg-white">
            <option value="">Todas</option>
            {areaList.map((a) => <option key={a.slug} value={a.slug}>{a.namePt}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-brand-soft">Tom
          <select name="tom" defaultValue={sp.tom ?? ""} className="rounded-lg border border-sand-dark px-3 py-2 text-brand bg-white">
            <option value="">Todos</option>
            <option value="NEGATIVE">Negativo</option>
            <option value="NEUTRAL">Neutro</option>
            <option value="POSITIVE">Positivo</option>
          </select>
        </label>
        <label className="grid gap-1 text-brand-soft">Estado
          <select name="estado" defaultValue={sp.estado ?? ""} className="rounded-lg border border-sand-dark px-3 py-2 text-brand bg-white">
            <option value="">Todos</option>
            <option value="aberto">Por tratar</option>
            <option value="tratado">Tratados</option>
          </select>
        </label>
        <label className="grid gap-1 text-brand-soft flex-1 min-w-48">Pesquisar
          <input name="q" defaultValue={sp.q ?? ""} placeholder="ex.: limpeza" className="rounded-lg border border-sand-dark px-3 py-2 text-brand" />
        </label>
        <button className="rounded-lg bg-brand text-white px-4 py-2 font-medium">Filtrar</button>
      </form>

      <ul className="mt-4 grid gap-3">
        {rows.length === 0 && <li className="rounded-2xl bg-white p-6 border border-sand-dark text-brand-soft text-sm">Sem comentários.</li>}
        {rows.map((r) => (
          <li key={r.id} className={`rounded-2xl bg-white p-5 border shadow-sm ${r.handled ? "border-sand-dark opacity-70" : "border-sand-dark"}`}>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`rounded-full px-2.5 py-0.5 font-medium ${TONE[r.tone].cls}`}>{TONE[r.tone].label}</span>
              <span className="text-brand font-medium">{r.area}</span>
              <span className="text-brand-soft">· média {r.avg?.toFixed(1) ?? "–"} · NPS {r.nps ?? "–"} · {r.locale.toUpperCase()}{r.tp ? ` · ${r.tp}` : ""}</span>
              <span className="text-brand-soft ml-auto">{r.at.toLocaleString("pt-PT", { timeZone: "Africa/Maputo", dateStyle: "short", timeStyle: "short" })}</span>
            </div>
            <p className="mt-2 text-brand">“{r.text}”</p>
            {r.consent && (
              <p className="mt-2 text-xs rounded-lg bg-gold-soft text-brand px-3 py-2">
                Pede contacto: {[r.cName, r.cEmail, r.cRoom && `quarto ${r.cRoom}`].filter(Boolean).join(" · ")}
              </p>
            )}
            <form action={toggleHandled} className="mt-3">
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="handled" value={r.handled ? "0" : "1"} />
              <button className={`text-xs rounded-lg px-3 py-1.5 border ${r.handled ? "border-sand-dark text-brand-soft" : "border-brand text-brand hover:bg-brand hover:text-white"}`}>
                {r.handled ? "✓ Tratado · reabrir" : "Marcar como tratado"}
              </button>
            </form>
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
