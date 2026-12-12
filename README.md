# Montebelo Indy · Sistema de Avaliação da Satisfação

Questionário por código QR (PT e EN, 4 áreas) e painel com índice de satisfação, NPS, comentários, exportação Excel e códigos QR. Desenvolvido pela Raízes Agência Digital.

## Tecnologia

Next.js 15 (App Router) · TypeScript · Tailwind CSS 4 · PostgreSQL (Neon) · Drizzle ORM · publicação na Vercel.

## Variáveis de ambiente

| Variável | Para quê |
| --- | --- |
| `DATABASE_URL` | Ligação PostgreSQL (Neon: usar o URL *pooled*) |
| `SESSION_SECRET` | Chave das sessões do painel (mín. 32 caracteres aleatórios) |
| `IP_HASH_SALT` | Sal para guardar o IP apenas como hash |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Primeiro administrador, criado no primeiro build |
| `PUBLIC_BASE_URL` | Opcional: endereço usado nos QR (por defeito, o domínio actual) |

## Desenvolvimento local

```bash
npm install
cp .env.example .env.local   # e preencher
npm run db:setup             # cria as tabelas e os dados iniciais
npm run dev                  # http://localhost:3000  ·  painel em /painel
npm test                     # testes dos cálculos
```

Dados de demonstração (só local): `BASE=http://localhost:3000 npx tsx scripts/demo-data.ts`.

## Publicação

O `npm run build` aplica primeiro as migrações e os dados iniciais (`scripts/migrate.ts`) e depois compila o Next.js. Na Vercel basta definir as variáveis acima.

Para alterar o esquema: editar `src/db/schema.ts` e correr `npm run db:generate` para criar a nova migração em `drizzle/`.

## Estrutura

```
src/app/                 páginas públicas ([lang], q/[slug], obrigado)
src/app/painel/          painel (visão geral, comentários, QR, login)
src/app/api/             respostas, autenticação, exportação, QR
src/db/                  esquema, ligação e dados iniciais
src/lib/metrics.ts       regras de cálculo (IS, NPS, semáforo) + testes
scripts/migrate.ts       migrações + seed
```
