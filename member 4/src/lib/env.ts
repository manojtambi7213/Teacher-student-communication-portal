export interface SupabaseEnvConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  siteUrl: string;
}

type EnvRecord = Record<string, string | undefined>;

function readEnvRecord(): EnvRecord {
  const metaEnv = (import.meta as unknown as { env?: EnvRecord }).env;
  if (metaEnv && (metaEnv.VITE_SUPABASE_URL || metaEnv.VITE_SUPABASE_ANON_KEY)) {
    return metaEnv;
  }

  const nodeProcess = (globalThis as { process?: { env?: EnvRecord } }).process;
  if (nodeProcess?.env) {
    return nodeProcess.env;
  }

  return metaEnv ?? {};
}

/**
 * Loads and validates public Supabase environment configuration.
 * Never read or expose SUPABASE_SERVICE_ROLE_KEY in browser code.
 */
export function getSupabaseEnv(overrides?: Partial<SupabaseEnvConfig>): SupabaseEnvConfig {
  const env = readEnvRecord();
  const supabaseUrl = (overrides?.supabaseUrl ?? env.VITE_SUPABASE_URL ?? "").trim();
  const supabaseAnonKey = (overrides?.supabaseAnonKey ?? env.VITE_SUPABASE_ANON_KEY ?? "").trim();
  const browserOrigin = typeof window !== "undefined" ? window.location.origin : "http://localhost:5173";
  const siteUrl = (overrides?.siteUrl ?? env.VITE_SITE_URL ?? browserOrigin).trim().replace(/\/+$/, "");

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing Supabase environment variables. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.",
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(supabaseUrl);
  } catch {
    throw new Error(`Invalid VITE_SUPABASE_URL: "${supabaseUrl}"`);
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Unsupported protocol in VITE_SUPABASE_URL: "${parsed.protocol}"`);
  }

  return {
    supabaseUrl: parsed.toString().replace(/\/+$/, ""),
    supabaseAnonKey,
    siteUrl,
  };
}
