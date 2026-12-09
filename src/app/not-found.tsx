import Link from "next/link";
import { Compass } from "lucide-react";
import { Brand } from "@/components/ui/common";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <main className="screen-state"><section className="card state-card">
    <Brand />
    <h1><Compass aria-hidden="true" size={23} /> Page unavailable</h1>
    <p>Open your workspace to find the team or review you’re looking for.</p>
    <div className="inline-actions">
      <Button asChild><Link href="/">Return to workspace</Link></Button>
      <Button asChild variant="outline"><Link href="/sample/dashboard">Open read-only sample</Link></Button>
    </div>
  </section></main>;
}
