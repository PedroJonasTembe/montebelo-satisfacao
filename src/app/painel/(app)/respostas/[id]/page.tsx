import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft, Check, Mail, Phone, User } from "lucide-react";
import { db, responses, answers, questions, areas, touchpoints, comments } from "@/db";
import { requireSession } from "@/lib/auth";
import { allowedAreaIds } from "@/lib/dashboard";
import { PageTop } from "@/components/page-top";
import { Card, CardHeader, Pill, Stars, fmtAvg, fmtDate, fmtTime } from "@/components/ui";
import { setHandled } from "../../../actions";

export const dynamic = "force-dynamic";

export default async function ResponseDetail({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireSession();
  const { id } = await params;
  const rid = Number(id);
  if (!Number.isFinite(rid)) notFound();
  const [r] = await db
    .select({ r: responses, area: areas, tp: touchpoints, c: comments })
    .from(responses)
    .innerJoin(areas, eq(responses.areaId, areas.id))
    .leftJoin(touchpoints, eq(responses.touchpointId, touchpoints.id))
    .leftJoin(comments, eq(comments.responseId, responses.id))
    .where(eq(responses.id, rid));
  if (!r) notFound();
  const allowed = await allowedAreaIds(s);
  if (allowed && !allowed.includes(r.area.id)) notFound();

  const qa = await db
    .select({ a: answers, q: questions })
    .from(answers)
    .innerJoin(questions, eq(answers.questionId, questions.id))
    .where(eq(answers.responseId, rid))
    .orderBy(asc(questions.sortOrder));

  return (
    <>
      <PageTop crumbs={[{ label: "Painel", href: "/painel" }, { label: "Respostas", href: "/painel/respostas" }, { label: `#${rid}` }]} />
      <Link href="/painel/respostas" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-soft hover:text-brand">
        <ArrowLeft className="w-4 h-4" /> Voltar às respostas
      </Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-brand">{r.area.namePt}</h1>
          <p className="mt-2 text-brand/70">
            {fmtDate(r.r.submittedAt)} às {fmtTime(r.r.submittedAt)} · {r.tp?.name ?? "QR geral"} · {r.r.locale === "pt" ? "Português" : "Inglês"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {r.r.isNegative && <Pill tone="red">Avaliação negativa</Pill>}
          {r.r.suspicious && <Pill tone="gold">Suspeita · não conta nos índices</Pill>}
        </div>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Respostas" sub={`Média ${fmtAvg(r.r.ratingAvg)} em 5 · NPS ${r.r.npsScore ?? "–"}`} />
          <ul className="px-6 pb-4 pt-2">
            {qa.map(({ a, q }) => {
              const choice = q.options?.find((o) => o.value === a.choice)?.pt;
              return (
                <li key={a.id} className="flex items-center justify-between gap-4 py-4 border-b border-line last:border-0">
                  <p className="text-[15px] text-brand">{q.textPt}</p>
                  <div className="shrink-0 text-right">
                    {a.rating != null && (
                      <span className="inline-flex items-center gap-2"><Stars value={a.rating} /><span className="font-semibold text-brand tabular">{a.rating}</span></span>
                    )}
                    {a.nps != null && <span className="font-semibold text-brand tabular">{a.nps} / 10</span>}
                    {choice && <Pill tone="gold">{choice}</Pill>}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="grid gap-6 content-start">
          <Card>
            <CardHeader title="Comentário" />
            <div className="px-6 pb-6 pt-3">
              {r.c ? (
                <>
                  <p className="text-[15px] text-brand leading-relaxed">“{r.c.text}”</p>
                  <form action={setHandled} className="mt-4">
                    <input type="hidden" name="id" value={r.c.id} />
                    <input type="hidden" name="handled" value={r.c.handled ? "0" : "1"} />
                    <button className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold ${r.c.handled ? "bg-emerald-50 text-emerald-800" : "border border-line hover:bg-brand hover:text-white"}`}>
                      <Check className="w-4 h-4" /> {r.c.handled ? "Tratado · reabrir" : "Marcar tratado"}
                    </button>
                  </form>
                </>
              ) : (
                <p className="text-sm text-brand-soft">O cliente não deixou comentário.</p>
              )}
            </div>
          </Card>
          <Card>
            <CardHeader title="Contacto" />
            <div className="px-6 pb-6 pt-3 text-[15px]">
              {r.r.contactConsent ? (
                <ul className="grid gap-3 text-brand">
                  {r.r.contactName && <li className="flex items-center gap-3"><User className="w-4 h-4 text-gold-deep" />{r.r.contactName}</li>}
                  {r.r.contactEmail && (
                    <li className="flex items-center gap-3"><Mail className="w-4 h-4 text-gold-deep" /><a href={`mailto:${r.r.contactEmail}`} className="underline underline-offset-4">{r.r.contactEmail}</a></li>
                  )}
                  {r.r.contactRoom && <li className="flex items-center gap-3"><Phone className="w-4 h-4 text-gold-deep" />Quarto {r.r.contactRoom}</li>}
                </ul>
              ) : (
                <p className="text-sm text-brand-soft">O cliente não pediu contacto.</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
