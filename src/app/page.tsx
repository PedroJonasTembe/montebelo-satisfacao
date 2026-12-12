import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Shell } from "@/components/public";

export default async function Home({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams;
  const q = p ? `?p=${encodeURIComponent(p)}` : "";
  return (
    <Shell>
      <div className="pt-4">
        <span className="inline-flex rounded-full border border-line bg-white px-4 py-1.5 text-sm font-medium text-brand">2 minutos · 2 minutes</span>
        <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-brand leading-tight">
          A sua opinião <span className="font-display italic font-medium text-gold-deep">conta</span>
        </h1>
        <p className="mt-2 text-lg text-brand/70">Your opinion matters</p>
        <p className="mt-6 text-brand/80">Ajude-nos a melhorar a sua experiência no Montebelo Indy. Escolha o idioma para começar.</p>

        <div className="mt-8 grid gap-3">
          <Link href={`/pt${q}`} className="group flex items-center justify-between rounded-3xl bg-brand text-white px-6 h-16 text-lg font-semibold hover:bg-brand-dark transition">
            Português <ArrowRight className="w-5 h-5 transition group-hover:translate-x-1" />
          </Link>
          <Link href={`/en${q}`} className="group flex items-center justify-between rounded-3xl bg-white border border-line text-brand px-6 h-16 text-lg font-semibold hover:border-brand/40 transition">
            English <ArrowRight className="w-5 h-5 transition group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </Shell>
  );
}
