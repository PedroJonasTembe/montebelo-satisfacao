import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/public";
import { isLocale, t } from "@/lib/i18n";
import { getReviewLinks } from "@/lib/questionnaire";

export const dynamic = "force-dynamic";

export default async function Thanks({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ r?: string; p?: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { r, p } = await searchParams;
  const tr = t[lang];
  const links = await getReviewLinks();
  const showLinks = r === "1" && (links.google || links.tripadvisor);
  const q = p ? `?p=${encodeURIComponent(p)}` : "";

  return (
    <Shell>
      <div className="text-center pt-8">
        <div className="mx-auto w-16 h-16 rounded-full bg-gold-soft grid place-items-center text-gold">
          <svg viewBox="0 0 24 24" className="w-9 h-9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </div>
        <h1 className="mt-5 text-2xl font-semibold text-brand">{tr.thanksTitle}</h1>
        <p className="mt-2 text-brand-soft">{tr.thanksText}</p>

        {showLinks && (
          <div className="mt-8">
            <p className="text-sm text-brand">{tr.reviewAsk}</p>
            <div className="mt-3 grid gap-3">
              {links.google && (
                <a href={links.google} target="_blank" rel="noopener" className="rounded-xl bg-white border border-sand-dark py-3 font-medium text-brand hover:border-brand">
                  Google
                </a>
              )}
              {links.tripadvisor && (
                <a href={links.tripadvisor} target="_blank" rel="noopener" className="rounded-xl bg-white border border-sand-dark py-3 font-medium text-brand hover:border-brand">
                  TripAdvisor
                </a>
              )}
            </div>
          </div>
        )}

        <Link href={`/${lang}${q}`} className="mt-10 inline-block text-brand underline underline-offset-4">
          {tr.another}
        </Link>
      </div>
    </Shell>
  );
}
