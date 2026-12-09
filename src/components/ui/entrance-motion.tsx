"use client";

import { useEffect, useRef } from "react";

export function EntranceMotion({ scope }: { scope: "sign-in" | "overview" | "employee" }) {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      const key = `crystal-entrance-${scope}`;
      if (sessionStorage.getItem(key)) return;
      const surface = marker.current?.closest("main");
      if (!surface) return;
      sessionStorage.setItem(key, "1");
      surface.dataset.entrance = scope;
      const finish = () => { delete surface.dataset.entrance; };
      const timer = window.setTimeout(finish, 500);
      return () => { window.clearTimeout(timer); finish(); };
    } catch {
      // Content remains visible when storage is unavailable.
    }
  }, [scope]);
  return <span ref={marker} hidden />;
}
