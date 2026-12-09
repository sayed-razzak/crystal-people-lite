import type { ReactNode } from "react";
import { Shell } from "@/components/layout/shell";
import { pageSession } from "@/lib/auth";

export default async function ManagerLayout({ children }: { children: ReactNode }) {
  const { profile } = await pageSession("manager");
  return <Shell profile={profile}>{children}</Shell>;
}
