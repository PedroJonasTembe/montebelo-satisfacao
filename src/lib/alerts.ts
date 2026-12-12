import { asc, eq } from "drizzle-orm";
import { db, responses, answers, questions, areas, touchpoints, comments } from "@/db";
import { defaultRecipients, emailLayout, esc, sendMail } from "./mail";

const fmt = (d: Date) => d.toLocaleString("pt-PT", { timeZone: "Africa/Maputo", dateStyle: "short", timeStyle: "short" });

/** Envia o alerta de avaliação negativa (RF-16). Nunca lança erro: falhas ficam só no registo. */
export async function sendNegativeAlert(responseId: number, baseUrl: string) {
  try {
    const [r] = await db
      .select({ r: responses, area: areas, tp: touchpoints, c: comments })
      .from(responses)
      .innerJoin(areas, eq(responses.areaId, areas.id))
      .leftJoin(touchpoints, eq(responses.touchpointId, touchpoints.id))
      .leftJoin(comments, eq(comments.responseId, responses.id))
      .where(eq(responses.id, responseId));
    if (!r) return;

    const qa = await db
      .select({ a: answers, q: questions })
      .from(answers)
      .innerJoin(questions, eq(answers.questionId, questions.id))
      .where(eq(answers.responseId, responseId))
      .orderBy(asc(questions.sortOrder));

    const avg = r.r.ratingAvg != null ? r.r.ratingAvg.toFixed(1).replace(".", ",") : "–";
    const rows = qa
      .map(({ a, q }) => {
        const v = a.rating != null ? `${"★".repeat(a.rating)}${"☆".repeat(5 - a.rating)} ${a.rating}` : a.nps != null ? `${a.nps} / 10` : q.options?.find((o) => o.value === a.choice)?.pt ?? "";
        const low = a.rating != null && a.rating <= 2;
        return `<tr><td style="padding:8px 0;border-bottom:1px solid #f3efe7;font-size:14px">${esc(q.textPt)}</td><td align="right" style="padding:8px 0;border-bottom:1px solid #f3efe7;font-size:14px;white-space:nowrap;color:${low ? "#c0392b" : "#3e3934"};font-weight:${low ? 700 : 400}">${esc(v)}</td></tr>`;
      })
      .join("");

    const contact = r.r.contactConsent
      ? `<div style="margin-top:16px;padding:12px 14px;background:#faf3e0;border-radius:10px;font-size:14px"><b>O hóspede pede contacto:</b><br>${[r.r.contactName, r.r.contactEmail, r.r.contactRoom && `quarto ${r.r.contactRoom}`].filter(Boolean).map((x) => esc(String(x))).join(" · ")}</div>`
      : "";
    const comment = r.c ? `<blockquote style="margin:16px 0 0;padding:12px 16px;border-left:4px solid #e9be5d;background:#fdfbf7;font-size:15px;line-height:1.5">“${esc(r.c.text)}”</blockquote>` : "";

    const inner = `
<p style="margin:0 0 4px;font-size:15px"><b>${esc(r.area.namePt)}</b> · média <b style="color:#c0392b">${avg} em 5</b></p>
<p style="margin:0 0 16px;font-size:13px;color:#7a7068">${fmt(r.r.submittedAt)} · ${esc(r.tp?.name ?? "QR geral")} · ${r.r.locale === "pt" ? "Português" : "Inglês"}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
${comment}${contact}
<p style="margin:24px 0 0"><a href="${baseUrl}/painel/respostas/${responseId}" style="display:inline-block;background:#3e3934;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:700;font-size:14px">Ver no painel</a></p>`;

    const to = defaultRecipients();
    const res = await sendMail({
      to,
      subject: `[Alerta] ${r.area.namePt} – nota ${avg}`,
      html: emailLayout("Nova avaliação negativa", inner, baseUrl),
    });
    if (!res.ok) console.error("[alerta] não enviado:", res.error);
  } catch (e) {
    console.error("[alerta] erro", e);
  }
}
