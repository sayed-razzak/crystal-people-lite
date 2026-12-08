"use client";

import dynamic from "next/dynamic";
import type { ChartProps } from "./performance-plot";

export const PerformanceChart = dynamic<ChartProps>(() => import("./performance-plot"), {
  ssr: false,
  loading: () => <div className="plot-placeholder" aria-label="Loading performance chart" />,
});
