import Link from "next/link";
import { Shell } from "@/components/public";

export default async function Home({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams;
  const q = p ? `?p=${encodeURIComponent(p)}` : "";
  return (
    <Shell>
      <div className="text-center pt-6">
        <h1 className="text-2xl font-semibold text-brand">A sua opinião conta</h1>
        <p className="text-brand-soft mt-1">Your opinion matters</p>
        <p className="mt-8 text-sm uppercase tracking-widest text-brand-soft">Escolha o idioma · Choose your language</p>
        <div className="mt-4 grid gap-3">
          <Link href={`/pt${q}`} className="rounded-xl bg-brand text-white py-4 text-lg font-medium shadow-sm hover:bg-brand-dark">
            Português
          </Link>
          <Link href={`/en${q}`} className="rounded-xl bg-white text-brand border border-sand-dark py-4 text-lg font-medium shadow-sm hover:border-brand">
            English
          </Link>
        </div>
      </div>
    </Shell>
  );
}
