import { CalendarClock, CheckCircle2, Download, FileText, Mail, TriangleAlert } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { currentMonthMaputo, shiftMonth } from "@/lib/metrics";
import { defaultRecipients, mailConfigured } from "@/lib/mail";
import { getSetting } from "@/lib/questionnaire";
import { PageTop } from "@/components/page-top";
import { Card, CardHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const label = (m: string) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;

export default async function Reports({ searchParams }: { searchParams: Promise<{ enviado?: string; erro?: string }> }) {
  const s = await requireSession();
  const sp = await searchParams;
  const now = currentMonthMaputo();
  const months = Array.from({ length: 12 }, (_, i) => shiftMonth(now, -i));
  const recipients = [...defaultRecipients(), ...(await getSetting<string[]>("report_recipients", []))];
  const configured = mailConfigured();
  const canSend = s.role === "ADMIN" || s.role === "DIRECTOR";

  return (
    <>
      <PageTop crumbs={[{ label: "Painel", href: "/painel" }, { label: "Relatórios" }]} />
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-brand">Relatórios</h1>
      <p className="mt-1.5 text-[15px] sm:text-lg text-brand/70">PDF mensal com os índices, as oportunidades de melhoria e os comentários negativos.</p>

      {sp.enviado && (
        <p className="mt-6 flex items-center gap-2 rounded-2xl bg-emerald-50 text-emerald-800 p-4 text-sm font-medium">
          <CheckCircle2 className="w-5 h-5" /> Relatório de {label(sp.enviado)} enviado para {recipients.join(", ")}.
        </p>
      )}
      {sp.erro && (
        <p className="mt-6 flex items-center gap-2 rounded-2xl bg-red-50 text-red-700 p-4 text-sm font-medium">
          <TriangleAlert className="w-5 h-5" /> Não foi possível enviar: {sp.erro}
        </p>
      )}

      <section className="mt-6 grid gap-4 sm:gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Relatórios mensais" sub="Descarregue o PDF de qualquer mês ou envie-o agora por e-mail" />
          <ul className="px-4 sm:px-6 pb-5 pt-3 grid gap-1">
            {months.map((m, i) => (
              <li key={m} className="flex flex-wrap items-center gap-4 rounded-2xl px-2 py-3 hover:bg-cream-2">
                <span className="grid place-items-center w-12 h-12 rounded-2xl bg-cream text-gold-deep shrink-0">
                  <FileText className="w-5 h-5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-brand">{label(m)}</span>
                  <span className="block text-sm text-brand-soft">{i === 0 ? "Mês em curso (dados parciais)" : `relatorio-satisfacao-${m}.pdf`}</span>
                </span>
                <span className="flex gap-2">
                  <a href={`/api/admin/report?m=${m}`} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 h-10 text-sm font-semibold text-brand hover:border-brand/40">
                    <Download className="w-4 h-4" /> PDF
                  </a>
                  {canSend && (
                    <form action={`/api/admin/report?m=${m}`} method="post">
                      <button disabled={!configured} className="inline-flex items-center gap-1.5 rounded-full bg-brand text-white px-4 h-10 text-sm font-semibold hover:bg-brand-dark disabled:opacity-40">
                        <Mail className="w-4 h-4" /> Enviar
                      </button>
                    </form>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Envio automático" />
          <div className="px-6 pb-6 pt-4 grid gap-4 text-[15px]">
            <p className="flex gap-3 text-brand">
              <CalendarClock className="w-5 h-5 text-gold-deep shrink-0 mt-0.5" />
              <span>Todos os dias 1, por volta das 06:00 (hora de Maputo), o relatório do mês anterior é enviado por e-mail.</span>
            </p>
            <div className="rounded-2xl bg-cream-2 border border-line p-4">
              <p className="text-sm text-brand-soft">Estado do envio de e-mails</p>
              <p className={`mt-1 font-semibold ${configured ? "text-emerald-700" : "text-red-600"}`}>{configured ? "Activo (Resend)" : "Por configurar"}</p>
              <p className="mt-3 text-sm text-brand-soft">Destinatários</p>
              <p className="mt-1 text-brand break-all">{recipients.length ? recipients.join(", ") : "Nenhum definido"}</p>
            </div>
            <p className="text-sm text-brand-soft">Os alertas de avaliações negativas também são enviados para estes endereços, no momento em que chegam.</p>
          </div>
        </Card>
      </section>
    </>
  );
}
