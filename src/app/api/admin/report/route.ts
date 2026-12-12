import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { buildReportPdf, sendMonthlyReport, previousMonth } from "@/lib/report";
import { baseUrlFrom } from "@/lib/base-url";

export const runtime = "nodejs";
export const maxDuration = 60;

const monthFrom = (req: Request) => {
  const m = new URL(req.url).searchParams.get("m");
  return m && /^\d{4}-\d{2}$/.test(m) ? m : previousMonth();
};

/** Descarregar o PDF de um mês. */
export async function GET(req: Request) {
  if (!(await getSession())) return new Response("unauthorized", { status: 401 });
  const month = monthFrom(req);
  const pdf = await buildReportPdf(month);
  return new Response(new Uint8Array(pdf), {
    headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="relatorio-satisfacao-${month}.pdf"` },
  });
}

/** Enviar o relatório de um mês por e-mail agora. */
export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return new Response("unauthorized", { status: 401 });
  const month = monthFrom(req);
  if (s.role !== "ADMIN" && s.role !== "DIRECTOR") return NextResponse.redirect(new URL(`/painel/relatorios?erro=permissao`, req.url), 303);
  const res = await sendMonthlyReport(month, baseUrlFrom(req));
  const q = res.ok ? `enviado=${month}` : `erro=${encodeURIComponent(res.error ?? "falha")}`;
  return NextResponse.redirect(new URL(`/painel/relatorios?${q}`, req.url), 303);
}
