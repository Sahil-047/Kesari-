"use client";

import { bucketLabel, inr } from "@/lib/admin/format";
import { useEffect, useRef, useState, type PointerEvent } from "react";

export type Point = { key: string; revenue: number; orders: number };

/** Measures its box so the SVG can be drawn at real pixel width (no stretched strokes). */
function useWidth(initial = 600) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(0, Math.round(entry!.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Floating value label above a point; stays inside the chart box. */
function Tip({ x, y, width, title, value, note }: { x: number; y: number; width: number; title: string; value: string; note?: string }) {
  return (
    <div className="db-tip" style={{ left: Math.min(Math.max(x, 70), width - 70), top: Math.max(0, y - 64) }}>
      <span>{title}</span>
      <strong>{value}</strong>
      {note && <span>{note}</span>}
    </div>
  );
}

/**
 * Revenue over the period: a soft area under one line, monochrome.
 * Pointer events (not mouse events) so the readout also follows a finger.
 */
export function AreaChart({ data, height = 150 }: { data: Point[]; height?: number }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { top: 10, bottom: 22, x: 4 };
  const plotH = height - pad.top - pad.bottom;
  const max = Math.max(1, ...data.map((d) => d.revenue));
  const step = data.length > 1 ? (width - pad.x * 2) / (data.length - 1) : 0;
  const px = (i: number) => pad.x + i * step;
  const py = (v: number) => pad.top + plotH - (v / max) * plotH;

  // Smooth curve through the points (horizontal-tangent cubic), never overshooting below zero.
  const line = data
    .map((d, i) => {
      if (i === 0) return `M ${px(0)} ${py(d.revenue)}`;
      const cx = (px(i - 1) + px(i)) / 2;
      return `C ${cx} ${py(data[i - 1]!.revenue)} ${cx} ${py(d.revenue)} ${px(i)} ${py(d.revenue)}`;
    })
    .join(" ");
  const area = data.length ? `${line} L ${px(data.length - 1)} ${py(0)} L ${px(0)} ${py(0)} Z` : "";
  const labelEvery = Math.max(1, Math.ceil(data.length / 6), Math.ceil((data.length * 56) / Math.max(width, 1)));

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!data.length) return;
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setHover(Math.min(data.length - 1, Math.max(0, Math.round((x - pad.x) / (step || 1)))));
  };
  const active = hover === null ? null : data[hover];
  const total = data.reduce((s, d) => s + d.revenue, 0);

  return (
    <div ref={ref} className="db-chart">
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={data.length ? `Revenue ${inr(total)} from ${bucketLabel(data[0]!.key)} to ${bucketLabel(data[data.length - 1]!.key)}` : "No revenue data"}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="db-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--studio-ink)" stopOpacity="0.12" />
            <stop offset="100%" stopColor="var(--studio-ink)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1={0} x2={width} y1={py(0)} y2={py(0)} stroke="var(--studio-hairline)" />
        {area && <path d={area} fill="url(#db-area)" />}
        {line && <path d={line} fill="none" stroke="var(--studio-ink)" strokeWidth={1.75} strokeLinejoin="round" />}
        {active && hover !== null && (
          <>
            <line x1={px(hover)} x2={px(hover)} y1={pad.top} y2={py(0)} stroke="var(--studio-border)" strokeDasharray="3 3" />
            <circle cx={px(hover)} cy={py(active.revenue)} r={4} fill="var(--studio-surface)" stroke="var(--studio-ink)" strokeWidth={2} />
          </>
        )}
        {data.map((d, i) =>
          i % labelEvery === 0 ? (
            <text key={d.key} x={px(i)} y={height - 6} textAnchor={i === 0 ? "start" : "middle"} className="db-axis">
              {bucketLabel(d.key)}
            </text>
          ) : null,
        )}
      </svg>
      {active && hover !== null && (
        <Tip x={px(hover)} y={py(active.revenue)} width={width} title={bucketLabel(active.key)} value={inr(active.revenue)} note={`${active.orders} order${active.orders === 1 ? "" : "s"}`} />
      )}
    </div>
  );
}

/** Folds a long series into at most `max` groups so pill bars stay readable. */
function group(data: Point[], max: number): Point[] {
  if (data.length <= max) return data;
  const size = Math.ceil(data.length / max);
  const out: Point[] = [];
  for (let i = 0; i < data.length; i += size) {
    const chunk = data.slice(i, i + size);
    out.push({ key: chunk[0]!.key, revenue: chunk.reduce((s, d) => s + d.revenue, 0), orders: chunk.reduce((s, d) => s + d.orders, 0) });
  }
  return out;
}

/** Orders per period as rounded pill bars; the hovered (or latest) bar is darker. */
export function PillBars({ data, height = 150, max: maxBars = 10 }: { data: Point[]; height?: number; max?: number }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const bars = group(data, maxBars);
  const pad = { top: 10, bottom: 22 };
  const plotH = height - pad.top - pad.bottom;
  const max = Math.max(1, ...bars.map((d) => d.orders));
  const slot = width / Math.max(bars.length, 1);
  const barW = Math.min(36, Math.max(8, slot * 0.62));
  const active = hover === null ? null : bars[hover];
  // Dates need ~52px each; skip labels rather than let them run together.
  const labelEvery = Math.max(1, Math.ceil(52 / Math.max(slot, 1)));

  return (
    <div ref={ref} className="db-chart">
      <svg width={width} height={height} role="img" aria-label={`Orders: ${bars.reduce((s, d) => s + d.orders, 0)} in this period`} onPointerLeave={() => setHover(null)}>
        {bars.map((d, i) => {
          const x = i * slot + (slot - barW) / 2;
          // Empty periods keep a short stub so the rhythm of the row stays visible.
          const h = Math.max(barW, (d.orders / max) * plotH);
          const on = hover === null ? i === bars.length - 1 : hover === i;
          return (
            <g key={d.key} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
              <rect x={i * slot} y={0} width={slot} height={height} fill="transparent" />
              <rect x={x} y={pad.top + plotH - h} width={barW} height={h} rx={barW / 2} className={on ? "db-pill is-on" : "db-pill"} data-empty={d.orders === 0 || undefined} />
              {i % labelEvery === 0 && (
                <text x={x + barW / 2} y={height - 6} textAnchor="middle" className="db-axis">
                  {bucketLabel(d.key)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {active && hover !== null && (
        <Tip
          x={hover * slot + slot / 2}
          y={pad.top + plotH - Math.max(barW, (active.orders / max) * plotH)}
          width={width}
          title={bars.length < data.length ? `From ${bucketLabel(active.key)}` : bucketLabel(active.key)}
          value={`${active.orders} order${active.orders === 1 ? "" : "s"}`}
          note={inr(active.revenue)}
        />
      )}
    </div>
  );
}
