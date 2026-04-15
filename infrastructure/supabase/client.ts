// infrastructure/supabase/client.ts
import { createBrowserClient } from "@supabase/ssr";
import { Database } from "./autoDbTypes";

export function createSupabaseClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
