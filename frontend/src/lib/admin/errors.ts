import { ApiRequestError } from "@/lib/api/client";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * An API failure as one plain sentence. Field errors name the field the way the
 * screen does ("Price must be…" instead of "priceInr: priceInr must be…").
 */
export function friendlyError(e: unknown, labels: Record<string, string>, fallback: string): string {
  if (!(e instanceof ApiRequestError)) return e instanceof Error ? e.message : fallback;
  const detail = e.details?.[0];
  if (!detail) return e.message || fallback;
  // "priceOptions[0].label" → "priceOptions"
  const key = detail.path.split(/[.[]/)[0];
  const label = labels[key];
  if (!label) return detail.message;
  // Default messages start with the raw field name: swap it for the label.
  const rest = detail.message.replace(new RegExp(`^(${escape(detail.path)}|${escape(key)})\\b`), "");
  return rest !== detail.message ? `${label}${rest}` : `${label}: ${detail.message}`;
}
