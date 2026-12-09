import Image from "next/image";

export function BrandedLoader({ label = "Loading Crystal People", overlay = false }: { label?: string; overlay?: boolean }) {
  return <div className={`screen-state branded-loader${overlay ? " branded-loader-overlay" : ""}`} role="status" aria-label={label}>
    <div className="loader-brand">
      <div className="loader-mark" aria-hidden="true">
        <Image src="/crystal.svg" alt="" width={68} height={68} unoptimized />
      </div>
      <strong>Crystal People</strong>
      <p>Better feedback. Stronger teams.</p>
    </div>
  </div>;
}
