"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { feedbackMessage, requestJson } from "@/lib/client-api";
import { demoManager, demoRoster } from "@/lib/demo-roster";
import type { Role } from "@/lib/domain";
import { BrandedLoader } from "@/components/ui/branded-loader";
import { Notice } from "@/components/ui/common";
import { ProfileAvatar } from "@/components/ui/profile-avatar";

const demoRoles = [
  { role: "manager", label: "Explore as Manager", person: demoManager.full_name, description: "Track team progress and write monthly reviews." },
  { role: "employee", label: "Explore as Employee", person: demoRoster[0][1], description: "See your ratings, feedback and review history." },
] as const;

export function DemoSignIn({ configured, expired }: { configured: boolean; expired: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function authenticate(role: Role) {
    if (pending) return;
    setError(""); setPending(true);
    try {
      const { href } = await requestJson<{ href: string }>("/api/auth", { action: "demo", role });
      window.location.replace(href);
    }
    catch (issue) { setError(feedbackMessage(issue)); setPending(false); }
  }
  return <>
    <div className="login-options" inert={pending}>
      <h1>Sign in to Crystal People</h1>
      <p>No registration or password required. Explore using fictional employee data.</p>
      {!configured && <Notice>Demo sign-in is unavailable. You can still preview the workspace.</Notice>}
      {expired && configured && <Notice>Sign in to continue to your workspace.</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
      {configured && <div className="demo-actions" role="group" aria-label="Demo access">
        {demoRoles.map(({ role, label, person, description }) => <button type="button" key={role} className="demo-entry" disabled={pending}
          onClick={() => void authenticate(role)}>
          <ProfileAvatar avatarKey={role === "manager" ? demoManager.avatar_key : undefined} employeeCode={role === "employee" ? demoRoster[0][0] : undefined} size={44} />
          <span><strong>{label}</strong><small>{person} · {description}</small></span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>)}
      </div>}
      <Link className="sample-link" href="/sample/dashboard">Preview read-only workspace <ArrowRight size={15} aria-hidden="true" /></Link>
    </div>
    {pending && <BrandedLoader label="Signing in to Crystal People" overlay />}
  </>;
}
