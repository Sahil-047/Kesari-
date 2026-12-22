import { Hanken_Grotesk } from "next/font/google";

/* The shop's own type: one light, plain sans, so the garments do the talking. */
const shopSans = Hanken_Grotesk({
  variable: "--font-shop",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  display: "swap",
});

/** The same type for the site header and its menus, on every page (see `.nav-type`). */
export const NAV_TYPE = `nav-type ${shopSans.variable}`;

/** Puts everything inside an element in the shop's type (see `.shop` in globals.css). */
export const SHOP = `shop ${shopSans.variable}`;
