"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutGrid, MessageSquareText, ClipboardList, QrCode, LogOut, PanelLeftClose, PanelLeftOpen, Menu, X } from "lucide-react";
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
    { title: "Ferramentas", items: [{ href: "/painel/qr", label: "Códigos QR", icon: QrCode }] },
  ];

  const isActive = (href: string) => (href === "/painel" ? path === "/painel" : path.startsWith(href));
  const wide = !collapsed || open;

  const nav = (
    <div className="relative flex h-full flex-col bg-brand-deep text-white overflow-hidden">
      {/* marca d'água: o símbolo do hotel */}
      <LogoMark className="pointer-events-none absolute -bottom-16 -right-20 h-72 opacity-[0.04]" color="#fff" />

      <div className={`relative px-6 pt-8 pb-6 ${wide ? "" : "px-0 flex justify-center"}`}>
        {wide ? (
          <Link href="/painel" className="block">
            <Logo className="h-8" color="#fff" />
            <div className="mt-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-gradient-to-r from-gold/70 to-transparent" />
            </div>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Satisfação dos hóspedes</p>
          </Link>
        ) : (
          <Link href="/painel" aria-label="Visão geral">
            <LogoMark className="h-10" color="#fff" />
          </Link>
        )}
      </div>

      <nav className="relative flex-1 overflow-y-auto px-3 pb-4">
        {sections.map((s, i) => (
          <div key={i} className={i ? "mt-6" : ""}>
            {s.title && wide && <p className="px-4 mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">{s.title}</p>}
            {s.title && !wide && <div className="mx-4 mb-3 border-t border-white/10" />}
            <ul className="grid gap-0.5">
              {s.items.map((it) => {
                const active = isActive(it.href);
                const Icon = it.icon;
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      title={wide ? undefined : it.label}
                      className={`group relative flex items-center gap-3 rounded-xl px-4 py-2.5 text-[15px] transition ${
                        active ? "bg-white/[0.08] text-white font-semibold" : "text-white/65 hover:bg-white/[0.05] hover:text-white"
                      } ${wide ? "" : "justify-center px-0"}`}
                    >
                      {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-gold" />}
                      <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? "text-gold" : "text-white/50 group-hover:text-white/80"}`} />
                      {wide && <span className="flex-1 truncate">{it.label}</span>}
                      {wide && !!it.badge && (
                        <span className="rounded-full bg-gold text-brand-deep text-xs font-bold px-2 py-0.5 tabular">{it.badge}</span>
                      )}
                      {!wide && !!it.badge && <span className="absolute top-1.5 right-3 w-2 h-2 rounded-full bg-gold" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={`relative border-t border-white/10 p-4 flex items-center gap-3 ${wide ? "" : "flex-col"}`}>
        <span className="grid place-items-center w-10 h-10 rounded-full bg-gradient-to-br from-gold to-gold-deep text-brand-deep font-bold shrink-0">
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        {wide && (
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{user.name}</p>
            <p className="text-xs text-white/50 truncate">{ROLE[user.role] ?? user.role}</p>
          </div>
        )}
        <form action="/api/auth/logout" method="post">
          <button className="grid place-items-center w-9 h-9 rounded-lg text-white/50 hover:bg-white/10 hover:text-white" aria-label="Sair" title="Sair">
            <LogOut className="w-[18px] h-[18px]" />
          </button>
        </form>
      </div>

      <button
        onClick={open ? () => setOpen(false) : toggle}
        className={`hidden lg:grid absolute top-8 right-3 place-items-center w-8 h-8 rounded-lg text-white/40 hover:bg-white/10 hover:text-white ${wide ? "" : "static mx-auto mb-3"}`}
        aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
      >
        {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
      </button>
    </div>
  );

  return (
    <>
      {/* telemóvel: barra superior */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between h-16 px-4 bg-brand-deep text-white">
        <button onClick={() => setOpen(true)} className="grid place-items-center w-10 h-10 rounded-lg" aria-label="Abrir menu">
          <Menu className="w-6 h-6" />
        </button>
        <Logo className="h-6" color="#fff" />
        <Link href="/painel/comentarios?estado=aberto" className="relative grid place-items-center w-10 h-10 rounded-lg" aria-label="Por tratar">
          <MessageSquareText className="w-5 h-5" />
          {!!pending && <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-gold text-brand-deep text-[10px] font-bold grid place-items-center">{pending}</span>}
        </Link>
      </div>

      {/* telemóvel: gaveta */}
      {open && <div className="lg:hidden fixed inset-0 z-40 bg-black/40" onClick={() => setOpen(false)} />}
      <aside className={`lg:hidden fixed inset-y-0 left-0 z-50 w-72 shadow-2xl transition-transform ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <button onClick={() => setOpen(false)} className="absolute z-10 top-4 right-4 grid place-items-center w-9 h-9 rounded-lg text-white/60" aria-label="Fechar menu">
          <X className="w-5 h-5" />
        </button>
        {nav}
      </aside>

      {/* computador */}
      <div className={`hidden lg:block shrink-0 transition-[width] ${collapsed ? "w-20" : "w-72"}`}>
        <aside className="sticky top-0 h-dvh">{nav}</aside>
      </div>
    </>
  );
}
