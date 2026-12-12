import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, comments, responses, areas } from "@/db";
import { requireSession } from "@/lib/auth";
import { allowedAreaIds, getOverview, getQuestionResults, getTrend } from "@/lib/dashboard";
import { currentMonthMaputo, isFromAverage, shiftMonth } from "@/lib/metrics";
import { getTraffic } from "@/lib/questionnaire";
import { AdminShell, LightChip, MonthNav, fmtDelta, fmtNps, fmtPct, lightStyle } from "@/components/admin";
import { TrendChart } from "@/components/trend-chart";

export const dynamic = "force-dynamic";

export default async function Overview({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const s = await requireSession();
  const now = currentMonthMaputo();
  const { m } = await searchParams;
  const month = m && /^\d{4}-\d{2}$/.test(m) && m <= now ? m : now;
  const traffic = await getTraffic();
  const [{ cards, global }, trend] = await Promise.all([getOverview(month, s, traffic), getTrend(month, s)]);
  const perQuestion = await Promise.all(cards.map((c) => getQuestionResults(month, c.id)));

  const allowed = await allowedAreaIds(s);
  const negatives = await db
    .select({ id: comments.id, text: comments.text, avg: responses.ratingAvg, at: responses.submittedAt, area: areas.namePt })
    .from(comments)
    .innerJoin(responses, eq(comments.responseId, responses.id))
    .innerJoin(areas, eq(responses.areaId, areas.id))
    .where(and(eq(comments.tone, "NEGATIVE"), eq(comments.handled, false), allowed ? inArray(responses.areaId, allowed.length ? allowed : [-1]) : undefined))
    .orderBy(desc(responses.submittedAt))
    .limit(5);

  const series = cards.map((c) => ({
    name: c.name,
    values: trend.stats.map((st) => isFromAverage(st.get(c.id)?.avg ?? null)),
  }));

  return (
    <AdminShell name={s.name} active="/painel">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-brand">Visão geral</h1>
          <p className="text-sm text-brand-soft">Índice de satisfação (IS) de 0% a 100% e NPS de −100 a +100.</p>
        </div>
        <div className="flex items-center gap-2">
          <MonthNav month={month} prev={shiftMonth(month, -1)} next={month < now ? shiftMonth(month, 1) : null} basePath="/painel" />
          <a href={`/api/admin/export?m=${month}`} className="rounded-lg bg-brand text-white px-4 py-2 text-sm font-medium hover:bg-brand-dark">
            Exportar Excel
          </a>
        </div>
      </div>

      <section className={`mt-6 rounded-2xl p-6 text-white bg-brand shadow-sm`}>
        <div className="flex flex-wrap items-center gap-x-10 gap-y-4">
          <div>
            <p className="text-sm text-white/70">IS global</p>
            <p className="text-5xl font-semibold tracking-tight">{fmtPct(global.is)}</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-2 text-sm">
            <div><p className="text-white/60">Respostas</p><p className="text-lg font-medium">{global.n}</p></div>
            <div><p className="text-white/60">NPS</p><p className="text-lg font-medium">{fmtNps(global.nps)}</p></div>
            <div><p className="text-white/60">vs mês anterior</p><p className="text-lg font-medium">{fmtDelta(global.deltaPrev)}</p></div>
            <div><p className="text-white/60">vs ano anterior</p><p className="text-lg font-medium">{fmtDelta(global.deltaYear)}</p></div>
          </div>
          <div className="ml-auto"><span className={`inline-block w-3 h-3 rounded-full ${lightStyle[global.light].dot}`} /> <span className="text-sm text-white/80">{lightStyle[global.light].label}</span></div>
        </div>
      </section>

      <section className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.id} className="rounded-2xl bg-white p-5 border border-sand-dark shadow-sm flex flex-col">
            <p className="font-medium text-brand leading-snug min-h-[2.75rem]">{c.name}</p>
            <div className="mt-1"><LightChip light={c.light} /></div>
            <p className="mt-3 text-3xl font-semibold text-brand">{fmtPct(c.is)}</p>
            <p className="text-xs text-brand-soft mt-0.5">{fmtDelta(c.deltaPrev)} vs mês anterior</p>
            <dl className="mt-3 pt-3 border-t border-sand grid grid-cols-2 gap-2 text-xs">
              <div><dt className="text-brand-soft">Respostas</dt><dd className="font-medium text-brand text-sm">{c.n}</dd></div>
              <div><dt className="text-brand-soft">NPS</dt><dd className="font-medium text-brand text-sm">{fmtNps(c.nps)}</dd></div>
            </dl>
          </div>
        ))}
      </section>

      <section className="mt-4 rounded-2xl bg-white p-5 border border-sand-dark shadow-sm">
        <h2 className="font-semibold text-brand">Evolução dos últimos 12 meses</h2>
        <div className="mt-3"><TrendChart months={trend.months} series={series} /></div>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        {cards.map((c, i) => (
          <div key={c.id} className="rounded-2xl bg-white p-5 border border-sand-dark shadow-sm">
            <h2 className="font-semibold text-brand">{c.name} · por pergunta</h2>
            {perQuestion[i].length === 0 ? (
              <p className="mt-3 text-sm text-brand-soft">Sem respostas neste mês.</p>
            ) : (
              <table className="mt-3 w-full text-sm">
                <thead><tr className="text-left text-brand-soft text-xs"><th className="font-normal pb-2">Pergunta</th><th className="font-normal pb-2 text-right">IS</th><th className="font-normal pb-2 text-right">Resp.</th></tr></thead>
                <tbody>
                  {perQuestion[i].map((q) => (
                    <tr key={q.key} className="border-t border-sand">
                      <td className="py-2 pr-3 text-brand">{q.text}</td>
                      <td className="py-2 text-right font-medium">
                        <span className={(q.is ?? 0) < traffic.yellow ? "text-red-600" : (q.is ?? 0) < traffic.green ? "text-amber-700" : "text-emerald-700"}>{fmtPct(q.is)}</span>
                      </td>
                      <td className="py-2 text-right text-brand-soft">{q.n}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ))}
      </section>

      <section className="mt-4 rounded-2xl bg-white p-5 border border-sand-dark shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-brand">Comentários negativos por tratar</h2>
          <Link href="/painel/comentarios?tom=NEGATIVE&estado=aberto" className="text-sm text-brand underline underline-offset-4">Ver todos</Link>
        </div>
        {negatives.length === 0 ? (
          <p className="mt-3 text-sm text-brand-soft">Nenhum comentário negativo por tratar.</p>
        ) : (
          <ul className="mt-3 divide-y divide-sand">
            {negatives.map((n) => (
              <li key={n.id} className="py-3">
                <p className="text-sm text-brand">“{n.text}”</p>
                <p className="text-xs text-brand-soft mt-1">{n.area} · média {n.avg?.toFixed(1) ?? "–"} · {n.at.toLocaleDateString("pt-PT", { timeZone: "Africa/Maputo" })}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminShell>
  );
}
