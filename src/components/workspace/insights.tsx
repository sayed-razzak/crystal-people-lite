"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { feedbackMessage, requestJson } from "@/lib/client-api";
import type { InsightResult } from "@/lib/ai/schemas";
import { Button } from "@/components/ui/button";

export function Insights({ employeeId, month }: { employeeId?: string; month: string }) {
  const [result, setResult] = useState<InsightResult>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function generate() {
    setBusy(true);
    setError("");
    try { setResult(await requestJson<InsightResult>("/api/ai", { feature: "insights", employeeId, month })); }
    catch (issue) { setError(feedbackMessage(issue)); }
    finally { setBusy(false); }
  }
  return <section className="card form-card insight-card">
    <div className="section-header"><div><h2><Sparkles size={18} /> Performance insights</h2><p>AI-assisted development suggestions based on recent recorded scores.</p></div>
      <Button variant="ai" disabled={busy} onClick={() => void generate()}>{busy ? "Generating…" : result ? "Refresh insights" : "Generate insights"}</Button></div>
    {error && <p role="alert" className="notice error">{error}</p>}
    {result && <div className="ai-result" role="status"><p>{result.summary}</p>
      {([["Strengths", result.strengths], ["Areas to improve", result.improvementAreas], ["Suggested actions", result.suggestedActions]] as const).map(([label, items]) =>
        items.length > 0 && <div key={label}><h3>{label}</h3><ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul></div>)}
    </div>}
  </section>;
}
