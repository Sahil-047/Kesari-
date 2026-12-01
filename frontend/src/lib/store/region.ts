/**
 * Shipping regions and display currency. Prices are held in INR; other
 * currencies are indicative conversions until checkout runs on the backend.
 * Rates and the shipping threshold live here so the house can confirm them.
 */
export type RegionCode = "IN" | "US" | "GB" | "AE" | "SG";

export type Region = {
  code: RegionCode;
  country: string;
  currency: string;
  /** Units of this currency per 1 INR (indicative). */
  rate: number;
  locale: string;
  /** Delivery windows in days. */
  readyDays: [number, number];
  madeWeeks: [number, number];
};

export const REGIONS: Region[] = [
  { code: "IN", country: "India", currency: "INR", rate: 1, locale: "en-IN", readyDays: [3, 6], madeWeeks: [6, 8] },
  { code: "US", country: "United States", currency: "USD", rate: 0.012, locale: "en-US", readyDays: [8, 12], madeWeeks: [7, 9] },
  { code: "GB", country: "United Kingdom", currency: "GBP", rate: 0.0094, locale: "en-GB", readyDays: [7, 10], madeWeeks: [7, 9] },
  { code: "AE", country: "United Arab Emirates", currency: "AED", rate: 0.044, locale: "en-AE", readyDays: [5, 8], madeWeeks: [7, 9] },
  { code: "SG", country: "Singapore", currency: "SGD", rate: 0.016, locale: "en-SG", readyDays: [6, 9], madeWeeks: [7, 9] },
];

/** "[₹ to be confirmed]" in the brief; set the real threshold here. */
export const FREE_SHIPPING_INR: number | null = null;

export function regionFor(code: string | null | undefined): Region {
  return REGIONS.find((r) => r.code === code) ?? REGIONS[0];
}

export function formatMoney(inr: number, region: Region): string {
  const value = inr * region.rate;
  return new Intl.NumberFormat(region.locale, {
    style: "currency",
    currency: region.currency,
    maximumFractionDigits: 0,
  }).format(region.currency === "INR" ? value : Math.round(value / 5) * 5);
}
