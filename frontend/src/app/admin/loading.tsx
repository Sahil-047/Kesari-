/** Studio loading state (kept local to the admin; the storefront has its own). */
function Bone({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-md bg-black/[0.06] ${className}`} />;
}

export default function Loading() {
  return (
    <div className="p-6 md:p-8" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading studio</span>
      <Bone className="mb-6 h-8 w-48" />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Bone key={i} className="h-24 w-full" />
        ))}
      </div>
      <Bone className="mb-3 h-10 w-full" />
      <div className="space-y-2">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Bone key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}
