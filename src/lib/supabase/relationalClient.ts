import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabase/client";

/** Supabase client with joins / new tables until `supabase gen types` replaces hand-written types. */
export function getRelationalSupabase(): SupabaseClient {
  return getSupabaseClient() as SupabaseClient;
}