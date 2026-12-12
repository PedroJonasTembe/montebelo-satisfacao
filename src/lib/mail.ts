/** Envio de e-mail através da API do Resend (https://resend.com). */

export type MailAttachment = { filename: string; content: Buffer };

export function mailConfigured() {
  return !!process.env.RESEND_API_KEY;
}

/** Destinatários por defeito (NOTIFY_EMAILS, separados por vírgula). */
export function defaultRecipients(): string[] {
  return (process.env.NOTIFY_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function sendMail({
  to,
  subject,
  html,
  attachments,
}: {
  to: string[];
  subject: string;
  html: string;
  attachments?: MailAttachment[];
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  const recipients = [...new Set(to.filter(Boolean))];
  if (!key) return { ok: false, error: "RESEND_API_KEY não definida" };
  if (!recipients.length) return { ok: false, error: "Sem destinatários (defina NOTIFY_EMAILS)" };

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM ?? "Montebelo Indy · Satisfação <onboarding@resend.dev>",
      to: recipients,
      subject,
      html,
      attachments: attachments?.map((a) => ({ filename: a.filename, content: a.content.toString("base64") })),
    }),
  });
  const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok) {
    console.error("[mail] falhou", res.status, body);
    return { ok: false, error: body.message ?? `HTTP ${res.status}` };
  }
  return { ok: true, id: body.id };
}

/** Moldura HTML comum aos e-mails (cores do Montebelo). */
export function emailLayout(title: string, inner: string, baseUrl: string) {
  return `<!doctype html><html><body style="margin:0;background:#fdfbf7;font-family:Arial,Helvetica,sans-serif;color:#3e3934">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fdfbf7;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #ece6da;border-radius:16px;overflow:hidden">
<tr><td style="padding:22px 28px;border-bottom:4px solid #e9be5d">
<img src="${baseUrl}/logo-dark.png" alt="Montebelo Indy Maputo Congress Hotel" height="30" style="display:block;height:30px">
</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#3e3934">${title}</h1>
${inner}
</td></tr>
<tr><td style="padding:16px 28px;background:#faf3e0;font-size:12px;color:#7a7068">Montebelo Indy Maputo Congress Hotel · Satisfação dos hóspedes</td></tr>
</table></td></tr></table></body></html>`;
}

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
