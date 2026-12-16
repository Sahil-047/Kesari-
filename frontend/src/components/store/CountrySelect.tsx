"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useStore } from "@/context/StoreContext";
import { REGIONS, type RegionCode } from "@/lib/store/region";
import { ChevronIcon } from "./icons";

/** Room the open list needs, in px: it flips up or left when the page runs out of it. */
const LIST = { width: 256, height: 260 };

/** Country / currency picker: the header, the phone menu, the footer and the delivery estimate. */
export default function CountrySelect({ className = "" }: { className?: string }) {
  const { region, setRegion } = useStore();
  const [open, setOpen] = useState<{ up: boolean; left: boolean } | null>(null);
  // Stays on the page while the list animates away.
  const [closing, setClosing] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();

  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  }, [open]);

  const expanded = Boolean(open) && !closing;

  const show = () => {
    setClosing(false);
    const r = button.current!.getBoundingClientRect();
    setOpen({ up: window.innerHeight - r.bottom < LIST.height && r.top > LIST.height, left: r.right < LIST.width + 8 });
  };
  const close = () => {
    setClosing(true);
    button.current?.focus({ preventScroll: true });
  };
  const pick = (code: RegionCode) => {
    setRegion(code);
    close();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!expanded) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        show();
      }
      return;
    }
    if (e.key === "Escape") {
      // Closes the list only, not the menu around it.
      e.stopPropagation();
      close();
      return;
    }
    const options = [...(list.current?.children ?? [])] as HTMLElement[];
    const at = options.indexOf(document.activeElement as HTMLElement);
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: options.length - 1 }[e.key];
    if (next !== undefined) {
      e.preventDefault();
      options[Math.min(options.length - 1, Math.max(0, next))]?.focus();
    } else if ((e.key === "Enter" || e.key === " ") && at >= 0) {
      e.preventDefault();
      pick(REGIONS[at].code);
    }
  };

  return (
    <div
      className={`relative inline-flex ${className}`}
      onKeyDown={onKeyDown}
      onBlur={(e) => expanded && !e.currentTarget.contains(e.relatedTarget) && setClosing(true)}
    >
      <button
        ref={button}
        type="button"
        // Keeps the list's focus, so this click closes it instead of reopening it.
        onPointerDown={(e) => expanded && e.preventDefault()}
        onMouseDown={(e) => expanded && e.preventDefault()}
        onClick={() => (expanded ? close() : show())}
        aria-haspopup="listbox"
        aria-expanded={expanded}
        aria-controls={expanded ? id : undefined}
        aria-label={`Country and currency: ${region.country}, ${region.currency}`}
        className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-[0.875rem] transition-colors hover:text-rose 2xl:text-[0.9375rem]"
      >
        {region.code} · {region.currency}
        <ChevronIcon className={`h-3.5 w-3.5 transition-transform duration-300 ${expanded ? "-rotate-90" : "rotate-90"}`} />
      </button>
      {open ? (
        <ul
          ref={list}
          id={id}
          role="listbox"
          aria-label="Country and currency"
          data-up={open.up || undefined}
          data-left={open.left || undefined}
          data-closing={closing || undefined}
          onAnimationEnd={(e) => {
            if (!closing || e.target !== e.currentTarget) return;
            setOpen(null);
            setClosing(false);
          }}
          className={`drop absolute z-50 w-64 bg-ivory py-2 text-left text-[0.9375rem] text-ink shadow-[0_18px_50px_-12px_rgba(42,33,30,0.35)] ${
            open.up ? "bottom-full mb-1" : "top-full mt-1"
          } ${open.left ? "left-0" : "right-0"}`}
        >
          {REGIONS.map((r) => (
            <li
              key={r.code}
              role="option"
              tabIndex={-1}
              aria-selected={r.code === region.code}
              onClick={() => pick(r.code)}
              className="group flex min-h-11 cursor-pointer items-center justify-between gap-6 px-4 outline-none transition-colors hover:bg-champagne/50 focus-visible:bg-champagne/50 aria-selected:text-burgundy"
            >
              <span className={`transition-transform duration-300 ease-out group-hover:translate-x-1 group-focus-visible:translate-x-1 ${r.code === region.code ? "font-medium" : ""}`}>{r.country}</span>
              <span className={r.code === region.code ? "font-medium" : "text-ink-muted"}>{r.currency}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
