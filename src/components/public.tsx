import Image from "next/image";
import Link from "next/link";

export function Shell({ children, backHref, backLabel }: { children: React.ReactNode; backHref?: string; backLabel?: string }) {
  return (
    <div className="min-h-dvh flex flex-col">
      <header className="bg-brand text-white">
        <div className="mx-auto max-w-xl px-5 py-5 flex items-center justify-center">
          <Image src="/logo-white.png" alt="Montebelo Indy Maputo Congress Hotel" width={368} height={53} priority className="h-9 w-auto" />
        </div>
        <div className="h-1 bg-gold" />
      </header>
      <main className="flex-1 mx-auto w-full max-w-xl px-5 pt-6 pb-12">
        {backHref && (
          <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-brand-soft mb-4 hover:text-brand">
            <span aria-hidden>←</span> {backLabel}
          </Link>
        )}
        {children}
      </main>
      <footer className="text-center text-xs text-brand-soft/80 pb-6">Montebelo Indy Maputo Congress Hotel</footer>
    </div>
  );
}

export function AreaIcon({ name, className = "w-7 h-7" }: { name: string; className?: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (name) {
    case "restaurant":
      return (
        <svg viewBox="0 0 24 24" className={className} {...common}>
          <path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.2 1.2-3.5 3.6-3.5 7v3H17" />
        </svg>
      );
    case "events":
      return (
        <svg viewBox="0 0 24 24" className={className} {...common}>
          <rect x="3" y="4" width="18" height="11" rx="1.5" />
          <path d="M8 21l4-6 4 6M12 4V2.5" />
        </svg>
      );
    case "spa":
      return (
        <svg viewBox="0 0 24 24" className={className} {...common}>
          <path d="M12 20c-4.5 0-8-2.8-8-6.5 2.6 0 5 1 6.3 2.6M12 20c4.5 0 8-2.8 8-6.5-2.6 0-5 1-6.3 2.6M12 20c-2.2-2-3-4.6-3-7 0-2.6 1.2-5.2 3-7 1.8 1.8 3 4.4 3 7 0 2.4-.8 5-3 7Z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} {...common}>
          <path d="M3 19V7M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6" />
          <circle cx="7" cy="11.5" r="1.8" />
        </svg>
      );
  }
}
