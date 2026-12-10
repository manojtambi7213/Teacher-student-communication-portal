import type { RealtimeChannel } from "@supabase/supabase-js";
import type { PortalSupabaseClient } from "../lib/supabase.ts";
import type {
  Announcement,
  AnnouncementInsert,
  AnnouncementPriority,
  AnnouncementUpdate,
  Profile,
} from "../types/database.types.ts";
import { requireAuthenticatedUserId, throwIfError, unwrapData } from "./errors.ts";

export interface AnnouncementWithTeacher extends Announcement {
  teacher: Pick<Profile, "id" | "full_name" | "avatar_url" | "subject_specialty"> | null;
}

export interface ListAnnouncementsOptions {
  subject?: string;
  priority?: AnnouncementPriority;
  teacherId?: string;
  limit?: number;
  offset?: number;
}

export type CreateAnnouncementInput = Pick<AnnouncementInsert, "title" | "body"> &
  Partial<Pick<AnnouncementInsert, "subject" | "priority" | "is_pinned" | "published_at">>;

export async function listAnnouncements(
  client: PortalSupabaseClient,
  options: ListAnnouncementsOptions = {},
): Promise<AnnouncementWithTeacher[]> {
  const limit = options.limit ?? 50;
  const offset = options.offset ?? 0;

  let query = client
    .from("announcements")
    .select("*, teacher:profiles!announcements_teacher_id_fkey(id, full_name, avatar_url, subject_specialty)")
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (options.subject) {
    query = query.eq("subject", options.subject);
  }
  if (options.priority) {
    query = query.eq("priority", options.priority);
  }
  if (options.teacherId) {
    query = query.eq("teacher_id", options.teacherId);
  }

  return unwrapData(await query, "Unable to load announcements.") as unknown as AnnouncementWithTeacher[];
}

export async function getAnnouncementById(
  client: PortalSupabaseClient,
  announcementId: string,
): Promise<AnnouncementWithTeacher | null> {
  const { data, error } = await client
    .from("announcements")
    .select("*, teacher:profiles!announcements_teacher_id_fkey(id, full_name, avatar_url, subject_specialty)")
    .eq("id", announcementId)
    .maybeSingle();

  throwIfError(error, "Unable to fetch announcement.");
  return data as unknown as AnnouncementWithTeacher | null;
}

export async function createAnnouncement(
  client: PortalSupabaseClient,
  input: CreateAnnouncementInput,
): Promise<Announcement> {
  const teacherId = await requireAuthenticatedUserId(client);
  return unwrapData(
    await client
      .from("announcements")
      .insert({
        teacher_id: teacherId,
        title: input.title.trim(),
        body: input.body.trim(),
        subject: input.subject?.trim() || "General",
        priority: input.priority ?? "normal",
        is_pinned: input.is_pinned ?? false,
        published_at: input.published_at ?? new Date().toISOString(),
      })
      .select("*")
      .single(),
    "Unable to create announcement.",
  );
}

export async function updateAnnouncement(
  client: PortalSupabaseClient,
  announcementId: string,
  updates: Omit<AnnouncementUpdate, "updated_at">,
): Promise<Announcement> {
  return unwrapData(
    await client
      .from("announcements")
      .update(updates)
      .eq("id", announcementId)
      .select("*")
      .single(),
    "Unable to update announcement.",
  );
}

export async function deleteAnnouncement(
  client: PortalSupabaseClient,
  announcementId: string,
): Promise<void> {
  const { error } = await client
    .from("announcements")
    .delete()
    .eq("id", announcementId);
  throwIfError(error, "Unable to delete announcement.");
}

export function subscribeToAnnouncements(
  client: PortalSupabaseClient,
  onChange: () => void,
): () => void {
  const channel: RealtimeChannel = client
    .channel("public:announcements")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "announcements" },
      () => onChange(),
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
