import { headers } from "next/headers";
import { asc } from "drizzle-orm";
import { db, touchpoints } from "@/db";
import { requireSession } from "@/lib/auth";
import { baseUrlFromHeaders } from "@/lib/base-url";
import { AdminShell } from "@/components/admin";

export const dynamic = "force-dynamic";

function QrCard({ title, code, base }: { title: string; code?: string; base: string }) {
  const q = code ? `code=${encodeURIComponent(code)}&` : "";
  const link = `${base}/${code ? `?p=${code}` : ""}`;
  return (
    <div className="rounded-2xl bg-white p-5 border border-sand-dark shadow-sm flex flex-col">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/admin/qr?${q}format=svg`} alt={`QR ${title}`} className="w-full max-w-48 mx-auto aspect-square" />
      <p className="mt-3 font-medium text-brand text-center">{title}</p>
      <p className="text-xs text-brand-soft text-center break-all">{link}</p>
      <div className="mt-3 flex gap-2 justify-center">
        <a href={`/api/admin/qr?${q}format=png&dl=1`} className="rounded-lg border border-brand text-brand px-3 py-1.5 text-xs hover:bg-brand hover:text-white">PNG</a>
        <a href={`/api/admin/qr?${q}format=svg&dl=1`} className="rounded-lg border border-brand text-brand px-3 py-1.5 text-xs hover:bg-brand hover:text-white">SVG</a>
      </div>
    </div>
  );
}

export default async function QrPage() {
  const s = await requireSession();
  const base = baseUrlFromHeaders(await headers());
  const list = await db.select().from(touchpoints).orderBy(asc(touchpoints.id));
  return (
    <AdminShell name={s.name} active="/painel/qr">
      <h1 className="text-2xl font-semibold text-brand">Códigos QR</h1>
      <p className="text-sm text-brand-soft max-w-2xl">
        O QR geral serve para qualquer local. Os QR por ponto de contacto levam ao mesmo questionário, mas registam onde foram lidos, para analisar os resultados por local.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <QrCard title="QR geral" base={base} />
        {list.map((t) => <QrCard key={t.code} title={t.name} code={t.code} base={base} />)}
      </div>
    </AdminShell>
  );
}
