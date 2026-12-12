import Link from "next/link";
import { and, asc, desc, eq, gte, inArray, lt, sql, type SQL } from "drizzle-orm";
import { ChevronRight, ClipboardList, Download, MessageSquareText, Phone } from "lucide-react";
import { db, responses, areas, touchpoints, comments } from "@/db";
import { requireSession } from "@/lib/auth";
import { allowedAreaIds } from "@/lib/dashboard";
import { currentMonthMaputo, monthRangeUtc, shiftMonth } from "@/lib/metrics";
import { PageTop } from "@/components/page-top";
import { Empty, MonthPicker, Pill, Segmented, Stars, btnOutline, fmtAgo, fmtAvg, fmtDate, fmtTime } from "@/components/ui";
import { SelectParam } from "@/components/filters";

export const dynamic = "force-dynamic";
const shortArea = (slug: string, name: string) => (slug === "restaurante" ? "Restaurante" : slug === "spa" ? "Health Club & Spa" : name);
type SP = { m?: string; area?: string; tipo?: string; ponto?: string };

export default async function Responses({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await requireSession();
  const sp = await searchParams;
  const now = currentMonthMaputo();
  const month = sp.m && /^\d{4}-\d{2}$/.test(sp.m) && sp.m <= now ? sp.m : now;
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
      hasComment: sql<boolean>`${comments.id} is not null`,
    })
    .from(responses)
    .innerJoin(areas, eq(responses.areaId, areas.id))
    .leftJoin(touchpoints, eq(responses.touchpointId, touchpoints.id))
    .leftJoin(comments, eq(comments.responseId, responses.id))
    .where(and(...where))
    .orderBy(desc(responses.submittedAt))
    .limit(500);

  const qs = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, m: month, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/painel/respostas?${p.toString()}`;
  };

  return (
    <>
      <PageTop crumbs={[{ label: "Painel", href: "/painel" }, { label: "Respostas" }]} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-deep mb-2">Hóspedes</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-brand">Respostas</h1>
          <p className="mt-2 text-lg text-brand/70">{rows.length} respostas com os filtros actuais</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <MonthPicker month={month} prev={shiftMonth(month, -1)} next={month < now ? shiftMonth(month, 1) : null} hrefFor={(x) => qs({ m: x })} />
          <a href={`/api/admin/export?m=${month}`} className={btnOutline}><Download className="w-4 h-4" /> Exportar Excel</a>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Segmented
          value={tipo}
          hrefFor={(v) => qs({ tipo: v === "todas" ? undefined : v })}
          options={[
            { value: "todas", label: "Todas" },
            { value: "negativas", label: "Negativas" },
            { value: "suspeitas", label: "Suspeitas" },
          ]}
        />
        <SelectParam name="area" allLabel="Todas as áreas" options={areaList.map((a) => ({ value: a.slug, label: shortArea(a.slug, a.namePt) }))} />
        <SelectParam name="ponto" allLabel="Todos os pontos de contacto" options={tpList.map((t) => ({ value: t.code, label: t.name }))} />
      </div>

      <div className="mt-6 card overflow-hidden">
        {rows.length === 0 ? (
          <Empty icon={ClipboardList} title="Nenhuma resposta encontrada" text="Experimente mudar o mês ou os filtros." />
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-ivory text-left text-xs uppercase tracking-wider text-brand-soft">
                <th className="font-medium py-5 pl-6 sm:pl-8">Área</th>
                <th className="font-medium py-5 hidden md:table-cell">Ponto de contacto</th>
                <th className="font-medium py-5">Avaliação</th>
                <th className="font-medium py-5 hidden sm:table-cell">NPS</th>
                <th className="font-medium py-5 hidden md:table-cell">Data</th>
                <th className="py-5 pr-6" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line hover:bg-cream-2/60">
                  <td className="py-4 pl-6 sm:pl-8">
                    <Link href={`/painel/respostas/${r.id}`} className="font-semibold text-brand">{shortArea(r.slug, r.area)}</Link>
                    <div className="mt-1 flex items-center gap-2 text-sm text-brand-soft">
                      <span>{r.locale.toUpperCase()}</span>
                      {r.hasComment && <MessageSquareText className="w-3.5 h-3.5" aria-label="Com comentário" />}
                      {r.consent && <Phone className="w-3.5 h-3.5 text-gold-deep" aria-label="Pede contacto" />}
                      {r.negative && <Pill tone="red">Negativa</Pill>}
                    </div>
                  </td>
                  <td className="py-4 text-brand hidden md:table-cell">{r.tp ?? <span className="text-brand-soft">QR geral</span>}</td>
                  <td className="py-4">
                    <Stars value={r.avg} />
                    <p className="text-sm text-brand-soft mt-0.5">{fmtAvg(r.avg)} em 5</p>
                  </td>
                  <td className="py-4 hidden sm:table-cell font-semibold text-brand tabular">{r.nps ?? "–"}</td>
                  <td className="py-4 hidden md:table-cell whitespace-nowrap">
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
        )}
      </div>
    </>
  );
}
