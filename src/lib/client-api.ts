export async function requestJson<T>(path: string, body: unknown, method = "POST", signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    signal: signal ?? AbortSignal.timeout(48000),
  });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(result.error?.message ?? "Could not complete the request. Try again.");
  return result.data as T;
}

export function feedbackMessage(error: unknown) {
  return error instanceof Error && error.name !== "TimeoutError" && !(error instanceof TypeError) && !(error instanceof SyntaxError)
    ? error.message : "Could not reach the workspace. Check your connection and try again.";
}
