import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { artworkUrl } from "@/lib/artwork";
import { Brand } from "@/components/ui/common";
import { EntranceMotion } from "@/components/ui/entrance-motion";
import { DemoSignIn } from "@/components/demo-sign-in";
import { session, workspaceHome } from "@/lib/auth";
import { databaseConfig } from "@/lib/supabase";

export const metadata: Metadata = { title: "Sign In" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const auth = await session();
  if (auth) redirect(workspaceHome(auth.profile.role));
  return <main className="login">
    <section className="login-branding">
      <Brand />
      <div className="login-story">
        <p className="login-headline">Empowering the people behind <em>every delivery.</em></p>
        <p>Monthly reviews and practical feedback for cold-chain operations teams.</p>
        <Image className="login-illustration" src={artworkUrl("/cold-chain-operations.svg")} alt="" width={656} height={322} unoptimized />
      </div>
      <span className="login-footer">Crystal Group hiring assessment prototype · Fictional demo data</span>
    </section>
    <section className="login-main">
      <div className="login-mobile-brand"><Brand /><p className="login-mobile-note">Crystal Group hiring assessment prototype</p></div>
      <DemoSignIn configured={!!databaseConfig()} expired={(await searchParams).reason === "session"} />
    </section>
    <EntranceMotion scope="sign-in" />
  </main>;
}
