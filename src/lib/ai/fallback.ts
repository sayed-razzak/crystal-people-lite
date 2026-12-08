export async function withFallback<Model, Result>(
  models: Model[], execute: (model: Model) => Promise<Result>,
): Promise<Result> {
  for (const model of models) {
    try { return await execute(model); }
    catch { /* A provider failure or invalid output can use the next allowed provider. */ }
  }
  throw new Error("No configured AI provider returned a valid response.");
}
