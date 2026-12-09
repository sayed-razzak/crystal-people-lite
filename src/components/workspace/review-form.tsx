"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Check, ChevronDown, ClipboardCheck, Clock3, Pencil, Plus, ScanLine, Sparkles, Star } from "lucide-react";
import { feedbackMessage, requestJson } from "@/lib/client-api";
import { dimensions, dateLabel, monthLabel, overall, ratingLabels, shiftMonth, type Employee, type Review, type Scores } from "@/lib/domain";
import { reviewInputSchema, scoresSchema } from "@/lib/review-validation";
import type { AuditResult, CoachResult } from "@/lib/ai/schemas";
import { Badge, Empty, Notice, PageHeading } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { EmployeeProfileCard } from "./employee-profile-card";
import { ReviewSuccess } from "./review-success";

type Draft = Partial<Scores> & { comment: string };
type SaveConfirmation = { previousVersion: string | undefined; viewRequested: boolean };

export function ReviewWorkspace({ base, employees, employee, month, latest, existing, previous, sample }: {
  base: string; employees: Employee[]; employee?: Employee; month: string; latest: string;
  existing?: Review; previous?: Review; sample: boolean;
}) {
  const router = useRouter();
  const [chosen, setChosen] = useState(employee?.id ?? "");
  const [chosenMonth, setChosenMonth] = useState(month.slice(0, 7));
  const [committed, setCommitted] = useState<SaveConfirmation | null>(null);
  const createHref = `${base}/reviews?month=${month.slice(0, 7)}`;
  const version = existing?.updated_at;
  // Keep the confirmation visible while the requested saved version is on its way.
  const confirmation = committed?.viewRequested && version !== committed.previousVersion ? null : committed;
  function refreshAfterSave() {
    setCommitted({ previousVersion: version, viewRequested: false });
    router.refresh();
  }
  function viewReview() {
    if (!committed) return;
    if (committed.viewRequested) router.refresh();
    setCommitted({ ...committed, viewRequested: true });
  }
  return <>
    <PageHeading title="Monthly reviews" description="Review performance, write constructive feedback, and keep a record of progress." />
    <form className="card review-selector" onSubmit={(event) => {
      event.preventDefault();
      const destination = `${base}/reviews?employee=${chosen}&month=${chosenMonth}`;
      const navigation = new CustomEvent("review-navigate", { cancelable: true });
      if (document.dispatchEvent(navigation)) router.push(destination);
    }}>
      <label className="field"><span>Employee</span><div className="field-select"><select value={chosen} onChange={(event) => setChosen(event.target.value)} required><option value="">Select an employee</option>
        {employees.map((item) => <option key={item.id} value={item.id}>{item.full_name} · {item.employee_code}{item.is_active ? "" : " (inactive)"}</option>)}
      </select><ChevronDown size={16} /></div></label>
      <label className="field"><span>Review month</span><input type="month" required value={chosenMonth} min="2000-01" max={latest.slice(0, 7)} onChange={(event) => setChosenMonth(event.target.value)} /></label>
      <Button variant="outline" type="submit">Open review</Button>
    </form>
    {!employee ? <section className="card"><Empty title="Select an employee to start">Choose a team member and review month above. Any saved review opens in view mode.</Empty></section>
      : <ReviewEditor key={employee.id + month + (version ?? "")} {...{ base, createHref, employee, month, existing, previous, sample, confirmation, viewReview }}
        onSaved={refreshAfterSave} />}
  </>;
}

function ReviewEditor({ base, createHref, employee, month, existing, previous, sample, confirmation, onSaved, viewReview }: {
  base: string; createHref: string; employee: Employee; month: string; existing?: Review; previous?: Review; sample: boolean;
  confirmation: SaveConfirmation | null; onSaved: () => void; viewReview: () => void;
}) {
  const [editing, setEditing] = useState(!existing);
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState<"coach" | "auditor" | "">("");
  const [coach, setCoach] = useState<CoachResult | null>(null);
  const [auditor, setAuditor] = useState<AuditResult | null>(null);
  const [editingSuggestion, setEditingSuggestion] = useState(false);
  const [error, setError] = useState("");
  const [aiError, setAiError] = useState("");
  const [suggestionApplied, setSuggestionApplied] = useState(false);
  const dirty = useRef(false);
  const draftRevision = useRef(0);
  function invalidateSuggestions() {
    draftRevision.current++;
    setCoach(null);
    setAuditor(null);
    setAiError("");
    setSuggestionApplied(false);
  }
  const { register, control, setValue, getValues, handleSubmit, reset, formState } = useForm<Draft>({
    defaultValues: existing ? { output_quality: existing.output_quality, attendance: existing.attendance, teamwork: existing.teamwork, comment: existing.comment } : { comment: "" },
  });
  const fields = useWatch({ control });
  const commentField = register("comment");
  const parsedScores = scoresSchema.safeParse(fields);
  const score = parsedScores.success ? overall(parsedScores.data) : null;
  const writable = editing && (employee.is_active || !!existing) && !confirmation;

  useEffect(() => {
    dirty.current = editing && formState.isDirty;
    function confirmLeave(event: Event) {
      if (dirty.current && !window.confirm("Discard your unsaved changes?")) event.preventDefault();
    }
    function interceptLink(event: MouseEvent) {
      const link = (event.target as HTMLElement).closest?.("a[href]");
      if (link && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !(link as HTMLAnchorElement).hash) confirmLeave(event);
    }
    function confirmUnload(event: BeforeUnloadEvent) {
      if (dirty.current) { event.preventDefault(); event.returnValue = ""; }
    }
    document.addEventListener("click", interceptLink, true);
    document.addEventListener("review-navigate", confirmLeave);
    window.addEventListener("beforeunload", confirmUnload);
    return () => {
      document.removeEventListener("click", interceptLink, true);
      document.removeEventListener("review-navigate", confirmLeave);
      window.removeEventListener("beforeunload", confirmUnload);
    };
  }, [editing, formState.isDirty]);

  async function save(values: Draft) {
    if (sample || !writable || busy) return;
    setError("");
    const result = reviewInputSchema.safeParse({ ...values, employee_id: employee.id, review_month: month });
    if (!result.success) {
      setError("Choose all three ratings and enter written feedback before saving.");
      return;
    }
    setBusy(true);
    try {
      const path = existing ? `/api/reviews/${existing.id}` : "/api/reviews";
      await requestJson<{ id: string }>(path, existing ? { ...result.data, version: existing.updated_at } : result.data, existing ? "PATCH" : "POST");
      reset(values);
      dirty.current = false;
      setEditing(false);
      onSaved();
    } catch (issue) { setError(feedbackMessage(issue)); }
    finally { setBusy(false); }
  }

  async function generate(feature: "coach" | "auditor") {
    if (aiBusy || sample) return;
    const values = getValues();
    const ratings = scoresSchema.safeParse(values);
    setAiError("");
    if (!ratings.success || !values.comment?.trim()) {
      setAiError("Choose all three ratings and enter a draft to get AI assistance.");
      return;
    }
    const revision = draftRevision.current;
    setAiBusy(feature);
    try {
      const input = { feature, scores: ratings.data, comment: values.comment.trim() };
      if (feature === "coach") {
        const suggestion = await requestJson<CoachResult>("/api/ai", input);
        if (revision !== draftRevision.current) return;
        setCoach(suggestion);
        setEditingSuggestion(false);
      } else {
        const result = await requestJson<AuditResult>("/api/ai", input);
        if (revision === draftRevision.current) setAuditor(result);
      }
    } catch (issue) { if (revision === draftRevision.current) setAiError(feedbackMessage(issue)); }
    finally { setAiBusy(""); }
  }

  return <>
    <EmployeeProfileCard employee={employee} compact>
      <Badge tone={existing || confirmation ? "green" : employee.is_active ? "blue" : "neutral"}>
        {monthLabel(month)} · {confirmation ? "Saved" : existing ? editing ? "Editing review" : "Recorded review" : employee.is_active ? "Pending review" : "Inactive"}
      </Badge>
      {existing && !editing && !sample && !confirmation && <Button variant="outline" onClick={() => setEditing(true)}><Pencil size={15} /> Edit review</Button>}
    </EmployeeProfileCard>
    {sample && <Notice>Try the rating controls in this read-only sample, or <Link href="/login">sign in</Link> to save a review and use AI.</Notice>}
    {confirmation && <ReviewSuccess employeeName={employee.full_name} month={month} edited={confirmation.previousVersion !== undefined}
      newReviewHref={createHref} overviewHref={`${base}/dashboard?month=${month.slice(0, 7)}`} viewReview={viewReview} />}
    <div className="review-grid">
      <form className="review-form" onSubmit={(event) => void handleSubmit(save)(event)}>
        <section className="card form-card">
          <div className="section-header"><div><h2>Performance ratings</h2><p>Select one score in each category.</p></div><span className="metric-icon tone-blue"><ClipboardCheck size={19} /></span></div>
          {dimensions.map(({ key, label, description }) => <Controller key={key} name={key} control={control} render={({ field }) => <fieldset className="rating-block" disabled={!writable || busy} aria-describedby={`rating-${key}-hint`}>
            <legend>{label}</legend><p>{description}</p>
            <div className="rating-options">{ratingLabels.map((rating, index) => <label className={field.value === index + 1 ? "rating active" : "rating"} key={rating}>
              <input type="radio" name={field.name} onBlur={field.onBlur} checked={field.value === index + 1} value={index + 1} onChange={() => {
                field.onChange(index + 1);
                invalidateSuggestions();
              }} aria-label={`${index + 1} — ${rating}`} />
              <span aria-hidden="true">{index + 1}</span>
            </label>)}</div>
            <div className="rating-hint" id={`rating-${key}-hint`}>
              {field.value ? <><strong>{field.value} / 5</strong> {ratingLabels[field.value - 1]}</> : "1 = Needs Significant Improvement · 5 = Outstanding"}
            </div>
          </fieldset>} />)}
        </section>
        <section className="card form-card">
          <div className="section-header"><div><h2>Written feedback</h2><p>Describe an observed strength and one practical next step.</p></div></div>
          {writable ? <label className="field"><span className="sr-only">Manager feedback</span><textarea disabled={busy} {...commentField} onChange={(event) => {
            void commentField.onChange(event);
            invalidateSuggestions();
          }} placeholder="What went well this month? What could improve next month?" rows={6} maxLength={2000} /></label>
            : <p className="feedback">{fields.comment || "No written feedback has been recorded."}</p>}
          {writable && <div className="feedback-tools"><span>{fields.comment?.length || 0} / 2,000</span>{!sample && <div>
            <Button type="button" variant="ai" size="sm" disabled={!!aiBusy || busy} onClick={() => void generate("coach")}><Sparkles size={15} />{aiBusy === "coach" ? "Improving…" : "Improve feedback"}</Button>
            <Button type="button" variant="outline" size="sm" disabled={!!aiBusy || busy} onClick={() => void generate("auditor")}><ScanLine size={15} />{aiBusy === "auditor" ? "Checking…" : "Check consistency"}</Button>
          </div>}</div>}
          {aiError && <Notice tone="error">{aiError}{aiError.includes("temporarily unavailable") && <p>You can continue and save your review.</p>}</Notice>}
          {writable && suggestionApplied && <Notice tone="success">Suggestion copied to your draft. Review it before saving.</Notice>}
          {writable && coach && <div className="ai-result">
            <h3><Sparkles size={16} /> AI feedback suggestion</h3>
            {editingSuggestion ? <label className="field"><span>Edit suggestion</span><textarea value={coach.improvedFeedback} maxLength={2000} rows={5} onChange={(event) => setCoach({ ...coach, improvedFeedback: event.target.value })} /></label>
              : <p className="feedback">{coach.improvedFeedback}</p>}
            {coach.suggestions.length > 0 && <ul>{coach.suggestions.map((item, index) => <li key={index}>{item}</li>)}</ul>}
            <div className="inline-actions">
              <Button type="button" variant="ai" size="sm" disabled={!coach.improvedFeedback.trim()} onClick={() => {
                setValue("comment", coach.improvedFeedback.trim(), { shouldDirty: true });
                invalidateSuggestions();
                setSuggestionApplied(true);
              }}><Check size={15} /> Apply suggestion</Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setEditingSuggestion(!editingSuggestion)}>{editingSuggestion ? "Preview suggestion" : "Edit suggestion"}</Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setCoach(null)}>Dismiss</Button>
            </div>
          </div>}
          {writable && auditor && <div className="ai-result" role="status"><h3><ScanLine size={16} /> Consistency check</h3>
            {auditor.issues.length ? <ul>{auditor.issues.map((issue, index) => <li key={index}><strong>{dimensions.find(({ key }) => key === issue.dimension)?.label} · {issue.score}/5</strong> — “{issue.evidence}”<p>{issue.explanation}</p></li>)}</ul>
              : <p>{auditor.status === "consistent" ? "No clear contradictions found." : "There is too little context to check consistency."}</p>}
          </div>}
        </section>
        {error && <Notice tone="error">{error}</Notice>}
        {writable && !sample && <div className="form-actions">
          {existing && <Button variant="outline" type="button" onClick={() => {
            if (dirty.current && !window.confirm("Discard your unsaved changes?")) return;
            reset(); setError(""); invalidateSuggestions(); setEditing(false);
          }}>Cancel editing</Button>}
          <Button disabled={busy || !!aiBusy} type="submit">{existing ? <Check size={17} /> : <Plus size={17} />}{busy ? "Saving…" : existing ? "Save changes" : "Submit review"}</Button>
        </div>}
      </form>
      <aside className="review-aside">
        <section className="card form-card"><div className="section-header"><div><h2>Overall score</h2><p>Average of the three ratings</p></div><span className="metric-icon tone-purple"><Star size={18} /></span></div>
          <p className="overall-number" aria-live="polite">{score?.toFixed(2) ?? "—"} <small>/ 5</small></p>
          {existing && !editing && <p className="muted">Updated {dateLabel(existing.updated_at)}</p>}
        </section>
        <section className="card form-card"><div className="section-header"><div><h2>Previous review</h2><p>{monthLabel(shiftMonth(month, -1))}</p></div><span className="metric-icon tone-blue"><Clock3 size={18} /></span></div>
          {previous ? <table className="rating-comparison"><caption className="sr-only">Rating comparison with the previous month</caption>
            <thead><tr><th scope="col">Rating</th><th scope="col">Prior</th><th scope="col">Now</th><th scope="col">Change</th></tr></thead><tbody>{dimensions.map(({ key, label }) => {
            const current = fields[key];
            const change = current === undefined ? null : current - previous[key];
            return <tr key={key}><th scope="row">{label}</th><td>{previous[key]}</td><td>{current ?? "—"}</td><td>{change === null ? "—" : change > 0 ? `+${change}` : change}</td></tr>;
          })}</tbody></table> : <p className="muted">No review was recorded for the previous month.</p>}
        </section>
      </aside>
    </div>
  </>;
}
