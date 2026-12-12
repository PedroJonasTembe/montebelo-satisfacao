import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell, AreaIcon } from "@/components/public";
import { getActiveAreas } from "@/lib/questionnaire";
import { isLocale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function Areas({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ p?: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { p } = await searchParams;
  const q = p ? `?p=${encodeURIComponent(p)}` : "";
  const tr = t[lang];
  const list = await getActiveAreas();

  return (
    <Shell backHref={`/${q}`} backLabel={tr.back}>
      <h1 className="text-2xl font-semibold text-brand">{tr.chooseArea}</h1>
      <p className="text-brand-soft mt-1">{tr.welcomeText}</p>
      <div className="mt-6 grid gap-3">
        {list.map((a) => (
          <Link
            key={a.slug}
            href={`/${lang}/q/${a.slug}${q}`}
            className="flex items-center gap-4 rounded-xl bg-white p-4 border border-sand-dark shadow-sm hover:border-brand transition"
          >
            <span className="shrink-0 grid place-items-center w-12 h-12 rounded-full bg-gold-soft text-brand">
              <AreaIcon name={a.icon} />
            </span>
            <span className="flex-1">
              <span className="block font-semibold text-brand">{lang === "pt" ? a.namePt : a.nameEn}</span>
              <span className="block text-sm text-brand-soft">{lang === "pt" ? a.descPt : a.descEn}</span>
            </span>
            <span className="text-brand-soft" aria-hidden>›</span>
          </Link>
        ))}
      </div>
    </Shell>
  );
}
