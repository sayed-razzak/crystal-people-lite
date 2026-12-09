import type { CopilotRequest, CopilotResult } from "./schemas";

export const copilotConversationTurns = 3;
export const copilotContextTextLength = 240;

export function copilotConversation(turns: { question: string; result?: CopilotResult }[]): CopilotRequest["conversation"] {
  const previous = turns.filter(({ result }) => result?.focus || result?.clarification).slice(-copilotConversationTurns);
  if (!previous.length) return undefined;
  const latest = previous.at(-1)?.result;
  return {
    questions: previous.map(({ question }) => question.slice(0, copilotContextTextLength)),
    focus: previous.findLast(({ result }) => result?.focus)?.result?.focus,
    clarification: latest?.clarification ? latest.answer.slice(0, copilotContextTextLength) : undefined,
  };
}
