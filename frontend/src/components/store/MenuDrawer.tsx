"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { useCatalogue } from "@/context/CatalogueContext";
import { resolveNav } from "@/lib/store/navigation";
import { NAV_TYPE } from "@/lib/store/shopFont";
import CountrySelect from "./CountrySelect";
import SearchPanel from "./SearchPanel";
import { CloseIcon, HeartIcon } from "./icons";

/** Mobile drawer: search first, then the six sections as accordions, then Book Appointment. */
export default function MenuDrawer({ onClose }: { onClose: () => void }) {
  const cat = useCatalogue();
  const nav = useMemo(() => resolveNav(cat), [cat]);
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className={`${NAV_TYPE} fixed inset-0 z-[70]`} role="dialog" aria-modal="true" aria-label="Menu">
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className="anim-fade absolute inset-0 bg-ink/40"
        tabIndex={-1}
      />
      <div
        ref={panel}
        tabIndex={-1}
        className="anim-drawer absolute inset-y-0 left-0 flex w-[min(90vw,400px)] flex-col overflow-y-auto bg-ivory outline-none"
      >
        <div className="flex items-center justify-between px-4 pt-3">
          <span className="eyebrow">Menu</span>
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 grid h-11 w-11 place-items-center text-ink hover:text-rose"
            aria-label="Close menu"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="px-4 pb-4 pt-2">
          <SearchPanel onNavigate={onClose} />
        </div>

        <nav aria-label="Main" className="px-4">
          <ul>
            {nav.map((s) => (
              <li key={s.label} className="border-b border-hairline">
                {s.columns && s.label !== "World of Kesari" ? (
                  <details className="acc">
                    <summary className="text-lead text-burgundy">{s.label}</summary>
                    <div className="space-y-5 pb-5">
                      {[...s.columns, ...(s.collections?.length ? [{ title: "Collections", links: s.collections }] : [])].map((col) => (
                        <div key={col.title}>
                          <p className="eyebrow mb-1">{col.title}</p>
                          <ul>
                            {col.links.map((l) => (
                              <li key={l.href + l.label}>
                                <Link
                                  href={l.href}
                                  onClick={onClose}
                                  className="flex min-h-11 items-center text-body text-ink hover:text-rose"
                                >
                                  {l.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </details>
                ) : (
                  <Link
                    href={s.href}
                    onClick={onClose}
                    className="flex min-h-[3.25rem] items-center text-lead text-burgundy hover:text-rose"
                  >
                    {s.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto space-y-4 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8">
          <Link href="/appointments" onClick={onClose} className="btn w-full">
            Book Appointment
          </Link>
          <div className="flex items-center justify-between">
            <Link href="/wishlist" onClick={onClose} className="-ml-1 inline-flex min-h-11 items-center gap-2 px-1 text-fine text-ink-muted transition-colors hover:text-rose">
              <HeartIcon className="h-5 w-5 text-burgundy" />
              Your wishlist
            </Link>
            <CountrySelect />
          </div>
        </div>
      </div>
    </div>
  );
}
