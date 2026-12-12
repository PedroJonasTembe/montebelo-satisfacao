import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ClipboardList, Gauge, MessageSquareText, ThumbsUp, TrendingUp } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { getAreaDetail } from "@/lib/dashboard";
import { currentMonthMaputo, shiftMonth, trafficLight } from "@/lib/metrics";
import { getTraffic } from "@/lib/questionnaire";
import { PageTop } from "@/components/page-top";
import { Card, CardHeader, DeltaText, Empty, Kpi, LightChip, LIGHT, MonthPicker, Pill, Stars, fmtAgo, fmtDelta, fmtNps, fmtPct } from "@/components/ui";
import { TrendChart } from "@/components/trend-chart";
import { areaIcon } from "@/components/area-icons";

export const dynamic = "force-dynamic";

const TONE: Record<string, { label: string; tone: "green" | "neutral" | "red" }> = {
  POSITIVE: { label: "Positivo", tone: "green" },
  NEUTRAL: { label: "Neutro", tone: "neutral" },
  NEGATIVE: { label: "Negativo", tone: "red" },
};

export default async function AreaPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ m?: string }> }) {
  const s = await requireSession();
  const { slug } = await params;
  const now = currentMonthMaputo();
  const { m } = await searchParams;
  const month = m && /^\d{4}-\d{2}$/.test(m) && m <= now ? m : now;
  const traffic = await getTraffic();
  const d = await getAreaDetail(month, slug, s, traffic);
  if (!d) notFound();
  const Icon = areaIcon(slug);

  return (
    <>
      <PageTop crumbs={[{ label: "Painel", href: "/painel" }, { label: "Áreas" }, { label: d.area.namePt }]} />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div className="flex items-center gap-4">
          <span className="grid place-items-center w-16 h-16 rounded-2xl bg-cream text-gold-deep shrink-0">
            <Icon className="w-7 h-7" />
          </span>
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-brand">{d.area.namePt}</h1>
            <p className="mt-1 text-brand/70">{d.area.descPt}</p>
          </div>
        </div>
        <MonthPicker month={month} prev={shiftMonth(month, -1)} next={month < now ? shiftMonth(month, 1) : null} hrefFor={(x) => `/painel/areas/${slug}?m=${x}`} />
      </div>

      <section className="mt-6 grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <Kpi label="Satisfação" icon={Gauge} value={fmtPct(d.is)} accent={<LightChip light={d.light} />} foot={<DeltaText v={d.deltaPrev} suffix="vs mês ant." />} />
        <Kpi label="Respostas" icon={ClipboardList} value={d.n} foot={<span className="text-brand-soft">{d.prevN} no mês anterior</span>} />
        <Kpi label="NPS" icon={ThumbsUp} value={fmtNps(d.nps)} foot={<span className="text-brand-soft">{d.promoters == null ? "Sem respostas" : `${Math.round(d.promoters)}% recomendam`}</span>} />
        <Kpi label="Variação" icon={TrendingUp} value={fmtDelta(d.deltaPrev)} foot={<span className="text-brand-soft">Face ao mês anterior</span>} />
      </section>

      <section className="mt-6 grid gap-4 sm:gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Resultado por pergunta" sub="Da pior para a melhor · é aqui que estão as oportunidades de melhoria" />
          {d.questions.length === 0 ? (
            <Empty icon={ClipboardList} title="Sem respostas neste mês" />
          ) : (
            <ul className="px-6 pb-6 pt-4 grid gap-5">
              {d.questions.map((q, i) => {
                const light = trafficLight(q.is, q.n, { ...traffic, minResponses: 1 });
                return (
                  <li key={q.key}>
                    <div className="flex items-baseline justify-between gap-4">
                      <p className="text-[15px] text-brand"><span className="inline-block w-7 font-semibold text-gold-deep">{String(i + 1).padStart(2, "0")}</span>{q.text}</p>
                      <p className={`font-bold tabular ${LIGHT[light].text}`}>{fmtPct(q.is)}</p>
                    </div>
                    <div className="mt-2 h-2.5 rounded-full bg-pill overflow-hidden">
                      <div className={`h-full rounded-full ${LIGHT[light].bar}`} style={{ width: `${Math.max(2, q.is ?? 0)}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-brand-soft">{q.n} respostas · média {q.avg.toFixed(1).replace(".", ",")} em 5</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title={d.choice?.question ?? "Por serviço"} sub="Quantas respostas e que satisfação em cada serviço" />
          {!d.choice || d.choice.total === 0 ? (
            <Empty icon={ClipboardList} title="Sem respostas neste mês" />
          ) : (
            <table className="w-full mt-4 text-[15px]">
              <thead>
                <tr className="bg-ivory text-left text-xs uppercase tracking-wider text-brand-soft">
                  <th className="font-medium py-3 pl-6">Serviço</th>
                  <th className="font-medium py-3 text-right">Respostas</th>
                  <th className="font-medium py-3 pr-6 text-right">IS</th>
                </tr>
              </thead>
              <tbody>
                {d.choice.items.map((it) => (
                  <tr key={it.label} className="border-t border-line">
                    <td className="py-3.5 pl-6 text-brand">{it.label}</td>
                    <td className="py-3.5 text-right text-brand tabular">
                      {it.n} <span className="text-xs text-brand-soft">({Math.round(it.share)}%)</span>
                    </td>
                    <td className="py-3.5 pr-6 text-right font-semibold text-brand tabular">{it.n ? fmtPct(it.is) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Evolução" sub="Satisfação nos últimos 12 meses" />
          <div className="px-6 pb-6 pt-4">
            <TrendChart months={d.trend.map((t) => t.m)} series={[{ name: d.area.namePt, values: d.trend.map((t) => t.is) }]} height={300} width={560} />
          </div>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader
            title="Comentários do mês"
            action={
              <Link href={`/painel/comentarios?area=${slug}&m=${month}`} className="inline-flex items-center gap-1 text-sm font-semibold text-gold-deep hover:underline whitespace-nowrap">
                Ver todos <ArrowRight className="w-4 h-4" />
              </Link>
            }
          />
          {d.recent.length === 0 ? (
            <Empty icon={MessageSquareText} title="Sem comentários neste mês" />
          ) : (
            <ul className="p-4 grid gap-2">
              {d.recent.map((c) => (
                <li key={c.id} className="rounded-2xl px-3 py-3 hover:bg-cream-2">
                  <div className="flex items-center gap-2">
                    <Pill tone={TONE[c.tone].tone}>{TONE[c.tone].label}</Pill>
                    <Stars value={c.avg} />
                    <span className="ml-auto text-xs text-brand-soft">{fmtAgo(c.at)}</span>
                  </div>
                  <p className="mt-2 text-[15px] text-brand line-clamp-2">“{c.text}”</p>
                  {c.tp && <p className="mt-1 text-xs text-brand-soft">{c.tp}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </>
  );
}
