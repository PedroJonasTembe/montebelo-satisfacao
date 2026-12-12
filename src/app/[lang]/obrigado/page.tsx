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
        <div className="mx-auto w-20 h-20 rounded-full bg-cream grid place-items-center text-gold-deep">
          <svg viewBox="0 0 24 24" className="w-9 h-9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </div>
        <h1 className="mt-6 font-display text-5xl font-semibold tracking-tight text-brand">{tr.thanksTitle}</h1>
        <p className="mt-2 text-brand-soft">{tr.thanksText}</p>

        {showLinks && (
          <div className="mt-8">
            <p className="text-sm text-brand">{tr.reviewAsk}</p>
            <div className="mt-3 grid gap-3">
              {links.google && (
                <a href={links.google} target="_blank" rel="noopener" className="rounded-full bg-white border border-line h-14 grid place-items-center font-semibold text-brand hover:border-gold">
                  Google
                </a>
              )}
              {links.tripadvisor && (
                <a href={links.tripadvisor} target="_blank" rel="noopener" className="rounded-full bg-white border border-line h-14 grid place-items-center font-semibold text-brand hover:border-gold">
                  TripAdvisor
                </a>
              )}
            </div>
          </div>
        )}

        <Link href={`/${lang}${q}`} className="mt-10 inline-flex items-center justify-center h-14 px-8 rounded-full bg-brand text-white font-semibold hover:bg-brand-dark">
          {tr.another}
        </Link>
      </div>
    </Shell>
  );
}
