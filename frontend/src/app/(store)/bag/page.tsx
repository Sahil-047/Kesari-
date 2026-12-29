import type { Metadata } from "next";
import BagView from "@/components/store/BagView";
import { SHOP } from "@/lib/store/shopFont";

export const metadata: Metadata = { title: "Bag | Kesari by Bhumika Patel", robots: { index: false } };

export default function BagPage() {
  return (
    <div data-page="bag" className={SHOP}>
      <BagView />
    </div>
  );
}
