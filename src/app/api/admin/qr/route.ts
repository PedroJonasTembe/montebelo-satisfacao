import QRCode from "qrcode";
import { getSession } from "@/lib/auth";
import { baseUrlFrom } from "@/lib/base-url";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!(await getSession())) return new Response("unauthorized", { status: 401 });
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const format = url.searchParams.get("format") === "svg" ? "svg" : "png";
  const download = url.searchParams.get("dl") === "1";
  const target = `${baseUrlFrom(req)}/${code ? `?p=${encodeURIComponent(code)}` : ""}`;
  const name = `qr-montebelo-${code ?? "geral"}.${format}`;
  const opts = { margin: 2, color: { dark: "#3e3934", light: "#ffffff" }, errorCorrectionLevel: "M" as const };
  const headers: Record<string, string> = download ? { "content-disposition": `attachment; filename="${name}"` } : {};

  if (format === "svg") {
    const svg = await QRCode.toString(target, { ...opts, type: "svg" });
    return new Response(svg, { headers: { ...headers, "content-type": "image/svg+xml" } });
  }
  const png = await QRCode.toBuffer(target, { ...opts, width: 1000 });
  return new Response(new Uint8Array(png), { headers: { ...headers, "content-type": "image/png" } });
}
