import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/brand/kesari-logo.png";
import logoLight from "@/assets/brand/kesari-logo-light.png";

export default function Logo({
  tone = "dark",
  className = "h-10 w-auto lg:h-[3.4rem]",
  priority,
}: {
  tone?: "dark" | "light";
  className?: string;
  priority?: boolean;
}) {
  return (
    <Link href="/" aria-label="Kesari by Bhumika Patel, home" className="inline-flex shrink-0">
      <Image
        src={tone === "light" ? logoLight : logo}
        alt="Kesari by Bhumika Patel"
        priority={priority}
        className={className}
        sizes="160px"
      />
    </Link>
  );
}
