"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ExternalLink, Filter, RefreshCw, Sheet } from "lucide-react";
import { Popover } from "radix-ui";
import { dateTimeLabel, monthLabel } from "@/lib/domain";
import { feedbackMessage, requestJson } from "@/lib/client-api";
import { Badge, Notice } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { DepartmentIcon } from "@/components/ui/department-icon";

export function DepartmentFilter({ departments, value }: { departments: string[]; value: string }) {
  const params = useSearchParams();
  const router = useRouter();
  return <label className="select-shell">{value ? <DepartmentIcon department={value} /> : <Filter size={15} aria-hidden="true" />}
    <span className="sr-only">Report department</span>
    <select value={value} onChange={(event) => {
      const next = new URLSearchParams(params.toString());
      if (event.target.value) next.set("department", event.target.value);
      else next.delete("department");
      router.push("?" + next.toString(), { scroll: false });
    }}><option value="">All departments</option>{departments.map((department) => <option key={department}>{department}</option>)}</select><ChevronDown size={14} />
  </label>;
}

export type SyncStatus = { report_month: string; created_at: string; records_synced: number };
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
      <Button variant="outline"><Sheet size={17} className="sheets-icon" aria-hidden="true" /> Google Sheets <ChevronDown size={14} aria-hidden="true" /></Button>
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Content className="card form-card sheets-panel" align="end" sideOffset={8} collisionPadding={12} aria-label="Google Sheets">
        <div className="section-header"><div><h2>Google Sheets</h2><p>Refresh the three reporting tabs for the selected month across your team.</p></div><Badge tone={href ? "green" : "neutral"}>{href ? "Configured" : sample ? "Sample workspace" : "Setup required"}</Badge></div>
        <p className="muted">{href ? synced ? <>Last synced <time dateTime={synced.created_at}>{dateTimeLabel(synced.created_at)}</time> · {monthLabel(synced.report_month)} · {synced.records_synced} {synced.records_synced === 1 ? "review" : "reviews"}</> : "No successful synchronisation recorded yet." : sample ? "Sign in to a configured workspace to synchronise reports." : "CSV exports are available while the spreadsheet connection is set up."}</p>
        {href && <div className="inline-actions"><Button variant="outline" onClick={() => void synchronize()} disabled={busy}><RefreshCw size={16} className={busy ? "spin" : ""} aria-hidden="true" />{busy ? "Syncing…" : "Sync to Google Sheets"}</Button>
          <Button asChild variant="ghost"><a href={href} target="_blank" rel="noreferrer">Open Spreadsheet <ExternalLink size={15} aria-hidden="true" /></a></Button></div>}
        {message && <Notice tone="success">{message}</Notice>}
        {error && <Notice tone="error"><strong>Unable to synchronise your report</strong><p>{error}</p></Notice>}
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>;
}
