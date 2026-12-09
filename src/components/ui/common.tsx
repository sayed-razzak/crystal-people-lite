import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CircleAlert, CircleCheck, ClipboardList, Info, type LucideIcon } from "lucide-react";
import { artworkUrl } from "@/lib/artwork";

export function CrystalLogo({ size, className, alt = "Crystal" }: { size: number; className?: string; alt?: string }) {
  return <Image src={artworkUrl("/crystal-logo.webp")} alt={alt} width={size} height={size} className={className} unoptimized />;
}

export function Brand() {
  return <div className="brand">
    <CrystalLogo size={54} alt="" />
    <div><strong>Crystal People</strong><span>Performance workspace</span></div>
  </div>;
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

export function Empty({ title, children, icon: Icon = ClipboardList, action }: {
  title: string; children: ReactNode; icon?: LucideIcon; action?: ReactNode;
}) {
  return <div className="empty"><span className="metric-icon tone-blue"><Icon size={20} aria-hidden="true" /></span>
    <h3>{title}</h3><p>{children}</p>{action}</div>;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "success" | "error"; children: ReactNode }) {
  const Icon = tone === "success" ? CircleCheck : tone === "error" ? CircleAlert : Info;
  return <div className={`notice ${tone}`} role={tone === "error" ? "alert" : "status"}>
    <Icon aria-hidden="true" size={17} /><div>{children}</div>
  </div>;
}

export function PageHeading({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{children && <div className="heading-actions">{children}</div>}</div>;
}
