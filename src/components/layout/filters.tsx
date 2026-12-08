"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, ChevronDown } from "lucide-react";
import { monthLabel, shiftMonth } from "@/lib/domain";

export function MonthSelect({ value, latest }: { value: string; latest: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const months = Array.from({ length: 25 }, (_, index) => shiftMonth(latest, -index));
  if (!months.includes(value)) months.unshift(value);
  return <label className="select-shell">
    <CalendarDays size={16} /><span className="sr-only">Review month</span>
    <select value={value} onChange={(event) => {
      const next = new URLSearchParams(params.toString());
      next.set("month", event.target.value.slice(0, 7));
      router.push("?" + next.toString(), { scroll: false });
    }}>{months.map((month) => <option value={month} key={month}>{monthLabel(month)}</option>)}</select>
    <ChevronDown size={14} />
  </label>;
}
