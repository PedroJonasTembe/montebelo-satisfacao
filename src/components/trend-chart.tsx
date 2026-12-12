import { monthShort } from "./admin";

const COLORS = ["#3e3934", "#b8935a", "#4f7a6b", "#8a5a7a"];

/** Gráfico de linhas simples em SVG: IS mensal por área nos últimos 12 meses. */
export function TrendChart({ months, series }: { months: string[]; series: { name: string; values: (number | null)[] }[] }) {
  const W = 720, H = 240, L = 40, R = 16, T = 16, B = 32;
  const x = (i: number) => L + (i * (W - L - R)) / (months.length - 1);
  const y = (v: number) => T + ((100 - v) * (H - T - B)) / 100;
  const ticks = [0, 25, 50, 75, 100];
  const hasData = series.some((s) => s.values.some((v) => v != null));

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Evolução mensal do índice de satisfação">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#ebe5dc" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#6b625a">{t}%</text>
          </g>
        ))}
        {months.map((m, i) => (
          <text key={m} x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="#6b625a">{monthShort(m)}</text>
        ))}
        {series.map((s, si) => {
          const pts = s.values.map((v, i) => (v == null ? null : [x(i), y(v)] as const));
          const segs: string[] = [];
          let cur = "";
          pts.forEach((p) => {
            if (!p) { if (cur) segs.push(cur); cur = ""; return; }
            cur += `${cur ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
          });
          if (cur) segs.push(cur);
          return (
            <g key={s.name}>
              {segs.map((d, k) => <path key={k} d={d} fill="none" stroke={COLORS[si % COLORS.length]} strokeWidth="2.2" />)}
              {pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r="3" fill={COLORS[si % COLORS.length]} />)}
            </g>
          );
        })}
        {!hasData && <text x={W / 2} y={H / 2} textAnchor="middle" fill="#6b625a" fontSize="13">Ainda sem respostas neste período</text>}
      </svg>
      <div className="flex flex-wrap gap-4 mt-2 text-xs text-brand-soft">
        {series.map((s, si) => (
          <span key={s.name} className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5" style={{ background: COLORS[si % COLORS.length] }} />
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}
