import type { PortalSupabaseClient } from "../lib/supabase.ts";
import { PortalBackendError, throwIfError, unwrapData } from "./errors.ts";

export const ASSIGNMENT_FILES_BUCKET = "assignment-files";
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MiB (matches SQL bucket limit)

export const ALLOWED_MIME_TYPES = new Set<string>([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "text/csv",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/zip",
]);

export interface UploadMetadata {
  path: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
}

/**
 * Strips directory components, traversal tokens, and unsafe characters from filenames.
 */
export function sanitizeFilename(rawName: string): string {
  const base = rawName.split(/[\\/]/).pop() ?? "file";
  const cleaned = base
    .replace(/\.\.+/g, ".")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/^_+/, "")
    .slice(0, 120);

  if (!cleaned || cleaned === "." || cleaned === "..") {
    return `file_${Date.now()}`;
  }
  return cleaned;
}

export function validateUploadFile(file: File): { sanitizedName: string; mimeType: string } {
  if (!file || file.size <= 0) {
    throw new PortalBackendError("Cannot upload an empty file.", "INVALID_FILE", 400);
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new PortalBackendError(
      `File exceeds the 10 MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`,
      "FILE_TOO_LARGE",
      413,
    );
  }

  const mimeType = file.type || "application/octet-stream";
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new PortalBackendError(
      `Unsupported file type "${mimeType}". Allowed: PDF, Office docs, TXT, CSV, PNG, JPEG, WEBP, ZIP.`,
      "UNSUPPORTED_MEDIA_TYPE",
      415,
    );
  }

  return {
    sanitizedName: sanitizeFilename(file.name),
    mimeType,
  };
}

/**
 * Path convention enforced by 003_storage_policies.sql:
 * assignments/<teacher_id>/<assignment_id>/<timestamp>_<filename>
 */
export function buildAssignmentAttachmentPath(
  teacherId: string,
  assignmentId: string,
  filename: string,
): string {
  return `assignments/${teacherId}/${assignmentId}/${Date.now()}_${sanitizeFilename(filename)}`;
}

/**
 * Path convention enforced by 003_storage_policies.sql:
 * submissions/<assignment_id>/<student_id>/<timestamp>_<filename>
 */
export function buildSubmissionFilePath(
  assignmentId: string,
  studentId: string,
  filename: string,
): string {
  return `submissions/${assignmentId}/${studentId}/${Date.now()}_${sanitizeFilename(filename)}`;
}

async function uploadToBucket(
  client: PortalSupabaseClient,
  path: string,
  file: File,
  mimeType: string,
): Promise<UploadMetadata> {
  const { data, error } = await client.storage
    .from(ASSIGNMENT_FILES_BUCKET)
    .upload(path, file, {
      contentType: mimeType,
      upsert: true,
      cacheControl: "3600",
    });

  throwIfError(error, "Failed to upload file to assignment-files bucket.");
  return {
    path: data?.path ?? path,
    fileName: sanitizeFilename(file.name),
    fileSizeBytes: file.size,
    mimeType,
  };
}

export async function uploadAssignmentAttachment(
  client: PortalSupabaseClient,
  teacherId: string,
  assignmentId: string,
  file: File,
): Promise<UploadMetadata> {
  const { sanitizedName, mimeType } = validateUploadFile(file);
  const path = buildAssignmentAttachmentPath(teacherId, assignmentId, sanitizedName);
  return uploadToBucket(client, path, file, mimeType);
}

export async function uploadSubmissionFile(
  client: PortalSupabaseClient,
  assignmentId: string,
  studentId: string,
  file: File,
): Promise<UploadMetadata> {
  const { sanitizedName, mimeType } = validateUploadFile(file);
  const path = buildSubmissionFilePath(assignmentId, studentId, sanitizedName);
  return uploadToBucket(client, path, file, mimeType);
}

export async function createSignedFileUrl(
  client: PortalSupabaseClient,
  filePath: string,
  expiresInSeconds = 300,
): Promise<string> {
  if (!filePath || filePath.includes("..")) {
    throw new PortalBackendError("Invalid storage file path.", "INVALID_PATH", 400);
  }

  const data = unwrapData(
    await client.storage
      .from(ASSIGNMENT_FILES_BUCKET)
      .createSignedUrl(filePath, expiresInSeconds),
    "Unable to generate signed download URL.",
  );

  return data.signedUrl;
}

export async function removeAssignmentFile(
  client: PortalSupabaseClient,
  filePath: string,
): Promise<void> {
  if (!filePath || filePath.includes("..")) {
    throw new PortalBackendError("Invalid storage file path.", "INVALID_PATH", 400);
  }

  const { error } = await client.storage.from(ASSIGNMENT_FILES_BUCKET).remove([filePath]);
  throwIfError(error, "Unable to delete file from storage.");
}
