"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ExternalLink, RefreshCw, Sheet } from "lucide-react";
import { Popover } from "radix-ui";
import { monthLabel } from "@/lib/domain";
import { feedbackMessage, requestJson } from "@/lib/client-api";
import { Badge } from "@/components/ui/common";
import { Button } from "@/components/ui/button";

export function DepartmentFilter({ departments, value }: { departments: string[]; value: string }) {
  const params = useSearchParams();
  const router = useRouter();
  return <label className="select-shell"><span className="sr-only">Report department</span>
    <select value={value} onChange={(event) => {
      const next = new URLSearchParams(params.toString());
      if (event.target.value) next.set("department", event.target.value);
      else next.delete("department");
      router.push("?" + next.toString(), { scroll: false });
    }}><option value="">All departments</option>{departments.map((department) => <option key={department}>{department}</option>)}</select><ChevronDown size={14} />
  </label>;
}

export type SyncStatus = { report_month: string; created_at: string; records_synced: number };
const syncTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

export function SheetsPanel({ month, href, last, sample }: { month: string; href?: string; last?: SyncStatus; sample: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [synced, setSynced] = useState(last);
  async function synchronize() {
    setBusy(true); setMessage(""); setError("");
    try {
      const report = await requestJson<{ count: number; syncedAt: string; logged: boolean }>("/api/reports/sheets", { month });
      setMessage(`Synchronized ${report.count} review records.${report.logged ? "" : " The snapshot is available, but the sync history could not be saved."}`);
      setSynced({ report_month: month, created_at: report.syncedAt, records_synced: report.count });
    } catch (issue) { setError(feedbackMessage(issue)); }
    finally { setBusy(false); }
  }
  return <Popover.Root>
    <Popover.Trigger asChild>
      <Button variant="outline"><Sheet size={17} aria-hidden="true" /> Google Sheets <ChevronDown size={14} aria-hidden="true" /></Button>
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Content className="card form-card sheets-panel" align="end" sideOffset={8} collisionPadding={12} aria-label="Google Sheets">
        <div className="section-header"><div><h2>Google Sheets</h2><p>Replace the three reporting tabs with a snapshot of the selected month across your team.</p></div><Badge tone={href ? "green" : "neutral"}>{href ? "Configured" : sample ? "Sample workspace" : "Setup required"}</Badge></div>
        <p className="muted">{href ? synced ? <>Last exported {monthLabel(synced.report_month)} · {synced.records_synced} reviews · <time dateTime={synced.created_at}>{syncTime.format(new Date(synced.created_at))} UTC</time></> : "No successful synchronization recorded yet." : sample ? "Sign in to a configured workspace to synchronize reports." : "CSV exports are available while the spreadsheet connection is set up."}</p>
        {href && <div className="inline-actions"><Button variant="outline" onClick={() => void synchronize()} disabled={busy}><RefreshCw size={16} className={busy ? "spin" : ""} />{busy ? "Syncing…" : "Sync to Google Sheets"}</Button>
          <Button asChild variant="ghost"><a href={href} target="_blank" rel="noreferrer">Open spreadsheet <ExternalLink size={15} /></a></Button></div>}
        {message && <p className="notice success" role="status">{message}</p>}
        {error && <p className="notice error" role="alert">{error}</p>}
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>;
}
