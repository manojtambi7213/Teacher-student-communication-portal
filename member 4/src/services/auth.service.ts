import type { EmailOtpType, Session, User } from "@supabase/supabase-js";
import { getSupabaseEnv } from "../lib/env.ts";
import type { PortalSupabaseClient } from "../lib/supabase.ts";
import type { Profile, UserRole } from "../types/database.types.ts";
import { PortalBackendError, throwIfError } from "./errors.ts";

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  gradeLevel?: string;
  subjectSpecialty?: string;
  emailRedirectTo?: string;
}

export interface AuthSessionBundle {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
}

export function isEmailVerified(user: User | null | undefined): boolean {
  return Boolean(user?.email_confirmed_at);
}

async function fetchProfileForUser(
  client: PortalSupabaseClient,
  userId: string,
): Promise<Profile | null> {
  const { data, error } = await client
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  throwIfError(error, "Unable to load user profile.");
  return data;
}

export async function signUp(
  client: PortalSupabaseClient,
  input: SignUpInput,
): Promise<{ user: User | null; session: Session | null; requiresEmailVerification: boolean }> {
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanName = input.fullName.trim();
  if (!cleanEmail) {
    throw new PortalBackendError("Email is required.", "VALIDATION_ERROR", 400);
  }
  if (input.password.length < 8) {
    throw new PortalBackendError("Password must be at least 8 characters.", "VALIDATION_ERROR", 400);
  }
  if (cleanName.length < 2) {
    throw new PortalBackendError("Full name must be at least 2 characters.", "VALIDATION_ERROR", 400);
  }

  const defaultRedirect =
    typeof window !== "undefined"
      ? `${window.location.origin}/login?verified=true`
      : `${getSupabaseEnv().siteUrl}/login?verified=true`;

  const { data, error } = await client.auth.signUp({
    email: cleanEmail,
    password: input.password,
    options: {
      emailRedirectTo: input.emailRedirectTo ?? defaultRedirect,
      data: {
        full_name: cleanName,
        role: input.role,
        grade_level: input.gradeLevel?.trim() || null,
        subject_specialty: input.subjectSpecialty?.trim() || null,
      },
    },
  });

  throwIfError(error, "Unable to complete sign up.");
  return {
    user: data.user,
    session: data.session,
    requiresEmailVerification: !data.session,
  };
}

export function signUpStudent(
  client: PortalSupabaseClient,
  input: Omit<SignUpInput, "role">,
) {
  return signUp(client, { ...input, role: "student" });
}

export function signUpTeacher(
  client: PortalSupabaseClient,
  input: Omit<SignUpInput, "role">,
) {
  return signUp(client, { ...input, role: "teacher" });
}

export async function signIn(
  client: PortalSupabaseClient,
  email: string,
  password: string,
  expectedRole?: UserRole,
): Promise<AuthSessionBundle> {
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  throwIfError(error, "Invalid email or password.");

  const user = data.user;
  const profile = user ? await fetchProfileForUser(client, user.id) : null;

  if (expectedRole && profile && profile.role !== expectedRole) {
    await client.auth.signOut();
    throw new PortalBackendError(
      `This account is registered as a ${profile.role}. Please use the ${profile.role} login portal.`,
      "ROLE_MISMATCH",
      403,
    );
  }

  return {
    session: data.session,
    user,
    profile,
  };
}

export function loginStudent(
  client: PortalSupabaseClient,
  email: string,
  password: string,
): Promise<AuthSessionBundle> {
  return signIn(client, email, password, "student");
}

export function loginTeacher(
  client: PortalSupabaseClient,
  email: string,
  password: string,
): Promise<AuthSessionBundle> {
  return signIn(client, email, password, "teacher");
}

export async function signOut(client: PortalSupabaseClient): Promise<void> {
  const { error } = await client.auth.signOut();
  throwIfError(error, "Unable to sign out.");
}

export async function resendVerificationEmail(
  client: PortalSupabaseClient,
  email: string,
  emailRedirectTo?: string,
): Promise<void> {
  const defaultRedirect =
    typeof window !== "undefined"
      ? `${window.location.origin}/login?verified=true`
      : `${getSupabaseEnv().siteUrl}/login?verified=true`;

  const { error } = await client.auth.resend({
    type: "signup",
    email: email.trim().toLowerCase(),
    options: {
      emailRedirectTo: emailRedirectTo ?? defaultRedirect,
    },
  });

  throwIfError(error, "Unable to resend verification email.");
}

export async function verifyEmailOtp(
  client: PortalSupabaseClient,
  tokenHash: string,
  type: EmailOtpType = "signup",
): Promise<{ user: User | null; session: Session | null }> {
  const { data, error } = await client.auth.verifyOtp({
    token_hash: tokenHash,
    type,
  });

  throwIfError(error, "Email verification token is invalid or expired.");
  return { user: data.user, session: data.session };
}

export async function exchangeCodeForSession(
  client: PortalSupabaseClient,
  authCode: string,
): Promise<AuthSessionBundle> {
  const { data, error } = await client.auth.exchangeCodeForSession(authCode);
  throwIfError(error, "Unable to exchange verification code for session.");

  const profile = data.user ? await fetchProfileForUser(client, data.user.id) : null;
  return {
    session: data.session,
    user: data.user,
    profile,
  };
}

export async function requestPasswordReset(
  client: PortalSupabaseClient,
  email: string,
  redirectTo?: string,
): Promise<void> {
  const defaultRedirect =
    typeof window !== "undefined"
      ? `${window.location.origin}/reset-password`
      : `${getSupabaseEnv().siteUrl}/reset-password`;

  const { error } = await client.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: redirectTo ?? defaultRedirect,
  });

  throwIfError(error, "Unable to send password reset email.");
}

export async function updatePassword(
  client: PortalSupabaseClient,
  newPassword: string,
): Promise<User> {
  if (newPassword.length < 8) {
    throw new PortalBackendError("Password must be at least 8 characters.", "VALIDATION_ERROR", 400);
  }

  const { data, error } = await client.auth.updateUser({ password: newPassword });
  throwIfError(error, "Unable to update password.");
  if (!data.user) {
    throw new PortalBackendError("Password update succeeded without a user payload.");
  }
  return data.user;
}

export async function getCurrentAuthBundle(
  client: PortalSupabaseClient,
): Promise<AuthSessionBundle> {
  const { data, error } = await client.auth.getSession();
  throwIfError(error, "Unable to retrieve current session.");

  const session = data.session;
  const user = session?.user ?? null;
  const profile = user ? await fetchProfileForUser(client, user.id) : null;

  return { session, user, profile };
}
