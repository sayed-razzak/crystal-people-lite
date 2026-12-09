import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import { withFallback } from "./fallback";
import { AppError } from "@/lib/http";
import type { Database } from "@/lib/supabase";

const allowedGroq = ["qwen/qwen3.8-27b"];
const allowedGemini = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
const unavailable = () => new AppError(503, "AI_UNAVAILABLE", "AI assistance is temporarily unavailable. You can still use your reviews and reports.");

function freeModels(): LanguageModel[] {
  if (process.env.AI_ENABLED !== "true" || process.env.AI_FICTIONAL_DATA_ONLY !== "true") return [];
  const models: LanguageModel[] = [];
  const groqModel = process.env.GROQ_MODEL || allowedGroq[0];
  const geminiModel = process.env.GEMINI_MODEL || allowedGemini[0];
  if (process.env.GROQ_FREE_PLAN === "true" && process.env.GROQ_API_KEY && allowedGroq.includes(groqModel)) {
    models.push(createGroq({ apiKey: process.env.GROQ_API_KEY })(groqModel));
  }
  if (process.env.AI_FALLBACK_ENABLED !== "false" && process.env.GEMINI_FREE_PLAN === "true" &&
      process.env.GOOGLE_GENERATIVE_AI_API_KEY && allowedGemini.includes(geminiModel)) {
    models.push(createGoogleGenerativeAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY })(geminiModel));
  }
  return models;
}

export async function budgetedAi(db: Database) {
  const models = freeModels();
  if (!models.length) throw unavailable();
  const { data, error } = await db.rpc("claim_ai_budget");
  if (error) throw unavailable();
  if (!data) throw new AppError(429, "AI_LIMIT", "The AI request limit has been reached. Try again later.");
  let preferred = models[0];
  return async function runWithFallback<T>(run: (model: LanguageModel) => Promise<T>) {
    const ordered = [preferred, ...models.filter((model) => model !== preferred)];
    try {
      return await withFallback(ordered, async (model) => {
        const result = await run(model);
        preferred = model;
        return result;
      });
    } catch { throw unavailable(); }
  };
}

export async function aiRequestWithBudget<T>(db: Database, run: (model: LanguageModel) => Promise<T>) {
  return (await budgetedAi(db))(run);
}

export async function generateStructured<T>(model: LanguageModel, schema: z.ZodType<T>, system: string, source: unknown, temperature?: number,
  options?: { abortSignal: AbortSignal; providerOptions: { groq: { structuredOutputs: false } } }) {
  options?.abortSignal.throwIfAborted();
  const result = await generateText({
    model, system: `${system}\nRespond with a JSON object that matches this schema: ${JSON.stringify(z.toJSONSchema(schema))}`,
    prompt: JSON.stringify(source), output: Output.object({ schema }),
    temperature, maxRetries: 0, maxOutputTokens: 1200, abortSignal: AbortSignal.timeout(8500),
    ...options,
  });
  return schema.parse(result.output);
}

export function redact(text: string, names: string[]) {
  let result = text.replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[email]")
    .replace(/\bCP-\d{3}\b/gi, "[employee]")
    .replace(/\b[\da-f]{8}-[\da-f-]{27}\b/gi, "[identifier]")
    .replace(/(?<!\w)\+?\d[\d ()-]{8,}\d(?!\w)/g, "[phone]");
  for (const name of names) {
    result = result.replace(new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"), "[person]");
  }
  return result;
}
