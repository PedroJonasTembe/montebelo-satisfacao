"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useRef } from "react";
import { Search, RotateCw } from "lucide-react";

export function useSetParam() {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  return (key: string, value: string) => {
    const p = new URLSearchParams(sp.toString());
    if (value) p.set(key, value);
    else p.delete(key);
    p.delete("page");
    router.push(`${path}?${p.toString()}`);
  };
}

export function SearchInput({ placeholder }: { placeholder: string }) {
  const sp = useSearchParams();
  const set = useSetParam();
  const ref = useRef<HTMLInputElement>(null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        set("q", ref.current?.value.trim() ?? "");
      }}
      className="flex items-center gap-3 h-12 flex-1 min-w-64 rounded-full border border-line bg-white px-4 focus-within:border-brand/40"
    >
      <Search className="w-5 h-5 text-brand-soft shrink-0" />
      <input ref={ref} defaultValue={sp.get("q") ?? ""} placeholder={placeholder} className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-brand-soft" />
    </form>
  );
}

export function SelectParam({ name, options, allLabel }: { name: string; options: { value: string; label: string }[]; allLabel: string }) {
  const sp = useSearchParams();
  const set = useSetParam();
  return (
    <select
      value={sp.get(name) ?? ""}
      onChange={(e) => set(name, e.target.value)}
      className="h-12 rounded-full border border-line bg-white px-5 pr-10 text-[15px] text-brand outline-none focus:border-brand/40 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%233e3934%22 stroke-width=%222%22><path d=%22M6 9l6 6 6-6%22/></svg>')] bg-no-repeat bg-[right_1rem_center]"
    >
      <option value="">{allLabel}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export function RefreshButton() {
  const router = useRouter();
  return (
    <button
      onClick={() => router.refresh()}
      className="inline-flex items-center justify-center gap-2 rounded-full border border-line bg-white text-brand h-12 px-6 text-[15px] font-semibold hover:border-brand/40"
    >
      <RotateCw className="w-4 h-4" /> Actualizar
    </button>
  );
}
