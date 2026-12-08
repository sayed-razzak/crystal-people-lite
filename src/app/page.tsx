import { redirect } from "next/navigation";
import { databaseConfig } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default function Home() {
  redirect(databaseConfig() ? "/login" : "/sample/dashboard");
}
