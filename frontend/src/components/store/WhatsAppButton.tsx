"use client";

import { useSite } from "@/context/CatalogueContext";
import { whatsappLink } from "@/lib/store/site";
import { WhatsAppIcon } from "./icons";

/** WhatsApp in the corner of every page, from the moment its number is set in the Studio. globals.css sets how high it stands. */
export default function WhatsAppButton() {
  const link = whatsappLink(useSite().contact.whatsapp, "Hello Kesari");
  if (!link) return null;
  return (
    <a
      href={link}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with us on WhatsApp"
      title="WhatsApp"
      className="whatsapp-float fixed right-4 z-20 grid h-13 w-13 place-items-center rounded-full bg-[#25d366] text-white shadow-[0_6px_20px_-4px_rgba(42,33,30,0.45)] transition-transform duration-300 hover:scale-108 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy active:scale-95 lg:right-5"
    >
      <WhatsAppIcon className="h-7.5 w-7.5" />
    </a>
  );
}
