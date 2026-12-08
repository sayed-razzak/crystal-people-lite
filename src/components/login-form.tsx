"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BriefcaseBusiness, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { feedbackMessage, requestJson } from "@/lib/client-api";
import type { Role } from "@/lib/domain";
import { Button } from "@/components/ui/button";

export function LoginForm({ configured, expired }: { configured: boolean; expired: boolean }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState<"password" | Role | "">("");
  const [error, setError] = useState("");
  async function authenticate(input: unknown, action: "password" | Role) {
    if (pending) return;
    setError(""); setPending(action);
    try {
      const { href } = await requestJson<{ href: string }>("/api/auth", input);
      router.replace(href);
      router.refresh();
    }
    catch (issue) { setError(feedbackMessage(issue)); setPending(""); }
  }
  return <div className="login-form">
    <span className="metric-icon tone-blue login-lock"><LockKeyhole size={21} /></span>
    <h1>Explore Crystal People</h1><p>Try either role with fictional employee records.</p>
    {!configured && <div className="notice">Live sign-in requires Supabase setup. The read-only sample is available below.</div>}
    {expired && configured && <div className="notice" role="status">Sign in to continue to your workspace.</div>}
    {error && <div className="notice error" role="alert">{error}</div>}
    {configured && <div className="demo-actions">
      <Button disabled={!!pending} onClick={() => void authenticate({ action: "demo", role: "manager" }, "manager")}><BriefcaseBusiness size={17} />{pending === "manager" ? "Signing in…" : "Explore as Manager"}</Button>
      <Button variant="outline" disabled={!!pending} onClick={() => void authenticate({ action: "demo", role: "employee" }, "employee")}><UserRound size={17} />{pending === "employee" ? "Signing in…" : "Explore as Employee"}</Button>
    </div>}
    <div className="login-divider">Account sign-in</div>
    <form onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void authenticate({ action: "sign-in", email: String(form.get("email")).trim(), password: form.get("password") }, "password");
    }}>
      <label className="field"><span>Email address</span><input name="email" type="email" autoComplete="username" placeholder="name@company.com" maxLength={254} required /></label>
      <div className="field"><label htmlFor="password">Password</label><div className="password-field">
        <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" maxLength={256} required />
        <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </div></div>
      <Button type="submit" disabled={!!pending || !configured}>{pending === "password" ? "Signing in…" : "Sign in"} <ArrowRight size={17} /></Button>
    </form>
    <Link className="sample-link" href="/sample/dashboard">Open read-only sample <ArrowRight size={15} /></Link>
  </div>;
}
