import "server-only";
import { currentMonth, type Profile } from "@/lib/domain";
import { AppError } from "@/lib/http";
import type { Database } from "@/lib/supabase";
import { listEmployees } from "@/services/workspace";
import { copilotInterpretation, describeFeedback, interpretationInstructions, prepareFeedback } from "./copilot-analysis";
import { describeCopilotEvidence, readCopilotScores } from "./copilot-data";
import { copilotPlan, planningInstructions, prepareCopilotInput, resolveCopilotQuery } from "./copilot-query";
import { budgetedAi, generateStructured } from "./gateway";
import type { CopilotRequest, CopilotResult } from "./schemas";

function clarify(answer: string): CopilotResult {
  return { answer, source: "", clarification: true };
}

export async function runCopilot(db: Database, profile: Profile, input: CopilotRequest, requestSignal: AbortSignal): Promise<CopilotResult> {
  if (profile.role !== "manager") throw new AppError(403, "FORBIDDEN", "Only managers can use Copilot.");
  const signal = AbortSignal.any([requestSignal, AbortSignal.timeout(32000)]);
  const options = () => ({ abortSignal: AbortSignal.any([signal, AbortSignal.timeout(8500)]),
    providerOptions: { groq: { structuredOutputs: false as const } } });
  const latest = currentMonth();
  const selected = input.month > latest ? latest : input.month;
  const employees = await listEmployees(db);
  signal.throwIfAborted();
  const { prompt, references } = prepareCopilotInput(input, employees, profile.full_name, selected, latest);
  const ask = await budgetedAi(db);
  const plan = await ask((model) => generateStructured(model, copilotPlan, planningInstructions, prompt, 0, options()));
  if (plan.action === "decline") {
    return { source: "", answer: "I can help with recorded employee performance, review progress, feedback and development actions for your team." };
  }
  if (plan.action === "clarify") {
    return clarify(plan.clarification?.includes("?") ? plan.clarification : "Which employees, metric or review period should I use?");
  }
  if (prompt.question.includes("[unknown employee code]")) {
    return clarify("Which employee on your team should I use? Try their full name or check the employee ID.");
  }
  const query = resolveCopilotQuery(plan, employees, references, selected, latest);
  if (typeof query === "string") return clarify(query);

  signal.throwIfAborted();
  const reviews = await readCopilotScores(db, query);
  const { rows, ...result } = describeCopilotEvidence(query, reviews);
  if (!query.analysis.length) return result;
  if (!rows.length) return { ...result, answer: `${result.answer}\n\nThere are no matching recorded reviews to interpret.` };

  signal.throwIfAborted();
  const feedback = await prepareFeedback(db, query, rows, [profile.full_name, ...employees.map(({ full_name }) => full_name)]);
  if (!feedback.records.some(({ feedback }) => feedback) && !query.analysis.includes("recommendations")) {
    return { ...result, answer: `${result.answer}\n\nNo manager feedback was available for the matching review versions.` };
  }
  try {
    const interpretation = await ask((model) => generateStructured(model, copilotInterpretation, interpretationInstructions,
      { question: prompt.question, context: prompt.recentQuestions, requested: query.analysis, reviews: feedback.records }, 0, options()));
    return { ...result, answer: `Recorded data\n${result.answer}\n\n${describeFeedback(interpretation, feedback, query)}` };
  } catch (error) {
    if (!(error instanceof AppError) || error.code !== "AI_UNAVAILABLE" || requestSignal.aborted) throw error;
    return { ...result, answer: `${result.answer}\n\nAI interpretation is temporarily unavailable.` };
  }
}
