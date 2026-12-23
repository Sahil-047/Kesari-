import { STATUS_LABEL, type Status } from "@/lib/store/catalogue";

/** Merchandising availability is independent of the selected size's inventory. */
export default function AvailabilityLabel({ status }: { status: Status | null }) {
  if (!status) return null;
  return status === "ready" ? (
    <span className="mt-3 inline-block border border-ink px-2.5 py-1 text-[0.6875rem] font-semibold uppercase leading-4 tracking-wide text-ink">
      {STATUS_LABEL[status]}
    </span>
  ) : (
    <span className="mt-3 block text-[0.8125rem] leading-5 text-ink-muted">{STATUS_LABEL[status]}</span>
  );
}
