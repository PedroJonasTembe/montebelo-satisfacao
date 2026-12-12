import { monthShort } from "./ui";

export const SERIES_COLORS = ["#3e3934", "#e9be5d", "#9c8466", "#6f8f7a"];

/** Gráfico de linhas em SVG: IS mensal (0–100%) nos últimos 12 meses. Com uma só série, desenha a área preenchida. */
export function TrendChart({ months, series, height = 260, width = 900 }: { months: string[]; series: { name: string; values: (number | null)[] }[]; height?: number; width?: number }) {
  const W = width, H = height, L = 44, R = 16, T = 18, B = 34;
  const x = (i: number) => L + (i * (W - L - R)) / (months.length - 1);
  const y = (v: number) => T + ((100 - v) * (H - T - B)) / 100;
  const ticks = [0, 25, 50, 75, 100];
  const hasData = series.some((s) => s.values.some((v) => v != null));
  const single = series.length === 1;

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Evolução mensal do índice de satisfação">
        <defs>
          <linearGradient id="fillGold" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#e9be5d" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#e9be5d" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#f0ebe2" strokeDasharray={t === 0 ? undefined : "3 5"} />
            <text x={L - 10} y={y(t) + 4} textAnchor="end" fontSize="12" fill="#9a8f84">{t}%</text>
          </g>
        ))}
        {months.map((m, i) => (
          <text key={m} x={x(i)} y={H - 10} textAnchor="middle" fontSize="12" fill="#9a8f84">{monthShort(m)}</text>
        ))}
        {series.map((s, si) => {
          const color = single ? "#c9962f" : SERIES_COLORS[si % SERIES_COLORS.length];
          const pts = s.values.map((v, i) => (v == null ? null : ([x(i), y(v)] as const)));
          const runs: (readonly [number, number])[][] = [];
          let cur: (readonly [number, number])[] = [];
          pts.forEach((p) => {
            if (!p) { if (cur.length) runs.push(cur); cur = []; return; }
            cur.push(p);
          });
          if (cur.length) runs.push(cur);
          return (
            <g key={s.name}>
              {runs.map((r, k) => {
                const d = r.map((p, j) => `${j ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
                return (
                  <g key={k}>
                    {single && r.length > 1 && (
                      <path d={`${d}L${r[r.length - 1][0]} ${y(0)}L${r[0][0]} ${y(0)}Z`} fill="url(#fillGold)" />
                    )}
                    <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                  </g>
                );
              })}
              {pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#fff" stroke={color} strokeWidth="2.5" />)}
            </g>
          );
        })}
        {!hasData && <text x={W / 2} y={H / 2} textAnchor="middle" fill="#9a8f84" fontSize="14">Ainda sem respostas neste período</text>}
      </svg>
      {!single && (
        <div className="flex flex-wrap gap-x-5 gap-y-2 mt-3 text-sm text-brand/80">
          {series.map((s, si) => (
            <span key={s.name} className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ background: SERIES_COLORS[si % SERIES_COLORS.length] }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
