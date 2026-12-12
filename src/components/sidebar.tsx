"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutGrid, MessageSquareText, ClipboardList, QrCode, FileText, LogOut, PanelLeftClose, PanelLeftOpen, Menu, X, Search } from "lucide-react";
import { areaIcon } from "./area-icons";
import { Logo, LogoMark } from "./brand";

type Props = {
  user: { name: string; role: string };
  areas: { slug: string; name: string }[];
  pending: number;
};

const ROLE: Record<string, string> = { ADMIN: "Administração", DIRECTOR: "Direcção", AREA_MANAGER: "Responsável de área" };

export function Sidebar({ user, areas, pending }: Props) {
  const path = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("mb_sidebar") === "1");
    } catch {}
  }, []);
  useEffect(() => setOpen(false), [path]);

  const toggle = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem("mb_sidebar", c ? "0" : "1");
      } catch {}
      return !c;
    });

  const sections: { title?: string; items: { href: string; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] }[] = [
    { items: [{ href: "/painel", label: "Visão geral", icon: LayoutGrid }] },
    { title: "Áreas", items: areas.map((a) => ({ href: `/painel/areas/${a.slug}`, label: a.name, icon: areaIcon(a.slug) })) },
    {
      title: "Hóspedes",
      items: [
        { href: "/painel/comentarios", label: "Comentários", icon: MessageSquareText, badge: pending },
        { href: "/painel/respostas", label: "Respostas", icon: ClipboardList },
      ],
    },
    {
      title: "Ferramentas",
      items: [
        { href: "/painel/relatorios", label: "Relatórios", icon: FileText },
        { href: "/painel/qr", label: "Códigos QR", icon: QrCode },
      ],
    },
  ];

  const isActive = (href: string) => (href === "/painel" ? path === "/painel" : path.startsWith(href));
  const wide = !collapsed || open;

  const nav = (
    <div className="flex h-full flex-col bg-white">
      <div className={`flex items-center h-20 px-6 ${wide ? "justify-between" : "justify-center px-0"}`}>
        {wide ? (
          <Link href="/painel" aria-label="Visão geral">
            <Logo className="h-7" color="#3e3934" />
          </Link>
        ) : (
          <Link href="/painel" aria-label="Visão geral">
            <LogoMark className="h-9" color="#3e3934" />
          </Link>
        )}
        {wide && (
          <button
            onClick={open ? () => setOpen(false) : toggle}
            className="grid place-items-center w-9 h-9 rounded-lg text-brand-soft hover:bg-pill hover:text-brand"
            aria-label={open ? "Fechar menu" : "Recolher menu"}
          >
            {open ? <X className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {sections.map((s, i) => (
          <div key={i} className={i ? "mt-5" : "mt-1"}>
            {s.title && wide && <p className="px-4 mb-1.5 text-[13px] font-medium text-brand-soft">{s.title}</p>}
            {s.title && !wide && <div className="mx-4 mb-2 border-t border-line" />}
            <ul className="grid gap-1">
              {s.items.map((it) => {
                const active = isActive(it.href);
                const Icon = it.icon;
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      title={wide ? undefined : it.label}
                      className={`relative flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] transition ${
                        active ? "bg-cream text-brand font-semibold" : "text-brand/80 hover:bg-cream-2 hover:text-brand"
                      } ${wide ? "" : "justify-center px-0"}`}
                    >
                      <Icon className={`w-5 h-5 shrink-0 ${active ? "text-gold-deep" : "text-brand-soft"}`} />
                      {wide && <span className="flex-1 truncate">{it.label}</span>}
                      {wide && !!it.badge && <span className="rounded-full bg-brand text-white text-xs font-semibold px-2.5 py-0.5 tabular">{it.badge}</span>}
                      {!wide && !!it.badge && <span className="absolute top-2 right-4 w-2 h-2 rounded-full bg-gold" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {!wide && (
          <button onClick={toggle} className="mt-6 mx-auto grid place-items-center w-9 h-9 rounded-lg text-brand-soft hover:bg-pill" aria-label="Expandir menu">
            <PanelLeftOpen className="w-5 h-5" />
          </button>
        )}
      </nav>

      <div className={`border-t border-line p-4 flex items-center gap-3 ${wide ? "" : "flex-col"}`}>
        <span className="grid place-items-center w-11 h-11 rounded-full bg-cream text-gold-deep font-semibold shrink-0">{user.name.slice(0, 1).toUpperCase()}</span>
        {wide && (
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-semibold text-brand truncate">{user.name}</p>
            <p className="text-xs text-brand-soft truncate">{ROLE[user.role] ?? user.role}</p>
          </div>
        )}
        <form action="/api/auth/logout" method="post">
          <button className="grid place-items-center w-9 h-9 rounded-lg text-brand-soft hover:bg-pill hover:text-brand" aria-label="Sair" title="Sair">
            <LogOut className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      {/* telemóvel: barra superior */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center gap-3 h-16 px-4 bg-white/95 backdrop-blur border-b border-line">
        <button onClick={() => setOpen(true)} className="grid place-items-center w-10 h-10 -ml-1 rounded-lg text-brand" aria-label="Abrir menu">
          <Menu className="w-6 h-6" />
        </button>
        <Link href="/painel" className="flex-1"><Logo className="h-6" color="#3e3934" /></Link>
        <button onClick={() => router.push("/painel/comentarios")} className="grid place-items-center w-10 h-10 rounded-full border border-line text-brand" aria-label="Procurar">
          <Search className="w-[18px] h-[18px]" />
        </button>
      </div>

      {/* telemóvel: gaveta */}
      {open && <div className="lg:hidden fixed inset-0 z-40 bg-brand/30" onClick={() => setOpen(false)} />}
      <aside className={`lg:hidden fixed inset-y-0 left-0 z-50 w-[19rem] shadow-2xl transition-transform ${open ? "translate-x-0" : "-translate-x-full"}`}>{nav}</aside>

      {/* computador */}
      <div className={`hidden lg:block shrink-0 border-r border-line bg-white transition-[width] ${collapsed ? "w-20" : "w-72"}`}>
        <aside className="sticky top-0 h-dvh">{nav}</aside>
      </div>
    </>
  );
}
