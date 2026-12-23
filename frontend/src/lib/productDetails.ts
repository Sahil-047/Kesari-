export type ProductDetailRow = { label: string; value: string };

/** Details are stored as text. Older, unlabelled details are still valid. */
export function parseProductDetail(detail: string): ProductDetailRow {
  const separator = detail.indexOf(":");
  const label = separator > 0 ? detail.slice(0, separator).trim() : "";
  const value = separator > 0 ? detail.slice(separator + 1).trim() : "";
  return label && value ? { label, value } : { label: "", value: detail.trim() };
}

export function formatProductDetail(row: ProductDetailRow): string {
  const label = row.label.trim();
  const value = row.value.trim();
  return label && value ? `${label}: ${value}` : value;
}
