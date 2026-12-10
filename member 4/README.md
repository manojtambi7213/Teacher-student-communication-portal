# Teacher-Student Communication Portal — Supabase Backend

Production-ready Supabase + PostgreSQL backend and React integration layer for the Teacher-Student Communication Portal.

## Contents

- **SQL Migrations**
  - [`supabase/migrations/001_schema_and_triggers.sql`](./supabase/migrations/001_schema_and_triggers.sql) — Tables (`profiles`, `announcements`, `assignments`, `submissions`, `messages`), indexes, `SECURITY DEFINER` role helpers, `on_auth_user_created` profile trigger, submission grading guard triggers, and Realtime publication.
  - [`supabase/migrations/002_rls_policies.sql`](./supabase/migrations/002_rls_policies.sql) — Strict Row Level Security policies and column-level `GRANT UPDATE` restrictions across all 5 tables.
  - [`supabase/migrations/003_storage_policies.sql`](./supabase/migrations/003_storage_policies.sql) — Private `assignment-files` bucket (10 MB limit, MIME allowlist) and folder-scoped `storage.objects` policies.
  - [`supabase/schema.sql`](./supabase/schema.sql) — Combined single-file SQL script for one-click execution in the Supabase SQL Editor.
- **Configuration**
  - [`supabase/config.toml`](./supabase/config.toml) — Local Supabase CLI settings (email confirmations, PKCE redirects, storage limits).
  - [`.env.example`](./.env.example) — Required environment variables.
- **TypeScript & React Integration**
  - [`src/types/database.types.ts`](./src/types/database.types.ts) — Typed `Database` schema and entity types.
  - [`src/lib/env.ts`](./src/lib/env.ts) & [`src/lib/supabase.ts`](./src/lib/supabase.ts) — Validated environment loader and typed PKCE Supabase client.
  - [`src/services/`](./src/services/index.ts) — Auth (student/teacher login, signup, email verification, password reset), Profiles, Announcements, Assignments, Submissions, Messages, and Storage services.
  - [`src/react/AuthProvider.tsx`](./src/react/AuthProvider.tsx) & [`src/react/hooks.ts`](./src/react/hooks.ts) — React context provider and Realtime-enabled data hooks.

---

## Quick Setup

1. **Create a Supabase Project** and copy your Project URL and `anon` (publishable) key.
2. **Configure Environment Variables**:
   ```bash
   cp .env.example .env
   ```
   Populate `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_SITE_URL`.
   > Never place `SUPABASE_SERVICE_ROLE_KEY` in frontend `.env` variables prefixed with `VITE_`.
3. **Apply Database Schema, RLS & Storage Policies**:
   - **Dashboard SQL Editor**: Paste and run [`supabase/schema.sql`](./supabase/schema.sql).
   - **Supabase CLI**:
     ```bash
     supabase db push
     ```
4. **Configure Authentication Redirect URLs** in Supabase Dashboard (`Authentication -> URL Configuration`):
   - Site URL: `http://localhost:5173` (or your production domain)
   - Redirect URLs:
     - `http://localhost:5173/login?verified=true`
     - `http://localhost:5173/reset-password`
     - `http://localhost:5173/auth/callback`
   - Enable **Confirm email** under `Authentication -> Providers -> Email`.

---

## Security Architecture

| Table / Bucket | Student Access | Teacher Access |
| --- | --- | --- |
| `profiles` | Read own profile & teacher profiles; update own editable fields (`role` & `email` locked via column grants) | Read all profiles; update own editable fields (`role` & `email` locked) |
| `announcements` | Read published announcements | Full CRUD on own announcements |
| `assignments` | Read `published` assignments only | Full CRUD on own assignments (`draft`, `published`, `archived`) |
| `submissions` | Read/insert/update/delete own ungraded submissions on `published` assignments; grading columns locked by RLS + trigger | Read & grade submissions for own assignments; student content/file columns locked by trigger |
| `messages` | Read own messages; send only to teachers; mark received messages as read (`is_read`, `read_at` only) | Read own messages; send only to students; mark received messages as read |
| `assignment-files` | Read published teacher attachments; upload/update/delete/read own ungraded files in `submissions/<assignment_id>/<student_id>/` | Upload/update/delete/read own files in `assignments/<teacher_id>/<assignment_id>/`; read student submissions for own assignments |

---

## React Integration Example

```tsx
import { AuthProvider, useAuth, useAnnouncements, useConversation } from "./src";

export function AppRoot({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

export function PortalStatus() {
  const { profile, isTeacher, loginTeacher, loginStudent, signOut } = useAuth();
  const { data: announcements } = useAnnouncements();

  return (
    <div>
      <p>{profile ? `${profile.full_name} (${isTeacher ? "Teacher" : "Student"})` : "Signed out"}</p>
      <p>Announcements: {announcements.length}</p>
      <button onClick={() => void signOut()}>Sign Out</button>
    </div>
  );
}
```
