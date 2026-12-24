"use client";

import { App } from "antd";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * While there is unsaved work, asks before it is lost: on closing or reloading
 * the tab, and on any link inside the site (the sidebar, breadcrumbs).
 * Links that open a new tab, and links to this same screen, pass through.
 */
export function useLeaveGuard(dirty: boolean) {
  const { modal } = App.useApp();
  const router = useRouter();

  useEffect(() => {
    if (!dirty) return;

    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();

    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const to = new URL(link.href, window.location.href);
      if (to.origin !== window.location.origin) return;
      if (to.pathname === window.location.pathname && to.search === window.location.search) return;

      // Stopped here, before Next's link handler, then followed only on "Leave".
      e.preventDefault();
      e.stopPropagation();
      modal.confirm({
        title: "Leave without saving?",
        content: "Your changes on this screen have not been saved and will be lost.",
        okText: "Leave",
        cancelText: "Stay",
        okButtonProps: { danger: true },
        onOk: () => router.push(to.pathname + to.search + to.hash),
      });
    };

    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, modal, router]);
}
