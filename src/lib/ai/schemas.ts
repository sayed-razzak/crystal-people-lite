import { z } from "zod";
import { monthSchema, scoresSchema } from "@/lib/review-validation";
import { copilotContextTextLength, copilotConversationTurns } from "./copilot-context";

const line = z.string().trim().min(1).max(400);
const lines = z.array(line).max(4);
const comment = z.string().trim().min(1).max(2000);
const draft = z.object({ scores: scoresSchema, comment });

export const copilotPeriods = z.array(z.strictObject({
  from: z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/),
  through: z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/),
})).max(2);
export const copilotMetrics = z.enum(["overall", "output_quality", "attendance", "teamwork"]);
const focusLabels = z.array(z.string().trim().min(1).max(80)).max(6);
const copilotFocus = z.object({
  employeeCodes: z.array(z.string().regex(/^CP-\d{3}$/)).max(20),
  departments: focusLabels,
  designations: focusLabels,
  periods: copilotPeriods,
  metric: copilotMetrics,
});
export type CopilotFocus = z.infer<typeof copilotFocus>;

const copilotConversation = z.object({
  questions: z.array(z.string().trim().min(1).max(copilotContextTextLength)).max(copilotConversationTurns),
  focus: copilotFocus.optional(),
  clarification: z.string().trim().min(1).max(copilotContextTextLength).optional(),
});
const copilotRequest = z.object({
  feature: z.literal("copilot"), question: z.string().trim().min(1).max(500), month: monthSchema,
  conversation: copilotConversation.optional(),
});
export type CopilotRequest = z.infer<typeof copilotRequest>;

export const aiRequest = z.discriminatedUnion("feature", [
  draft.extend({ feature: z.literal("coach") }),
  draft.extend({ feature: z.literal("auditor") }),
  z.object({ feature: z.literal("insights"), employeeId: z.uuid().optional(), month: monthSchema.optional() }),
  copilotRequest,
]);

export const coachResult = z.object({ improvedFeedback: comment, suggestions: lines });
export const auditResult = z.object({
  status: z.enum(["consistent", "potential_inconsistency", "insufficient_context"]),
  issues: z.array(z.object({
    dimension: z.enum(["output_quality", "attendance", "teamwork"]),
    score: z.number().int().min(1).max(5),
    evidence: z.string().trim().min(1).max(200).describe("A short, verbatim excerpt from the comment without a score, label or enclosing quotation marks."),
    explanation: line,
  })).max(3),
});
export const insightResult = z.object({
  summary: z.string().trim().min(1).max(650), strengths: lines,
  improvementAreas: lines, suggestedActions: z.array(line).min(2).max(3),
});
export const copilotResult = z.object({
  answer: z.string().trim().min(1), source: z.string(), focus: copilotFocus.optional(), clarification: z.boolean().optional(),
  employees: z.array(z.object({ name: z.string(), code: z.string() })).max(20).optional(),
});

export type CoachResult = z.infer<typeof coachResult>;
export type AuditResult = z.infer<typeof auditResult>;
export type InsightResult = z.infer<typeof insightResult>;
export type CopilotResult = z.infer<typeof copilotResult>;

function findAuditEvidence(comment: string, evidence: string, score: number) {
  const formatted = /^Score:\s*([1-5])\s*\.?\s*Comment:\s*([\s\S]+)$/i.exec(evidence);
  if (formatted && Number(formatted[1]) !== score) return null;
  const excerpt = (formatted?.[2] ?? evidence).trim();
  const closingQuote: Record<string, string> = { '"': '"', "'": "'", "“": "”", "‘": "’" };
  const content = comment.toLowerCase();
  const index = content.indexOf(excerpt.toLowerCase());
  if (excerpt.length > 0 && index >= 0) return comment.slice(index, index + excerpt.length);
  if (excerpt.length < 2 || closingQuote[excerpt[0]] !== excerpt.at(-1)) return null;
  const unquoted = excerpt.slice(1, -1).trim();
  const start = content.indexOf(unquoted.toLowerCase());
  return unquoted.length > 0 && start >= 0 ? comment.slice(start, start + unquoted.length) : null;
}

export function verifyAudit(result: AuditResult, input: { comment: string; scores: z.infer<typeof scoresSchema> }): AuditResult {
  const issues = result.issues.flatMap((issue) => {
    if (input.scores[issue.dimension] !== issue.score) return [];
    const evidence = findAuditEvidence(input.comment, issue.evidence, issue.score);
    return evidence ? [{ ...issue, evidence }] : [];
  });
  if (issues.length) return { status: "potential_inconsistency", issues };
  return { status: result.status === "potential_inconsistency" ? "insufficient_context" : result.status, issues: [] };
}
