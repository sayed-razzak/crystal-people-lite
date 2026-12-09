import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ManagerPages } from "@/components/workspace/manager-pages";
import { WorkspaceSkeleton } from "@/components/ui/workspace-skeleton";
import { pageSession } from "@/lib/auth";
import type { Query } from "@/lib/domain";

type ManagerRoute = {
  params: Promise<{ segments?: string[] }>; searchParams: Promise<Query>;
};

const pageTitles = {
  dashboard: "Manager Dashboard", employees: "Employees", reviews: "Monthly Reviews",
  analytics: "Analytics & Reports", copilot: "AI Copilot",
};

export async function generateMetadata({ params }: Pick<ManagerRoute, "params">): Promise<Metadata> {
  const { segments } = await params;
  const section = segments?.[0] ?? "";
  if (section === "employees" && segments?.[1]) return { title: "Employee Profile" };
  return { title: Object.hasOwn(pageTitles, section) ? pageTitles[section as keyof typeof pageTitles] : "Manager Workspace" };
}

export default async function ManagerPage({ params, searchParams }: ManagerRoute) {
  const [{ segments }, search] = await Promise.all([params, searchParams]);
  if (!segments?.length) redirect("/manager/dashboard");
  const section = Object.hasOwn(pageTitles, segments[0]) ? segments[0] as keyof typeof pageTitles : "dashboard";
  return <Suspense key={segments.join("/")}
    fallback={<WorkspaceSkeleton section={section === "employees" && segments[1] ? "profile" : section} />}>
    <ManagerContent segments={segments} search={search} />
  </Suspense>;
}

async function ManagerContent({ segments, search }: { segments: string[]; search: Query }) {
  const { profile, db } = await pageSession("manager");
  return <ManagerPages {...{ segments, search, profile, db }} />;
}
