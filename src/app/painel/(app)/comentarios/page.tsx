import Link from "next/link";
import { and, asc, desc, eq, gte, ilike, inArray, lt, or, sql, type SQL } from "drizzle-orm";
import { ChevronRight, MessageSquareText, Phone } from "lucide-react";
import { db, comments, responses, areas, touchpoints } from "@/db";
import { requireSession } from "@/lib/auth";
import { allowedAreaIds } from "@/lib/dashboard";
import { currentMonthMaputo, monthRangeUtc, shiftMonth } from "@/lib/metrics";
import { PageTop } from "@/components/page-top";
import { Avatar, Empty, MonthPicker, Pager, Pill, Row, Segmented, Stars, fmtAgo, fmtDate } from "@/components/ui";
import { RefreshButton, SearchInput, SelectParam } from "@/components/filters";
import { HandledToggle } from "@/components/handled-toggle";

export const dynamic = "force-dynamic";

const TONE: Record<string, { label: string; tone: "green" | "neutral" | "red" }> = {
  POSITIVE: { label: "Positivo", tone: "green" },
  NEUTRAL: { label: "Neutro", tone: "neutral" },
  NEGATIVE: { label: "Negativo", tone: "red" },
};
const shortArea = (slug: string, name: string) => (slug === "restaurante" ? "Restaurante" : slug === "spa" ? "Health Club & Spa" : name);
const INITIALS: Record<string, string> = { hotel: "HG", restaurante: "RE", eventos: "EV", spa: "HC" };
const PAGE = 20;

type SP = { m?: string; area?: string; tom?: string; estado?: string; q?: string; page?: string };

export default async function Comments({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await requireSession();
  const sp = await searchParams;
  const now = currentMonthMaputo();
  const month = sp.m && /^\d{4}-\d{2}$/.test(sp.m) && sp.m <= now ? sp.m : now;
  const page = Math.max(1, Number(sp.page) || 1);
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
  const listTotal = estado === "aberto" ? counts.aberto : estado === "tratado" ? counts.tratado : counts.total;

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
    .limit(PAGE)
    .offset((page - 1) * PAGE);

  const qs = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, m: month, page: undefined, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/painel/comentarios?${p.toString()}`;
  };
  const who = (r: (typeof rows)[number]) => (r.consent && r.cName ? r.cName : "Hóspede");
  const sub = (r: (typeof rows)[number]) => (r.consent && r.cEmail ? r.cEmail : `${r.tp ?? "QR geral"} · ${r.locale.toUpperCase()}`);

  return (
    <>
      <PageTop crumbs={[{ label: "Painel", href: "/painel" }, { label: "Comentários" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-brand">Comentários</h1>
          <p className="mt-1.5 text-[15px] sm:text-lg text-brand/70">
            {counts.total} comentários {month === now ? "neste mês" : "no mês escolhido"} · {counts.aberto} por tratar
          </p>
        </div>
        <RefreshButton />
      </div>

      <div className="mt-6 grid gap-3 md:flex md:flex-wrap md:items-center">
        <SearchInput placeholder="Procurar no texto dos comentários" />
        <Segmented
          value={estado}
          hrefFor={(v) => qs({ estado: v === "todos" ? undefined : v })}
          options={[
            { value: "todos", label: "Todos" },
            { value: "aberto", label: `Por tratar · ${counts.aberto}` },
            { value: "tratado", label: "Tratados" },
          ]}
        />
        <div className="flex flex-wrap gap-3">
          <SelectParam name="area" allLabel="Todas as áreas" options={areaList.map((a) => ({ value: a.slug, label: shortArea(a.slug, a.namePt) }))} />
          <SelectParam name="tom" allLabel="Todos os tons" options={[{ value: "NEGATIVE", label: "Negativos" }, { value: "NEUTRAL", label: "Neutros" }, { value: "POSITIVE", label: "Positivos" }]} />
          <MonthPicker month={month} prev={shiftMonth(month, -1)} next={month < now ? shiftMonth(month, 1) : null} hrefFor={(x) => qs({ m: x })} />
        </div>
      </div>

      <div className="mt-6 rounded-3xl border border-line bg-white overflow-hidden">
        {rows.length === 0 ? (
          <Empty icon={MessageSquareText} title="Nenhum comentário encontrado" text="Experimente mudar o mês ou os filtros." />
        ) : (
          <>
            {/* computador: tabela */}
            <table className="hidden lg:table w-full">
              <thead>
                <tr className="bg-cream-2 text-left text-[15px] text-brand/70 border-b border-line">
                  <th className="font-medium py-5 pl-6">Hóspede e comentário</th>
                  <th className="font-medium py-5">Área</th>
                  <th className="font-medium py-5">Avaliação</th>
                  <th className="font-medium py-5">Data</th>
                  <th className="font-medium py-5 pr-6 text-right">Tratado</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-line align-top first:border-t-0">
                    <td className="py-5 pl-6 pr-6 max-w-xl">
                      <div className="flex gap-4">
                        <Avatar name={r.consent ? r.cName : null} fallback={INITIALS[r.slug] ?? "H"} />
                        <div className="min-w-0">
                          <p className="font-semibold text-brand">{who(r)}</p>
                          <p className="text-sm text-brand-soft">{sub(r)}</p>
                          <Link href={`/painel/respostas/${r.rid}`} className="mt-2 block text-[15px] text-brand hover:underline underline-offset-4 decoration-sand-dark">“{r.text}”</Link>
                          {r.consent && (
                            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-xs font-semibold text-gold-deep">
                              <Phone className="w-3 h-3" /> Pede contacto{r.cRoom ? ` · quarto ${r.cRoom}` : ""}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-5 pr-4"><Pill>{shortArea(r.slug, r.area)}</Pill></td>
                    <td className="py-5 pr-4">
                      <Stars value={r.avg} />
                      <div className="mt-1.5"><Pill tone={TONE[r.tone].tone}>{TONE[r.tone].label}</Pill></div>
                    </td>
                    <td className="py-5 pr-4 whitespace-nowrap">
                      <p className="text-[15px] text-brand">{fmtDate(r.at)}</p>
                      <p className="text-sm text-brand-soft">{fmtAgo(r.at)}</p>
                    </td>
                    <td className="py-5 pr-6 text-right"><HandledToggle id={r.id} handled={r.handled} label={false} /></td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* telemóvel: cartões rótulo → valor */}
            <ul className="lg:hidden divide-y divide-line">
              {rows.map((r) => (
                <li key={r.id} className="px-5 py-5">
                  <Link href={`/painel/respostas/${r.rid}`} className="flex items-center gap-3">
                    <Avatar name={r.consent ? r.cName : null} fallback={INITIALS[r.slug] ?? "H"} />
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-brand truncate">{who(r)}</span>
                      <span className="block text-sm text-brand-soft truncate">{sub(r)}</span>
                    </span>
                    <ChevronRight className="w-5 h-5 text-brand-soft" />
                  </Link>
                  <p className="mt-3 text-[15px] text-brand">“{r.text}”</p>
                  <div className="mt-2">
                    <Row label="Área"><Pill>{shortArea(r.slug, r.area)}</Pill></Row>
                    <Row label="Avaliação"><span className="inline-flex items-center gap-2"><Stars value={r.avg} /><Pill tone={TONE[r.tone].tone}>{TONE[r.tone].label}</Pill></span></Row>
                    <Row label="Data"><span className="block">{fmtDate(r.at)}</span><span className="block text-xs text-brand-soft">{fmtAgo(r.at)}</span></Row>
                    {r.consent && <Row label="Contacto"><span className="text-gold-deep font-semibold">{r.cRoom ? `Quarto ${r.cRoom}` : "Sim"}</span></Row>}
                    <Row label="Tratado"><HandledToggle id={r.id} handled={r.handled} label={false} /></Row>
                  </div>
                </li>
              ))}
            </ul>
            <Pager page={page} total={listTotal} pageSize={PAGE} hrefFor={(p) => qs({ page: String(p) })} />
          </>
        )}
      </div>
    </>
  );
}
