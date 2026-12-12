import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function Shell({ children, backHref, backLabel }: { children: React.ReactNode; backHref?: string; backLabel?: string }) {
  return (
    <div className="min-h-dvh flex flex-col bg-cream-2">
      <header className="bg-brand">
        <div className="mx-auto max-w-xl px-5 py-6 flex items-center justify-center">
          <Image src="/logo-white.png" alt="Montebelo Indy Maputo Congress Hotel" width={368} height={53} priority className="h-9 w-auto" />
        </div>
        <div className="h-1 bg-gradient-to-r from-gold-soft via-gold to-gold-soft" />
      </header>
      <main className="flex-1 mx-auto w-full max-w-xl px-5 pt-7 pb-14">
        {backHref && (
          <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-medium text-brand-soft mb-5 hover:text-brand">
            <ArrowLeft className="w-4 h-4" /> {backLabel}
          </Link>
        )}
        {children}
      </main>
      <footer className="text-center text-xs text-brand-soft pb-8">Montebelo Indy Maputo Congress Hotel · Maputo</footer>
    </div>
  );
}
