import type { PortalSupabaseClient } from "../lib/supabase.ts";
import type {
  Assignment,
  AssignmentInsert,
  AssignmentStatus,
  AssignmentUpdate,
  Profile,
} from "../types/database.types.ts";
import { requireAuthenticatedUserId, throwIfError, unwrapData } from "./errors.ts";
import {
  createSignedFileUrl,
  removeAssignmentFile,
  uploadAssignmentAttachment,
} from "./storage.service.ts";

export interface AssignmentWithTeacher extends Assignment {
  teacher: Pick<Profile, "id" | "full_name" | "avatar_url" | "subject_specialty"> | null;
}

export interface ListAssignmentsOptions {
  status?: AssignmentStatus;
  subject?: string;
  teacherId?: string;
}

export type CreateAssignmentInput = Pick<AssignmentInsert, "title" | "subject" | "due_date"> &
  Partial<Pick<AssignmentInsert, "description" | "max_score" | "status">> & {
    attachmentFile?: File | null;
  };

export async function listAssignments(
  client: PortalSupabaseClient,
  options: ListAssignmentsOptions = {},
): Promise<AssignmentWithTeacher[]> {
  let query = client
    .from("assignments")
    .select("*, teacher:profiles!assignments_teacher_id_fkey(id, full_name, avatar_url, subject_specialty)")
    .order("due_date", { ascending: true });

  if (options.status) {
    query = query.eq("status", options.status);
  }
  if (options.subject) {
    query = query.eq("subject", options.subject);
  }
  if (options.teacherId) {
    query = query.eq("teacher_id", options.teacherId);
  }

  return unwrapData(await query, "Unable to load assignments.") as unknown as AssignmentWithTeacher[];
}

export async function getAssignmentById(
  client: PortalSupabaseClient,
  assignmentId: string,
): Promise<AssignmentWithTeacher | null> {
  const { data, error } = await client
    .from("assignments")
    .select("*, teacher:profiles!assignments_teacher_id_fkey(id, full_name, avatar_url, subject_specialty)")
    .eq("id", assignmentId)
    .maybeSingle();

  throwIfError(error, "Unable to fetch assignment.");
  return data as unknown as AssignmentWithTeacher | null;
}

export async function createAssignment(
  client: PortalSupabaseClient,
  input: CreateAssignmentInput,
): Promise<Assignment> {
  const teacherId = await requireAuthenticatedUserId(client);

  const created = unwrapData(
    await client
      .from("assignments")
      .insert({
        teacher_id: teacherId,
        title: input.title.trim(),
        subject: input.subject.trim(),
        description: input.description?.trim() ?? "",
        due_date: input.due_date,
        max_score: input.max_score ?? 100,
        status: input.status ?? "published",
      })
      .select("*")
      .single(),
    "Unable to create assignment.",
  );

  if (!input.attachmentFile) {
    return created;
  }

  const uploaded = await uploadAssignmentAttachment(
    client,
    teacherId,
    created.id,
    input.attachmentFile,
  );

  return updateAssignment(client, created.id, { attachment_path: uploaded.path });
}

export async function updateAssignment(
  client: PortalSupabaseClient,
  assignmentId: string,
  updates: Omit<AssignmentUpdate, "updated_at">,
): Promise<Assignment> {
  return unwrapData(
    await client
      .from("assignments")
      .update(updates)
      .eq("id", assignmentId)
      .select("*")
      .single(),
    "Unable to update assignment.",
  );
}

export async function replaceAssignmentAttachment(
  client: PortalSupabaseClient,
  assignmentId: string,
  file: File,
  previousPath?: string | null,
): Promise<Assignment> {
  const teacherId = await requireAuthenticatedUserId(client);
  const uploaded = await uploadAssignmentAttachment(client, teacherId, assignmentId, file);
  const updated = await updateAssignment(client, assignmentId, { attachment_path: uploaded.path });

  if (previousPath && previousPath !== uploaded.path) {
    await removeAssignmentFile(client, previousPath).catch(() => undefined);
  }
  return updated;
}

export async function deleteAssignment(
  client: PortalSupabaseClient,
  assignmentId: string,
  attachmentPath?: string | null,
): Promise<void> {
  if (attachmentPath) {
    await removeAssignmentFile(client, attachmentPath).catch(() => undefined);
  }

  const { error } = await client.from("assignments").delete().eq("id", assignmentId);
  throwIfError(error, "Unable to delete assignment.");
}

export function getAssignmentAttachmentUrl(
  client: PortalSupabaseClient,
  attachmentPath: string,
  expiresInSeconds = 300,
): Promise<string> {
  return createSignedFileUrl(client, attachmentPath, expiresInSeconds);
}
