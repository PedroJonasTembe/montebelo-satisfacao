import Image from "next/image";
import { Lock, Mail } from "lucide-react";

export default async function Login({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <div className="min-h-dvh grid lg:grid-cols-2 bg-white">
      <div className="hidden lg:flex flex-col justify-between bg-brand text-white p-12 relative overflow-hidden">
        <Image src="/logo-white.png" alt="Montebelo Indy Maputo Congress Hotel" width={368} height={53} className="h-10 w-auto self-start" priority />
        <div className="relative z-10 max-w-md">
          <p className="text-sm uppercase tracking-[0.2em] text-gold">Satisfação dos clientes</p>
          <h2 className="mt-4 text-4xl font-bold leading-tight">O que os clientes dizem, num só lugar.</h2>
          <p className="mt-4 text-white/70 text-lg">Índice de satisfação por área, comentários para tratar e relatórios mensais.</p>
        </div>
        <p className="relative z-10 text-sm text-white/50">Montebelo Indy Maputo Congress Hotel</p>
        <div className="absolute -right-32 -bottom-32 w-[28rem] h-[28rem] rounded-full border-[3rem] border-gold/15" />
        <div className="absolute right-24 top-24 w-40 h-40 rounded-full bg-gold/10" />
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-10 flex justify-center">
            <Image src="/logo-dark.png" alt="Montebelo Indy" width={368} height={53} className="h-9 w-auto" priority />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-brand">Entrar no painel</h1>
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
