import { supabase } from "../lib/supabase";

function toFacultyQuery(row) {
  return {
    id: row.id,
    studentName: row.student_name,
    course: row.course,
    facultyName: row.faculty_name,
    queryType: row.query_type,
    description: row.description,
    priority: row.priority,
    attachmentName: row.attachment_name ?? "",
    attachmentSize: row.attachment_size ?? 0,
    attachmentData: row.attachment_data ?? "",
    submittedAt: row.submitted_at,
    status: row.status,
  };
}

function toMentorRequest(row) {
  return {
    id: row.id,
    studentName: row.student_name,
    mentorName: row.mentor_name,
    supportCategory: row.support_category,
    description: row.description,
    preferredContact: row.preferred_contact,
    priority: row.priority,
    submittedAt: row.submitted_at,
    status: row.status,
  };
}

export async function loadFacultyQueries(userId) {
  const { data, error } = await supabase
    .from("faculty_queries")
    .select("*")
    .eq("user_id", userId)
    .order("submitted_at", { ascending: false });

  if (error) throw error;
  return (data ?? []).map(toFacultyQuery);
}

export async function saveFacultyQueries(userId, query) {
  const { error } = await supabase.from("faculty_queries").insert({
    id: query.id,
    user_id: userId,
    student_name: query.studentName,
    course: query.course,
    faculty_name: query.facultyName,
    query_type: query.queryType,
    description: query.description,
    priority: query.priority,
    attachment_name: query.attachmentName,
    attachment_size: query.attachmentSize,
    attachment_data: query.attachmentData,
    submitted_at: query.submittedAt,
    status: query.status,
  });

  if (error) throw error;
}

export async function loadMentorSupportRequests(userId) {
  const { data, error } = await supabase
    .from("mentor_support_requests")
    .select("*")
    .eq("user_id", userId)
    .order("submitted_at", { ascending: false });

  if (error) throw error;
  return (data ?? []).map(toMentorRequest);
}

export async function saveMentorSupportRequests(userId, request) {
  const { error } = await supabase.from("mentor_support_requests").insert({
    id: request.id,
    user_id: userId,
    student_name: request.studentName,
    mentor_name: request.mentorName,
    support_category: request.supportCategory,
    description: request.description,
    preferred_contact: request.preferredContact,
    priority: request.priority,
    submitted_at: request.submittedAt,
    status: request.status,
  });

  if (error) throw error;
}
