"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return <main className="screen-state"><section className="card state-card"><h1>Workspace unavailable</h1><p>We couldn’t load the workspace. Try again shortly.</p>
    <div className="inline-actions"><Button onClick={reset}>Try again</Button><Button asChild variant="outline"><Link href="/login">Sign in</Link></Button></div></section></main>;
}
