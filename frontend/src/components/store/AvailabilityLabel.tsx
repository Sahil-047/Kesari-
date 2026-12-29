import { STATUS_LABEL, type Status } from "@/lib/store/catalogue";

/** Merchandising availability is independent of the selected size's inventory. */
export default function AvailabilityLabel({ status }: { status: Status | null }) {
  if (!status) return null;
  return status === "ready" ? (
    <span className="mt-3 inline-block border border-ink px-2.5 py-1 text-[calc(0.6875rem*var(--size-text))] font-semibold uppercase leading-[max(1rem,1.3em)] tracking-wide text-ink">
      {STATUS_LABEL[status]}
    </span>
  ) : (
    <span className="mt-3 block text-fine leading-[max(1.25rem,1.3em)] text-ink-muted">{STATUS_LABEL[status]}</span>
  );
}
