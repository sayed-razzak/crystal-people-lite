import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <main className="screen-state"><section className="card state-card"><h1>Page unavailable</h1><p>This page may have moved or your account may not have access.</p><Button asChild><Link href="/">Return to workspace</Link></Button></section></main>;
}
