import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Named LAB_DB_* because Lovable reserves the SUPABASE_ prefix for its own secrets.
// Server-only: uses the service role key, which bypasses RLS. Never import from browser code.
let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (client) return client;
  const url = process.env["LAB_DB_URL"];
  const key = process.env["LAB_DB_SERVICE_ROLE_KEY"];
  if (!url || !key) return null;
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
