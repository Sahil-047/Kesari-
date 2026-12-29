import { GeistSans } from "geist/font/sans";
import {
  Allura,
  Bodoni_Moda,
  Cinzel,
  Cormorant_Garamond,
  DM_Sans,
  DM_Serif_Display,
  EB_Garamond,
  Fraunces,
  Gilda_Display,
  Great_Vibes,
  Italiana,
  Josefin_Sans,
  Jost,
  Lato,
  Lora,
  Marcellus,
  Montserrat,
  Parisienne,
  Pinyon_Script,
  Playfair_Display,
  Poppins,
  Prata,
  Raleway,
  Tangerine,
  Tenor_Sans,
} from "next/font/google";
import localFont from "next/font/local";

/**
 * Every typeface the Studio offers, each as a CSS variable on <html>. They are
 * kept with the site, and a browser downloads only the ones a page really uses.
 * The names, groups and weights shown in the Studio are in lib/cms/design.ts.
 */
const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin"], weight: ["400", "500", "600", "700"], style: ["normal", "italic"], display: "swap" });

const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], style: ["normal", "italic"], display: "swap", preload: false });
const bodoni = Bodoni_Moda({ variable: "--font-bodoni", subsets: ["latin"], style: ["normal", "italic"], display: "swap", preload: false });
const garamond = EB_Garamond({ variable: "--font-garamond", subsets: ["latin"], style: ["normal", "italic"], display: "swap", preload: false });
const lora = Lora({ variable: "--font-lora", subsets: ["latin"], style: ["normal", "italic"], display: "swap", preload: false });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], style: ["normal", "italic"], display: "swap", preload: false });
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], display: "swap", preload: false });
const marcellus = Marcellus({ variable: "--font-marcellus", subsets: ["latin"], weight: "400", display: "swap", preload: false });
const italiana = Italiana({ variable: "--font-italiana", subsets: ["latin"], weight: "400", display: "swap", preload: false });
const prata = Prata({ variable: "--font-prata", subsets: ["latin"], weight: "400", display: "swap", preload: false });
const dmSerif = DM_Serif_Display({ variable: "--font-dm-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap", preload: false });
const gilda = Gilda_Display({ variable: "--font-gilda", subsets: ["latin"], weight: "400", display: "swap", preload: false });
const casOlgans = localFont({ variable: "--font-cas-olgans", src: "../fonts/CasOlgans-Regular.otf", weight: "400", display: "swap", preload: false });

const jost = Jost({ variable: "--font-jost", subsets: ["latin"], style: ["normal", "italic"], display: "swap", preload: false });
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], style: ["normal", "italic"], display: "swap", preload: false });
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], style: ["normal", "italic"], display: "swap", preload: false });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"], style: ["normal", "italic"], display: "swap", preload: false });
const raleway = Raleway({ variable: "--font-raleway", subsets: ["latin"], style: ["normal", "italic"], display: "swap", preload: false });
const josefin = Josefin_Sans({ variable: "--font-josefin", subsets: ["latin"], style: ["normal", "italic"], display: "swap", preload: false });
const tenor = Tenor_Sans({ variable: "--font-tenor", subsets: ["latin"], weight: "400", display: "swap", preload: false });
const lato = Lato({ variable: "--font-lato", subsets: ["latin"], weight: ["300", "400", "700"], style: ["normal", "italic"], display: "swap", preload: false });

const greatVibes = Great_Vibes({ variable: "--font-great-vibes", subsets: ["latin"], weight: "400", display: "swap", preload: false });
const parisienne = Parisienne({ variable: "--font-parisienne", subsets: ["latin"], weight: "400", display: "swap", preload: false });
const pinyon = Pinyon_Script({ variable: "--font-pinyon", subsets: ["latin"], weight: "400", display: "swap", preload: false });
const allura = Allura({ variable: "--font-allura", subsets: ["latin"], weight: "400", display: "swap", preload: false });
const tangerine = Tangerine({ variable: "--font-tangerine", subsets: ["latin"], weight: ["400", "700"], display: "swap", preload: false });

export const FONT_VARIABLES = [
  cormorant, GeistSans, playfair, bodoni, garamond, lora, fraunces, cinzel, marcellus, italiana, prata, dmSerif, gilda, casOlgans,
  jost, montserrat, poppins, dmSans, raleway, josefin, tenor, lato,
  greatVibes, parisienne, pinyon, allura, tangerine,
]
  .map((f) => f.variable)
  .join(" ");
