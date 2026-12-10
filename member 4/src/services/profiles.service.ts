import type { PortalSupabaseClient } from "../lib/supabase.ts";
import type { Profile, ProfileUpdate } from "../types/database.types.ts";
import { requireAuthenticatedUserId, throwIfError, unwrapData } from "./errors.ts";

export async function getMyProfile(client: PortalSupabaseClient): Promise<Profile> {
  const userId = await requireAuthenticatedUserId(client);
  return unwrapData(
    await client.from("profiles").select("*").eq("id", userId).single(),
    "Profile not found for the authenticated user.",
  );
}

export async function getProfileById(
  client: PortalSupabaseClient,
  profileId: string,
): Promise<Profile | null> {
  const { data, error } = await client
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .maybeSingle();

  throwIfError(error, "Unable to fetch profile.");
  return data;
}

export async function listTeachers(client: PortalSupabaseClient): Promise<Profile[]> {
  return unwrapData(
    await client
      .from("profiles")
      .select("*")
      .eq("role", "teacher")
      .order("full_name", { ascending: true }),
    "Unable to list teachers.",
  );
}

/**
 * Only returns rows when caller is a teacher (enforced by RLS on profiles).
 */
export async function listStudents(client: PortalSupabaseClient): Promise<Profile[]> {
  return unwrapData(
    await client
      .from("profiles")
      .select("*")
      .eq("role", "student")
      .order("full_name", { ascending: true }),
    "Unable to list students.",
  );
}

export async function updateMyProfile(
  client: PortalSupabaseClient,
  updates: Omit<ProfileUpdate, "updated_at">,
): Promise<Profile> {
  const userId = await requireAuthenticatedUserId(client);
  return unwrapData(
    await client
      .from("profiles")
      .update(updates)
      .eq("id", userId)
      .select("*")
      .single(),
    "Unable to update profile.",
  );
}
