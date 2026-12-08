import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/geist";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Crystal People", template: "%s | Crystal People" },
  description: "Better feedback. Smarter reviews. Stronger teams. A Crystal Group assessment prototype.",
  icons: { icon: "/crystal-logo.webp" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
