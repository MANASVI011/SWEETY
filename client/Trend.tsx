import { useEffect, useRef, useState } from "react";
import { display } from "./journal";
import { ChartSpline } from "lucide-react";
type Sample = { date: string; value: string | number };

export function Trend({ items, end }: { items: Sample[]; end: string }) {
  const plot = useRef<SVGSVGElement>(null);
  const [width, resize] = useState(668);
  useEffect(() => {
    const observer = new ResizeObserver(([box]) => {
      resize(Math.min(668, Math.max(390, Math.round(box.contentRect.width))));
    });
    observer.observe(plot.current!);
    return () => observer.disconnect();
  }, []);
  const [pinned, pin] = useState("");
  const [hover, preview] = useState("");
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
  const detail = points.find((p) => p.date === (hover || pinned));
  const values = points.map((p) => p.average);
  const low = Math.floor(Math.min(...values) / 10) * 10 - 10;
  const high = Math.ceil(Math.max(...values) / 10) * 10 + 10;
  const last = Number(end.slice(-2));
  const x = (day: number) =>
    last === 1 ? width / 2 + 29 : 86 + ((width - 114) * (day - 1)) / (last - 1);
  const y = (value: number) => 168 - (145 * (value - low)) / (high - low);
  const ticks = Array.from(
    new Set([
      1,
      ...[0.25, 0.5, 0.75, 1].map((n) => 1 + Math.round((last - 1) * n)),
    ]),
  );
  return (
    <figure className="panel">
      <figcaption>
        <h2>
          <ChartSpline />
          Daily averages
        </h2>
        <small aria-live="polite">
          {detail
            ? display(detail.date) +
              " · " +
              detail.average.toFixed(1) +
              " mg/dl"
            : "Select a point to see its daily average"}
        </small>
      </figcaption>
      <svg
        ref={plot}
        viewBox={"0 0 " + width + " 231"}
        onPointerDown={(e) => {
          if (e.pointerType !== "touch") return;
          // Accept taps just outside a small dot on narrow screens.
          const transform = e.currentTarget.getScreenCTM();
          if (!transform) return;
          let closest = 20;
          for (const point of points) {
            const screen = new DOMPoint(
              x(point.day),
              y(point.average),
            ).matrixTransform(transform);
            const distance = Math.hypot(
              e.clientX - screen.x,
              e.clientY - screen.y,
            );
            if (distance < closest) {
              pin(point.date);
              closest = distance;
            }
          }
        }}
        role="img"
        aria-label={
          "Day of month and average glucose in mg/dl. " +
          points
            .map((p) => p.date + " averaged " + p.average.toFixed(1) + " mg/dl")
            .join(", ")
        }
      >
        {[high, (high + low) / 2, low].map((v) => (
          <g key={v}>
            <text x="59" textAnchor="end" y={y(v) + 4}>
              {v}
            </text>
            <path
              stroke="#e4deda"
              strokeDasharray="4 4"
              d={"M68 " + y(v) + "H" + (width - 16)}
            />
          </g>
        ))}
        <path
          d={"M68 12V168H" + (width - 16)}
          stroke="#847b83"
          strokeWidth="1.4"
          fill="none"
        />
        {ticks.map((d) => (
          <g key={d}>
            <path d={"M" + x(d) + " 168v5"} stroke="#847b83" />
            <text textAnchor="middle" x={x(d)} y="191">
              {d}
            </text>
          </g>
        ))}
        <text
          className="axis-title"
          textAnchor="middle"
          transform="translate(17 94) rotate(-90)"
        >
          Glucose (mg/dl)
        </text>
        <text
          className="axis-title"
          textAnchor="middle"
          x={width / 2 + 26}
          y="220"
        >
          Day of month
        </text>
        <polyline
          fill="none"
          stroke="#d2513e"
          strokeWidth="2.7"
          strokeLinejoin="round"
          points={points.map((p) => x(p.day) + "," + y(p.average)).join(" ")}
        />
        {points.map((p) => (
          <circle
            key={p.date}
            tabIndex={0}
            aria-label={
              display(p.date) + " · " + p.average.toFixed(1) + " mg/dl"
            }
            onFocus={() => preview(p.date)}
            onBlur={() => preview("")}
            onPointerEnter={() => preview(p.date)}
            onPointerLeave={() => preview("")}
            onClick={() => pin(p.date)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                pin(p.date);
              }
              if (e.key === "Escape") {
                pin("");
                preview("");
              }
            }}
            cx={x(p.day)}
            cy={y(p.average)}
            r={p.date === detail?.date ? 7 : 5}
            fill="#086c68"
            stroke="white"
            strokeWidth="1.8"
          >
            <title>
              {display(p.date)} · {p.average.toFixed(1)} mg/dl
            </title>
          </circle>
        ))}
      </svg>
    </figure>
  );
}
