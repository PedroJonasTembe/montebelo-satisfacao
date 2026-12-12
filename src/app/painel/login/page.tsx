import Image from "next/image";

export default async function Login({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <div className="min-h-dvh grid place-items-center bg-brand px-5">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <Image src="/logo-white.png" alt="Montebelo Indy" width={368} height={53} className="h-10 w-auto" priority />
        </div>
        <form action="/api/auth/login" method="post" className="rounded-2xl bg-white p-6 shadow-xl grid gap-4">
          <div>
            <h1 className="text-xl font-semibold text-brand">Painel de satisfação</h1>
            <p className="text-sm text-brand-soft">Entre com o seu e-mail e palavra-passe.</p>
          </div>
          {erro && <p className="rounded-lg bg-red-50 text-red-700 text-sm p-3">E-mail ou palavra-passe incorrectos.</p>}
          <label className="grid gap-1 text-sm text-brand">
            E-mail
            <input name="email" type="email" required autoComplete="username" className="rounded-lg border border-sand-dark p-3" />
          </label>
          <label className="grid gap-1 text-sm text-brand">
            Palavra-passe
            <input name="password" type="password" required autoComplete="current-password" className="rounded-lg border border-sand-dark p-3" />
          </label>
          <button className="rounded-lg bg-brand text-white py-3 font-medium hover:bg-brand-dark">Entrar</button>
        </form>
      </div>
    </div>
  );
}
