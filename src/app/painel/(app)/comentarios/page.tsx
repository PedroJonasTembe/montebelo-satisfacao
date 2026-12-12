import Link from "next/link";
import { and, asc, desc, eq, gte, ilike, inArray, lt, or, sql, type SQL } from "drizzle-orm";
import { Check, MessageSquareText, Phone, RotateCcw } from "lucide-react";
import { db, comments, responses, areas, touchpoints } from "@/db";
import { requireSession } from "@/lib/auth";
import { allowedAreaIds } from "@/lib/dashboard";
import { currentMonthMaputo, monthRangeUtc, shiftMonth } from "@/lib/metrics";
import { PageTop } from "@/components/page-top";
import { Empty, MonthPicker, Pill, Segmented, Stars, fmtAgo, fmtDate, fmtTime } from "@/components/ui";
import { RefreshButton, SearchInput, SelectParam } from "@/components/filters";
import { setHandled } from "../../actions";

export const dynamic = "force-dynamic";

const TONE: Record<string, { label: string; tone: "green" | "neutral" | "red" }> = {
  POSITIVE: { label: "Positivo", tone: "green" },
  NEUTRAL: { label: "Neutro", tone: "neutral" },
  NEGATIVE: { label: "Negativo", tone: "red" },
};
const shortArea = (slug: string, name: string) => (slug === "restaurante" ? "Restaurante" : slug === "spa" ? "Health Club & Spa" : name);

type SP = { m?: string; area?: string; tom?: string; estado?: string; q?: string };

export default async function Comments({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await requireSession();
  const sp = await searchParams;
  const now = currentMonthMaputo();
  const month = sp.m && /^\d{4}-\d{2}$/.test(sp.m) && sp.m <= now ? sp.m : now;
  const { start, end } = monthRangeUtc(month);
  const allowed = await allowedAreaIds(s);
  const areaList = (await db.select().from(areas).orderBy(asc(areas.sortOrder))).filter((a) => !allowed || allowed.includes(a.id));
  const estado = sp.estado === "aberto" || sp.estado === "tratado" ? sp.estado : "todos";

  const base: SQL[] = [gte(responses.submittedAt, start), lt(responses.submittedAt, end), eq(responses.suspicious, false)];
  if (allowed) base.push(inArray(responses.areaId, allowed.length ? allowed : [-1]));
  if (sp.area) base.push(eq(areas.slug, sp.area));
  if (sp.tom && TONE[sp.tom]) base.push(eq(comments.tone, sp.tom));
  if (sp.q) base.push(ilike(comments.text, `%${sp.q}%`));
  const pendingCond = and(eq(comments.handled, false), or(eq(comments.tone, "NEGATIVE"), eq(responses.contactConsent, true)))!;
  const where = [...base];
  if (estado === "aberto") where.push(pendingCond);
  if (estado === "tratado") where.push(eq(comments.handled, true));

  const [counts] = await db
    .select({
      total: sql<number>`count(*)::int`,
      aberto: sql<number>`count(*) filter (where ${pendingCond})::int`,
      tratado: sql<number>`count(*) filter (where ${comments.handled})::int`,
    })
    .from(comments)
    .innerJoin(responses, eq(comments.responseId, responses.id))
    .innerJoin(areas, eq(responses.areaId, areas.id))
    .where(and(...base));

  const rows = await db
    .select({
      id: comments.id,
      text: comments.text,
      tone: comments.tone,
      handled: comments.handled,
      avg: responses.ratingAvg,
      at: responses.submittedAt,
      locale: responses.locale,
      area: areas.namePt,
      slug: areas.slug,
      tp: touchpoints.name,
      rid: responses.id,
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

  const qs = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, m: month, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/painel/comentarios?${p.toString()}`;
  };

  return (
    <>
      <PageTop crumbs={[{ label: "Painel", href: "/painel" }, { label: "Comentários" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-deep mb-2">Hóspedes</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-brand">Comentários</h1>
          <p className="mt-2 text-lg text-brand/70">
            {counts.total} comentários {month === now ? "neste mês" : "no mês escolhido"} · {counts.aberto} por tratar
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <MonthPicker month={month} prev={shiftMonth(month, -1)} next={month < now ? shiftMonth(month, 1) : null} hrefFor={(x) => qs({ m: x })} />
          <RefreshButton />
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <SearchInput placeholder="Procurar no texto dos comentários" />
        <Segmented
          value={estado}
          hrefFor={(v) => qs({ estado: v === "todos" ? undefined : v })}
          options={[
            { value: "todos", label: `Todos · ${counts.total}` },
            { value: "aberto", label: `Por tratar · ${counts.aberto}` },
            { value: "tratado", label: `Tratados · ${counts.tratado}` },
          ]}
        />
        <SelectParam name="area" allLabel="Todas as áreas" options={areaList.map((a) => ({ value: a.slug, label: shortArea(a.slug, a.namePt) }))} />
        <SelectParam
          name="tom"
          allLabel="Todos os tons"
          options={[
            { value: "NEGATIVE", label: "Negativos" },
            { value: "NEUTRAL", label: "Neutros" },
            { value: "POSITIVE", label: "Positivos" },
          ]}
        />
      </div>

      <div className="mt-6 card overflow-hidden">
        {rows.length === 0 ? (
          <Empty icon={MessageSquareText} title="Nenhum comentário encontrado" text="Experimente mudar o mês ou os filtros." />
        ) : (
          <>
            {/* computador: tabela */}
            <table className="hidden lg:table w-full">
              <thead>
                <tr className="bg-ivory text-left text-xs uppercase tracking-wider text-brand-soft">
                  <th className="font-medium py-5 pl-8">Comentário</th>
                  <th className="font-medium py-5">Área</th>
                  <th className="font-medium py-5">Avaliação</th>
                  <th className="font-medium py-5">Data</th>
                  <th className="font-medium py-5 pr-8 text-right">Estado</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className={`border-t border-line align-top ${r.handled ? "opacity-60" : ""}`}>
                    <td className="py-5 pl-8 pr-6 max-w-xl">
                      <Link href={`/painel/respostas/${r.rid}`} className="text-[15px] text-brand hover:underline decoration-sand-dark underline-offset-4">“{r.text}”</Link>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-brand-soft">
                        <span>{r.locale.toUpperCase()}</span>
                        {r.tp && <span>· {r.tp}</span>}
                        {r.consent && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-cream text-gold-deep px-2.5 py-0.5 text-xs font-semibold">
                            <Phone className="w-3 h-3" /> {[r.cName, r.cEmail, r.cRoom && `quarto ${r.cRoom}`].filter(Boolean).join(" · ")}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-5 pr-4"><Pill>{shortArea(r.slug, r.area)}</Pill></td>
                    <td className="py-5 pr-4">
                      <Stars value={r.avg} />
                      <div className="mt-1.5"><Pill tone={TONE[r.tone].tone}>{TONE[r.tone].label}</Pill></div>
                    </td>
                    <td className="py-5 pr-4 whitespace-nowrap">
                      <p className="text-[15px] text-brand">{fmtDate(r.at)}</p>
                      <p className="text-sm text-brand-soft">{fmtAgo(r.at)} · {fmtTime(r.at)}</p>
                    </td>
                    <td className="py-5 pr-8 text-right">
                      <HandledButton id={r.id} handled={r.handled} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* telemóvel: cartões */}
            <ul className="lg:hidden divide-y divide-line">
              {rows.map((r) => (
                <li key={r.id} className={`p-5 ${r.handled ? "opacity-60" : ""}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill>{shortArea(r.slug, r.area)}</Pill>
                    <Pill tone={TONE[r.tone].tone}>{TONE[r.tone].label}</Pill>
                    <span className="ml-auto text-xs text-brand-soft">{fmtAgo(r.at)}</span>
                  </div>
                  <Link href={`/painel/respostas/${r.rid}`} className="block mt-3 text-[15px] text-brand">“{r.text}”</Link>
                  {r.consent && (
                    <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-cream text-gold-deep px-2.5 py-1 text-xs font-semibold">
                      <Phone className="w-3 h-3" /> {[r.cName, r.cEmail, r.cRoom && `quarto ${r.cRoom}`].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  <div className="mt-3 flex items-center justify-between">
                    <Stars value={r.avg} />
                    <HandledButton id={r.id} handled={r.handled} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}

function HandledButton({ id, handled }: { id: number; handled: boolean }) {
  return (
    <form action={setHandled} className="inline-block">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="handled" value={handled ? "0" : "1"} />
      {handled ? (
        <button className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 text-emerald-800 px-4 py-2 text-sm font-semibold hover:bg-emerald-100" title="Reabrir">
          <Check className="w-4 h-4" /> Tratado <RotateCcw className="w-3.5 h-3.5 ml-1 opacity-60" />
        </button>
      ) : (
        <button className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-brand hover:bg-brand hover:text-white hover:border-brand transition">
          <Check className="w-4 h-4" /> Marcar tratado
        </button>
      )}
    </form>
  );
}
