"use client";

import dynamic from "next/dynamic";

// The manager routes share one entry point. Load the editor only on the review screen.
export const ReviewWorkspace = dynamic(() => import("./review-form").then((module) => module.ReviewWorkspace), {
  loading: () => <p role="status">Loading review workspace…</p>,
});
