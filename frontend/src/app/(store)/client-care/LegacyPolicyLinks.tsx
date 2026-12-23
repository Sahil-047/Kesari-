"use client";

import { useEffect } from "react";
import { policySections } from "@/lib/store/policySections";

// Old bookmarks include a fragment, which never reaches the server.
export default function LegacyPolicyLinks() {
  useEffect(() => {
    function forward() {
      const hash = window.location.hash;
      if (policySections.some(({ id }) => hash === `#${id}`)) {
        window.location.replace(`/policies${hash}`);
      }
    }
    forward();
    window.addEventListener("hashchange", forward);
    return () => window.removeEventListener("hashchange", forward);
  }, []);
  return null;
}
