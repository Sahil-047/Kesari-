import type { ComponentType } from "react";
import AppointmentBooking from "@/components/store/AppointmentBooking";
import type { PageContent } from "@/lib/cms/sections";
import type { Catalogue } from "@/lib/store/catalogue";
import {
  BridalJourney,
  Categories,
  Craftsmanship,
  Cta,
  FeaturedCollection,
  Hero,
  ImageWithText,
  ProductRail,
  World,
  type SectionProps,
} from "./editorial";
import Lookbook from "./Lookbook";

const RENDERERS: Record<string, ComponentType<SectionProps>> = {
  hero: Hero,
  categories: Categories,
  "featured-collection": FeaturedCollection,
  "product-rail": ProductRail,
  "bridal-journey": BridalJourney,
  craftsmanship: Craftsmanship,
  world: World,
  "image-with-text": ImageWithText,
  cta: Cta,
  lookbook: ({ s }) => <Lookbook s={s} />,
  appointments: () => <AppointmentBooking />,
};

/** Renders a CMS page's enabled sections in order; the first one carries the page's h1. */
export default function Sections({ page, cat }: { page: PageContent; cat: Catalogue }) {
  const sections = page.sections.filter((s) => s.enabled && RENDERERS[s.type]);
  return (
    <>
      {sections.map((s, i) => {
        const Render = RENDERERS[s.type];
        return <Render key={s.id} s={s} cat={cat} first={i === 0} />;
      })}
    </>
  );
}
