import type { ReactNode } from "react";
import { ClipboardList, type LucideIcon } from "lucide-react";
import { initials } from "@/lib/domain";

export function Brand() {
  return <div className="brand">
    {/* Local, fixed-size mark avoids the overhead of a raster image request. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/crystal.svg" width="38" height="38" alt="" />
    <div><strong>Crystal People</strong><span>Performance workspace</span></div>
  </div>;
}

export function Avatar({ name, tone = 0 }: { name: string; tone?: number }) {
  return <span className={`avatar avatar-${tone % 5}`} aria-hidden="true">{initials(name)}</span>;
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "amber" | "blue" | "purple" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Metric({ icon: Icon, tone, label, value, children }: {
  icon: LucideIcon; tone: string; label: string; value: ReactNode; children: ReactNode;
}) {
  return <article className="card metric">
    <div className="metric-label"><span className={`metric-icon tone-${tone}`}><Icon size={18} /></span><h2>{label}</h2></div>
    <div className="metric-value">{value}</div>
    <p>{children}</p>
  </article>;
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return <div className="empty"><span className="metric-icon tone-blue"><ClipboardList size={20} /></span><h3>{title}</h3><p>{children}</p></div>;
}

export function PageHeading({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{children && <div className="heading-actions">{children}</div>}</div>;
}
