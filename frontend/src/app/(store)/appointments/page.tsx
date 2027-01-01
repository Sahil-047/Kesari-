import type { Metadata } from "next";
import { Suspense } from "react";
import AppointmentBooking from "@/components/store/AppointmentBooking";
import Photo from "@/components/store/Photo";
import { mediaUrl } from "@/lib/cms/sections";
import { getCatalogue, getPage } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPage("appointments");
  return {
    title: seo?.title || "Book a Private Consultation | Kesari by Bhumika Patel",
    description: seo?.description || "Choose a day and time to meet the Kesari atelier over video.",
  };
}

type Params = Promise<{ occasion?: string | string[] }>;

async function Booking({ searchParams, words }: { searchParams: Params; words: Record<string, unknown> }) {
  const { occasion } = await searchParams;
  return <AppointmentBooking headingLevel={1} occasion={typeof occasion === "string" ? occasion : null} words={words} />;
}

/** Book a Private Consultation; ?occasion= preselects the form. */
export default async function AppointmentsPage({ searchParams }: { searchParams: Params }) {
  const [cat, page] = await Promise.all([getCatalogue(), getPage("appointments")]);
  const words = page.sections.find((s) => s.type === "appointments-page" && s.enabled)?.settings ?? {};
  const image = mediaUrl(words, "image") || cat.photo("/images/dsc05125.jpg");
  return (
    <div data-page="appointments">
      {image ? (
        <div className="mx-auto max-w-[62rem] lg:px-5 lg:pt-8">
          <div className="relative aspect-[3/2] overflow-hidden bg-champagne lg:aspect-[2/1]">
            <Photo src={image} alt="" sizes="(min-width: 1024px) 62rem, 100vw" priority position="50% 20%" />
          </div>
        </div>
      ) : null}
      <Suspense fallback={<AppointmentBooking headingLevel={1} words={words} />}>
        <Booking searchParams={searchParams} words={words} />
      </Suspense>
    </div>
  );
}
