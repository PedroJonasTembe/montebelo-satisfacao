import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, users } from "@/db";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const form = await req.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const back = (q: string) => NextResponse.redirect(new URL(`/painel/login?${q}`, req.url), 303);

  const [u] = await db.select().from(users).where(eq(users.email, email));
  if (!u || !u.active || !(await bcrypt.compare(password, u.passwordHash))) return back("erro=1");

  const token = await createSessionToken({ uid: u.id, email: u.email, name: u.name, role: u.role });
  const res = NextResponse.redirect(new URL("/painel", req.url), 303);
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  return res;
}
