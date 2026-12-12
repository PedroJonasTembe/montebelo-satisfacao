import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Light } from "@/lib/metrics";

/* ---------- formatação ---------- */
const nf1 = (v: number) => v.toLocaleString("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const fmtPct = (v: number | null) => (v == null ? "–" : `${nf1(v)}%`);
export const fmtDelta = (v: number | null) => (v == null ? "–" : `${v > 0 ? "+" : ""}${nf1(v)} p.p.`);
export const fmtNps = (v: number | null) => (v == null ? "–" : `${v > 0 ? "+" : ""}${Math.round(v)}`);
export const fmtAvg = (v: number | null) => (v == null ? "–" : v.toLocaleString("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));

const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const monthLabel = (m: string) => {
  const [y, mm] = m.split("-").map(Number);
  const s = MONTHS[mm - 1];
  return `${s[0].toUpperCase()}${s.slice(1)} ${y}`;
};
export const monthShort = (m: string) => `${MONTHS[Number(m.slice(5)) - 1].slice(0, 3)}`;
export const fmtDate = (d: Date) => d.toLocaleDateString("pt-PT", { timeZone: "Africa/Maputo", day: "2-digit", month: "2-digit", year: "numeric" });
export const fmtTime = (d: Date) => d.toLocaleTimeString("pt-PT", { timeZone: "Africa/Maputo", hour: "2-digit", minute: "2-digit" });
export function fmtAgo(d: Date) {
  const min = Math.round((Date.now() - d.getTime()) / 60000);
  if (min < 1) return "Agora mesmo";
  if (min < 60) return `Há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `Há ${h} h`;
  const days = Math.round(h / 24);
  return days === 1 ? "Ontem" : `Há ${days} dias`;
}

/* ---------- semáforo ---------- */
export const LIGHT: Record<Light, { dot: string; chip: string; bar: string; text: string; label: string }> = {
  green: { dot: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-800", bar: "bg-emerald-500", text: "text-emerald-700", label: "Bom" },
  yellow: { dot: "bg-gold", chip: "bg-cream text-gold-deep", bar: "bg-gold", text: "text-gold-deep", label: "Atenção" },
  red: { dot: "bg-red-500", chip: "bg-red-50 text-red-700", bar: "bg-red-400", text: "text-red-600", label: "Crítico" },
  grey: { dot: "bg-stone-300", chip: "bg-pill text-brand-soft", bar: "bg-stone-300", text: "text-brand", label: "Poucas respostas" },
};

export function LightChip({ light }: { light: Light }) {
  const s = LIGHT[light];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${s.chip}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

export function DeltaText({ v, suffix = "vs mês anterior" }: { v: number | null; suffix?: string }) {
  if (v == null) return <span className="text-brand-soft">{suffix ? "Sem comparação com o mês anterior" : "Sem comparação"}</span>;
  const cls = v > 0.05 ? "text-emerald-700" : v < -0.05 ? "text-red-600" : "text-brand-soft";
  const arrow = v > 0.05 ? "↑" : v < -0.05 ? "↓" : "→";
  return (
    <span className="text-brand-soft">
      <span className={`font-semibold ${cls}`}>{arrow} {fmtDelta(v)}</span> {suffix}
    </span>
  );
}

/* ---------- estrutura ---------- */
export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="flex items-center gap-2 text-[15px]" aria-label="Caminho">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-2">
          {i > 0 && <span className="text-sand-dark">/</span>}
          {it.href ? (
            <Link href={it.href} className="text-brand-soft hover:text-brand">{it.label}</Link>
          ) : (
            <span className="text-brand font-medium">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}

export function CardHeader({ title, action, sub }: { title: string; action?: React.ReactNode; sub?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 px-6 pt-6">
      <div>
        <h2 className="text-lg font-bold text-brand">{title}</h2>
        {sub && <p className="text-sm text-brand-soft mt-0.5">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Kpi({
  label,
  value,
  icon: Icon,
  foot,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  foot: React.ReactNode;
  accent?: React.ReactNode;
}) {
  return (
    <div className="card p-5 sm:p-6 flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[15px] text-brand/80">{label}</p>
        <span className="grid place-items-center w-11 h-11 rounded-2xl bg-cream text-gold-deep shrink-0">
          <Icon className="w-5 h-5" />
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 -mt-1">
        <p className="text-4xl font-extrabold tracking-tight text-brand tabular">{value}</p>
        {accent}
      </div>
      <p className="mt-3 text-sm">{foot}</p>
    </div>
  );
}

export function Pill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "gold" | "green" | "red" | "dark" }) {
  const cls = {
    neutral: "bg-pill text-brand",
    gold: "bg-cream text-gold-deep",
    green: "bg-emerald-50 text-emerald-800",
    red: "bg-red-50 text-red-700",
    dark: "bg-brand text-white",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${cls}`}>{children}</span>;
}

export function Segmented({ options, value, hrefFor }: { options: { value: string; label: string }[]; value: string; hrefFor: (v: string) => string }) {
  return (
    <div className="inline-flex rounded-full bg-cream p-1">
      {options.map((o) => (
        <Link
          key={o.value}
          href={hrefFor(o.value)}
          className={`rounded-full px-4 py-2 text-sm whitespace-nowrap transition ${
            value === o.value ? "bg-white text-brand font-semibold shadow-sm" : "text-brand/70 hover:text-brand"
          }`}
        >
          {o.label}
        </Link>
      ))}
    </div>
  );
}

export function MonthPicker({ month, prev, next, hrefFor }: { month: string; prev: string; next: string | null; hrefFor: (m: string) => string }) {
  return (
    <div className="inline-flex items-center rounded-full border border-line bg-white h-12">
      <Link href={hrefFor(prev)} className="grid place-items-center w-11 h-full rounded-l-full text-brand hover:bg-cream-2" aria-label="Mês anterior">
        <ChevronLeft className="w-4 h-4" />
      </Link>
      <span className="px-2 text-sm font-semibold text-brand min-w-32 text-center">{monthLabel(month)}</span>
      {next ? (
        <Link href={hrefFor(next)} className="grid place-items-center w-11 h-full rounded-r-full text-brand hover:bg-cream-2" aria-label="Mês seguinte">
          <ChevronRight className="w-4 h-4" />
        </Link>
      ) : (
        <span className="grid place-items-center w-11 h-full text-sand-dark"><ChevronRight className="w-4 h-4" /></span>
      )}
    </div>
  );
}

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-brand text-white h-12 px-6 text-[15px] font-semibold hover:bg-brand-dark transition";
export const btnOutline =
  "inline-flex items-center justify-center gap-2 rounded-full border border-line bg-white text-brand h-12 px-6 text-[15px] font-semibold hover:border-brand/40 transition";

export function Stars({ value }: { value: number | null }) {
  const v = value ?? 0;
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${fmtAvg(value)} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} viewBox="0 0 24 24" className={`w-3.5 h-3.5 ${v >= n - 0.25 ? "text-gold" : "text-[#e5dccd]"}`} fill="currentColor">
          <path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9L12 2.8z" />
        </svg>
      ))}
    </span>
  );
}

export function Empty({ title, text, icon: Icon }: { title: string; text?: string; icon?: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="text-center py-10 px-6">
      {Icon && (
        <span className="mx-auto grid place-items-center w-12 h-12 rounded-2xl bg-cream text-gold-deep mb-3">
          <Icon className="w-5 h-5" />
        </span>
      )}
      <p className="font-semibold text-brand">{title}</p>
      {text && <p className="text-sm text-brand-soft mt-1">{text}</p>}
    </div>
  );
}

export function PageTitle({ title, sub, eyebrow }: { title: string; sub?: React.ReactNode; eyebrow?: string }) {
  return (
    <div>
      {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-deep mb-2">{eyebrow}</p>}
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-brand">{title}</h1>
      {sub && <p className="mt-2 text-lg text-brand/70">{sub}</p>}
    </div>
  );
}

export function Pager({ page, total, pageSize, hrefFor }: { page: number; total: number; pageSize: number; hrefFor: (p: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-line text-sm text-brand-soft">
      <span className="tabular">{from}–{to} de {total}</span>
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className="grid place-items-center w-9 h-9 rounded-full border border-line text-brand hover:bg-cream-2" aria-label="Página anterior"><ChevronLeft className="w-4 h-4" /></Link>
      ) : (
        <span className="grid place-items-center w-9 h-9 rounded-full border border-line text-sand-dark"><ChevronLeft className="w-4 h-4" /></span>
      )}
      {page < pages ? (
        <Link href={hrefFor(page + 1)} className="grid place-items-center w-9 h-9 rounded-full border border-line text-brand hover:bg-cream-2" aria-label="Página seguinte"><ChevronRight className="w-4 h-4" /></Link>
      ) : (
        <span className="grid place-items-center w-9 h-9 rounded-full border border-line text-sand-dark"><ChevronRight className="w-4 h-4" /></span>
      )}
    </div>
  );
}

export function Avatar({ name, fallback }: { name?: string | null; fallback: string }) {
  const txt = name
    ? name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("")
    : fallback;
  return <span className="grid place-items-center w-12 h-12 rounded-full bg-cream text-gold-deep font-bold text-sm shrink-0">{txt}</span>;
}

export function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <span className="text-[15px] text-brand-soft">{label}</span>
      <span className="text-[15px] text-brand text-right">{children}</span>
    </div>
  );
}
