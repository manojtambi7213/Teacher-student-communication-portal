import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../types/database.types.ts";
import { getSupabaseEnv, type SupabaseEnvConfig } from "./env.ts";

export type PortalSupabaseClient = SupabaseClient<Database>;

/**
 * Factory to create a strongly typed Supabase client for browser/React or test environments.
 */
export function createPortalSupabaseClient(
  overrides?: Partial<SupabaseEnvConfig>,
): PortalSupabaseClient {
  const { supabaseUrl, supabaseAnonKey } = getSupabaseEnv(overrides);

  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce",
      storageKey: "edulink-portal-auth",
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
    global: {
      headers: {
        "X-Client-Info": "edulink-teacher-student-portal/1.0.0",
      },
    },
  });
}

let cachedClient: PortalSupabaseClient | null = null;

/**
 * Lazily initializes and returns the singleton Supabase client so importing
 * modules in unit tests or SSR does not throw before env configuration is ready.
 */
export function getSupabaseClient(): PortalSupabaseClient {
  if (!cachedClient) {
    cachedClient = createPortalSupabaseClient();
  }
  return cachedClient;
}
