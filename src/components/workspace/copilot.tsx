"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, LoaderCircle, Send, Sparkles, Trash2, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { PageHeading } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { MonthSelect } from "@/components/layout/filters";
import { feedbackMessage, requestJson } from "@/lib/client-api";
import { monthLabel } from "@/lib/domain";
import { copilotConversation } from "@/lib/ai/copilot-context";
import type { CopilotRequest, CopilotResult } from "@/lib/ai/schemas";

const questions = [
  "Who hasn’t been reviewed this month?",
  "What’s this month’s review completion rate?",
  "Compare average teamwork scores across departments.",
  "Show the recorded review history for CP-001.",
];

export function Copilot({ month, latest, sample, floating = false }: { month: string; latest: string; sample: boolean; floating?: boolean }) {
  const [turns, setTurns] = useState<{ question: string; result?: CopilotResult; error?: string }[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const abort = useRef<AbortController>(null);
  const log = useRef<HTMLDivElement>(null);
  const base = sample ? "/sample" : "/manager";

  const clear = useCallback(() => {
    abort.current?.abort();
    abort.current = null;
    setBusy(false);
    setTurns([]);
  }, []);
  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        clear();
        setQuestion("");
      }
    }
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      abort.current?.abort();
    };
  }, [clear]);
  useEffect(() => {
    if (floating && open && turns.length && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [floating, open, turns]);

  async function send(text: string) {
    const prompt = text.trim();
    if (!prompt || abort.current || sample) return;
    const controller = new AbortController();
    abort.current = controller;
    const body: CopilotRequest = { feature: "copilot", question: prompt, month, conversation: copilotConversation(turns) };
    setTurns((current) => [...current, { question: prompt }]);
    setQuestion(""); setBusy(true);
    try {
      const result = await requestJson<CopilotResult>("/api/ai", body, "POST",
        AbortSignal.any([controller.signal, AbortSignal.timeout(45000)]));
      if (!controller.signal.aborted) setTurns((current) => [...current.slice(0, -1), { question: prompt, result }]);
    } catch (issue) {
      if (!controller.signal.aborted) setTurns((current) => [...current.slice(0, -1), { question: prompt, error: feedbackMessage(issue) }]);
    } finally {
      if (abort.current === controller) { abort.current = null; setBusy(false); }
    }
  }
  const chat = <section className={floating ? "copilot" : "card copilot"}>
      <div ref={log} className="chat-log" aria-live="polite">
        {!turns.length && <div className="chat-welcome"><span className="metric-icon tone-purple"><Sparkles size={25} /></span><h2>What would you like to know?</h2>
          <p>{sample ? "Sign in to ask Copilot about the reviews you can access." : floating ? "Ask about your team’s recorded reviews." : "Select a month to ask about completion, department scores or an employee’s review history."}</p>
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
        <Button type="submit" variant="ai" disabled={busy || !question.trim()}>{busy ? <LoaderCircle size={17} className="spin" /> : <Send size={17} />} Send</Button>
      </form>}
    </section>;

  const clearButton = !sample && turns.length > 0 && <Button variant="outline" size={floating ? "icon" : "default"}
    aria-label="Clear conversation" title={floating ? "Clear conversation" : undefined} onClick={clear}>
    <Trash2 size={16} />{!floating && "Clear conversation"}
  </Button>;

  if (floating) return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger asChild><Button className="copilot-launcher"><Sparkles size={19} /> Ask Copilot</Button></Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="drawer-overlay" />
      <Dialog.Content className="copilot-dialog">
        <header className="copilot-dialog-header">
          <div><Dialog.Title>Crystal AI Copilot</Dialog.Title><Dialog.Description>{monthLabel(month)}</Dialog.Description></div>
          {clearButton}
          <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Close Copilot" title="Close Copilot"><X size={20} /></Button></Dialog.Close>
        </header>
        {chat}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;

  return <>
    <PageHeading title="Crystal AI Copilot" description="Ask about review progress, department scores, or recorded performance history.">
      <MonthSelect value={month} latest={latest} />
      {clearButton}
    </PageHeading>
    {chat}
  </>;
}
