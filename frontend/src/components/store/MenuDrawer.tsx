"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
import { outside, resolveNav, type NavColumn, type NavSection } from "@/lib/store/navigation";
import { NAV_TYPE } from "@/lib/store/shopFont";
import CountrySelect from "./CountrySelect";
import SearchPanel from "./SearchPanel";
import { CloseIcon, HeartIcon } from "./icons";

/** A menu's lists on a phone: its own page first when no list has it, its links, then its photos as links. */
function lists(s: NavSection): NavColumn[] {
  const inColumns = (href: string) => s.columns.some((c) => c.links.some((l) => l.href === href));
  const listed = inColumns(s.href);
  const photos = s.photos.filter((p) => p.label && !inColumns(p.href));
  return [
    ...(listed || s.href === "/" ? [] : [{ title: "", links: [{ label: s.label, href: s.href }] }]),
    ...s.columns,
    ...(photos.length ? [{ title: s.collections ? "Collections" : "", links: photos }] : []),
  ];
}

/** Mobile drawer, as set in the Studio: search first, then the menus (those with lists fold open), then the button. */
export default function MenuDrawer({ onClose }: { onClose: () => void }) {
  const cat = useCatalogue();
  const site = useSite();
  const { search, wishlist, country, button } = site.navbar;
  const nav = useMemo(() => resolveNav(cat, site), [cat, site]);
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    // The page it is drawn in: the Studio's preview is a page of its own.
    const page = panel.current!.ownerDocument.body;
    const prev = page.style.overflow;
    page.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", onKey);
    return () => {
      page.style.overflow = prev;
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
        className="site-nav anim-drawer absolute inset-y-0 left-0 flex w-[min(90vw,400px)] flex-col overflow-y-auto bg-ivory text-ink outline-none"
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

        {search ? (
          <div className="px-4 pb-4 pt-2">
            <SearchPanel onNavigate={onClose} />
          </div>
        ) : null}

        <nav aria-label="Main" className="nav-text px-4 [overflow-wrap:anywhere]">
          <ul>
            {nav.map((s) => (
              <li key={s.id} className="border-b border-hairline">
                {!s.phoneLink && (s.columns.length || s.photos.length) ? (
                  <details className="acc">
                    <summary className="text-lead text-burgundy">{s.label}</summary>
                    <div className="space-y-5 pb-5">
                      {lists(s).map((col, i) => (
                        <div key={i}>
                          {col.title ? <p className="eyebrow mb-1">{col.title}</p> : null}
                          <ul>
                            {col.links.map((l) => (
                              <li key={l.href + l.label}>
                                <Link
                                  href={l.href}
                                  {...outside(l.href)}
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
                    {...outside(s.href)}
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

        <div className="nav-text mt-auto space-y-4 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8">
          {button ? (
            <Link href={button.href} {...outside(button.href)} onClick={onClose} className="btn w-full">
              {button.label}
            </Link>
          ) : null}
          {wishlist || country ? (
            <div className="flex items-center justify-between">
              {wishlist ? (
                <Link href="/wishlist" onClick={onClose} className="-ml-1 inline-flex min-h-11 items-center gap-2 px-1 text-fine text-ink-muted transition-colors hover:text-rose">
                  <HeartIcon className="h-5 w-5 text-burgundy" />
                  Your wishlist
                </Link>
              ) : null}
              {country ? <CountrySelect /> : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
