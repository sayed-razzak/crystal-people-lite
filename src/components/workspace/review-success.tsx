"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ClipboardCheck, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { monthLabel } from "@/lib/domain";

export function ReviewSuccess({ employeeName, month, edited, newReviewHref, overviewHref, viewReview }: {
  employeeName: string; month: string; edited: boolean; newReviewHref: string; overviewHref: string; viewReview: () => void;
}) {
  const confirmation = useRef<HTMLElement>(null);
  useEffect(() => { confirmation.current?.focus(); }, []);

  return <section className="card review-success" ref={confirmation} tabIndex={-1} aria-labelledby="review-success-title">
    <span className="success-check" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none">
      <path d="m5 12 4 4L19 6" stroke="currentColor" strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
    </svg></span>
    <div>
      <div role="status"><h2 id="review-success-title">{edited ? "Review updated successfully" : "Review submitted successfully"}</h2>
        <p>The {monthLabel(month)} review for {employeeName} is available in their performance timeline.</p></div>
      <div className="inline-actions">
        <Button type="button" size="sm" variant="outline" onClick={viewReview}><ClipboardCheck size={15} /> View saved review</Button>
        <Button asChild variant="ghost" size="sm"><Link href={newReviewHref}><Plus size={15} /> Review another employee</Link></Button>
        <Button asChild variant="ghost" size="sm"><Link href={overviewHref}><ArrowLeft size={15} /> Return to dashboard</Link></Button>
      </div>
    </div>
  </section>;
}
