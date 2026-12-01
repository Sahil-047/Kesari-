import Link from "next/link";
import type { ReactNode } from "react";

/** Eyebrow + serif title, with an optional text link aligned right on desktop. */
export default function SectionHeading({
  eyebrow,
  title,
  id,
  link,
  children,
  align = "left",
}: {
  eyebrow?: string;
  title: string;
  id?: string;
  link?: { href: string; label: string };
  children?: ReactNode;
  align?: "left" | "center";
}) {
  return (
    <div
      className={`mb-10 flex flex-col gap-4 lg:mb-14 ${
        align === "center" ? "items-center text-center" : "lg:flex-row lg:items-end lg:justify-between"
      }`}
    >
      <div className={align === "center" ? "max-w-2xl" : "max-w-2xl"}>
        {eyebrow ? <p className="eyebrow mb-3">{eyebrow}</p> : null}
        <h2 id={id} className="display text-[2rem] lg:text-[3rem]">
          {title}
        </h2>
        {children ? <div className="lede mt-4">{children}</div> : null}
      </div>
      {link ? (
        <Link href={link.href} className="text-link shrink-0">
          {link.label}
        </Link>
      ) : null}
    </div>
  );
}
