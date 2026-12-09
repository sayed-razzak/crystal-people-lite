"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { feedbackMessage, requestJson } from "@/lib/client-api";
import { demoManager, demoRoster } from "@/lib/demo-roster";
import { Button } from "@/components/ui/button";
import { BrandedLoader } from "@/components/ui/branded-loader";
import { Notice } from "@/components/ui/common";
import { ProfileAvatar } from "@/components/ui/profile-avatar";

const demoRoles = [
  { role: "manager", label: "Explore as Manager", person: demoManager.full_name },
  { role: "employee", label: "Explore as Employee", person: demoRoster[0][1] },
] as const;

export function LoginForm({ configured, expired }: { configured: boolean; expired: boolean }) {
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function authenticate(input: unknown) {
    if (pending) return;
    setError(""); setPending(true);
    try {
      const { href } = await requestJson<{ href: string }>("/api/auth", input);
      window.location.replace(href);
    }
    catch (issue) { setError(feedbackMessage(issue)); setPending(false); }
  }
  return <>
    <div className="login-form" inert={pending}>
      <h1>Sign in to Crystal People</h1>
      <p>No registration required. Explore using fictional employee data.</p>
      {!configured && <Notice>Live sign-in requires Supabase setup. The read-only sample is available below.</Notice>}
      {expired && configured && <Notice>Sign in to continue to your workspace.</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
      {configured && <div className="demo-actions" role="group" aria-label="Demo access">
        {demoRoles.map(({ role, label, person }) => <button type="button" key={role} className="demo-entry" disabled={pending}
          onClick={() => void authenticate({ action: "demo", role })}>
          <ProfileAvatar avatarKey={role === "manager" ? demoManager.avatar_key : undefined} employeeCode={role === "employee" ? demoRoster[0][0] : undefined} size={42} />
          <span><strong>{label}</strong><small>{person}</small></span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>)}
      </div>}
      <div className="login-divider">Account sign-in</div>
      <form onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        void authenticate({ action: "sign-in", email: String(form.get("email")).trim(), password: form.get("password") });
      }}>
        <label className="field"><span>Email address</span><input name="email" type="email" autoComplete="username" placeholder="name@company.com" maxLength={254} required /></label>
        <div className="field"><label htmlFor="password">Password</label><div className="password-field">
          <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" maxLength={256} required />
          <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </div></div>
        <Button type="submit" disabled={pending || !configured}>Sign in <ArrowRight size={17} /></Button>
      </form>
      <Link className="sample-link" href="/sample/dashboard">Open read-only sample <ArrowRight size={15} /></Link>
    </div>
    {pending && <BrandedLoader label="Signing in to Crystal People" overlay />}
  </>;
}
