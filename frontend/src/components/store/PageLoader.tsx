/** Short, quiet loading state: a single gold hairline. */
export default function PageLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Loading">
      <span className="block h-px w-24 overflow-hidden bg-hairline">
        <span className="loader-line block h-full w-full bg-gold" />
      </span>
    </div>
  );
}
