import { redirect } from "next/navigation";
import { Shell } from "@/components/layout/shell";
import { ManagerPages } from "@/components/workspace/manager-pages";
import { pageSession } from "@/lib/auth";
import type { Query } from "@/lib/domain";

export default async function ManagerPage({ params, searchParams }: {
  params: Promise<{ segments?: string[] }>; searchParams: Promise<Query>;
}) {
  const { profile, db } = await pageSession("manager");
  const { segments } = await params;
  if (!segments?.length) redirect("/manager/dashboard");
  return <Shell profile={profile}><ManagerPages segments={segments} search={await searchParams} profile={profile} db={db} /></Shell>;
}
