import { asc } from "drizzle-orm";
import { db, areas } from "@/db";
import { requireSession } from "@/lib/auth";
import { allowedAreaIds, pendingCount } from "@/lib/dashboard";
import { Sidebar } from "@/components/sidebar";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const s = await requireSession();
  const allowed = await allowedAreaIds(s);
  const list = (await db.select().from(areas).orderBy(asc(areas.sortOrder))).filter((a) => !allowed || allowed.includes(a.id));
  const pending = await pendingCount(allowed);
  const short = (slug: string, name: string) => (slug === "restaurante" ? "Restaurante" : slug === "spa" ? "Health Club & Spa" : name);

  return (
    <div className="min-h-dvh lg:flex bg-ivory">
      <Sidebar user={{ name: s.name, role: s.role }} areas={list.map((a) => ({ slug: a.slug, name: short(a.slug, a.namePt) }))} pending={pending} />
      <div className="flex-1 min-w-0">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 pb-16">{children}</div>
      </div>
    </div>
  );
}
