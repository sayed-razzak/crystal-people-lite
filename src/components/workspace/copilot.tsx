"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Send, Sparkles, Trash2 } from "lucide-react";
import { PageHeading } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { MonthSelect } from "@/components/layout/filters";
import { feedbackMessage, requestJson } from "@/lib/client-api";
import type { CopilotResult } from "@/lib/ai/schemas";

const questions = [
  "Who hasn’t been reviewed this month?",
  "What’s this month’s review completion rate?",
  "Compare average teamwork scores across departments.",
  "Show the recorded review history for CP-001.",
];

export function Copilot({ month, latest, sample }: { month: string; latest: string; sample: boolean }) {
  const [turns, setTurns] = useState<{ question: string; result?: CopilotResult; error?: string }[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController>(null);
  const base = sample ? "/sample" : "/manager";
  async function send(text: string) {
    const prompt = text.trim();
    if (!prompt || busy || sample) return;
    setTurns((current) => [...current, { question: prompt }]);
    setQuestion(""); setBusy(true);
    const controller = new AbortController();
    abort.current = controller;
    try {
      const result = await requestJson<CopilotResult>("/api/ai", { feature: "copilot", question: prompt, month }, "POST",
        AbortSignal.any([controller.signal, AbortSignal.timeout(45000)]));
      if (!controller.signal.aborted) setTurns((current) => [...current.slice(0, -1), { question: prompt, result }]);
    } catch (issue) {
      if (!controller.signal.aborted) setTurns((current) => [...current.slice(0, -1), { question: prompt, error: feedbackMessage(issue) }]);
    } finally {
      if (abort.current === controller) { abort.current = null; setBusy(false); }
    }
  }
  return <>
    <PageHeading title="Crystal AI Copilot" description="Ask about review progress, department scores, or recorded performance history.">
      <MonthSelect value={month} latest={latest} />
      {!sample && turns.length > 0 && <Button variant="outline" onClick={() => { abort.current?.abort(); abort.current = null; setBusy(false); setTurns([]); }}><Trash2 size={16} /> Clear conversation</Button>}
    </PageHeading>
    <section className="card copilot">
      <div className="chat-log" aria-live="polite">
        {!turns.length && <div className="chat-welcome"><span className="metric-icon tone-purple"><Sparkles size={25} /></span><h2>What would you like to know?</h2>
          <p>{sample ? "Sign in to a configured workspace to ask Copilot about authorized review records." : "Copilot uses your team’s recorded reviews. Select a month or try one of these questions."}</p>
          {sample ? <div className="inline-actions"><Button asChild><Link href="/login">Sign in <ArrowRight size={16} /></Link></Button><Button asChild variant="outline"><Link href="/sample/analytics">View sample reports</Link></Button></div>
            : <div className="chat-prompts">{questions.map((item) => <Button key={item} variant="outline" onClick={() => void send(item)}>{item} <ArrowRight size={15} /></Button>)}</div>}
        </div>}
        {turns.map((turn, index) => <div className="chat-turn" key={index}><p className="chat-user">{turn.question}</p>
          <div className="chat-answer"><Sparkles size={17} /><div>
            {turn.result ? <><p>{turn.result.answer}</p>
              {!!turn.result.employees?.length && <ul>{turn.result.employees.map((person) => <li key={person.code}>{person.name} · {person.code}</li>)}</ul>}
              {turn.result.source && <Link href={turn.result.source}>View source records <ArrowRight size={15} /></Link>}</>
              : turn.error ? <><p>{turn.error}</p><Link href={`${base}/analytics?month=${month.slice(0, 7)}`}>Open reports <ArrowRight size={15} /></Link></> : <p>Checking review records…</p>}
          </div></div>
        </div>)}
      </div>
      {!sample && <form className="chat-form" onSubmit={(event) => { event.preventDefault(); void send(question); }}>
        <label className="field"><span className="sr-only">Ask Copilot</span><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question about reviews…" maxLength={500} /></label>
        <Button type="submit" disabled={busy || !question.trim()}><Send size={17} /> Send</Button>
      </form>}
    </section>
  </>;
}
