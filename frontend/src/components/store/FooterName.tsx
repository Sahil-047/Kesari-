"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/**
 * The house's name, very large at the foot of every page: a fixed size for each screen
 * (phone, tablet, computer, wide computer) times the size set in the Studio. A name or
 * typeface too wide for its line is made just small enough to fit on it.
 */
export default function FooterName({ name }: { name: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    const line = el?.parentElement;
    if (!el || !line) return;
    const fit = () => {
      el.style.setProperty("--fit", "1");
      // On a computer the small print stands on both sides of it; on a phone it is on the line below.
      const beside = ([...line.children] as HTMLElement[]).filter((c) => c !== el && c.offsetTop < el.offsetTop + el.offsetHeight && c.offsetTop + c.offsetHeight > el.offsetTop);
      const widest = Math.max(0, ...beside.map((c) => (c.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0));
      const room = line.clientWidth - (widest ? 2 * (widest + 20) : 0);
      el.style.setProperty("--fit", String(Math.min(1, room / el.scrollWidth)));
    };
    const observer = new ResizeObserver(fit);
    observer.observe(line);
    // Its typeface may arrive after the page, or be changed in the Studio.
    const fonts = el.ownerDocument.fonts;
    fonts.addEventListener("loadingdone", fit);
    return () => {
      observer.disconnect();
      fonts.removeEventListener("loadingdone", fit);
    };
  }, [name]);

  return (
    <p
      ref={ref}
      aria-hidden
      style={{ "--fit": 1, fontSize: "calc(var(--name) * var(--size-name, 1) * var(--fit))" } as CSSProperties}
      className="footer-name select-none justify-self-center whitespace-nowrap pr-[0.055em] text-center font-normal leading-[0.76] tracking-[-0.055em] text-ivory [--name:8rem] max-lg:col-span-2 max-[359px]:[--name:7rem] md:[--name:13rem] lg:col-start-2 lg:row-start-1 xl:[--name:17rem] 2xl:[--name:21rem]"
    >
      {name}
    </p>
  );
}
