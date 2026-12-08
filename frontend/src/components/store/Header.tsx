"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { useCatalogue } from "@/context/CatalogueContext";
import { resolveNav, type NavSection } from "@/lib/store/navigation";
import CountrySelect from "./CountrySelect";
import Logo from "./Logo";
import MenuDrawer from "./MenuDrawer";
import Photo from "./Photo";
import SearchPanel from "./SearchPanel";
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon } from "./icons";

/**
 * 2 · Navigation and mega menu.
 * Desktop: menu left, logo centre; search, wishlist, bag, country right;
 * a full-width hover panel with three link columns and one editorial image.
 * Mobile: menu · logo · bag, with a slide-in drawer.
 */
export default function Header() {
  const pathname = usePathname();
  const { bagCount, wishlist } = useStore();
  const cat = useCatalogue();
  const nav = useMemo(() => resolveNav(cat), [cat]);
  const [open, setOpen] = useState<NavSection | null>(null);
  const [searching, setSearching] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);
  const headerRef = useRef<HTMLElement>(null);

  // Close every panel on navigation.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- route change resets menus */
    setOpen(null);
    setSearching(false);
    setDrawer(false);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        setSearching(false);
      }
    };
    // Touch screens never fire mouseleave, so a tap outside the header closes its panels.
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  const show = (s: NavSection | null) => {
    window.clearTimeout(closeTimer.current);
    setSearching(false);
    setOpen(s?.columns ? s : null);
  };
  /**
   * The mega panel is a hover affordance for mice only. On touch screens a tap
   * fires synthetic mouseenter, which used to open the panel over the page with
   * no way to close it (and on iPad the first tap was swallowed by the "hover").
   */
  const hoverShow = (e: React.PointerEvent, s: NavSection | null) => {
    if (e.pointerType === "mouse") show(s);
  };
  const hide = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(null), 160);
  };

  // Hide the bar while scrolling down the page; bring it back on any scroll up.
  const [tucked, setTucked] = useState(false);
  const pinned = Boolean(open) || searching || drawer;
  useEffect(() => {
    // Scroll events already arrive at most once per frame; setState bails out when unchanged.
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      const delta = y - lastY;
      if (Math.abs(delta) < 6) return; // ignore jitter and momentum wobble
      const barH = headerRef.current?.offsetHeight ?? 80;
      setTucked(delta > 0 && y > barH * 2);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const hidden = tucked && !pinned;
  // Sticky bars further down the page (filters, product details) follow the header.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-header-hidden", hidden);
    return () => document.documentElement.removeAttribute("data-header-hidden");
  }, [hidden]);
  // Keyboard users tabbing into the hidden bar get it back.
  const reveal = () => setTucked(false);

  const isActive = (href: string) => href !== "/" && pathname.startsWith(href.split("?")[0]);

  return (
    <>
      <header
        ref={headerRef}
        data-hidden={hidden || undefined}
        onFocusCapture={reveal}
        className="sticky top-0 z-40 border-b border-hairline bg-ivory/95 backdrop-blur-sm transition-transform duration-300 ease-out will-change-transform data-[hidden]:-translate-y-full motion-reduce:transition-none"
        onPointerLeave={(e) => e.pointerType === "mouse" && hide()}
      >
        <div
          className="container-x grid grid-cols-[1fr_auto_1fr] items-center gap-4"
          style={{ height: "var(--header-h)" }}
        >
          {/* Left: menu (desktop) / drawer + search (mobile) */}
          <div className="flex items-center">
            <div className="flex items-center gap-1 xl:hidden">
              <button
                type="button"
                onClick={() => setDrawer(true)}
                className="-ml-2.5 grid h-11 w-11 place-items-center text-ink hover:text-rose"
                aria-label="Open menu"
                aria-expanded={drawer}
              >
                <MenuIcon className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => setSearching((v) => !v)}
                className="grid h-11 w-11 place-items-center text-ink hover:text-rose max-sm:hidden"
                aria-label="Search"
                aria-expanded={searching}
              >
                <SearchIcon />
              </button>
            </div>

            <nav aria-label="Main" className="hidden xl:block">
              <ul className="flex items-center gap-[1.15rem]">
                {nav.map((s) => (
                  <li key={s.label} onPointerEnter={(e) => hoverShow(e, s)}>
                    <Link
                      href={s.href}
                      onFocus={(e) => e.currentTarget.matches(":focus-visible") && show(s)}
                      aria-expanded={s.columns ? open?.label === s.label : undefined}
                      aria-haspopup={s.columns ? "true" : undefined}
                      className={`relative inline-flex min-h-11 items-center text-[0.84rem] font-semibold tracking-[0.04em] transition-colors hover:text-rose ${
                        open?.label === s.label || isActive(s.href) ? "text-burgundy" : "text-ink"
                      }`}
                    >
                      {s.label}
                      <span
                        aria-hidden
                        className={`absolute inset-x-0 bottom-2 h-px origin-left bg-gold transition-transform duration-300 ${
                          open?.label === s.label || isActive(s.href) ? "scale-x-100" : "scale-x-0"
                        }`}
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Centre: logo */}
          <div onPointerEnter={(e) => hoverShow(e, null)}>
            <Logo priority />
          </div>

          {/* Right: utilities */}
          <div className="flex items-center justify-end gap-1 lg:gap-2" onPointerEnter={(e) => hoverShow(e, null)}>
            <Link
              href="/appointments"
              className="mr-2 hidden min-h-11 items-center text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-burgundy hover:text-rose lg:inline-flex"
            >
              Book Appointment
            </Link>
            <span className="mr-1 hidden lg:inline-flex">
              <CountrySelect compact />
            </span>
            <button
              type="button"
              onClick={() => setSearching((v) => !v)}
              className="hidden h-11 w-11 place-items-center text-ink hover:text-rose xl:grid"
              aria-label="Search"
              aria-expanded={searching}
            >
              <SearchIcon />
            </button>
            <Link
              href="/wishlist"
              className="relative hidden h-11 w-11 place-items-center text-ink hover:text-rose sm:grid"
              aria-label={`Wishlist, ${wishlist.length} saved`}
            >
              <HeartIcon />
              {wishlist.length ? (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rose" aria-hidden />
              ) : null}
            </Link>
            <Link
              href="/bag"
              className="relative -mr-2.5 grid h-11 w-11 place-items-center text-ink hover:text-rose"
              aria-label={`Bag, ${bagCount} items`}
            >
              <BagIcon />
              {bagCount ? (
                <span
                  className="absolute right-0.5 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-burgundy px-1 text-[0.62rem] font-semibold leading-none text-ivory"
                  aria-hidden
                >
                  {bagCount}
                </span>
              ) : null}
            </Link>
          </div>
        </div>

        {/* Mega panel */}
        {open?.columns ? (
          <div
            className="anim-fade absolute inset-x-0 top-full border-b border-hairline bg-ivory shadow-[0_30px_40px_-30px_rgba(42,33,30,0.25)]"
            onPointerEnter={(e) => hoverShow(e, open)}
          >
            <div className="container-x grid grid-cols-12 gap-8 py-10">
              {open.columns.map((col) => (
                <div key={col.title} className="col-span-3">
                  <p className="eyebrow mb-4">{col.title}</p>
                  <ul className="space-y-1">
                    {col.links.map((l) => (
                      <li key={l.href + l.label}>
                        <Link
                          href={l.href}
                          className="inline-flex min-h-9 items-center font-serif text-[1.2rem] text-ink transition-colors hover:text-rose"
                        >
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {open.feature ? (
                <Link href={open.feature.href} className="img-zoom group col-span-3 block">
                  <div className="relative aspect-[4/5] max-h-[22rem] overflow-hidden">
                    <Photo src={open.feature.image} alt="" sizes="25vw" label={open.feature.title} />
                  </div>
                  <p className="eyebrow mt-3">{open.feature.eyebrow}</p>
                  <p className="font-serif text-xl text-burgundy group-hover:text-rose">{open.feature.title}</p>
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Search panel */}
        {searching ? (
          <div className="anim-fade absolute inset-x-0 top-full border-b border-hairline bg-ivory shadow-[0_30px_40px_-30px_rgba(42,33,30,0.25)]">
            <div className="container-x relative py-8">
              <div className="pr-14">
                <SearchPanel autoFocus onNavigate={() => setSearching(false)} />
              </div>
              <button
                type="button"
                onClick={() => setSearching(false)}
                className="absolute right-[var(--gutter)] top-8 grid h-11 w-11 place-items-center text-ink hover:text-rose"
                aria-label="Close search"
              >
                <CloseIcon />
              </button>
            </div>
          </div>
        ) : null}
      </header>

      {drawer ? <MenuDrawer onClose={() => setDrawer(false)} /> : null}
    </>
  );
}
