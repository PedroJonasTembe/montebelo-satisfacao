/** Gera respostas de demonstração (só para testes locais). Uso: BASE=http://localhost:3000 npx tsx scripts/demo-data.ts */
import { Pool } from "pg";
const BASE = process.env.BASE ?? "http://localhost:3000";
const areas: Record<string, { choice: [string, string[]]; ratings: string[] }> = {
  hotel: { choice: ["alojamento", ["quarto", "villa"]], ratings: ["rececao", "conforto", "limpeza", "equipa", "piscinas", "qualidade_preco", "geral"] },
  restaurante: { choice: ["servico_rest", ["pequeno_almoco", "almoco", "jantar", "lobby_bar"]], ratings: ["qualidade_pratos", "variedade", "rapidez", "atendimento", "ambiente", "qualidade_preco", "geral"] },
  eventos: { choice: ["tipo_evento", ["conferencia", "reuniao", "casamento"]], ratings: ["organizacao", "salas", "catering", "apoio", "geral"] },
  spa: { choice: ["servico_spa", ["ginasio", "tratamento", "sauna"]], ratings: ["instalacoes", "limpeza", "tratamentos", "profissionais", "ambiente", "geral"] },
};
const bias: Record<string, number> = { hotel: 4.2, restaurante: 3.7, eventos: 4.4, spa: 4.5 };
const commentsPt = ["Equipa muito simpática, voltaremos!", "O pequeno-almoço podia ter mais variedade.", "Quarto limpo e confortável.", "Demorou muito a servir o jantar.", "Excelente massagem, ambiente muito calmo.", "O ar condicionado do quarto não funcionava bem.", "Sala de conferência óptima, mas o som falhou.", "Adorei o forno a lenha!"];
const tps = ["rec", "quarto", "forno", "lobby", "congresso", "spa", null];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const rate = (b: number) => Math.max(1, Math.min(5, Math.round(b + (Math.random() - 0.5) * 2.4)));
async function main() {
  let ok = 0;
  for (let i = 0; i < 70; i++) {
    const slug = pick(Object.keys(areas)); const a = areas[slug];
    const answers: any[] = [{ questionKey: a.choice[0], choice: pick(a.choice[1]) }];
    for (const k of a.ratings) answers.push({ questionKey: k, rating: rate(bias[slug]) });
    answers.push({ questionKey: "recomendacao", nps: Math.max(0, Math.min(10, Math.round(bias[slug] * 2 + (Math.random() - 0.4) * 4))) });
    const res = await fetch(`${BASE}/api/responses`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `10.0.${i}.${i}` },
      body: JSON.stringify({ areaSlug: slug, locale: Math.random() < 0.7 ? "pt" : "en", touchpointCode: pick(tps), deviceId: `demo-device-${i}-xyz`, startedAt: Date.now() - 60000, answers,
        comment: Math.random() < 0.5 ? pick(commentsPt) : undefined, contact: Math.random() < 0.15 ? { consent: true, name: "Cliente Teste", email: "cliente@exemplo.com", room: "214" } : { consent: false } }) });
    if (res.status === 201) ok++; else console.log(res.status, await res.text());
  }
  console.log("respostas criadas:", ok);
  // espalha parte das respostas pelos meses anteriores, para o gráfico
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query(`update responses set submitted_at = submitted_at - ((id % 6) * interval '1 month') where device_id like 'demo-%' and id % 3 <> 0`);
  await pool.end();
}
main();
