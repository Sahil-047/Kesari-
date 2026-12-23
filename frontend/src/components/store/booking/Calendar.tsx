"use client";

import { useState, type KeyboardEvent } from "react";
import { ChevronIcon } from "@/components/store/icons";
import { addDays, addMonths, dayName, isOpen, lastMonth, monthGrid, monthName } from "@/lib/store/sittings";

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TURN =
  "grid h-11 w-11 place-items-center rounded-full text-burgundy transition-colors duration-300 hover:bg-ivory disabled:pointer-events-none disabled:opacity-25";
const STEP: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/** One month at a time; days that cannot be booked are pale. `now` is today, or "" until the page is live. */
export default function Calendar({ now, value, onChange }: { now: string; value: string; onChange: (day: string) => void }) {
  const [turned, setTurned] = useState("");
  // Opens on the first month that still has a day to give.
  let first = now;
  if (now) while (!isOpen(first, now)) first = addDays(first, 1);
  const month = turned || first.slice(0, 7);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = STEP[e.key];
    const from = (e.target as HTMLElement).dataset.day;
    if (!step || !from) return;
    e.preventDefault();
    // On to the next open day in that direction, within the month shown.
    for (let d = addDays(from, step); d.startsWith(month); d = addDays(d, step)) {
      const next = e.currentTarget.querySelector<HTMLButtonElement>(`[data-day="${d}"]:enabled`);
      if (next) return next.focus();
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <p aria-live="polite" className="text-[1.5rem] font-medium tracking-[-0.02em] text-burgundy lg:text-[1.75rem]">
          {month ? monthName(`${month}-01`) : " "}
        </p>
        <div className="-mr-2 flex">
          <button type="button" aria-label="Previous month" disabled={!now || month <= first.slice(0, 7)} onClick={() => setTurned(addMonths(month, -1))} className={TURN}>
            <ChevronIcon className="h-5 w-5 rotate-180" />
          </button>
          <button type="button" aria-label="Next month" disabled={!now || month >= lastMonth(now)} onClick={() => setTurned(addMonths(month, 1))} className={TURN}>
            <ChevronIcon className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div aria-hidden className="mt-5 grid grid-cols-7 text-center text-[0.8125rem] text-ink-muted">
        {WEEK.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      {/* Nothing below moves from month to month: always six weeks tall on a phone, filling the panel on a computer. */}
      <div role="group" aria-label="Day" onKeyDown={onKeyDown} className="mt-2 grid grid-cols-7 grid-rows-[repeat(6,2.875rem)] lg:flex-1 lg:auto-rows-fr lg:grid-rows-none">
        {month
          ? monthGrid(month).map((day, i) =>
              day ? (
                <button
                  key={day}
                  type="button"
                  data-day={day}
                  disabled={!isOpen(day, now)}
                  aria-label={dayName(day)}
                  aria-pressed={day === value}
                  onClick={() => onChange(day)}
                  className={`grid h-11 w-11 place-items-center place-self-center rounded-full text-[1.0625rem] transition-colors duration-300 lg:h-12 lg:w-12 ${
                    day === value ? "bg-burgundy text-ivory" : "text-ink hover:bg-ivory disabled:pointer-events-none disabled:text-ink/30"
                  }`}
                >
                  {Number(day.slice(8))}
                </button>
              ) : (
                <span key={`e${i}`} />
              ),
            )
          : null}
      </div>
    </div>
  );
}
