"use client";

import { clockTime, FIRST_HOUR, LAST_HOUR } from "@/lib/store/sittings";

/** The twelve places of the dial, 12 at the top, with the bookable hour each stands for. */
const PLACES = Array.from({ length: 12 }, (_, i) => {
  const hour = i < FIRST_HOUR ? i + 12 : i;
  const turn = (i * Math.PI) / 6;
  return {
    label: i || 12,
    hour: hour >= FIRST_HOUR && hour <= LAST_HOUR ? hour : null,
    // Rounded, so the server and the browser write the same number.
    left: `${(50 + 40 * Math.sin(turn)).toFixed(2)}%`,
    top: `${(50 - 40 * Math.cos(turn)).toFixed(2)}%`,
  };
});

const HAND = "absolute bottom-1/2 left-1/2 origin-bottom -translate-x-1/2 rounded-full transition-[rotate,background-color] duration-500 ease-out motion-reduce:transition-none";

/** A clock face: press an hour and the hands go to it, then choose the hour or half past. */
export default function Clock({
  hour,
  minute,
  onChange,
}: {
  hour: number | null;
  minute: number;
  onChange: (hour: number | null, minute: number) => void;
}) {
  // Until an hour is chosen the hands rest at ten past ten, as on a watch in a window.
  const set = hour !== null;
  const ink = set ? "bg-burgundy" : "bg-burgundy/25";
  return (
    <div className="flex flex-col items-center">
      <div role="group" aria-label="Hour" className="relative aspect-square w-full max-w-[19rem] rounded-full bg-ivory lg:max-w-[21rem]">
        <span aria-hidden className={`${HAND} ${ink} h-[21%] w-1.5`} style={{ rotate: `${set ? hour * 30 + minute / 2 : 305}deg` }} />
        <span aria-hidden className={`${HAND} ${ink} h-[29%] w-[3px]`} style={{ rotate: `${set ? minute * 6 : 60}deg` }} />
        <span aria-hidden className={`absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-500 ${set ? "bg-burgundy" : "bg-champagne"}`} />
        {PLACES.map((p) => (
          <button
            key={p.label}
            type="button"
            disabled={p.hour === null}
            aria-label={p.hour === null ? `${p.label} o'clock, not available` : clockTime(p.hour, 0)}
            aria-pressed={set && p.hour === hour}
            onClick={() => onChange(p.hour, minute)}
            style={{ left: p.left, top: p.top }}
            className={`absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[1.125rem] transition-colors duration-300 lg:h-12 lg:w-12 ${
              set && p.hour === hour ? "bg-burgundy text-ivory" : "text-ink hover:bg-champagne disabled:pointer-events-none disabled:text-ink/30"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div role="group" aria-label="Minutes" className="mt-7 flex gap-1.5">
        {[0, 30].map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={minute === m}
            onClick={() => onChange(hour, m)}
            className={`min-h-11 min-w-28 rounded-full px-5 text-[0.9375rem] transition-colors duration-300 ${
              minute === m ? "bg-burgundy text-ivory" : "bg-ivory text-ink hover:text-burgundy"
            }`}
          >
            {set ? clockTime(hour, m) : m ? "Half past" : "On the hour"}
          </button>
        ))}
      </div>
    </div>
  );
}
