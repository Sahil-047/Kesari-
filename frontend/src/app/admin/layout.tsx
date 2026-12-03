import AdminProviders from "@/components/admin/AdminProviders";
import AdminShell from "@/components/admin/AdminShell";
import { AuthProvider } from "@/components/admin/AuthProvider";
import type { Metadata } from "next";
import { Suspense } from "react";
import "./admin.css";

/**
 * The Studio renders in the browser only (antd generates random ids, so the
 * layout suspends with no fallback). Opt it out of Next's instant-navigation
 * validation, which can only check prerendered segments; the storefront keeps it.
 */
export const instant = false;

export const metadata: Metadata = {
  title: "Kesari Studio",
  robots: { index: false, follow: false },
};

/**
 * Kesari Studio (CMS), built on Ant Design. `data-lenis-prevent` gives the
 * studio native scrolling instead of the storefront's smooth scroll.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="studio" data-lenis-prevent>
      {/* Ant Design generates random ids on render; render the studio per request. */}
      <Suspense fallback={null}>
        <AdminProviders>
          <AuthProvider>
            <AdminShell>{children}</AdminShell>
          </AuthProvider>
        </AdminProviders>
      </Suspense>
    </div>
  );
}
