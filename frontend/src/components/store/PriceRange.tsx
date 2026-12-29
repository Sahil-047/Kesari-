"use client";

import { useRef, type CSSProperties, type PointerEvent } from "react";

export type Range = [number, number];

/** Prices rounded out to whole steps for the slider, or null when they are all about the same. */
export function priceScale(prices: number[]): { min: number; max: number; step: number } | null {
  if (!prices.length) return null;
  const [low, high] = [Math.min(...prices), Math.max(...prices)];
  if (low === high) return null;
  // About a hundred stops, each a round amount: 1, 2 or 5 followed by zeros.
  const rough = (high - low) / 100;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough)!);
  return { min: Math.floor(low / step) * step, max: Math.ceil(high / step) * step, step };
}

/** One line with a handle at each end, for the lowest and the highest price. */
export default function PriceRange({ min, max, step, value: [low, high], onChange, format }: { min: number; max: number; step: number; value: Range; onChange: (value: Range) => void; format: (price: number) => string }) {
  const held = useRef<"low" | "high" | null>(null);
  const lowInput = useRef<HTMLInputElement>(null);
  const highInput = useRef<HTMLInputElement>(null);
  const share = (v: number) => (v - min) / (max - min);

  const set = (end: "low" | "high", v: number) => onChange(end === "low" ? [Math.min(v, high - step), high] : [low, Math.max(v, low + step)]);

  // The handles move by themselves; a press on the line brings the nearer one there.
  const at = (e: PointerEvent<HTMLDivElement>) => {
    const line = e.currentTarget.getBoundingClientRect();
    const v = min + Math.min(1, Math.max(0, (e.clientX - line.left) / line.width)) * (max - min);
    return Math.round((v - min) / step) * step + min;
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const v = at(e);
    const end = Math.abs(v - low) < Math.abs(v - high) || v < low ? "low" : "high";
    held.current = end;
    e.currentTarget.setPointerCapture(e.pointerId);
    set(end, v);
    (end === "low" ? lowInput : highInput).current?.focus({ preventScroll: true });
    e.preventDefault();
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => held.current && set(held.current, at(e));
  const release = () => {
    held.current = null;
  };

  const handle = (end: "low" | "high", v: number) => (
    <input
      ref={end === "low" ? lowInput : highInput}
      type="range"
      min={min}
      max={max}
      step={step}
      value={v}
      aria-label={end === "low" ? "Lowest price" : "Highest price"}
      aria-valuetext={format(v)}
      onChange={(e) => set(end, Number(e.target.value))}
      // Together at the right end, the lower handle is the one that can still move.
      style={{ zIndex: end === "low" && share(low) > 0.5 ? 2 : 1 }}
    />
  );

  return (
    <div>
      <p className="flex justify-between gap-4 text-body tabular-nums text-ink">
        <span>{format(low)}</span>
        <span>{format(high)}</span>
      </p>
      <div
        className="price-range"
        style={{ "--low": share(low), "--high": share(high) } as CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
      >
        {handle("low", low)}
        {handle("high", high)}
      </div>
    </div>
  );
}
