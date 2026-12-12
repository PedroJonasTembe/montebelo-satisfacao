import { notFound } from "next/navigation";
import { Shell } from "@/components/public";
import { SurveyForm } from "@/components/survey-form";
import { getPublishedQuestionnaire } from "@/lib/questionnaire";
import { isLocale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function Questionnaire({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; slug: string }>;
  searchParams: Promise<{ p?: string }>;
}) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const { p } = await searchParams;
  const data = await getPublishedQuestionnaire(slug);
  if (!data) notFound();
  const q = p ? `?p=${encodeURIComponent(p)}` : "";

  return (
    <Shell backHref={`/${lang}${q}`} backLabel={t[lang].back}>
      <h1 className="font-display text-4xl font-semibold tracking-tight text-brand">{lang === "pt" ? data.area.namePt : data.area.nameEn}</h1>
      <SurveyForm
        lang={lang}
        areaSlug={data.area.slug}
        touchpoint={p ?? null}
        questions={data.questions.map((x) => ({
          key: x.key,
          type: x.type as "RATING" | "NPS" | "TEXT" | "CHOICE",
          text: lang === "pt" ? x.textPt : x.textEn,
          required: x.required,
          options: (x.options ?? []).map((o) => ({ value: o.value, label: lang === "pt" ? o.pt : o.en })),
        }))}
      />
    </Shell>
  );
}
