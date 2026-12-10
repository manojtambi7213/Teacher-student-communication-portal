import type { PortalSupabaseClient } from "../lib/supabase.ts";

export class PortalBackendError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, code?: string, status?: number) {
    super(message);
    this.name = "PortalBackendError";
    this.code = code;
    this.status = status;
  }
}

interface SupabaseLikeError {
  message: string;
  code?: string;
  status?: number;
}

export function throwIfError(error: SupabaseLikeError | null, fallbackMessage: string): void {
  if (!error) return;
  throw new PortalBackendError(error.message || fallbackMessage, error.code, error.status);
}

export function unwrapData<T>(
  result: { data: T; error: SupabaseLikeError | null },
  fallbackMessage: string,
): NonNullable<T> {
  throwIfError(result.error, fallbackMessage);
  if (result.data === null || result.data === undefined) {
    throw new PortalBackendError(fallbackMessage);
  }
  return result.data as NonNullable<T>;
}

export async function requireAuthenticatedUserId(client: PortalSupabaseClient): Promise<string> {
  const { data, error } = await client.auth.getUser();
  throwIfError(error, "Authentication check failed.");
  if (!data.user) {
    throw new PortalBackendError("You must be signed in to perform this action.", "UNAUTHORIZED", 401);
  }
  return data.user.id;
}
