import Link from "next/link";
import { ArrowRight, Check, ClipboardList, Download, Gauge, Inbox, Phone, QrCode, ThumbsUp } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { allowedAreaIds, getOverview, getTrend, pendingCount, pendingItems } from "@/lib/dashboard";
import { currentMonthMaputo, isFromAverage, shiftMonth, trafficLight } from "@/lib/metrics";
import { getTraffic } from "@/lib/questionnaire";
import { PageTop } from "@/components/page-top";
import { Card, CardHeader, DeltaText, Empty, Kpi, LightChip, LIGHT, MonthPicker, Pill, Stars, btnOutline, btnPrimary, fmtAgo, fmtNps, fmtPct, monthLabel } from "@/components/ui";
import { TrendChart } from "@/components/trend-chart";
import { areaIcon } from "@/components/area-icons";
import { setHandled } from "../actions";

export const dynamic = "force-dynamic";

function greeting() {
  const h = Number(new Date().toLocaleString("en-GB", { timeZone: "Africa/Maputo", hour: "2-digit", hour12: false }));
  return h < 12 ? "Bom dia" : h < 19 ? "Boa tarde" : "Boa noite";
}
function todayLabel() {
  const s = new Date().toLocaleDateString("pt-PT", { timeZone: "Africa/Maputo", weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default async function Overview({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const s = await requireSession();
  const now = currentMonthMaputo();
  const { m } = await searchParams;
  const month = m && /^\d{4}-\d{2}$/.test(m) && m <= now ? m : now;
  const traffic = await getTraffic();
  const allowed = await allowedAreaIds(s);
  const [{ cards, global }, trend, pending, items] = await Promise.all([
    getOverview(month, s, traffic),
    getTrend(month, s),
    pendingCount(allowed),
    pendingItems(allowed, 5),
  ]);
  const series = cards.map((c) => ({ name: c.name, values: trend.stats.map((st) => isFromAverage(st.get(c.id)?.avg ?? null)) }));
  const firstName = s.name.split(" ")[0];
  const mq = (x: string) => `/painel?m=${x}`;

  return (
    <>
      <PageTop crumbs={[{ label: "Painel", href: "/painel" }, { label: "Visão geral" }]} />

      {/* saudação */}
      <section className="rounded-[2rem] border border-line bg-gradient-to-b from-white to-cream p-6 sm:p-10">
        <div className="flex flex-col 2xl:flex-row 2xl:items-end justify-between gap-8">
          <div>
            <span className="inline-flex rounded-full border border-line bg-white px-4 py-1.5 text-sm font-medium text-brand">{todayLabel()}</span>
            <h1 className="mt-5 text-4xl sm:text-5xl font-bold tracking-tight text-brand">
              {greeting()}, <span className="text-gold-deep">{firstName}</span>
            </h1>
            <p className="mt-3 text-lg text-brand/75">Como os clientes avaliaram o Montebelo Indy em {monthLabel(month).toLowerCase()}.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <MonthPicker month={month} prev={shiftMonth(month, -1)} next={month < now ? shiftMonth(month, 1) : null} hrefFor={mq} />
            <a href={`/api/admin/export?m=${month}`} className={btnOutline}>
              <Download className="w-4 h-4" /> Exportar Excel
            </a>
            <Link href="/painel/qr" className={btnPrimary}>
              <QrCode className="w-4 h-4" /> Códigos QR
            </Link>
          </div>
        </div>
      </section>

      {/* indicadores */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Satisfação global" icon={Gauge} value={fmtPct(global.is)} accent={<LightChip light={global.light} />} foot={<DeltaText v={global.deltaPrev} />} />
        <Kpi
          label="Respostas"
          icon={ClipboardList}
          value={global.n}
          foot={<span className="text-brand-soft">{global.prevN} no mês anterior</span>}
        />
        <Kpi
          label="Recomendação (NPS)"
          icon={ThumbsUp}
          value={fmtNps(global.nps)}
          foot={<span className="text-brand-soft">{global.promoters == null ? "Sem respostas" : `${Math.round(global.promoters)}% recomendam com 9 ou 10`}</span>}
        />
        <Kpi
          label="Por tratar"
          icon={Inbox}
          value={pending}
          foot={
            pending ? (
              <Link href="/painel/comentarios?estado=aberto" className="font-semibold text-gold-deep hover:underline">Ver comentários por tratar →</Link>
            ) : (
              <span className="text-brand-soft">Está tudo em dia</span>
            )
          }
        />
      </section>

      {/* áreas + por tratar */}
      <section className="mt-6 grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Satisfação por área" sub="Índice de 0% a 100% · clique para ver o detalhe" />
          <ul className="px-3 pb-3 pt-3">
            {cards.map((c) => {
              const Icon = areaIcon(c.slug);
              return (
                <li key={c.id}>
                  <Link href={`/painel/areas/${c.slug}?m=${month}`} className="flex items-center gap-4 rounded-2xl px-3 py-4 hover:bg-cream-2 transition">
                    <span className="grid place-items-center w-12 h-12 rounded-2xl bg-cream text-gold-deep shrink-0">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold text-brand truncate">{c.name}</p>
                        <p className="text-lg font-bold text-brand tabular">{fmtPct(c.is)}</p>
                      </div>
                      <div className="mt-2 h-2 rounded-full bg-pill overflow-hidden">
                        <div className={`h-full rounded-full ${LIGHT[trafficLight(c.is, c.n, { ...traffic, minResponses: 1 })].bar}`} style={{ width: `${Math.max(0, Math.min(100, c.is ?? 0))}%` }} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-brand-soft">
                        <span>{c.n} respostas</span>
                        <span>NPS {fmtNps(c.nps)}</span>
                        <DeltaText v={c.deltaPrev} suffix="" />
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-brand-soft hidden sm:block" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="xl:col-span-2 flex flex-col">
          <CardHeader
            title="Por tratar"
            sub="Comentários negativos e pedidos de contacto"
            action={
              <Link href="/painel/comentarios?estado=aberto" className="inline-flex items-center gap-1 text-sm font-semibold text-gold-deep hover:underline whitespace-nowrap">
                Ver todos <ArrowRight className="w-4 h-4" />
              </Link>
            }
          />
          {items.length === 0 ? (
            <Empty icon={Check} title="Está tudo em dia" text="Não há comentários negativos nem pedidos de contacto por tratar." />
          ) : (
            <ul className="p-4 grid gap-3">
              {items.map((it) => (
                <li key={it.id} className="rounded-2xl bg-cream-2 border border-line p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone="neutral">{it.slug === "restaurante" ? "Restaurante" : it.slug === "spa" ? "Health Club & Spa" : it.area}</Pill>
                    {it.consent && (
                      <Pill tone="gold"><Phone className="w-3 h-3 mr-1" /> Pede contacto</Pill>
                    )}
                    <span className="ml-auto text-xs text-brand-soft">{fmtAgo(it.at)}</span>
                  </div>
                  <p className="mt-2.5 text-[15px] text-brand line-clamp-3">“{it.text}”</p>
                  <div className="mt-3 flex items-center justify-between">
                    <Stars value={it.avg} />
                    <form action={setHandled}>
                      <input type="hidden" name="id" value={it.id} />
                      <input type="hidden" name="handled" value="1" />
                      <button className="inline-flex items-center gap-1.5 rounded-full bg-white border border-line px-3.5 py-1.5 text-sm font-semibold text-brand hover:border-brand/40">
                        <Check className="w-4 h-4" /> Tratado
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      {/* evolução */}
      <Card className="mt-6">
        <CardHeader title="Evolução da satisfação" sub="Últimos 12 meses, por área" />
        <div className="px-6 pb-6 pt-4">
          <TrendChart months={trend.months} series={series} />
        </div>
      </Card>
    </>
  );
}
