import type { Metadata } from "next";
import BagView from "@/components/store/BagView";

export const metadata: Metadata = { title: "Bag | Kesari by Bhumika Patel", robots: { index: false } };

export default function BagPage() {
  return (
    <div className="container-x pb-24 pt-10 lg:pt-16">
      <p className="eyebrow">Your selection</p>
      <h1 className="display mb-10 mt-3 text-[2.6rem] lg:text-[3.6rem]">Bag</h1>
      <BagView />
    </div>
  );
}
