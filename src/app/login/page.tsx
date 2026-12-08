import { redirect } from "next/navigation";
import { Check, ChartNoAxesCombined, ShieldCheck, Sparkles } from "lucide-react";
import { Brand } from "@/components/ui/common";
import { LoginForm } from "@/components/login-form";
import { session, workspaceHome } from "@/lib/auth";
import { databaseConfig } from "@/lib/supabase";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const auth = await session();
  if (auth) redirect(workspaceHome(auth.profile.role));
  return <main className="login">
    <section className="login-branding">
      <Brand />
      <div className="login-story"><h2>Better feedback.<br />Smarter reviews.<br /><em>Stronger teams.</em></h2>
        <p>A simple workspace for monthly reviews, clear feedback, and visible team progress.</p>
        <div className="login-graphic" aria-hidden="true"><div><span className="metric-icon tone-blue"><ChartNoAxesCombined size={22} /></span><strong>Performance growth</strong><Check size={18} /></div>
          <svg viewBox="0 0 360 96" preserveAspectRatio="none"><path d="M0 25h360M0 52h360M0 79h360" stroke="#dce7fb" strokeDasharray="4 5" fill="none" /><path d="M0 79 C29 75 38 53 69 59S109 72 137 51 178 29 207 39 250 45 275 28 325 31 360 10V96H0Z" fill="#e7efff" /><path d="M0 79 C29 75 38 53 69 59S109 72 137 51 178 29 207 39 250 45 275 28 325 31 360 10" stroke="#2563eb" strokeWidth="3" fill="none" /></svg>
        </div>
        <ul><li><ChartNoAxesCombined size={18} /> Monthly progress in one place</li><li><Sparkles size={18} /> AI-assisted, manager-approved feedback</li><li><ShieldCheck size={18} /> Private, role-based review access</li></ul>
      </div>
      <span className="login-footer">Crystal Group assessment prototype</span>
    </section>
    <section className="login-main"><div className="login-mobile-brand"><Brand /></div><LoginForm configured={!!databaseConfig()} expired={(await searchParams).reason === "session"} /></section>
  </main>;
}
