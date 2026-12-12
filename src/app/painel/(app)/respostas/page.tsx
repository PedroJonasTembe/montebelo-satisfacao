import Link from "next/link";
import { and, asc, desc, eq, gte, inArray, lt, sql, type SQL } from "drizzle-orm";
import { ChevronRight, ClipboardList, Download, MessageSquareText, Phone } from "lucide-react";
import { db, responses, areas, touchpoints, comments } from "@/db";
import { requireSession } from "@/lib/auth";
import { allowedAreaIds } from "@/lib/dashboard";
import { currentMonthMaputo, monthRangeUtc, shiftMonth } from "@/lib/metrics";
import { PageTop } from "@/components/page-top";
import { Avatar, Empty, MonthPicker, Pager, Pill, Row, Segmented, Stars, fmtAgo, fmtAvg, fmtDate, fmtTime } from "@/components/ui";
import { SelectParam } from "@/components/filters";

export const dynamic = "force-dynamic";
const shortArea = (slug: string, name: string) => (slug === "restaurante" ? "Restaurante" : slug === "spa" ? "Health Club & Spa" : name);
const INITIALS: Record<string, string> = { hotel: "HG", restaurante: "RE", eventos: "EV", spa: "HC" };
const PAGE = 20;
type SP = { m?: string; area?: string; tipo?: string; ponto?: string; page?: string };

export default async function Responses({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await requireSession();
  const sp = await searchParams;
  const now = currentMonthMaputo();
  const month = sp.m && /^\d{4}-\d{2}$/.test(sp.m) && sp.m <= now ? sp.m : now;
  const page = Math.max(1, Number(sp.page) || 1);
  const { start, end } = monthRangeUtc(month);
  const allowed = await allowedAreaIds(s);
  const areaList = (await db.select().from(areas).orderBy(asc(areas.sortOrder))).filter((a) => !allowed || allowed.includes(a.id));
  const tpList = await db.select().from(touchpoints).orderBy(asc(touchpoints.id));
  const tipo = sp.tipo === "negativas" || sp.tipo === "suspeitas" ? sp.tipo : "todas";

  const where: SQL[] = [gte(responses.submittedAt, start), lt(responses.submittedAt, end)];
  if (allowed) where.push(inArray(responses.areaId, allowed.length ? allowed : [-1]));
  if (sp.area) where.push(eq(areas.slug, sp.area));
  if (sp.ponto) where.push(eq(touchpoints.code, sp.ponto));
  if (tipo === "negativas") where.push(eq(responses.isNegative, true), eq(responses.suspicious, false));
  else if (tipo === "suspeitas") where.push(eq(responses.suspicious, true));
  else where.push(eq(responses.suspicious, false));

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(responses)
    .innerJoin(areas, eq(responses.areaId, areas.id))
    .leftJoin(touchpoints, eq(responses.touchpointId, touchpoints.id))
    .where(and(...where));

  const rows = await db
    .select({
      id: responses.id,
      at: responses.submittedAt,
      area: areas.namePt,
      slug: areas.slug,
      tp: touchpoints.name,
      locale: responses.locale,
      avg: responses.ratingAvg,
      nps: responses.npsScore,
      negative: responses.isNegative,
      consent: responses.contactConsent,
      cName: responses.contactName,
      hasComment: sql<boolean>`${comments.id} is not null`,
    })
    .from(responses)
    .innerJoin(areas, eq(responses.areaId, areas.id))
    .leftJoin(touchpoints, eq(responses.touchpointId, touchpoints.id))
    .leftJoin(comments, eq(comments.responseId, responses.id))
    .where(and(...where))
    .orderBy(desc(responses.submittedAt))
    .limit(PAGE)
    .offset((page - 1) * PAGE);

  const qs = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, m: month, page: undefined, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/painel/respostas?${p.toString()}`;
  };

  return (
    <>
      <PageTop crumbs={[{ label: "Painel", href: "/painel" }, { label: "Respostas" }]} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-brand">Respostas</h1>
          <p className="mt-1.5 text-[15px] sm:text-lg text-brand/70">{total} respostas com os filtros actuais</p>
        </div>
        <a href={`/api/admin/export?m=${month}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-white text-brand h-12 px-5 text-[15px] font-semibold hover:border-brand/40">
          <Download className="w-4 h-4" /> Exportar Excel
        </a>
      </div>

      <div className="mt-6 grid gap-3 md:flex md:flex-wrap md:items-center">
        <Segmented
          value={tipo}
          hrefFor={(v) => qs({ tipo: v === "todas" ? undefined : v })}
          options={[
            { value: "todas", label: "Todas" },
            { value: "negativas", label: "Negativas" },
            { value: "suspeitas", label: "Suspeitas" },
          ]}
        />
        <div className="flex flex-wrap gap-3">
          <SelectParam name="area" allLabel="Todas as áreas" options={areaList.map((a) => ({ value: a.slug, label: shortArea(a.slug, a.namePt) }))} />
          <SelectParam name="ponto" allLabel="Todos os locais" options={tpList.map((t) => ({ value: t.code, label: t.name }))} />
          <MonthPicker month={month} prev={shiftMonth(month, -1)} next={month < now ? shiftMonth(month, 1) : null} hrefFor={(x) => qs({ m: x })} />
        </div>
      </div>

      <div className="mt-6 rounded-3xl border border-line bg-white overflow-hidden">
        {rows.length === 0 ? (
          <Empty icon={ClipboardList} title="Nenhuma resposta encontrada" text="Experimente mudar o mês ou os filtros." />
        ) : (
          <>
            <table className="hidden lg:table w-full">
              <thead>
                <tr className="bg-cream-2 text-left text-[15px] text-brand/70 border-b border-line">
                  <th className="font-medium py-5 pl-6">Área</th>
                  <th className="font-medium py-5">Local</th>
                  <th className="font-medium py-5">Avaliação</th>
                  <th className="font-medium py-5">NPS</th>
                  <th className="font-medium py-5">Data</th>
                  <th className="py-5 pr-6" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-line first:border-t-0 hover:bg-cream-2/60">
                    <td className="py-4 pl-6">
                      <Link href={`/painel/respostas/${r.id}`} className="flex items-center gap-4">
                        <Avatar name={r.consent ? r.cName : null} fallback={INITIALS[r.slug] ?? "H"} />
                        <span>
                          <span className="block font-semibold text-brand">{shortArea(r.slug, r.area)}</span>
                          <span className="mt-0.5 flex items-center gap-2 text-sm text-brand-soft">
                            {r.locale.toUpperCase()}
                            {r.hasComment && <MessageSquareText className="w-3.5 h-3.5" aria-label="Com comentário" />}
                            {r.consent && <Phone className="w-3.5 h-3.5 text-gold-deep" aria-label="Pede contacto" />}
                            {r.negative && <Pill tone="red">Negativa</Pill>}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="py-4 text-brand">{r.tp ?? <span className="text-brand-soft">QR geral</span>}</td>
                    <td className="py-4">
                      <Stars value={r.avg} />
                      <p className="text-sm text-brand-soft mt-0.5">{fmtAvg(r.avg)} em 5</p>
                    </td>
                    <td className="py-4 font-semibold text-brand tabular">{r.nps ?? "–"}</td>
                    <td className="py-4 whitespace-nowrap">
                      <p className="text-brand">{fmtDate(r.at)}</p>
                      <p className="text-sm text-brand-soft">{fmtAgo(r.at)} · {fmtTime(r.at)}</p>
                    </td>
                    <td className="py-4 pr-6 text-right">
                      <Link href={`/painel/respostas/${r.id}`} className="inline-grid place-items-center w-9 h-9 rounded-full hover:bg-pill text-brand-soft" aria-label="Ver resposta">
                        <ChevronRight className="w-5 h-5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="lg:hidden divide-y divide-line">
              {rows.map((r) => (
                <li key={r.id} className="px-5 py-5">
                  <Link href={`/painel/respostas/${r.id}`} className="flex items-center gap-3">
                    <Avatar name={r.consent ? r.cName : null} fallback={INITIALS[r.slug] ?? "H"} />
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-brand truncate">{shortArea(r.slug, r.area)}</span>
                      <span className="block text-sm text-brand-soft truncate">{r.consent && r.cName ? r.cName : "Hóspede"} · {r.locale.toUpperCase()}</span>
                    </span>
                    <ChevronRight className="w-5 h-5 text-brand-soft" />
                  </Link>
                  <div className="mt-2">
                    <Row label="Local">{r.tp ?? "QR geral"}</Row>
                    <Row label="Avaliação"><span className="inline-flex items-center gap-2"><Stars value={r.avg} /> {fmtAvg(r.avg)}</span></Row>
                    <Row label="NPS">{r.nps ?? "–"}</Row>
                    <Row label="Data"><span className="block">{fmtDate(r.at)}</span><span className="block text-xs text-brand-soft">{fmtAgo(r.at)}</span></Row>
                    {(r.negative || r.hasComment || r.consent) && (
                      <Row label="Notas">
                        <span className="inline-flex flex-wrap justify-end gap-1.5">
                          {r.negative && <Pill tone="red">Negativa</Pill>}
                          {r.hasComment && <Pill>Comentário</Pill>}
                          {r.consent && <Pill tone="gold">Contacto</Pill>}
                        </span>
                      </Row>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <Pager page={page} total={total} pageSize={PAGE} hrefFor={(p) => qs({ page: String(p) })} />
          </>
        )}
      </div>
    </>
  );
}
