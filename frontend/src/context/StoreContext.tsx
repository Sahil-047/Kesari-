"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "@/lib/store/toast";
import { formatMoney, regionFor, type Region, type RegionCode } from "@/lib/store/region";

/**
 * Storefront state: bag, wishlist and the chosen country/currency.
 * Kept in this browser only (localStorage) as a convenience; orders are
 * placed through the API from the bag page.
 */
export type BagLine = {
  slug: string;
  size?: string;
  /** Display label, e.g. "Saree with blouse + Dupatta". */
  option?: string;
  /** The price option and add-ons chosen, sent with the order so the API can price it. */
  choice?: string;
  addOns?: string[];
  /** Unit price in INR at the time it was added (includes option and add-ons). */
  price?: number;
  quantity: number;
};

type Ctx = {
  region: Region;
  setRegion: (code: RegionCode) => void;
  /** A piece's price in the chosen currency; "Price on request" when none is set (0). */
  price: (inr: number) => string;
  /** False until the saved bag and wishlist have been read. */
  ready: boolean;
  bag: BagLine[];
  bagCount: number;
  addToBag: (line: Omit<BagLine, "quantity">) => void;
  removeFromBag: (index: number) => void;
  /** Puts a removed line back where it was. */
  restoreToBag: (index: number, line: BagLine) => void;
  setQuantity: (index: number, quantity: number) => void;
  emptyBag: () => void;
  wishlist: string[];
  toggleWishlist: (slug: string) => void;
  isSaved: (slug: string) => boolean;
};

const StoreContext = createContext<Ctx | null>(null);
const KEY = "kesari.store.v1";
/** The most of one piece a single order takes (the API refuses more). */
export const MAX_QUANTITY = 10;

type Saved = { region?: RegionCode; bag?: BagLine[]; wishlist?: string[] };

function read(): Saved {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Saved;
  } catch {
    return {};
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [regionCode, setRegionCode] = useState<RegionCode>("IN");
  const [bag, setBag] = useState<BagLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = read();
    /* eslint-disable react-hooks/set-state-in-effect -- hydrate from storage once */
    if (saved.region) setRegionCode(saved.region);
    if (Array.isArray(saved.bag)) setBag(saved.bag);
    if (Array.isArray(saved.wishlist)) setWishlist(saved.wishlist);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ region: regionCode, bag, wishlist }));
    } catch {
      /* storage unavailable */
    }
  }, [ready, regionCode, bag, wishlist]);

  const region = regionFor(regionCode);
  const price = useCallback((inr: number) => (inr > 0 ? formatMoney(inr, region) : "Price on request"), [region]);

  const addToBag = useCallback((line: Omit<BagLine, "quantity">) => {
    setBag((prev) => {
      const i = prev.findIndex(
        (l) => l.slug === line.slug && l.size === line.size && l.option === line.option,
      );
      if (i === -1) return [...prev, { ...line, quantity: 1 }];
      return prev.map((l, j) => (j === i ? { ...l, quantity: Math.min(l.quantity + 1, MAX_QUANTITY) } : l));
    });
  }, []);

  const removeFromBag = useCallback((index: number) => {
    setBag((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const restoreToBag = useCallback((index: number, line: BagLine) => {
    setBag((prev) => [...prev.slice(0, index), line, ...prev.slice(index)]);
  }, []);

  const setQuantity = useCallback((index: number, quantity: number) => {
    const n = Math.max(1, Math.min(quantity, MAX_QUANTITY));
    setBag((prev) => prev.map((l, i) => (i === index ? { ...l, quantity: n } : l)));
  }, []);

  const emptyBag = useCallback(() => setBag([]), []);

  const toggleWishlist = useCallback(
    (slug: string) => {
      const before = wishlist;
      if (before.includes(slug)) {
        setWishlist(before.filter((s) => s !== slug));
        const back = () => setWishlist((now) => (now.includes(slug) ? now : [...now, slug]));
        toast.success("Removed from your wishlist.", { action: { label: "Undo", onClick: back } });
      } else {
        setWishlist([...before, slug]);
        toast.saved("Saved to your wishlist.", { action: { label: "View", href: "/wishlist" } });
      }
    },
    [wishlist],
  );

  const isSaved = useCallback((slug: string) => wishlist.includes(slug), [wishlist]);

  const value = useMemo<Ctx>(
    () => ({
      region,
      setRegion: setRegionCode,
      price,
      ready,
      bag,
      bagCount: bag.reduce((n, l) => n + l.quantity, 0),
      addToBag,
      removeFromBag,
      restoreToBag,
      setQuantity,
      emptyBag,
      wishlist,
      toggleWishlist,
      isSaved,
    }),
    [region, price, ready, bag, addToBag, removeFromBag, restoreToBag, setQuantity, emptyBag, wishlist, toggleWishlist, isSaved],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
