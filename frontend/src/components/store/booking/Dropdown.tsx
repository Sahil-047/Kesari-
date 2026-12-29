"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronIcon } from "@/components/store/icons";

const ROW = 48;

/** A form field that opens a list in the site's own look, as wide as the field itself. */
export default function Dropdown({
  label,
  labelClass,
  fieldClass,
  options,
  value,
  onChange,
}: {
  label: string;
  labelClass: string;
  fieldClass: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState<{ up: boolean } | null>(null);
  // Stays on the page while the list animates away.
  const [closing, setClosing] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const expanded = Boolean(open) && !closing;

  useEffect(() => {
    if (!open) return;
    const rows = list.current;
    (rows?.querySelector<HTMLElement>('[aria-selected="true"]') ?? (rows?.firstElementChild as HTMLElement | null))?.focus({ preventScroll: true });
  }, [open]);

  const show = () => {
    setClosing(false);
    const r = button.current!.getBoundingClientRect();
    const height = options.length * ROW + 24;
    setOpen({ up: window.innerHeight - r.bottom < height && r.top > height });
  };
  const close = () => {
    setClosing(true);
    button.current?.focus({ preventScroll: true });
  };
  const pick = (option: string) => {
    onChange(option);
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
      // Closes the list only, not a panel it stands in.
      e.preventDefault();
      return close();
    }
    const rows = [...(list.current?.children ?? [])] as HTMLElement[];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 }[e.key];
    if (next !== undefined) {
      e.preventDefault();
      rows[Math.min(rows.length - 1, Math.max(0, next))]?.focus();
    } else if ((e.key === "Enter" || e.key === " ") && at >= 0) {
      e.preventDefault();
      pick(options[at]);
    }
  };

  return (
    <div>
      <span id={`${id}-label`} className={labelClass}>
        {label}
      </span>
      <div className="relative" onKeyDown={onKeyDown} onBlur={(e) => expanded && !e.currentTarget.contains(e.relatedTarget) && setClosing(true)}>
        <button
          ref={button}
          id={`${id}-button`}
          type="button"
          // Keeps the list's focus, so this click closes it instead of reopening it.
          onPointerDown={(e) => expanded && e.preventDefault()}
          onMouseDown={(e) => expanded && e.preventDefault()}
          onClick={() => (expanded ? close() : show())}
          aria-haspopup="listbox"
          aria-expanded={expanded}
          aria-controls={expanded ? id : undefined}
          aria-labelledby={`${id}-label ${id}-button`}
          className={`${fieldClass} flex items-center justify-between gap-3 text-left`}
        >
          <span className={value ? "" : "text-ink-muted"}>{value || "Choose"}</span>
          <ChevronIcon className={`h-4 w-4 shrink-0 text-burgundy transition-transform duration-300 ${expanded ? "-rotate-90" : "rotate-90"}`} />
        </button>
        {open ? (
          <ul
            ref={list}
            id={id}
            role="listbox"
            aria-labelledby={`${id}-label`}
            data-up={open.up || undefined}
            data-closing={closing || undefined}
            onAnimationEnd={(e) => {
              if (!closing || e.target !== e.currentTarget) return;
              setOpen(null);
              setClosing(false);
            }}
            className={`drop absolute inset-x-0 z-30 bg-ivory py-2 text-body text-ink shadow-[0_18px_50px_-12px_rgba(42,33,30,0.35)] ${
              open.up ? "bottom-full mb-1.5" : "top-full mt-1.5"
            }`}
          >
            {options.map((o) => (
              <li
                key={o}
                role="option"
                tabIndex={-1}
                aria-selected={o === value}
                onClick={() => pick(o)}
                className="group flex min-h-12 cursor-pointer items-center justify-between gap-4 px-4 outline-none transition-colors duration-300 hover:bg-champagne/50 focus-visible:bg-champagne/50 aria-selected:text-burgundy"
              >
                <span className="transition-transform duration-300 ease-out group-hover:translate-x-1 group-focus-visible:translate-x-1">{o}</span>
                {o === value ? <span aria-hidden className="h-2 w-2 rounded-full bg-burgundy" /> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
