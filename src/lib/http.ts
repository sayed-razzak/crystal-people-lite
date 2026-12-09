import { z } from "zod";

export class AppError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export function failResponse(error: unknown) {
  if (error instanceof AppError) {
    return Response.json({ success: false, error: { code: error.code, message: error.message } }, { status: error.status, headers: { "Cache-Control": "private, no-store" } });
  }
  if (error instanceof z.ZodError) {
    return failResponse(new AppError(400, "INVALID_INPUT", error.issues[0]?.message ?? "Check your input and try again."));
  }
  return failResponse(new AppError(503, "SERVICE_UNAVAILABLE", "The service is temporarily unavailable. Try again shortly."));
}

export const ok = <T,>(data: T, status = 200) => Response.json({ success: true, data }, { status, headers: { "Cache-Control": "private, no-store" } });

export async function jsonBody(request: Request, limit = 16384): Promise<unknown> {
  const origin = request.headers.get("origin");
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (origin && origin !== new URL(request.url).origin && (!configured || origin !== new URL(configured).origin)) {
    throw new AppError(403, "FORBIDDEN", "This request is not authorized.");
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new AppError(415, "CONTENT_TYPE", "Send a JSON request.");
  }
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = "";
  if (reader) {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) {
        await reader.cancel();
        throw new AppError(413, "REQUEST_TOO_LARGE", "This request is too large.");
      }
      body += decoder.decode(value, { stream: true });
    }
  }
  try { return JSON.parse(body + decoder.decode()); }
  catch { throw new AppError(400, "INVALID_JSON", "The request could not be read."); }
}
