import { ChartNoAxesCombined, ChartSpline } from "lucide-react";
import type { Entry } from "./ReadingForm";
import { slots } from "../shared/readings";

export function DailyChart({ items }: { items: Entry[] }) {
  const values = items.map((item) => Number(item.value));
  const min = Math.max(0, Math.floor(Math.min(...values) / 20) * 20 - 20);
  const step = Math.max(
    10,
    Math.ceil((Math.max(...values) + 8 - min) / 40) * 10,
  );
  const x = (slot: number) => 57 + slot * 117;
  const y = (value: number) => 202 - ((value - min) * 42) / step;
  const line = items
    .map((item) => x(item.slot) + "," + y(Number(item.value)))
    .join(" ");
  return (
    <aside className="panel daily-chart">
      <section className="panel-head">
        <h2>
          <ChartSpline />
          Daily pattern
        </h2>
        <small>mg/dl</small>
      </section>
      {items.length ? (
        <svg
          className="plot"
          viewBox="0 0 450 246"
          role="img"
          aria-label={items
            .map((i) => slots[i.slot] + ": " + i.value + " mg/dl")
            .join(", ")}
        >
          <defs>
            <linearGradient id="shade" x2="0" y2="1">
              <stop stopColor="#ff7351" stopOpacity=".28" />
              <stop offset="1" stopColor="#ff7351" stopOpacity=".015" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((n) => (
            <g key={n}>
              <text x="28" textAnchor="end" y={202 - n * 42 + 4}>
                {min + n * step}
              </text>
              <path
                d={"M40 " + (202 - n * 42) + "H426"}
                stroke="#e6e0dc"
                strokeDasharray="4 4"
              />
            </g>
          ))}
          {items.length > 1 && (
            <>
              <polygon
                fill="url(#shade)"
                points={
                  line +
                  " " +
                  x(items[items.length - 1].slot) +
                  ",202 " +
                  x(items[0].slot) +
                  ",202"
                }
              />
              <polyline
                fill="none"
                points={line}
                stroke="#dc5039"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
            </>
          )}
          {["Fasting", "Breakfast", "Lunch", "Dinner"].map((label, slot) => (
            <text key={label} textAnchor="middle" x={x(slot)} y="232">
              {label}
            </text>
          ))}
          {items.map((item) => (
            <g key={item.slot}>
              <circle
                cx={x(item.slot)}
                cy={y(Number(item.value))}
                r="6"
                stroke="#dd503c"
                strokeWidth="3"
                fill="white"
              />
              <text
                className="point"
                textAnchor="middle"
                x={x(item.slot)}
                y={y(Number(item.value)) - 16}
              >
                {item.value}
              </text>
            </g>
          ))}
        </svg>
      ) : (
        <div className="placeholder">
          <ChartNoAxesCombined />
          <p>Your readings will appear here as you log them.</p>
        </div>
      )}
    </aside>
  );
}
