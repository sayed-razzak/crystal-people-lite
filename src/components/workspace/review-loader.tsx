"use client";

import dynamic from "next/dynamic";
import { WorkspaceSkeleton } from "@/components/ui/workspace-skeleton";

// The manager routes share one entry point. Load the editor only on the review screen.
export const ReviewWorkspace = dynamic(() => import("./review-form").then((module) => module.ReviewWorkspace), {
  loading: () => <WorkspaceSkeleton section="reviews" />,
});
