import { Logo, LogoMark } from "@/components/brand";
import { Lock, Mail } from "lucide-react";

export default async function Login({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <div className="min-h-dvh grid lg:grid-cols-2 bg-ivory">
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-brand to-brand-deep text-white p-12 relative overflow-hidden">
        <div className="absolute inset-0 stripes opacity-60" />
        <Logo className="h-11 self-start" color="#fff" />
        <div className="relative z-10 max-w-md">
          <p className="text-sm uppercase tracking-[0.2em] text-gold">Satisfação dos clientes</p>
          <h2 className="mt-4 font-display text-5xl font-semibold leading-[1.1]">O que os hóspedes dizem, <span className="italic text-gold">num só lugar.</span></h2>
          <p className="mt-4 text-white/70 text-lg">Índice de satisfação por área, comentários para tratar e relatórios mensais.</p>
        </div>
        <p className="relative z-10 text-sm text-white/50">Montebelo Indy Maputo Congress Hotel</p>
        <LogoMark className="absolute -right-32 -bottom-24 h-[34rem] opacity-[0.06]" color="#fff" />
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-10 flex justify-center">
            <Logo className="h-9" color="#3e3934" />
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-brand">Entrar no painel</h1>
          <p className="mt-2 text-brand/70">Use o e-mail e a palavra-passe que recebeu.</p>
          {erro && <p className="mt-6 rounded-2xl bg-red-50 text-red-700 text-sm p-4">E-mail ou palavra-passe incorrectos. Tente novamente.</p>}
          <form action="/api/auth/login" method="post" className="mt-8 grid gap-5">
            <label className="grid gap-2 text-sm font-medium text-brand">
              E-mail
              <span className="flex items-center gap-3 h-14 rounded-2xl border border-line px-4 focus-within:border-brand/50">
                <Mail className="w-5 h-5 text-brand-soft" />
                <input name="email" type="email" required autoComplete="username" placeholder="nome@montebelohotels.com" className="flex-1 bg-transparent outline-none text-base font-normal" />
              </span>
            </label>
            <label className="grid gap-2 text-sm font-medium text-brand">
              Palavra-passe
              <span className="flex items-center gap-3 h-14 rounded-2xl border border-line px-4 focus-within:border-brand/50">
                <Lock className="w-5 h-5 text-brand-soft" />
                <input name="password" type="password" required autoComplete="current-password" className="flex-1 bg-transparent outline-none text-base font-normal" />
              </span>
            </label>
            <button className="mt-2 h-14 rounded-full bg-brand text-white text-base font-semibold hover:bg-brand-dark transition">Entrar</button>
          </form>
        </div>
      </div>
    </div>
  );
}
