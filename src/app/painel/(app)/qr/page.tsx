import { headers } from "next/headers";
import { asc } from "drizzle-orm";
import { Download, ExternalLink } from "lucide-react";
import { db, touchpoints } from "@/db";
import { requireSession } from "@/lib/auth";
import { baseUrlFromHeaders } from "@/lib/base-url";
import { PageTop } from "@/components/page-top";

export const dynamic = "force-dynamic";

function QrCard({ title, sub, code, base, main }: { title: string; sub: string; code?: string; base: string; main?: boolean }) {
  const q = code ? `code=${encodeURIComponent(code)}&` : "";
  const link = `${base}/${code ? `?p=${code}` : ""}`;
  return (
    <div className={`rounded-3xl border p-6 flex flex-col ${main ? "border-gold bg-gradient-to-b from-white to-cream shadow-lg shadow-gold/10" : "border-line bg-white shadow-sm"}`}>
      <div className="rounded-2xl bg-white border border-line p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/admin/qr?${q}format=svg`} alt={`QR ${title}`} className="w-full aspect-square" />
      </div>
      <p className="mt-4 text-lg font-semibold text-brand">{title}</p>
      <p className="text-sm text-brand-soft">{sub}</p>
      <a href={link} target="_blank" rel="noopener" className="mt-2 inline-flex items-center gap-1 text-xs text-gold-deep break-all hover:underline">
        {link.replace(/^https?:\/\//, "")} <ExternalLink className="w-3 h-3 shrink-0" />
      </a>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <a href={`/api/admin/qr?${q}format=png&dl=1`} className="inline-flex items-center justify-center gap-1.5 rounded-full bg-brand text-white h-10 text-sm font-semibold hover:bg-brand-dark">
          <Download className="w-4 h-4" /> PNG
        </a>
        <a href={`/api/admin/qr?${q}format=svg&dl=1`} className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line h-10 text-sm font-semibold text-brand hover:border-brand/40">
          <Download className="w-4 h-4" /> SVG
        </a>
      </div>
    </div>
  );
}

export default async function QrPage() {
  await requireSession();
  const base = baseUrlFromHeaders(await headers());
  const list = await db.select().from(touchpoints).orderBy(asc(touchpoints.id));
  return (
    <>
      <PageTop crumbs={[{ label: "Painel", href: "/painel" }, { label: "Códigos QR" }]} />
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-deep mb-2">Ferramentas</p>
      <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-brand">Códigos QR</h1>
      <p className="mt-2 text-lg text-brand/70 max-w-3xl">
        Todos levam ao mesmo questionário. Os QR por local registam onde foram lidos, para saber de onde vêm as avaliações. PNG para impressão rápida, SVG para a gráfica.
      </p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        <QrCard title="QR geral" sub="Serve para qualquer local" base={base} main />
        {list.map((t) => (
          <QrCard key={t.code} title={t.name} sub={`Ponto de contacto · ${t.code}`} code={t.code} base={base} />
        ))}
      </div>
    </>
  );
}
