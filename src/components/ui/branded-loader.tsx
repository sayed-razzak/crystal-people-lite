import Image from "next/image";
import { artworkUrl } from "@/lib/artwork";

export function BrandedLoader({ label = "Loading Crystal People", overlay = false }: { label?: string; overlay?: boolean }) {
  return <div className={`screen-state branded-loader${overlay ? " branded-loader-overlay" : ""}`} role="status" aria-label={label}>
    <div className="loader-brand">
      <div className="loader-mark" aria-hidden="true">
        <Image src={artworkUrl("/crystal-logo.webp")} alt="" width={128} height={128} loading="eager" unoptimized />
      </div>
      <strong>Crystal People</strong>
      <p>Better feedback. Stronger teams.</p>
    </div>
  </div>;
}
