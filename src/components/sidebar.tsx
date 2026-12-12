"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { areaIcon } from "./area-icons";
import {
  LayoutGrid,
  MessageSquareText,
  ClipboardList,
  QrCode,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from "lucide-react";


type Props = {
  user: { name: string; role: string };
  areas: { slug: string; name: string }[];
  pending: number;
};

const ROLE: Record<string, string> = { ADMIN: "Administração", DIRECTOR: "Direcção", AREA_MANAGER: "Responsável de área" };

export function Sidebar({ user, areas, pending }: Props) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("mb_sidebar") === "1");
    } catch {}
  }, []);
  useEffect(() => setOpen(false), [path]);

  const toggle = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem("mb_sidebar", c ? "0" : "1");
      } catch {}
      return !c;
    });
  };

  const sections: { title?: string; items: { href: string; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] }[] = [
    { items: [{ href: "/painel", label: "Visão geral", icon: LayoutGrid }] },
    { title: "Áreas", items: areas.map((a) => ({ href: `/painel/areas/${a.slug}`, label: a.name, icon: areaIcon(a.slug) })) },
    {
      title: "Clientes",
      items: [
        { href: "/painel/comentarios", label: "Comentários", icon: MessageSquareText, badge: pending },
        { href: "/painel/respostas", label: "Respostas", icon: ClipboardList },
      ],
    },
    { title: "Ferramentas", items: [{ href: "/painel/qr", label: "Códigos QR", icon: QrCode }] },
  ];

  const isActive = (href: string) => (href === "/painel" ? path === "/painel" : path.startsWith(href));
  const wide = !collapsed || open;

  const nav = (
    <div className="flex h-full flex-col">
      <div className={`flex items-center h-20 px-5 ${wide ? "justify-between" : "justify-center"}`}>
        {wide && (
          <Link href="/painel" className="block">
            <Image src="/logo-dark.png" alt="Montebelo Indy" width={368} height={53} className="h-8 w-auto" priority />
          </Link>
        )}
        <button
          onClick={open ? () => setOpen(false) : toggle}
          className="hidden lg:grid place-items-center w-9 h-9 rounded-lg text-brand-soft hover:bg-pill hover:text-brand"
          aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
        >
          {collapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
        </button>
        <button onClick={() => setOpen(false)} className="lg:hidden grid place-items-center w-9 h-9 rounded-lg text-brand-soft" aria-label="Fechar menu">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {sections.map((s, i) => (
          <div key={i} className={i ? "mt-5" : "mt-1"}>
            {s.title && wide && <p className="px-3 mb-1.5 text-xs font-medium text-brand-soft">{s.title}</p>}
            {s.title && !wide && <div className="mx-3 mb-2 border-t border-line" />}
            <ul className="grid gap-1">
              {s.items.map((it) => {
                const active = isActive(it.href);
                const Icon = it.icon;
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      title={wide ? undefined : it.label}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition ${
                        active ? "bg-cream text-brand font-semibold" : "text-brand/80 hover:bg-cream-2 hover:text-brand"
                      } ${wide ? "" : "justify-center"}`}
                    >
                      <Icon className={`w-5 h-5 shrink-0 ${active ? "text-gold-deep" : "text-brand-soft group-hover:text-brand"}`} />
                      {wide && <span className="flex-1 truncate">{it.label}</span>}
                      {wide && !!it.badge && (
                        <span className="rounded-full bg-brand text-white text-xs font-semibold px-2 py-0.5 tabular">{it.badge}</span>
                      )}
                      {!wide && !!it.badge && <span className="absolute ml-6 -mt-5 w-2 h-2 rounded-full bg-gold" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={`border-t border-line p-4 flex items-center gap-3 ${wide ? "" : "justify-center"}`}>
        <span className="grid place-items-center w-10 h-10 rounded-full bg-cream text-gold-deep font-semibold shrink-0">
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        {wide && (
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-brand truncate">{user.name}</p>
            <p className="text-xs text-brand-soft truncate">{ROLE[user.role] ?? user.role}</p>
          </div>
        )}
        {wide && (
          <form action="/api/auth/logout" method="post">
            <button className="grid place-items-center w-9 h-9 rounded-lg text-brand-soft hover:bg-pill hover:text-brand" aria-label="Sair" title="Sair">
              <LogOut className="w-5 h-5" />
            </button>
          </form>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* telemóvel: barra superior */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between h-16 px-4 bg-white border-b border-line">
        <button onClick={() => setOpen(true)} className="grid place-items-center w-10 h-10 rounded-lg text-brand" aria-label="Abrir menu">
          <Menu className="w-6 h-6" />
        </button>
        <Image src="/logo-dark.png" alt="Montebelo Indy" width={368} height={53} className="h-7 w-auto" />
        <Link href="/painel/comentarios?estado=aberto" className="relative grid place-items-center w-10 h-10 rounded-lg text-brand" aria-label="Por tratar">
          <MessageSquareText className="w-5 h-5" />
          {!!pending && <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-brand text-white text-[10px] grid place-items-center">{pending}</span>}
        </Link>
      </div>

      {/* telemóvel: gaveta */}
      {open && <div className="lg:hidden fixed inset-0 z-40 bg-brand/30" onClick={() => setOpen(false)} />}
      <aside
        className={`lg:hidden fixed inset-y-0 left-0 z-50 w-72 bg-white shadow-2xl transition-transform ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        {nav}
      </aside>

      {/* computador */}
      <div className={`hidden lg:block shrink-0 border-r border-line bg-white transition-[width] ${collapsed ? "w-20" : "w-72"}`}>
        <aside className="sticky top-0 h-dvh">{nav}</aside>
      </div>
    </>
  );
}
