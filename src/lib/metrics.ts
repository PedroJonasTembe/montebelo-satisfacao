/** Regras de cálculo (secção 5 da especificação). Funções puras, testadas. */

export type TrafficConfig = { green: number; yellow: number; minResponses: number };
export const DEFAULT_TRAFFIC: TrafficConfig = { green: 85, yellow: 70, minResponses: 10 };

/** IS = (média − 1) / 4 × 100, para notas de 1 a 5. */
export function isFromAverage(avg: number | null | undefined): number | null {
  if (avg == null || Number.isNaN(avg)) return null;
  return ((avg - 1) / 4) * 100;
}

export function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** NPS = % promotores (9–10) − % detractores (0–6). */
export function nps(scores: number[]): number | null {
  if (scores.length === 0) return null;
  const promoters = scores.filter((s) => s >= 9).length;
  const detractors = scores.filter((s) => s <= 6).length;
  return ((promoters - detractors) / scores.length) * 100;
}

/** IS global ponderado pelo número de respostas de cada área. */
export function weightedIs(parts: { is: number | null; n: number }[]): number | null {
  const valid = parts.filter((p) => p.is != null && p.n > 0);
  const total = valid.reduce((a, p) => a + p.n, 0);
  if (total === 0) return null;
  return valid.reduce((a, p) => a + (p.is as number) * p.n, 0) / total;
}

export type Light = "green" | "yellow" | "red" | "grey";
export function trafficLight(is: number | null, n: number, cfg: TrafficConfig = DEFAULT_TRAFFIC): Light {
  if (is == null || n < cfg.minResponses) return "grey";
  if (is >= cfg.green) return "green";
  if (is >= cfg.yellow) return "yellow";
  return "red";
}

/** Resposta negativa: média ≤ limite, ou pergunta de satisfação geral com 1 ou 2. */
export function isNegativeResponse(avg: number | null, overall: number | null, threshold = 2): boolean {
  if (avg != null && avg <= threshold) return true;
  if (overall != null && overall <= 2) return true;
  return false;
}

export function toneFromAverage(avg: number | null): "POSITIVE" | "NEUTRAL" | "NEGATIVE" {
  if (avg == null) return "NEUTRAL";
  if (avg >= 4) return "POSITIVE";
  if (avg <= 2) return "NEGATIVE";
  return "NEUTRAL";
}

/** Mês civil em Maputo (UTC+2) → intervalo UTC [início, fim). month = "YYYY-MM". */
export function monthRangeUtc(month: string): { start: Date; end: Date } {
  const [y, m] = month.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1, -2));
  const end = new Date(Date.UTC(y, m, 1, -2));
  return { start, end };
}

export function currentMonthMaputo(now = new Date()): string {
  const d = new Date(now.getTime() + 2 * 3600 * 1000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
