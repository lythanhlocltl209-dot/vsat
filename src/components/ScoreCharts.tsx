interface ScoreRingProps {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  primaryText?: string;
  secondaryText?: string;
  color?: string;
  ariaLabel?: string;
}

export function ScoreRing({
  value,
  max,
  size = 112,
  strokeWidth = 10,
  primaryText,
  secondaryText,
  color = 'var(--pri-solid)',
  ariaLabel,
}: ScoreRingProps) {
  const safeMax = max > 0 ? max : 1;
  const pct = Math.max(0, Math.min(1, value / safeMax));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={ariaLabel || `${primaryText ?? value} ${secondaryText ?? ''}`.trim()}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90 block"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--surface-3)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none pointer-events-none">
        <span
          className="font-extrabold tabular-nums"
          style={{
            fontSize: size >= 110 ? 27 : 20,
            color: 'var(--tx)',
          }}
        >
          {primaryText ?? `${Math.round(pct * 100)}%`}
        </span>
        {secondaryText && (
          <span
            className="font-semibold mt-1"
            style={{
              fontSize: size >= 110 ? 11.5 : 10.5,
              color: 'var(--mu)',
            }}
          >
            {secondaryText}
          </span>
        )}
      </div>
    </div>
  );
}

interface SparkBarProps {
  values: { label: string; score: number; maxScore: number }[];
}

export function MiniScoreBars({ values }: SparkBarProps) {
  const slots = Array.from({ length: Math.max(values.length, 6) }, (_, i) => values[i] ?? null);

  return (
    <div
      className="flex items-end gap-1.5 h-12 shrink-0"
      aria-label={
        values.length > 0
          ? `Biểu đồ cột điểm ${values.length} lượt gần nhất`
          : 'Biểu đồ cột điểm (chưa có dữ liệu)'
      }
      role="img"
    >
      {slots.map((v, i) => {
        if (!v) {
          return (
            <div key={`empty-${i}`} className="flex flex-col items-center gap-0.5 h-full justify-end">
              <div
                className="w-3.5 rounded-t-sm"
                style={{ height: '18%', backgroundColor: 'var(--surface-3)' }}
              />
              <span className="text-[9px] leading-none font-semibold" style={{ color: 'var(--mu)' }}>
                —
              </span>
            </div>
          );
        }
        const rawPct = v.maxScore > 0 ? Math.round((v.score / v.maxScore) * 100) : 0;
        const barH = Math.max(12, Math.min(100, rawPct));
        const barColor =
          rawPct >= 85
            ? 'var(--ok-solid)'
            : rawPct >= 70
              ? 'var(--brand)'
              : rawPct >= 50
                ? 'var(--warn-solid)'
                : 'var(--bad-solid)';
        return (
          <div
            key={`${v.label}-${i}`}
            title={`${v.label}: ${v.score}/${v.maxScore}đ (${rawPct}%)`}
            className="flex flex-col items-center gap-0.5 h-full justify-end"
          >
            <div
              className="w-3.5 rounded-t-sm transition-all"
              style={{ height: `${barH}%`, backgroundColor: barColor, minHeight: 5 }}
            />
            <span className="text-[9px] leading-none font-bold tabular-nums" style={{ color: 'var(--tx-2)' }}>
              {v.score}
            </span>
          </div>
        );
      })}
    </div>
  );
}

interface TrendPoint {
  label: string;
  score: number;
  maxScore: number;
  pct: number;
}

export function ScoreTrendChart({ points }: { points: TrendPoint[] }) {
  if (points.length < 2) {
    return null;
  }

  const W = 680;
  const H = 190;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const coords = points.map((p, idx) => {
    const x = padL + (idx / Math.max(1, points.length - 1)) * plotW;
    const y = padT + (1 - Math.max(0, Math.min(100, p.pct)) / 100) * plotH;
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${padT + plotH} L ${coords[0].x} ${padT + plotH} Z`;

  return (
    <div className="w-full overflow-x-auto no-scrollbar">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block min-w-[340px]"
        role="img"
        aria-label={`Biểu đồ xu hướng phần trăm điểm qua ${points.length} lượt làm bài`}
      >
        <defs>
          <linearGradient id="vsatTrendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--butter)" stopOpacity="0.34" />
            <stop offset="65%" stopColor="var(--brand)" stopOpacity="0.14" />
            <stop offset="100%" stopColor="var(--brand)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padT + (1 - tick / 100) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="var(--bd)"
                strokeDasharray={tick === 0 ? undefined : '4 4'}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--mu)"
                fontWeight="600"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#vsatTrendFill)" />
        <path
          d={linePath}
          fill="none"
          stroke="var(--pri)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((c, i) => (
          <g key={`${c.label}-${i}`}>
            <circle
              cx={c.x}
              cy={c.y}
              r="5.5"
              fill="var(--butter)"
              stroke="var(--pri)"
              strokeWidth="2.4"
            >
              <title>
                {c.label}: {c.score}/{c.maxScore}đ ({c.pct}%)
              </title>
            </circle>
            {(i === 0 || i === coords.length - 1 || points.length <= 8 || i % 2 === 0) && (
              <text
                x={c.x}
                y={H - 8}
                textAnchor="middle"
                fontSize="11"
                fill="var(--mu)"
                fontWeight="600"
              >
                {c.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export interface DistBucket {
  label: string;
  count: number;
  color: string;
}

export function DistributionBarChart({ buckets }: { buckets: DistBucket[] }) {
  const maxCount = Math.max(1, ...buckets.map((b) => b.count));

  return (
    <div className="space-y-3" role="img" aria-label="Phân bố điểm số các lượt làm bài">
      {buckets.map((b) => {
        const w = Math.round((b.count / maxCount) * 100);
        return (
          <div key={b.label} className="space-y-1">
            <div className="flex items-center justify-between text-[13px] font-semibold">
              <span style={{ color: 'var(--tx-2)' }}>{b.label}</span>
              <span className="tabular-nums font-bold" style={{ color: 'var(--tx)' }}>
                {b.count} lượt
              </span>
            </div>
            <div className="h-3 rounded-full overflow-hidden" style={{ background: 'var(--surface-3)' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: b.count > 0 ? `${Math.max(6, w)}%` : '0%',
                  backgroundColor: b.color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}


interface RadarPartChartProps {
  p1: number; // 0..100
  p2: number;
  p3: number;
  p4: number;
}

export function RadarPartChart({ p1, p2, p3, p4 }: RadarPartChartProps) {
  const cx = 110;
  const cy = 92;
  const r = 64;
  const clamp = (v: number) => Math.max(0.08, Math.min(1, v / 100));
  const pts = [
    [cx, cy - r * clamp(p1)], // Top: P1 TF
    [cx + r * clamp(p2), cy], // Right: P2 MCQ
    [cx, cy + r * clamp(p3)], // Bottom: P3 Match
    [cx - r * clamp(p4), cy], // Left: P4 Short
  ];
  const poly = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

  return (
    <svg
      viewBox="0 0 220 186"
      className="w-full max-w-[230px] h-auto mx-auto"
      role="img"
      aria-label={`Biểu đồ Radar 4 phần: Đúng/Sai ${p1}%, Trắc nghiệm ${p2}%, Ghép cột ${p3}%, Trả lời ngắn ${p4}%`}
    >
      {[0.25, 0.5, 0.75, 1].map((lv) => (
        <polygon
          key={lv}
          points={`${cx},${cy - r * lv} ${cx + r * lv},${cy} ${cx},${cy + r * lv} ${cx - r * lv},${cy}`}
          fill="none"
          stroke="var(--bd)"
          strokeWidth="1"
        />
      ))}
      <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke="var(--bd)" strokeWidth="1" />
      <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke="var(--bd)" strokeWidth="1" />
      <polygon points={poly} fill="rgba(0, 61, 142, 0.22)" stroke="var(--pri)" strokeWidth="2.2" />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.6" fill="var(--brand)" />
      ))}
      <text x={cx} y={14} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--tx)">
        Đ/S ({p1}%)
      </text>
      <text x={214} y={cy + 4} textAnchor="end" fontSize="10.5" fontWeight="700" fill="var(--tx)">
        TN ({p2}%)
      </text>
      <text x={cx} y={178} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--tx)">
        Ghép ({p3}%)
      </text>
      <text x={6} y={cy + 4} textAnchor="start" fontSize="10.5" fontWeight="700" fill="var(--tx)">
        TLN ({p4}%)
      </text>
    </svg>
  );
}
