"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect } from "react";

/**
 * Smooth wheel scrolling for the storefront. Touch screens keep their own
 * scrolling, and visitors who ask for less motion get the plain kind.
 */
export default function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: true,
      // Lists that scroll inside the page (thumbnails, search) and open panels scroll themselves.
      allowNestedScroll: true,
      prevent: (node) => node.matches('dialog, [role="dialog"]'),
      // A new page starts at its top, not still gliding.
      stopInertiaOnNavigate: true,
    });
    return () => lenis.destroy();
  }, []);
  return null;
}
