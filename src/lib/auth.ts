import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { database, databaseConfig } from "./supabase";
import { AppError } from "./http";
import type { Profile, Role } from "./domain";

export const session = cache(async () => {
  if (!databaseConfig()) return null;
  const db = await database();
  const { data: user, error } = await db.auth.getUser();
  if (error && (error.status === 0 || (error.status ?? 0) >= 500)) {
    throw new AppError(503, "AUTH_UNAVAILABLE", "Sign-in is temporarily unavailable.");
  }
  if (!user.user) return null;
  const { data, error: profileError } = await db.from("profiles").select("*").eq("id", user.user.id).maybeSingle();
  if (profileError) throw new AppError(503, "DATABASE_UNAVAILABLE", "Could not load your profile.");
  if (!data) return null;
  const { id, full_name, role, designation, department, avatar_key } = data as Profile;
  const profile: Profile = { id, full_name, role, designation, department, avatar_key };
  return { db, profile };
});

export async function pageSession(role: Role) {
  const auth = await session();
  if (!auth) redirect("/login?reason=session");
  if (auth.profile.role !== role) redirect(workspaceHome(auth.profile.role));
  return auth;
}

export async function apiSession(role?: Role) {
  const auth = await session();
  if (!auth) throw new AppError(401, "SIGN_IN_REQUIRED", "Sign in again to continue.");
  if (role && auth.profile.role !== role) throw new AppError(403, "FORBIDDEN", "You do not have access to this action.");
  return auth;
}

export function workspaceHome(role: Role) {
  return role === "manager" ? "/manager/dashboard" : "/employee/dashboard";
}
