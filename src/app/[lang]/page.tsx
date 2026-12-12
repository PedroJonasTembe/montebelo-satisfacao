import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Shell } from "@/components/public";
import { areaIcon } from "@/components/area-icons";
import { getActiveAreas } from "@/lib/questionnaire";
import { isLocale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function Areas({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ p?: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { p } = await searchParams;
  const q = p ? `?p=${encodeURIComponent(p)}` : "";
  const tr = t[lang];
  const list = await getActiveAreas();

  return (
    <Shell backHref={`/${q}`} backLabel={tr.back}>
      <h1 className="font-display text-4xl font-semibold tracking-tight text-brand">{tr.chooseArea}</h1>
      <p className="mt-2 text-brand/70">{tr.welcomeText}</p>
      <div className="mt-7 grid gap-3">
        {list.map((a) => {
          const Icon = areaIcon(a.slug);
          return (
            <Link
              key={a.slug}
              href={`/${lang}/q/${a.slug}${q}`}
              className="group flex items-center gap-4 rounded-3xl bg-white p-5 border border-line hover:border-gold transition"
            >
              <span className="shrink-0 grid place-items-center w-14 h-14 rounded-2xl bg-cream text-gold-deep">
                <Icon className="w-6 h-6" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[17px] font-semibold text-brand">{lang === "pt" ? a.namePt : a.nameEn}</span>
                <span className="block text-sm text-brand-soft mt-0.5">{lang === "pt" ? a.descPt : a.descEn}</span>
              </span>
              <ChevronRight className="w-5 h-5 text-brand-soft transition group-hover:translate-x-0.5" />
            </Link>
          );
        })}
      </div>
    </Shell>
  );
}
