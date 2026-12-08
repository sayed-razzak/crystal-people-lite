import { createHash } from "node:crypto";
import { z } from "zod";
import { database, databaseConfig } from "@/lib/supabase";
import { AppError, failResponse, jsonBody, ok } from "@/lib/http";
import { workspaceHome } from "@/lib/auth";
import { demoEmployeeEmail, demoManagerEmail } from "@/lib/sample";

const login = z.discriminatedUnion("action", [
  z.object({ action: z.literal("sign-in"), email: z.email().max(254), password: z.string().min(1).max(256) }),
  z.object({ action: z.literal("demo"), role: z.enum(["manager", "employee"]) }),
  z.object({ action: z.literal("sign-out") }),
]);

export async function POST(request: Request) {
  try {
    const input = login.parse(await jsonBody(request, 4096));
    if (!databaseConfig()) throw new AppError(503, "SETUP_REQUIRED", "The live workspace still needs Supabase configuration. You can explore the read-only sample.");
    const db = await database();
    if (input.action === "sign-out") {
      const { error } = await db.auth.signOut({ scope: "local" });
      if (error) throw new AppError(503, "SIGN_OUT_UNAVAILABLE", "Could not sign out. Try again.");
      return ok({ href: "/login" });
    }
    let credentials;
    if (input.action === "demo") {
      const manager = input.role === "manager";
      const password = manager ? process.env.DEMO_MANAGER_PASSWORD : process.env.DEMO_EMPLOYEE_PASSWORD;
      if (!password) throw new AppError(503, "DEMO_UNAVAILABLE", "Demo sign-in is unavailable. Try the sample workspace.");
      const visitor = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for") ?? "unknown" : "local";
      const hash = createHash("sha256").update(visitor).digest("hex");
      const { data, error } = await db.rpc("claim_demo_login", { visitor: hash });
      if (error) throw new AppError(503, "DEMO_UNAVAILABLE", "Demo sign-in is temporarily unavailable.");
      if (!data) throw new AppError(429, "DEMO_LIMIT", "Demo sign-in is busy. Try again in a few minutes.");
      credentials = { email: manager ? demoManagerEmail : demoEmployeeEmail, password };
    } else {
      credentials = { email: input.email.trim().toLowerCase(), password: input.password };
    }
    const { data, error } = await db.auth.signInWithPassword(credentials);
    if (error || !data.user) {
      if (error?.status === 429) throw new AppError(429, "LOGIN_LIMIT", "Too many attempts. Try again in a few minutes.");
      if (input.action === "demo" || (error?.status && error.status >= 500)) {
        throw new AppError(503, "LOGIN_UNAVAILABLE", "Could not sign in right now. Try again shortly.");
      }
      throw new AppError(401, "INVALID_LOGIN", "Check your email and password and try again.");
    }
    const result = await db.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
    if (result.error || (result.data?.role !== "employee" && result.data?.role !== "manager")) {
      await db.auth.signOut({ scope: "local" });
      throw new AppError(403, "PROFILE_UNAVAILABLE", "This account has no workspace access.");
    }
    return ok({ href: workspaceHome(result.data.role) });
  } catch (error) { return failResponse(error); }
}
