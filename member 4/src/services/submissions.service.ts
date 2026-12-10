import type { RealtimeChannel } from "@supabase/supabase-js";
import type { PortalSupabaseClient } from "../lib/supabase.ts";
import type { Profile, Submission } from "../types/database.types.ts";
import { PortalBackendError, requireAuthenticatedUserId, throwIfError, unwrapData } from "./errors.ts";
import {
  createSignedFileUrl,
  removeAssignmentFile,
  uploadSubmissionFile,
  type UploadMetadata,
} from "./storage.service.ts";

export interface SubmissionWithStudent extends Submission {
  student: Pick<Profile, "id" | "full_name" | "email" | "avatar_url" | "grade_level"> | null;
}

export interface SubmitAssignmentInput {
  assignmentId: string;
  content?: string;
  file?: File | null;
}

export interface GradeSubmissionInput {
  submissionId: string;
  score: number | null;
  grade?: string | null;
  feedback?: string | null;
  status?: "graded" | "returned";
}

export async function listSubmissionsForAssignment(
  client: PortalSupabaseClient,
  assignmentId: string,
): Promise<SubmissionWithStudent[]> {
  return unwrapData(
    await client
      .from("submissions")
      .select("*, student:profiles!submissions_student_id_fkey(id, full_name, email, avatar_url, grade_level)")
      .eq("assignment_id", assignmentId)
      .order("submitted_at", { ascending: false }),
    "Unable to load submissions for assignment.",
  ) as unknown as SubmissionWithStudent[];
}

export async function listMySubmissions(
  client: PortalSupabaseClient,
): Promise<Submission[]> {
  const studentId = await requireAuthenticatedUserId(client);
  return unwrapData(
    await client
      .from("submissions")
      .select("*")
      .eq("student_id", studentId)
      .order("submitted_at", { ascending: false }),
    "Unable to load your submissions.",
  );
}

export async function getMySubmissionForAssignment(
  client: PortalSupabaseClient,
  assignmentId: string,
): Promise<Submission | null> {
  const studentId = await requireAuthenticatedUserId(client);
  const { data, error } = await client
    .from("submissions")
    .select("*")
    .eq("assignment_id", assignmentId)
    .eq("student_id", studentId)
    .maybeSingle();

  throwIfError(error, "Unable to fetch submission.");
  return data;
}

/**
 * Creates or updates a student's submission for a published assignment.
 * Uploads any attached file to assignment-files/submissions/<assignmentId>/<studentId>/...
 */
export async function submitAssignment(
  client: PortalSupabaseClient,
  input: SubmitAssignmentInput,
): Promise<Submission> {
  const studentId = await requireAuthenticatedUserId(client);
  const cleanContent = input.content?.trim() ?? "";

  if (!cleanContent && !input.file) {
    throw new PortalBackendError(
      "Provide either written submission content or upload a file.",
      "VALIDATION_ERROR",
      400,
    );
  }

  let uploadMeta: UploadMetadata | null = null;
  if (input.file) {
    uploadMeta = await uploadSubmissionFile(client, input.assignmentId, studentId, input.file);
  }

  const existing = await getMySubmissionForAssignment(client, input.assignmentId);

  if (existing) {
    const updated = unwrapData(
      await client
        .from("submissions")
        .update({
          content: cleanContent || existing.content,
          file_path: uploadMeta ? uploadMeta.path : existing.file_path,
          file_name: uploadMeta ? uploadMeta.fileName : existing.file_name,
          file_size_bytes: uploadMeta ? uploadMeta.fileSizeBytes : existing.file_size_bytes,
          file_mime_type: uploadMeta ? uploadMeta.mimeType : existing.file_mime_type,
        })
        .eq("id", existing.id)
        .select("*")
        .single(),
      "Unable to update submission.",
    );

    if (uploadMeta && existing.file_path && existing.file_path !== uploadMeta.path) {
      await removeAssignmentFile(client, existing.file_path).catch(() => undefined);
    }

    return updated;
  }

  return unwrapData(
    await client
      .from("submissions")
      .insert({
        assignment_id: input.assignmentId,
        student_id: studentId,
        content: cleanContent,
        file_path: uploadMeta?.path ?? null,
        file_name: uploadMeta?.fileName ?? null,
        file_size_bytes: uploadMeta?.fileSizeBytes ?? null,
        file_mime_type: uploadMeta?.mimeType ?? null,
      })
      .select("*")
      .single(),
    "Unable to create submission.",
  );
}

export async function gradeSubmission(
  client: PortalSupabaseClient,
  input: GradeSubmissionInput,
): Promise<Submission> {
  const teacherId = await requireAuthenticatedUserId(client);
  return unwrapData(
    await client
      .from("submissions")
      .update({
        score: input.score,
        grade: input.grade?.trim() || null,
        feedback: input.feedback?.trim() || null,
        status: input.status ?? "graded",
        graded_by: teacherId,
        graded_at: new Date().toISOString(),
      })
      .eq("id", input.submissionId)
      .select("*")
      .single(),
    "Unable to grade submission.",
  );
}

export async function deleteMySubmission(
  client: PortalSupabaseClient,
  submissionId: string,
  filePath?: string | null,
): Promise<void> {
  if (filePath) {
    await removeAssignmentFile(client, filePath).catch(() => undefined);
  }
  const { error } = await client.from("submissions").delete().eq("id", submissionId);
  throwIfError(error, "Unable to withdraw submission.");
}

export function getSubmissionFileUrl(
  client: PortalSupabaseClient,
  filePath: string,
  expiresInSeconds = 300,
): Promise<string> {
  return createSignedFileUrl(client, filePath, expiresInSeconds);
}

export function subscribeToAssignmentSubmissions(
  client: PortalSupabaseClient,
  assignmentId: string,
  onChange: () => void,
): () => void {
  const channel: RealtimeChannel = client
    .channel(`public:submissions:${assignmentId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "submissions",
        filter: `assignment_id=eq.${assignmentId}`,
      },
      () => onChange(),
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
