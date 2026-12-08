import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export function databaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

export async function database() {
  const config = databaseConfig();
  if (!config) throw new Error("Supabase is not configured");
  const store = await cookies();
  return createServerClient(config.url, config.key, {
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(12000) }) },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (values) => {
        try {
          for (const { name, value, options } of values) store.set(name, value, { ...options, httpOnly: true });
        } catch {
          // The session proxy refreshes cookies before Server Components render.
        }
      },
    },
  });
}

export type Database = Awaited<ReturnType<typeof database>>;
