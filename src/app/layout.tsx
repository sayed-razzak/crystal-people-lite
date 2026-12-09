import type { Metadata } from "next";
import type { ReactNode } from "react";
import { artworkUrl } from "@/lib/artwork";
import "@fontsource-variable/geist";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Crystal People", template: "%s | Crystal People" },
  description: "Monthly performance reviews and reporting for a fictional cold-chain operations team. A Crystal Group hiring assessment prototype.",
  icons: { icon: artworkUrl("/crystal.svg") },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en-IN"><body>{children}</body></html>;
}
