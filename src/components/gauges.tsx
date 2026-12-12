/** Mostrador circular do índice de satisfação (0–100%). */
export function Ring({
  value,
  size = 160,
  stroke = 12,
  color = "#e9be5d",
  track = "rgba(255,255,255,0.12)",
  children,
}: {
  value: number | null;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {value != null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${(v / 100) * c} ${c}`}
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** Mini-gráfico de linha (sem eixos). */
export function Sparkline({ values, color = "#a8791f", width = 120, height = 36 }: { values: (number | null)[]; color?: string; width?: number; height?: number }) {
  const nums = values.filter((v): v is number => v != null);
  const lo = Math.min(...nums, 100) - 4, hi = Math.max(...nums, 0) + 4;
  const span = Math.max(10, hi - lo);
  const pts = values.map((v, i) => (v == null ? null : ([(i * width) / Math.max(1, values.length - 1), height - 3 - ((v - lo) / span) * (height - 6)] as const)));
  const valid = pts.filter(Boolean) as (readonly [number, number])[];
  if (valid.length < 2) return <svg width={width} height={height} />;
  const d = valid.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
  const last = valid[valid.length - 1];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <path d={`${d}L${last[0]} ${height}L${valid[0][0]} ${height}Z`} fill={color} opacity="0.08" />
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="3" fill={color} />
    </svg>
  );
}

export const LIGHT_HEX = { green: "#3f9b6e", yellow: "#e9be5d", red: "#d95c4f", grey: "#b9afa3" } as const;
