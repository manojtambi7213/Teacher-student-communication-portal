import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { getSupabaseEnv } from "../src/lib/env.ts";
import { createPortalSupabaseClient, type PortalSupabaseClient } from "../src/lib/supabase.ts";
import {
  buildAssignmentAttachmentPath,
  buildSubmissionFilePath,
  MAX_FILE_SIZE_BYTES,
  sanitizeFilename,
  validateUploadFile,
} from "../src/services/storage.service.ts";
import { loginStudent, loginTeacher } from "../src/services/auth.service.ts";
import { PortalBackendError } from "../src/services/errors.ts";

test("getSupabaseEnv validates URL and anon key", () => {
  assert.throws(
    () => getSupabaseEnv({ supabaseUrl: "", supabaseAnonKey: "abc" }),
    /Missing Supabase environment variables/,
  );

  assert.throws(
    () => getSupabaseEnv({ supabaseUrl: "not-a-url", supabaseAnonKey: "abc" }),
    /Invalid VITE_SUPABASE_URL/,
  );

  const cfg = getSupabaseEnv({
    supabaseUrl: "https://example.supabase.co/",
    supabaseAnonKey: "anon-key-123",
    siteUrl: "https://portal.example.com/",
  });
  assert.equal(cfg.supabaseUrl, "https://example.supabase.co");
  assert.equal(cfg.supabaseAnonKey, "anon-key-123");
  assert.equal(cfg.siteUrl, "https://portal.example.com");
});

test("createPortalSupabaseClient instantiates typed client", () => {
  const client = createPortalSupabaseClient({
    supabaseUrl: "https://example.supabase.co",
    supabaseAnonKey: "anon-key-123",
  });
  assert.equal(typeof client.from, "function");
  assert.equal(typeof client.auth.signInWithPassword, "function");
  assert.equal(typeof client.storage.from, "function");
});

test("storage filename sanitization & path builders prevent traversal", () => {
  assert.equal(sanitizeFilename("../../etc/passwd"), "passwd");
  assert.equal(sanitizeFilename("C:\\Users\\test\\my report (final).pdf"), "my_report__final_.pdf");
  assert.match(sanitizeFilename(".."), /^file_\d+$/);

  const assignPath = buildAssignmentAttachmentPath("teacher-1", "assign-1", "../syllabus.pdf");
  assert.match(assignPath, /^assignments\/teacher-1\/assign-1\/\d+_syllabus\.pdf$/);

  const subPath = buildSubmissionFilePath("assign-1", "student-1", "homework 1.docx");
  assert.match(subPath, /^submissions\/assign-1\/student-1\/\d+_homework_1\.docx$/);
});

test("validateUploadFile enforces empty, max size, and MIME allowlist", () => {
  const emptyFile = new File([], "empty.pdf", { type: "application/pdf" });
  assert.throws(() => validateUploadFile(emptyFile), /empty file/i);

  const exeFile = new File(["MZ"], "payload.exe", { type: "application/x-msdownload" });
  assert.throws(() => validateUploadFile(exeFile), /Unsupported file type/);

  const bigBuffer = new Uint8Array(MAX_FILE_SIZE_BYTES + 1);
  const bigFile = new File([bigBuffer], "huge.pdf", { type: "application/pdf" });
  assert.throws(() => validateUploadFile(bigFile), /exceeds the 10 MB limit/);

  const validPdf = new File(["%PDF-1.4"], "essay.pdf", { type: "application/pdf" });
  const result = validateUploadFile(validPdf);
  assert.equal(result.sanitizedName, "essay.pdf");
  assert.equal(result.mimeType, "application/pdf");
});

test("loginStudent / loginTeacher reject role mismatch and sign out", async () => {
  let signOutCalled = false;

  const mockClient = {
    auth: {
      signInWithPassword: async () => ({
        data: {
          user: { id: "user-1", email: "alex@school.edu" },
          session: { access_token: "tok", user: { id: "user-1" } },
        },
        error: null,
      }),
      signOut: async () => {
        signOutCalled = true;
        return { error: null };
      },
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: { id: "user-1", role: "student", email: "alex@school.edu", full_name: "Alex" },
            error: null,
          }),
        }),
      }),
    }),
  } as unknown as PortalSupabaseClient;

  // Teacher login attempted with student account must fail & sign out
  await assert.rejects(
    () => loginTeacher(mockClient, "alex@school.edu", "SecretPass123"),
    (err: unknown) => err instanceof PortalBackendError && err.code === "ROLE_MISMATCH",
  );
  assert.equal(signOutCalled, true);

  // Student login succeeds with student account
  signOutCalled = false;
  const bundle = await loginStudent(mockClient, "alex@school.edu", "SecretPass123");
  assert.equal(bundle.profile?.role, "student");
  assert.equal(signOutCalled, false);
});

test("SQL schema includes all required tables, triggers, RLS, and assignment-files bucket", () => {
  const schemaPath = path.resolve(import.meta.dirname, "../supabase/schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");

  for (const table of ["profiles", "announcements", "assignments", "submissions", "messages"]) {
    assert.match(sql, new RegExp(`create table if not exists public\\.${table}`, "i"));
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`, "i"));
  }

  assert.match(sql, /create trigger on_auth_user_created/i);
  assert.match(sql, /public\.handle_new_user\(\)/i);
  assert.match(sql, /'assignment-files'/i);
  assert.match(sql, /on storage\.objects/i);
});
