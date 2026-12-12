import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/painel/login") return NextResponse.next();

  const token = req.cookies.get("mb_session")?.value;
  let ok = false;
  if (token && process.env.SESSION_SECRET) {
    try {
      await jwtVerify(token, new TextEncoder().encode(process.env.SESSION_SECRET));
      ok = true;
    } catch {}
  }
  if (ok) return NextResponse.next();

  if (pathname.startsWith("/api/")) return NextResponse.json({ code: "unauthorized" }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/painel/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/painel/:path*", "/api/admin/:path*"] };
