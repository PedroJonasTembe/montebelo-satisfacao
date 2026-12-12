import Image from "next/image";
import Link from "next/link";
import type { Light } from "@/lib/metrics";

export const fmtPct = (v: number | null) =>
  v == null ? "–" : `${v.toLocaleString("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
export const fmtDelta = (v: number | null) =>
  v == null ? "–" : `${v > 0 ? "+" : ""}${v.toLocaleString("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} p.p.`;
export const fmtNps = (v: number | null) => (v == null ? "–" : `${v > 0 ? "+" : ""}${Math.round(v)}`);

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export const monthLabel = (m: string) => {
  const [y, mm] = m.split("-").map(Number);
  return `${MONTHS[mm - 1]} ${y}`;
};
export const monthShort = (m: string) => `${MONTHS[Number(m.slice(5)) - 1].slice(0, 3)} ${m.slice(2, 4)}`;

export const lightStyle: Record<Light, { dot: string; chip: string; label: string }> = {
  green: { dot: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-800", label: "Bom" },
  yellow: { dot: "bg-amber-400", chip: "bg-amber-50 text-amber-800", label: "Atenção" },
  red: { dot: "bg-red-500", chip: "bg-red-50 text-red-700", label: "Crítico" },
  grey: { dot: "bg-stone-300", chip: "bg-stone-100 text-stone-600", label: "Amostra insuficiente" },
};

export function LightChip({ light }: { light: Light }) {
  const s = lightStyle[light];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${s.chip}`}>
      <span className={`w-2 h-2 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

const NAV = [
  { href: "/painel", label: "Visão geral" },
  { href: "/painel/comentarios", label: "Comentários" },
  { href: "/painel/qr", label: "Códigos QR" },
];

export function AdminShell({ children, name, active }: { children: React.ReactNode; name: string; active: string }) {
  return (
    <div className="min-h-dvh flex flex-col md:flex-row bg-sand">
      <aside className="bg-brand text-white md:w-60 md:min-h-dvh shrink-0 flex md:flex-col">
        <div className="px-5 py-5 border-b border-white/10 hidden md:block">
          <Image src="/logo-white.png" alt="Montebelo Indy" width={368} height={53} className="h-7 w-auto" />
          <p className="mt-2 text-xs text-white/60">Satisfação dos clientes</p>
        </div>
        <nav className="flex md:flex-col gap-1 p-3 flex-1 overflow-x-auto">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${active === n.href ? "bg-white/15 font-medium" : "text-white/80 hover:bg-white/10"}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <form action="/api/auth/logout" method="post" className="p-3 md:border-t md:border-white/10">
          <p className="hidden md:block text-xs text-white/60 mb-2 truncate">{name}</p>
          <button className="whitespace-nowrap rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/10 w-full text-left">Sair</button>
        </form>
      </aside>
      <main className="flex-1 p-5 md:p-8 min-w-0">{children}</main>
    </div>
  );
}

export function MonthNav({ month, prev, next, basePath, extra = "" }: { month: string; prev: string; next: string | null; basePath: string; extra?: string }) {
  return (
    <div className="inline-flex items-center rounded-lg bg-white border border-sand-dark shadow-sm">
      <Link href={`${basePath}?m=${prev}${extra}`} className="px-3 py-2 text-brand hover:bg-sand" aria-label="Mês anterior">‹</Link>
      <span className="px-3 py-2 text-sm font-medium text-brand min-w-36 text-center">{monthLabel(month)}</span>
      {next ? (
        <Link href={`${basePath}?m=${next}${extra}`} className="px-3 py-2 text-brand hover:bg-sand" aria-label="Mês seguinte">›</Link>
      ) : (
        <span className="px-3 py-2 text-sand-dark">›</span>
      )}
    </div>
  );
}
