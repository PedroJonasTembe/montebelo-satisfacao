import Link from "next/link";
import { ArrowRight, Check, ClipboardList, Download, Gauge, Inbox, QrCode, ThumbsUp } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { allowedAreaIds, getOverview, getTrend, latestResponses, pendingByArea, pendingCount } from "@/lib/dashboard";
import { currentMonthMaputo, isFromAverage, shiftMonth, trafficLight } from "@/lib/metrics";
import { getTraffic } from "@/lib/questionnaire";
import { PageTop } from "@/components/page-top";
import { Card, CardHeader, DeltaText, Empty, Kpi, LightChip, LIGHT, MonthPicker, fmtAvg, fmtNps, fmtPct, fmtTime, monthLabel } from "@/components/ui";
import { TrendChart } from "@/components/trend-chart";
import { areaIcon } from "@/components/area-icons";

export const dynamic = "force-dynamic";

function greeting() {
  const h = Number(new Date().toLocaleString("en-GB", { timeZone: "Africa/Maputo", hour: "2-digit", hour12: false }));
  return h < 12 ? "Bom dia" : h < 19 ? "Boa tarde" : "Boa noite";
}
const maputoDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Maputo" });
function todayLabel() {
  const s = new Date().toLocaleDateString("pt-PT", { timeZone: "Africa/Maputo", weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const shortName = (slug: string, name: string) => (slug === "restaurante" ? "Restaurante" : slug === "spa" ? "Health Club & Spa" : name);
const INITIALS: Record<string, string> = { hotel: "HG", restaurante: "RE", eventos: "EV", spa: "HC" };

export default async function Overview({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const s = await requireSession();
  const now = currentMonthMaputo();
  const { m } = await searchParams;
  const month = m && /^\d{4}-\d{2}$/.test(m) && m <= now ? m : now;
  const traffic = await getTraffic();
  const allowed = await allowedAreaIds(s);
  const [{ cards, global }, trend, pending, latest, byArea] = await Promise.all([
    getOverview(month, s, traffic),
    getTrend(month, s),
    pendingCount(allowed),
    latestResponses(allowed, 6),
    pendingByArea(allowed),
  ]);
  const series = cards.map((c) => ({ name: shortName(c.slug, c.name), values: trend.stats.map((st) => isFromAverage(st.get(c.id)?.avg ?? null)) }));
  const firstName = s.name.split(" ")[0];
  const today = maputoDay(new Date());
  const yesterday = maputoDay(new Date(Date.now() - 864e5));
  const maxN = Math.max(1, ...cards.map((c) => c.n));

  return (
    <>
      <PageTop crumbs={[{ label: "Painel", href: "/painel" }, { label: "Visão geral" }]} />

      {/* ---------- saudação ---------- */}
      <section className="rounded-[1.75rem] border border-line bg-gradient-to-b from-white to-[#fbf2dd] p-6 sm:p-9">
        <span className="inline-flex rounded-full border border-line bg-white px-4 py-1.5 text-sm font-medium text-brand">{todayLabel()}</span>
        <div className="mt-5 flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div>
            <h1 className="text-[2.1rem] sm:text-5xl font-extrabold tracking-tight text-brand leading-tight">
              {greeting()}, <span className="font-display italic font-medium text-gold-deep">{firstName}</span>
            </h1>
            <p className="mt-2 text-[15px] sm:text-lg text-brand/70">O que os hóspedes disseram em {monthLabel(month).toLowerCase()}.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a href={`/api/admin/export?m=${month}`} className="inline-flex items-center gap-2 rounded-full bg-brand text-white h-12 px-5 text-[15px] font-semibold hover:bg-brand-dark">
              <Download className="w-4 h-4" /> Exportar Excel
            </a>
            <Link href="/painel/qr" className="inline-flex items-center gap-2 rounded-full border border-line bg-white text-brand h-12 px-5 text-[15px] font-semibold hover:border-brand/40">
              <QrCode className="w-4 h-4" /> Códigos QR
            </Link>
          </div>
        </div>
        <div className="mt-6">
          <MonthPicker month={month} prev={shiftMonth(month, -1)} next={month < now ? shiftMonth(month, 1) : null} hrefFor={(x) => `/painel?m=${x}`} />
        </div>
      </section>

      {/* ---------- indicadores ---------- */}
      <section className="mt-4 sm:mt-6 grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <Kpi label="Satisfação" icon={Gauge} value={fmtPct(global.is)} accent={<LightChip light={global.light} />} foot={<DeltaText v={global.deltaPrev} suffix="vs mês ant." />} />
        <Kpi label="Respostas" icon={ClipboardList} value={global.n} foot={<span className="text-brand-soft">{global.prevN} no mês anterior</span>} />
        <Kpi label="NPS" icon={ThumbsUp} value={fmtNps(global.nps)} foot={<span className="text-brand-soft">{global.promoters == null ? "Sem respostas" : `${Math.round(global.promoters)}% recomendam`}</span>} />
        <Link href="/painel/comentarios?estado=aberto" className="block [&>div]:h-full">
          <Kpi label="Por tratar" icon={Inbox} value={pending} foot={<span className="text-brand-soft">{pending ? "Comentários e contactos" : "Está tudo em dia"}</span>} />
        </Link>
      </section>

      {/* ---------- listas ---------- */}
      <section className="mt-4 sm:mt-6 grid gap-4 sm:gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader
            title="Últimas avaliações"
            action={
              <Link href="/painel/respostas" className="inline-flex items-center gap-1 text-sm font-semibold text-gold-deep whitespace-nowrap">
                Ver todas <ArrowRight className="w-4 h-4" />
              </Link>
            }
          />
          {latest.length === 0 ? (
            <Empty icon={ClipboardList} title="Ainda não há avaliações" text="Assim que os hóspedes lerem o QR, as respostas aparecem aqui." />
          ) : (
            <ul className="px-4 sm:px-6 pb-5 pt-3 grid gap-1">
              {latest.map((r) => {
                const day = maputoDay(r.at);
                const d = new Date(r.at.getTime() + 2 * 3600e3);
                const badge = day === today ? "Hoje" : day === yesterday ? "Ontem" : null;
                return (
                  <li key={r.id}>
                    <Link href={`/painel/respostas/${r.id}`} className="flex items-center gap-4 rounded-2xl px-2 py-3 hover:bg-cream-2">
                      <span className="flex flex-col items-center justify-center w-14 h-14 rounded-2xl border border-line shrink-0 leading-none">
                        <span className="text-lg font-bold text-brand">{d.getUTCDate()}</span>
                        <span className="text-xs text-brand-soft mt-1">{MES[d.getUTCMonth()]}</span>
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-semibold text-brand truncate">{shortName(r.slug, r.area)}</span>
                        <span className="block text-sm text-brand-soft truncate">
                          {r.tp ?? "QR geral"} · {fmtTime(r.at)} · média {fmtAvg(r.avg)}
                        </span>
                      </span>
                      {badge ? (
                        <span className="rounded-full bg-gold px-3 py-1 text-xs font-bold text-brand-deep">{badge}</span>
                      ) : r.negative ? (
                        <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700">Negativa</span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Satisfação por área" />
          <ul className="px-6 pb-6 pt-4 grid gap-5">
            {cards.map((c) => {
              const light = trafficLight(c.is, c.n, { ...traffic, minResponses: 1 });
              return (
                <li key={c.id}>
                  <Link href={`/painel/areas/${c.slug}?m=${month}`} className="block group">
                    <div className="flex items-center justify-between gap-3 text-[15px]">
                      <span className="text-brand group-hover:underline underline-offset-4">{shortName(c.slug, c.name)}</span>
                      <span className="font-bold text-brand tabular">{fmtPct(c.is)}</span>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-pill overflow-hidden">
                      <div className={`h-full rounded-full ${LIGHT[light].bar}`} style={{ width: `${Math.max(0, Math.min(100, c.is ?? 0))}%` }} />
                    </div>
                    <p className="mt-1.5 text-xs text-brand-soft">{c.n} respostas · NPS {fmtNps(c.nps)}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>

      <section className="mt-4 sm:mt-6 grid gap-4 sm:gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Por tratar por área"
            action={
              <Link href="/painel/comentarios?estado=aberto" className="inline-flex items-center gap-1 text-sm font-semibold text-gold-deep whitespace-nowrap">
                Ver todos <ArrowRight className="w-4 h-4" />
              </Link>
            }
          />
          {byArea.length === 0 ? (
            <Empty icon={Check} title="Está tudo em dia" text="Sem comentários negativos nem pedidos de contacto por tratar." />
          ) : (
            <ul className="px-4 sm:px-6 pb-5 pt-3 grid gap-1">
              {byArea.map((a) => {
                const Icon = areaIcon(a.slug);
                return (
                  <li key={a.slug}>
                    <Link href={`/painel/comentarios?estado=aberto&area=${a.slug}`} className="flex items-center gap-4 rounded-2xl px-2 py-3 hover:bg-cream-2">
                      <span className="grid place-items-center w-12 h-12 rounded-full bg-cream text-gold-deep font-bold text-sm shrink-0" title={a.area}>
                        {INITIALS[a.slug] ?? <Icon className="w-5 h-5" />}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-semibold text-brand truncate">{shortName(a.slug, a.area)}</span>
                        <span className="block text-sm text-brand-soft">
                          Último {new Date(a.last).toLocaleString("pt-PT", { timeZone: "Africa/Maputo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </span>
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 whitespace-nowrap">{a.n} por tratar</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader title="Respostas por área" sub={`Total de ${global.n} em ${monthLabel(month).toLowerCase()}`} />
          <ul className="px-6 pb-6 pt-4 grid gap-5">
            {cards.map((c) => (
              <li key={c.id}>
                <div className="flex items-center justify-between text-[15px]">
                  <span className="text-brand">{shortName(c.slug, c.name)}</span>
                  <span className="font-bold text-brand tabular">{c.n}</span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-pill overflow-hidden">
                  <div className="h-full rounded-full bg-gold" style={{ width: `${(c.n / maxN) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <Card className="mt-4 sm:mt-6">
        <CardHeader title="Evolução da satisfação" sub="Últimos 12 meses, por área" />
        <div className="px-4 sm:px-6 pb-6 pt-4">
          <TrendChart months={trend.months} series={series} width={900} height={280} />
        </div>
      </Card>
    </>
  );
}
