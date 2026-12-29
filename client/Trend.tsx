type Sample = { date: string; value: string | number };
export function Trend({ items, end }: { items: Sample[]; end: string }) {
  const days = new Map<string, number[]>();
  for (const item of items) {
    const samples = days.get(item.date) ?? [];
    samples.push(Number(item.value));
    days.set(item.date, samples);
  }
  const points = Array.from(days, ([date, samples]) => ({
    date,
    day: Number(date.slice(-2)),
    average: samples.reduce((sum, x) => sum + x, 0) / samples.length,
  }));
  const values = points.map((p) => p.average);
  const low = Math.floor(Math.min(...values) / 10) * 10 - 10;
  const high = Math.ceil(Math.max(...values) / 10) * 10 + 10;
  const last = Number(end.slice(-2));
  const x = (day: number) =>
    last === 1 ? 320 : 55 + (525 * (day - 1)) / (last - 1);
  const y = (value: number) => 150 - (125 * (value - low)) / (high - low);
  return (
    <figure>
      <figcaption>
        Daily averages <small>mg/dl · day of month · recorded days only</small>
      </figcaption>
      <svg
        viewBox="0 0 610 195"
        role="img"
        aria-label={points
          .map((p) => p.date + " averaged " + p.average.toFixed(1) + " mg/dl")
          .join(", ")}
      >
        {[high, (high + low) / 2, low].map((v) => (
          <g key={v}>
            <text x="4" y={y(v) + 6}>
              {v}
            </text>
            <path stroke="#d1e4df" d={"M55 " + y(v) + "h525"} />
          </g>
        ))}
        {Array.from(new Set([1, Math.ceil(last / 2), last])).map((d) => (
          <text key={d} textAnchor="middle" x={x(d)} y="182">
            {d}
          </text>
        ))}
        <polyline
          fill="none"
          stroke="#08776a"
          strokeWidth="3"
          points={points.map((p) => x(p.day) + "," + y(p.average)).join(" ")}
        />
        {points.map((p) => (
          <circle
            key={p.date}
            cx={x(p.day)}
            cy={y(p.average)}
            r="6"
            fill="#08776a"
            stroke="white"
            strokeWidth="2"
          >
            <title>
              {p.date} · {p.average.toFixed(1)} mg/dl
            </title>
          </circle>
        ))}
      </svg>
    </figure>
  );
}
