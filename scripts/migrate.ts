/**
 * Aplica as migrações e carrega os dados iniciais (só se a base estiver vazia).
 * Corre no build da Vercel e localmente com `npm run db:setup`.
 */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import * as s from "../src/db/schema";
import { AREAS, TOUCHPOINTS, DEFAULT_SETTINGS } from "../src/db/seed-data";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log("[db] DATABASE_URL ausente: migração ignorada");
    return;
  }
  const local = /localhost|127\.0\.0\.1/.test(url);
  const pool = new Pool({ connectionString: url, ssl: local ? undefined : { rejectUnauthorized: false } });
  const db = drizzle(pool, { schema: s });

  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("[db] migrações aplicadas");

  const existing = await db.select({ id: s.areas.id }).from(s.areas).limit(1);
  if (existing.length === 0) {
    for (const [i, a] of AREAS.entries()) {
      const [area] = await db
        .insert(s.areas)
        .values({
          slug: a.slug,
          namePt: a.namePt,
          nameEn: a.nameEn,
          descPt: a.descPt,
          descEn: a.descEn,
          icon: a.icon,
          sortOrder: i,
        })
        .returning();
      const [v] = await db.insert(s.questionnaireVersions).values({ areaId: area.id, version: 1 }).returning();
      await db.insert(s.questions).values(
        a.questions.map((q, j) => ({
          versionId: v.id,
          key: q.key,
          type: q.type,
          textPt: q.pt,
          textEn: q.en,
          required: q.required ?? true,
          isOverall: q.isOverall ?? false,
          sortOrder: j,
          options: q.options ?? null,
        })),
      );
    }
    await db.insert(s.touchpoints).values(TOUCHPOINTS).onConflictDoNothing();
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      await db.insert(s.settings).values({ key, value }).onConflictDoNothing();
    }
    console.log("[db] dados iniciais carregados");
  }

  const email = (process.env.ADMIN_EMAIL ?? "admin@montebelo.local").toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "montebelo2026";
  const found = await db.select().from(s.users).where(eq(s.users.email, email));
  if (found.length === 0) {
    await db.insert(s.users).values({
      email,
      name: "Administrador",
      passwordHash: await bcrypt.hash(password, 10),
      role: "ADMIN",
    });
    console.log(`[db] administrador criado: ${email}`);
  }

  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
