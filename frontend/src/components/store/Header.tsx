"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
import { outside, resolveNav, type NavSection } from "@/lib/store/navigation";
import { NAV_TYPE } from "@/lib/store/shopFont";
import CountrySelect from "./CountrySelect";
import Logo from "./Logo";
import MenuDrawer from "./MenuDrawer";
import Photo from "./Photo";
import SearchPanel from "./SearchPanel";
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon } from "./icons";

/** Whether a menu has anything to open. */
const opens = (s: NavSection) => s.columns.length > 0 || s.photos.length > 0;

/**
 * Tells the header which page is open. On its own, inside Suspense: the address
 * of a category or product page is not known while Next.js prepares it, and
 * reading it in the header itself made those pages fail (500) after every refresh.
 */
function CurrentPath({ onChange }: { onChange: (path: string) => void }) {
  const path = usePathname();
  useEffect(() => onChange(path), [path, onChange]);
  return null;
}

/** Where the menus, the logo and the icons stand on a computer. Phones and tablets always have menu · logo · bag. */
const LAYOUT = {
  centre: { grid: "", menus: "", logo: "", tools: "" },
  left: { grid: "xl:grid-cols-[auto_minmax(0,1fr)_auto] xl:gap-8", menus: "xl:order-2 xl:justify-center", logo: "xl:order-1", tools: "xl:order-3" },
  below: {
    grid: "xl:grid-rows-[minmax(0,1fr)_auto] xl:gap-y-0",
    menus: "xl:col-span-3 xl:row-start-2 xl:justify-center xl:pb-1",
    logo: "xl:col-start-2 xl:row-start-1",
    tools: "xl:col-start-3 xl:row-start-1",
  },
} as const;
const BUTTON = {
  text: "min-h-11 items-center text-ui text-burgundy hover:text-rose",
  filled: "action min-h-10 items-center bg-burgundy px-5 text-ui text-ivory hover:bg-rose",
  outline: "action min-h-10 items-center border border-burgundy px-5 text-ui text-burgundy hover:bg-burgundy hover:text-ivory",
} as const;

/**
 * 2 · Navigation and mega menu, as set in the Studio.
 * Desktop: menus, logo, then search, wishlist, bag and country;
 * a full-width hover panel with link columns and photos.
 * Mobile: menu · logo · bag, with a slide-in drawer.
 * `showing` keeps one menu open (the Studio's preview, while it is edited).
 */
export default function Header({ showing }: { showing?: string }) {
  const [pathname, setPathname] = useState("");
  const { bagCount, wishlist } = useStore();
  const cat = useCatalogue();
  const site = useSite();
  const bar = site.navbar;
  const nav = useMemo(() => resolveNav(cat, site), [cat, site]);
  // More than six menus (a sale or two): their letters shrink with the room there is, so they stay on one line.
  const ems = nav.reduce((n, s) => n + s.label.length * 0.555, (nav.length - 1) * 0.9);
  const navSize = nav.length > 6 ? `max(12.5px, min(1em, ${(100 / ems).toFixed(3)}cqw))` : undefined;
  const find = (id: string | null | undefined) => nav.find((s) => s.id === id && opens(s));
  const [openId, setOpen] = useState<string | null>(null);
  // The menu in the panel; it outlasts `openId` while the panel animates away.
  const [panelId, setPanel] = useState<string | null>(null);
  const open = find(openId) ?? find(showing);
  const panel = open ?? find(panelId);
  const [searching, setSearching] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const timer = useRef<number | undefined>(undefined);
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

  const later = (run: () => void, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(run, ms);
  };
  const close = () => {
    window.clearTimeout(timer.current);
    setOpen(null);
  };
  const show = (s: NavSection) => {
    if (!opens(s)) return close();
    window.clearTimeout(timer.current);
    setSearching(false);
    setOpen(s.id);
    setPanel(s.id);
  };
  const hide = () => later(() => setOpen(null), 160);
  /**
   * The mega panel is a hover affordance for mice only. On touch screens a tap
   * fires synthetic mouseenter, which used to open the panel over the page with
   * no way to close it (and on iPad the first tap was swallowed by the "hover").
   * A mouse only passing through opens nothing, and crossing an item without a
   * panel does not shut the open one at once.
   */
  const hoverShow = (e: React.PointerEvent, s: NavSection | null) => {
    if (e.pointerType !== "mouse") return;
    if (!s || !opens(s)) hide();
    else if (open) show(s);
    else later(() => show(s), 90);
  };
  const toggleSearch = () => {
    close();
    setSearching((v) => !v);
  };
  /** The panel takes the height of its lines, and glides to the next section's height. */
  const fitPanel = (lines: HTMLDivElement | null) => {
    const box = lines?.parentElement;
    if (!lines || !box) return;
    const observer = new ResizeObserver(() => {
      box.style.height = `${lines.offsetHeight}px`;
    });
    observer.observe(lines);
    return () => observer.disconnect();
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
  const hidden = bar.scroll === "tuck" && tucked && !pinned;
  // Sticky bars further down the page (filters, product details) follow the header.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-header-hidden", hidden);
    return () => document.documentElement.removeAttribute("data-header-hidden");
  }, [hidden]);
  // Keyboard users tabbing into the hidden bar get it back.
  const reveal = () => setTucked(false);

  // The closest section wins: /shop/womenswear/lehenga lights Womenswear, not Shop as well.
  const here = nav
    .filter((s) => pathname === s.href || pathname.startsWith(`${s.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  // One section is lit at a time: the open menu, else the current page.
  const lit = (s: NavSection) => (open ?? here)?.id === s.id;
  const place = LAYOUT[bar.layout];

  return (
    <>
      <Suspense fallback={null}>
        <CurrentPath onChange={setPathname} />
      </Suspense>
      <header
        ref={headerRef}
        data-hidden={hidden || undefined}
        onFocusCapture={reveal}
        className={`${NAV_TYPE} site-nav ${bar.scroll === "away" ? "relative" : "sticky top-0"} z-40 bg-ivory text-ink transition-transform duration-300 ease-out will-change-transform data-[hidden]:-translate-y-full motion-reduce:transition-none`}
        onPointerLeave={(e) => e.pointerType === "mouse" && hide()}
        // A link to the page already open changes no route, so every link closes the menu itself.
        onClick={(e) => (e.target as HTMLElement).closest("a") && close()}
      >
        <div
          className={`container-x grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 ${place.grid}`}
          // A second line of menus or a very large logo makes the bar taller.
          style={{ minHeight: "var(--header-h)" }}
        >
          {/* Left: menu (desktop) / drawer + search (mobile) */}
          <div className={`nav-text flex min-w-0 items-center ${place.menus}`}>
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
              {bar.search ? (
                <button
                  type="button"
                  onClick={toggleSearch}
                  className="grid h-11 w-11 place-items-center text-ink hover:text-rose max-sm:hidden"
                  aria-label="Search"
                  aria-expanded={searching}
                >
                  <SearchIcon />
                </button>
              ) : null}
            </div>

            <nav aria-label="Main" className={`hidden max-h-32 min-w-0 overflow-y-auto overscroll-contain xl:block ${navSize ? "w-full [container-type:inline-size]" : ""}`}>
              {/* More menus than fit on the line go on to a second one. */}
              <ul className={`flex flex-wrap items-center gap-x-[1.15rem] text-ui ${bar.layout === "centre" ? "" : "justify-center"}`} style={navSize ? { columnGap: `calc(0.9 * ${navSize})` } : undefined}>
                {nav.map((s) => (
                  <li key={s.id} className="max-w-full" onPointerEnter={(e) => hoverShow(e, s)}>
                    <Link
                      href={s.href}
                      {...outside(s.href)}
                      style={navSize ? { fontSize: navSize } : undefined}
                      onFocus={(e) => e.currentTarget.matches(":focus-visible") && show(s)}
                      aria-expanded={opens(s) ? open?.id === s.id : undefined}
                      aria-haspopup={opens(s) ? "true" : undefined}
                      className={`relative inline-flex min-h-11 max-w-full items-center text-ui [overflow-wrap:anywhere] transition-colors hover:text-rose ${
                        lit(s) ? "text-burgundy" : "text-ink"
                      }`}
                    >
                      {s.label}
                      <span
                        aria-hidden
                        className={`absolute inset-x-0 bottom-2 h-px origin-left bg-gold transition-transform duration-300 ${
                          lit(s) ? "scale-x-100" : "scale-x-0"
                        }`}
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Centre: logo */}
          <div className={place.logo} onPointerEnter={(e) => hoverShow(e, null)}>
            <Logo src={bar.logo} light={bar.dark} priority />
          </div>

          {/* Right: utilities */}
          <div className={`nav-text flex flex-wrap items-center justify-end gap-1 lg:gap-2 ${place.tools}`} onPointerEnter={(e) => hoverShow(e, null)}>
            {bar.button ? (
              <Link href={bar.button.href} {...outside(bar.button.href)} className={`mr-2 hidden whitespace-nowrap transition-colors lg:inline-flex ${BUTTON[bar.button.style]}`}>
                {bar.button.label}
              </Link>
            ) : null}
            {bar.country ? (
              <span className="mr-1 hidden lg:inline-flex">
                <CountrySelect />
              </span>
            ) : null}
            {bar.search ? (
              <button
                type="button"
                onClick={toggleSearch}
                className="hidden h-11 w-11 shrink-0 place-items-center text-ink hover:text-rose xl:grid"
                aria-label="Search"
                aria-expanded={searching}
              >
                <SearchIcon />
              </button>
            ) : null}
            {bar.wishlist ? (
              <Link
                href="/wishlist"
                className="relative hidden h-11 w-11 shrink-0 place-items-center text-ink hover:text-rose sm:grid"
                aria-label={`Wishlist, ${wishlist.length} saved`}
              >
                <HeartIcon />
                {wishlist.length ? (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rose" aria-hidden />
                ) : null}
              </Link>
            ) : null}
            <Link
              href="/bag"
              className="relative -mr-2.5 grid h-11 w-11 shrink-0 place-items-center text-ink hover:text-rose"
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
        {panel ? (
          <div
            data-closing={open ? undefined : true}
            onTransitionEnd={(e) => !open && e.target === e.currentTarget && e.propertyName === "clip-path" && setPanel(null)}
            className="unroll absolute inset-x-0 top-full overflow-hidden bg-ivory shadow-[0_30px_40px_-30px_rgba(42,33,30,0.25)]"
            onPointerEnter={(e) => open && hoverShow(e, open)}
          >
            <div key={panel.id} ref={fitPanel} className="nav-text unroll-items container-x grid max-h-[calc(100dvh-var(--announce-h)-max(var(--header-h),8rem))] grid-cols-12 gap-8 overflow-y-auto overscroll-contain py-10 [overflow-wrap:anywhere]">
              {panel.columns.slice(0, 4).map((col, i) => (
                <div key={i} className="col-span-3">
                  {col.title ? <p className="eyebrow mb-4">{col.title}</p> : null}
                  <ul className="space-y-1">
                    {col.links.map((l) => (
                      <li key={l.href + l.label}>
                        <Link
                          href={l.href}
                          {...outside(l.href)}
                          className="inline-flex min-h-9 items-center text-body text-ink transition-[color,transform] duration-300 ease-out hover:translate-x-1 hover:text-rose"
                        >
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {/* As many as fit on the line beside the columns. */}
              {panel.photos.slice(0, Math.max(0, 4 - panel.columns.length)).map((c, i) => (
                <Link key={i} href={c.href} {...outside(c.href)} className="img-zoom group col-span-3 block">
                  <div className="relative aspect-[4/5] max-h-[22rem] overflow-hidden">
                    <Photo src={c.image} alt="" sizes="25vw" label={c.label} />
                  </div>
                  {c.eyebrow ? <p className="eyebrow mt-3">{c.eyebrow}</p> : null}
                  <p className={`text-body text-burgundy group-hover:text-rose ${c.eyebrow ? "" : "mt-3"}`}>{c.label}</p>
                </Link>
              ))}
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
