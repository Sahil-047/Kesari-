import Link from "next/link";

const pages = [
  ["/client-care", "Client Care"],
  ["/faq", "FAQ"],
  ["/policies", "Policies"],
] as const;

export default function HelpNav({ current }: { current: (typeof pages)[number][0] }) {
  return (
    <nav aria-label="Client services" className="mb-8 flex flex-wrap justify-center gap-x-6 border-b border-gold/30 text-burgundy sm:gap-x-10">
      {pages.map(([href, label]) => (
        <Link key={href} href={href} aria-current={href === current ? "page" : undefined}
          className="inline-flex min-h-12 items-center border-b-2 border-transparent hover:border-gold/60 aria-[current=page]:border-burgundy">
          {label}
        </Link>
      ))}
    </nav>
  );
}
