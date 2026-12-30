import { outside } from "@/lib/store/navigation";
import type { SocialLink } from "@/lib/store/site";
import { SocialIcon } from "./icons";

/** The house's social pages as icons, each opening in a tab of its own. */
export default function SocialLinks({ links, className = "" }: { links: SocialLink[]; className?: string }) {
  if (!links.length) return null;
  return (
    <ul aria-label="Social media" className={`flex flex-wrap gap-x-1 sm:gap-x-2 ${className}`}>
      {links.map(({ key, label, href }) => (
        <li key={key}>
          <a
            href={href}
            {...outside(href)}
            aria-label={label}
            title={label}
            className="grid h-11 w-11 place-items-center text-ivory/80 transition-[color,transform] duration-300 hover:-translate-y-0.5 hover:text-ivory"
          >
            <SocialIcon name={key} />
          </a>
        </li>
      ))}
    </ul>
  );
}
