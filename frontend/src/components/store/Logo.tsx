import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/brand/kesari-logo.png";
import logoLight from "@/assets/brand/kesari-logo-light.png";
import CropFrame from "@/components/CropFrame";
import { splitCrop } from "@/lib/crop";
import { source } from "./Photo";

/** Its height; --logo is the size set in the Studio. */
const HEIGHT = "h-[calc(2.5rem*var(--logo,1))] lg:h-[calc(3.4rem*var(--logo,1))]";

/** The logo chosen in the Studio, or the house's own: `light` is the one for a dark bar. */
export default function Logo({ src = "", light = false, priority }: { src?: string; light?: boolean; priority?: boolean }) {
  const { src: file, crop } = splitCrop(src);
  return (
    <Link href="/" aria-label="Kesari by Bhumika Patel, home" className="inline-flex shrink-0">
      {!file ? (
        <Image src={light ? logoLight : logo} alt="Kesari by Bhumika Patel" priority={priority} className={`${HEIGHT} w-auto`} sizes="(min-width: 1024px) 240px, 160px" />
      ) : crop ? (
        <span className={`relative block ${HEIGHT}`} style={{ aspectRatio: crop.ratio }}>
          <CropFrame crop={crop} fit="contain">
            <Image {...source(file)} alt="Kesari by Bhumika Patel" fill sizes="480px" priority={priority} />
          </CropFrame>
        </span>
      ) : (
        // Its real shape is not known here, so only the height is set and the width follows.
        <Image {...source(file)} alt="Kesari by Bhumika Patel" width={0} height={0} sizes="480px" priority={priority} className={`${HEIGHT} w-auto max-w-[60vw] object-contain lg:max-w-[24rem]`} />
      )}
    </Link>
  );
}
