interface BarDatum {
  label: string;
  value: number;
  tone?: 'gold' | 'emerald';
}

interface BarChartProps {
  data: BarDatum[];
  formatValue: (v: number) => string;
  height?: number;
}

export function BarChart({ data, formatValue, height = 150 }: BarChartProps) {
  const max = Math.max(1, ...data.map((d) => Math.abs(d.value)));
  return (
    <div className="bar-chart" style={{ height }}>
      {data.map((d) => {
        const pct = Math.max(3, (Math.abs(d.value) / max) * 100);
        return (
          <div className="bar-col" key={d.label}>
            <span className="bar-value">{formatValue(d.value)}</span>
            <div
              className={`bar-fill ${d.tone === 'emerald' ? 'emerald' : 'gold'} ${d.value < 0 ? 'negative' : ''}`}
              style={{ height: `${pct}%` }}
              title={`${d.label}: ${formatValue(d.value)}`}
            />
            <span className="bar-label">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

interface DonutProps {
  value: number;
  caption: string;
}

export function Gauge({ value, caption }: DonutProps) {
  const pct = Math.max(0, Math.min(1, value));
  const circumference = 2 * Math.PI * 42;
  return (
    <div className="gauge">
      <svg viewBox="0 0 100 100" role="img" aria-label={caption}>
        <circle cx="50" cy="50" r="42" className="gauge-track" />
        <circle
          cx="50"
          cy="50"
          r="42"
          className="gauge-value"
          strokeDasharray={`${circumference * pct} ${circumference}`}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <div className="gauge-text">
        <strong>{Math.round(pct * 100)}%</strong>
        <span>{caption}</span>
      </div>
    </div>
  );
}
