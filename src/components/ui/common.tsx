import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ClipboardList, type LucideIcon } from "lucide-react";
import { initials } from "@/lib/domain";

export function CrystalLogo({ size, className }: { size: number; className?: string }) {
  return <Image src="/crystal-logo.webp" alt="Crystal" width={size} height={size} className={className} unoptimized />;
}

export function Brand() {
  return <div className="brand">
    <CrystalLogo size={54} />
    <div><strong>Crystal People</strong><span>Performance workspace</span></div>
  </div>;
}

export function Avatar({ name, tone = 0 }: { name: string; tone?: number }) {
  return <span className={`avatar avatar-${tone % 5}`} aria-hidden="true">{initials(name)}</span>;
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "amber" | "blue" | "purple" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Metric({ icon: Icon, tone, label, value, href, children }: {
  icon: LucideIcon; tone: string; label: string; value: ReactNode; href?: string; children: ReactNode;
}) {
  const content = <>
    <div className="metric-label"><span className={`metric-icon tone-${tone}`}><Icon size={18} /></span><h2>{label}</h2></div>
    <div className="metric-value">{value}{href && <ArrowRight size={17} aria-hidden="true" />}</div>
    <p>{children}</p>
  </>;
  return href ? <Link className="card metric metric-link" href={href} prefetch={false}>{content}</Link> : <article className="card metric">{content}</article>;
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return <div className="empty"><span className="metric-icon tone-blue"><ClipboardList size={20} /></span><h3>{title}</h3><p>{children}</p></div>;
}

export function PageHeading({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{children && <div className="heading-actions">{children}</div>}</div>;
}
