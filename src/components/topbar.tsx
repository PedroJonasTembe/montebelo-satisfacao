"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export function SearchBox() {
  const ref = useRef<HTMLInputElement>(null);
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const q = ref.current?.value.trim();
        if (q) router.push(`/painel/comentarios?q=${encodeURIComponent(q)}`);
      }}
      className="hidden md:flex items-center gap-3 h-11 w-80 rounded-full border border-line bg-white/80 px-4 shadow-sm focus-within:border-brand/40"
    >
      <Search className="w-5 h-5 text-brand-soft" />
      <input ref={ref} placeholder="Procurar comentários" className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-brand-soft" />
      <kbd className="whitespace-nowrap rounded-full bg-pill px-2.5 py-0.5 text-xs font-semibold text-brand-soft">Ctrl K</kbd>
    </form>
  );
}
