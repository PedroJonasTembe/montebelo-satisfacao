import { NextResponse } from "next/server";
import { previousMonth, sendMonthlyReport } from "@/lib/report";
import { baseUrlFrom } from "@/lib/base-url";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Chamado todos os dias pela Vercel (vercel.json). Só envia no dia 1 do mês, hora de Maputo. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ code: "unauthorized" }, { status: 401 });
  }
  const day = Number(new Date().toLocaleDateString("en-GB", { timeZone: "Africa/Maputo", day: "numeric" }));
  const force = new URL(req.url).searchParams.get("force") === "1";
  if (day !== 1 && !force) return NextResponse.json({ skipped: true, reason: "não é dia 1" });
  const month = previousMonth();
  const res = await sendMonthlyReport(month, baseUrlFrom(req));
  return NextResponse.json({ month, ...res }, { status: res.ok ? 200 : 500 });
}
