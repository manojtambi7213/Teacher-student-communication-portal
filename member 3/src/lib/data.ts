import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Announcement,
  Assignment,
  AssignmentInput,
  Message,
  PortalData,
  Student,
  Submission,
} from "../types";

export async function fetchPortalData(client: SupabaseClient, teacherId: string): Promise<PortalData> {
  const [assignments, announcements, students, submissions, messages] = await Promise.all([
    client.from("assignments").select("*").eq("teacher_id", teacherId).order("due_date"),
    client.from("announcements").select("*").eq("teacher_id", teacherId).order("created_at", { ascending: false }),
    client.from("students").select("*").eq("teacher_id", teacherId).order("name"),
    client.from("submissions").select("*").eq("teacher_id", teacherId).order("submitted_at", { ascending: false }),
    client.from("messages").select("*").eq("teacher_id", teacherId).order("created_at"),
  ]);
  for (const result of [assignments, announcements, students, submissions, messages]) {
    if (result.error) throw result.error;
  }
  return {
    assignments: assignments.data as Assignment[],
    announcements: announcements.data as Announcement[],
    students: students.data as Student[],
    submissions: submissions.data as Submission[],
    messages: messages.data as Message[],
  };
}

export async function createAssignment(client: SupabaseClient, teacherId: string, input: AssignmentInput) {
  const { error } = await client.from("assignments").insert({ ...input, teacher_id: teacherId });
  if (error) throw error;
}

export async function updateAssignment(client: SupabaseClient, teacherId: string, id: string, input: AssignmentInput) {
  const { error } = await client.from("assignments").update(input).eq("id", id).eq("teacher_id", teacherId);
  if (error) throw error;
}

export async function deleteAssignment(client: SupabaseClient, teacherId: string, id: string) {
  const { error } = await client.from("assignments").delete().eq("id", id).eq("teacher_id", teacherId);
  if (error) throw error;
}

export async function createAnnouncement(client: SupabaseClient, teacherId: string, title: string, body: string) {
  const { error } = await client.from("announcements").insert({ teacher_id: teacherId, title, body });
  if (error) throw error;
}

export async function sendMessage(client: SupabaseClient, teacherId: string, studentId: string, body: string) {
  const { error } = await client.from("messages").insert({
    teacher_id: teacherId,
    student_id: studentId,
    sender_role: "teacher",
    body,
  });
  if (error) throw error;
}

export async function markMessagesRead(client: SupabaseClient, teacherId: string, studentId: string, messageIds: string[]) {
  if (messageIds.length === 0) return;
  const { error } = await client
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("teacher_id", teacherId)
    .eq("student_id", studentId)
    .eq("sender_role", "student")
    .is("read_at", null)
    .in("id", messageIds);
  if (error) throw error;
}

export async function gradeSubmission(
  client: SupabaseClient,
  teacherId: string,
  id: string,
  grade: string,
  feedback: string,
) {
  const { error } = await client
    .from("submissions")
    .update({ grade, feedback, status: "graded" })
    .eq("id", id)
    .eq("teacher_id", teacherId);
  if (error) throw error;
}
