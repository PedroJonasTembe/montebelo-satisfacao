import Link from "next/link";
import { ArrowUpRight, Check, Download, Phone, QrCode } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { allowedAreaIds, getOverview, getTrend, pendingCount, pendingItems } from "@/lib/dashboard";
import { currentMonthMaputo, isFromAverage, shiftMonth, trafficLight } from "@/lib/metrics";
import { getTraffic } from "@/lib/questionnaire";
import { PageTop } from "@/components/page-top";
import { Card, CardHeader, DeltaText, Empty, LIGHT, MonthPicker, Pill, Stars, fmtAgo, fmtDelta, fmtNps, fmtPct, monthLabel } from "@/components/ui";
import { TrendChart } from "@/components/trend-chart";
import { areaIcon } from "@/components/area-icons";
import { LIGHT_HEX, Ring, Sparkline } from "@/components/gauges";
import { LogoMark } from "@/components/brand";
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
const shortName = (slug: string, name: string) => (slug === "restaurante" ? "Restaurante" : slug === "spa" ? "Health Club & Spa" : name);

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
    pendingItems(allowed, 4),
  ]);
  const series = cards.map((c) => ({ name: shortName(c.slug, c.name), values: trend.stats.map((st) => isFromAverage(st.get(c.id)?.avg ?? null)) }));
  const firstName = s.name.split(" ")[0];
  const globalColor = LIGHT_HEX[global.light === "grey" ? trafficLight(global.is, global.n, { ...traffic, minResponses: 1 }) : global.light];

  return (
    <>
      <PageTop crumbs={[{ label: "Painel", href: "/painel" }, { label: "Visão geral" }]} />

      {/* ---------- destaque ---------- */}
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand to-brand-deep text-white shadow-xl shadow-brand/20">
        <div className="absolute inset-0 stripes opacity-60" />
        <LogoMark className="pointer-events-none absolute -right-24 -top-24 h-[26rem] opacity-[0.05]" color="#fff" />
        <div className="relative grid gap-10 p-7 sm:p-10 xl:grid-cols-[1fr_auto] xl:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">{todayLabel()}</p>
            <h1 className="mt-4 font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.1]">
              {greeting()}, <span className="italic text-gold">{firstName}</span>
            </h1>
            <p className="mt-3 text-lg text-white/70 max-w-xl">Assim avaliaram os hóspedes o Montebelo Indy em {monthLabel(month).toLowerCase()}.</p>

            <div className="mt-8 grid grid-cols-3 gap-3 max-w-xl">
              {[
                { label: "Respostas", value: String(global.n), hint: `${global.prevN} no mês anterior` },
                { label: "NPS", value: fmtNps(global.nps), hint: global.promoters == null ? "Sem respostas" : `${Math.round(global.promoters)}% promotores` },
                { label: "Por tratar", value: String(pending), hint: pending ? "Comentários e contactos" : "Tudo em dia" },
              ].map((k) => (
                <div key={k.label} className="rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur px-4 py-3.5">
                  <p className="text-xs text-white/60">{k.label}</p>
                  <p className="mt-1 text-2xl font-bold tabular">{k.value}</p>
                  <p className="mt-0.5 text-[11px] text-white/50 truncate hidden sm:block">{k.hint}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <div className="[&_a]:text-white [&_span]:text-white [&>div]:bg-white/[0.06] [&>div]:border-white/15">
                <MonthPicker month={month} prev={shiftMonth(month, -1)} next={month < now ? shiftMonth(month, 1) : null} hrefFor={(x) => `/painel?m=${x}`} />
              </div>
              <a href={`/api/admin/export?m=${month}`} className="inline-flex items-center gap-2 rounded-full border border-white/20 h-12 px-5 text-[15px] font-semibold hover:bg-white/10">
                <Download className="w-4 h-4" /> Exportar Excel
              </a>
              <Link href="/painel/qr" className="inline-flex items-center gap-2 rounded-full bg-gold text-brand-deep h-12 px-5 text-[15px] font-bold hover:bg-gold-soft">
                <QrCode className="w-4 h-4" /> Códigos QR
              </Link>
            </div>
          </div>

          <div className="order-first xl:order-none flex flex-col items-center">
            <Ring value={global.is} size={232} stroke={16} color={globalColor}>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">Satisfação</p>
                <p className="font-display text-5xl font-semibold tabular mt-1">{fmtPct(global.is)}</p>
                <p className="mt-1 text-sm text-white/70">{LIGHT[global.light].label}</p>
              </div>
            </Ring>
            <p className="mt-4 text-sm text-white/70">
              {global.deltaPrev == null ? (
                "Sem comparação com o mês anterior"
              ) : (
                <>
                  <span className={`font-semibold ${global.deltaPrev >= 0 ? "text-emerald-300" : "text-red-300"}`}>{fmtDelta(global.deltaPrev)}</span> vs mês anterior
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* ---------- áreas ---------- */}
      <div className="mt-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-deep">As quatro áreas</p>
        <h2 className="mt-1 font-display text-3xl font-semibold text-brand">Satisfação por área</h2>
      </div>
      <section className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => {
          const Icon = areaIcon(c.slug);
          const color = LIGHT_HEX[trafficLight(c.is, c.n, { ...traffic, minResponses: 1 })];
          const spark = trend.stats.slice(-6).map((st) => isFromAverage(st.get(c.id)?.avg ?? null));
          return (
            <Link key={c.id} href={`/painel/areas/${c.slug}?m=${month}`} className="card group relative overflow-hidden p-6 hover:-translate-y-0.5 transition">
              <span className="absolute inset-x-0 top-0 h-1" style={{ background: color }} />
              <div className="flex items-start justify-between gap-3">
                <span className="grid place-items-center w-11 h-11 rounded-full bg-cream text-gold-deep">
                  <Icon className="w-5 h-5" />
                </span>
                <ArrowUpRight className="w-5 h-5 text-brand-soft transition group-hover:text-brand group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <p className="mt-4 font-semibold text-brand leading-snug">{shortName(c.slug, c.name)}</p>
              <div className="mt-3 flex items-center gap-4">
                <Ring value={c.is} size={72} stroke={7} color={color} track="#f0ebe2">
                  <span className="text-lg font-bold text-brand tabular">{c.is == null ? "–" : Math.round(c.is)}</span>
                </Ring>
                <div className="min-w-0">
                  <p className="text-sm text-brand-soft">Satisfação</p>
                  <p className="text-2xl font-bold text-brand tabular">{fmtPct(c.is)}</p>
                  <p className="text-xs mt-0.5"><DeltaText v={c.deltaPrev} suffix="" /></p>
                </div>
              </div>
              <div className="mt-5 pt-4 border-t border-line flex items-end justify-between gap-3">
                <div className="flex gap-5 text-sm">
                  <div><p className="text-brand-soft text-xs">Respostas</p><p className="font-semibold text-brand tabular">{c.n}</p></div>
                  <div><p className="text-brand-soft text-xs">NPS</p><p className="font-semibold text-brand tabular">{fmtNps(c.nps)}</p></div>
                </div>
                <Sparkline values={spark} color={color === LIGHT_HEX.grey ? "#a8791f" : color} width={96} height={34} />
              </div>
            </Link>
          );
        })}
      </section>

      {/* ---------- evolução + por tratar ---------- */}
      <section className="mt-8 grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Evolução" sub="Índice de satisfação nos últimos 12 meses" />
          <div className="px-6 pb-6 pt-4">
            <TrendChart months={trend.months} series={series} width={640} height={280} />
          </div>
        </Card>

        <Card className="xl:col-span-2 flex flex-col">
          <CardHeader
            title="Por tratar"
            sub="Negativos e pedidos de contacto"
            action={
              <Link href="/painel/comentarios?estado=aberto" className="inline-flex items-center gap-1 text-sm font-semibold text-gold-deep hover:underline whitespace-nowrap">
                Ver todos <ArrowUpRight className="w-4 h-4" />
              </Link>
            }
          />
          {items.length === 0 ? (
            <Empty icon={Check} title="Está tudo em dia" text="Não há comentários negativos nem pedidos de contacto por tratar." />
          ) : (
            <ol className="px-6 pb-6 pt-4 relative">
              <span className="absolute left-[2.05rem] top-6 bottom-8 w-px bg-line" />
              {items.map((it) => (
                <li key={it.id} className="relative pl-9 pb-5 last:pb-0">
                  <span className={`absolute left-[0.45rem] top-1.5 w-3.5 h-3.5 rounded-full ring-4 ring-white ${it.consent ? "bg-gold" : "bg-red-400"}`} />
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-brand">{shortName(it.slug, it.area)}</span>
                    <span className="text-brand-soft">· {fmtAgo(it.at)}</span>
                    {it.consent && <Pill tone="gold"><Phone className="w-3 h-3 mr-1" /> Contacto</Pill>}
                  </div>
                  <p className="mt-1.5 text-[15px] text-brand line-clamp-2">“{it.text}”</p>
                  <div className="mt-2 flex items-center justify-between">
                    <Stars value={it.avg} />
                    <form action={setHandled}>
                      <input type="hidden" name="id" value={it.id} />
                      <input type="hidden" name="handled" value="1" />
                      <button className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-semibold text-brand hover:bg-brand-deep hover:text-white hover:border-brand-deep transition">
                        <Check className="w-3.5 h-3.5" /> Tratado
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </section>
    </>
  );
}
