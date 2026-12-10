-- ============================================================================
-- Teacher-Student Communication Portal - Complete Supabase Backend Schema
-- Run this file once in the Supabase Dashboard SQL Editor.
-- Equivalent to running migrations 001 + 002 + 003 in order.
-- ============================================================================

-- ============================================================================
-- 001_schema_and_triggers.sql
-- Teacher-Student Communication Portal - Core Schema, Functions & Triggers
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

-- Profiles: 1-to-1 extension of auth.users with immutable role assignment
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role text not null default 'student' check (role in ('teacher', 'student')),
  avatar_url text,
  grade_level text,
  subject_specialty text,
  bio text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Announcements: published by teachers for students
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  body text not null check (length(trim(body)) > 0),
  subject text not null default 'General',
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  is_pinned boolean not null default false,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Assignments: authored by teachers with optional attachment in assignment-files
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  subject text not null check (length(trim(subject)) > 0),
  description text not null default '',
  due_date timestamptz not null,
  max_score numeric(6,2) not null default 100 check (max_score > 0),
  attachment_path text,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Submissions: one per (assignment_id, student_id), supports text + private file
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  content text not null default '',
  file_path text,
  file_name text,
  file_size_bytes bigint check (file_size_bytes is null or file_size_bytes >= 0),
  file_mime_type text,
  status text not null default 'submitted' check (status in ('submitted', 'late', 'graded', 'returned')),
  score numeric(6,2) check (score is null or score >= 0),
  grade text,
  feedback text,
  graded_by uuid references public.profiles(id) on delete set null,
  graded_at timestamptz,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint submissions_assignment_student_unique unique (assignment_id, student_id),
  constraint submissions_content_or_file_check check (
    length(trim(content)) > 0 or file_path is not null
  )
);

-- Messages: direct teacher <-> student communication
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  assignment_id uuid references public.assignments(id) on delete set null,
  subject text not null default '',
  body text not null check (length(trim(body)) > 0),
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint messages_no_self_send check (sender_id <> recipient_id)
);

-- ----------------------------------------------------------------------------
-- 2. INDEXES
-- ----------------------------------------------------------------------------

create index if not exists profiles_role_name_idx
  on public.profiles (role, full_name);

create index if not exists announcements_teacher_created_idx
  on public.announcements (teacher_id, is_pinned desc, published_at desc);

create index if not exists announcements_published_idx
  on public.announcements (is_pinned desc, published_at desc);

create index if not exists assignments_teacher_status_due_idx
  on public.assignments (teacher_id, status, due_date asc);

create index if not exists assignments_published_due_idx
  on public.assignments (status, due_date asc);

create index if not exists submissions_assignment_submitted_idx
  on public.submissions (assignment_id, submitted_at desc);

create index if not exists submissions_student_submitted_idx
  on public.submissions (student_id, submitted_at desc);

create index if not exists messages_sender_created_idx
  on public.messages (sender_id, created_at desc);

create index if not exists messages_recipient_unread_idx
  on public.messages (recipient_id, is_read, created_at desc);

create index if not exists messages_pair_created_idx
  on public.messages (least(sender_id, recipient_id), greatest(sender_id, recipient_id), created_at asc);

-- ----------------------------------------------------------------------------
-- 3. SECURITY DEFINER ROLE & RELATIONSHIP HELPERS
-- ----------------------------------------------------------------------------

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role
  from public.profiles
  where id = (select auth.uid());
$$;

create or replace function public.is_teacher()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'teacher'
  );
$$;

create or replace function public.is_student()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'student'
  );
$$;

create or replace function public.is_teacher_student_pair(user_a uuid, user_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles a
    join public.profiles b on b.id = user_b
    where a.id = user_a
      and (
        (a.role = 'teacher' and b.role = 'student')
        or (a.role = 'student' and b.role = 'teacher')
      )
  );
$$;

revoke all on function public.current_user_role() from public, anon;
revoke all on function public.is_teacher() from public, anon;
revoke all on function public.is_student() from public, anon;
revoke all on function public.is_teacher_student_pair(uuid, uuid) from public, anon;

grant execute on function public.current_user_role() to authenticated;
grant execute on function public.is_teacher() to authenticated;
grant execute on function public.is_student() to authenticated;
grant execute on function public.is_teacher_student_pair(uuid, uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 4. TRIGGER FUNCTIONS
-- ----------------------------------------------------------------------------

-- Generic updated_at timestamp maintenance
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Automatic profile creation when a user signs up in auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
  v_full_name text;
begin
  v_role := lower(trim(coalesce(new.raw_user_meta_data ->> 'role', 'student')));
  if v_role not in ('teacher', 'student') then
    v_role := 'student';
  end if;

  v_full_name := trim(coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, ''), '@', 1)
  ));

  insert into public.profiles (
    id,
    email,
    full_name,
    role,
    avatar_url,
    grade_level,
    subject_specialty
  )
  values (
    new.id,
    coalesce(new.email, ''),
    v_full_name,
    v_role,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'avatar_url', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'grade_level', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'subject_specialty', '')), '')
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = case
      when length(trim(public.profiles.full_name)) = 0 then excluded.full_name
      else public.profiles.full_name
    end,
    updated_at = now();

  return new;
end;
$$;

-- Keep profile email synchronized if user changes email via Supabase Auth
create or replace function public.handle_user_email_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set email = coalesce(new.email, public.profiles.email),
      updated_at = now()
  where id = new.id;
  return new;
end;
$$;

-- Automatically mark submissions late if submitted after assignment due_date
create or replace function public.prepare_submission_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_due_date timestamptz;
begin
  select due_date into v_due_date
  from public.assignments
  where id = new.assignment_id;

  new.submitted_at := coalesce(new.submitted_at, now());
  if v_due_date is not null and new.submitted_at > v_due_date then
    new.status := 'late';
  else
    new.status := 'submitted';
  end if;

  new.score := null;
  new.grade := null;
  new.feedback := null;
  new.graded_by := null;
  new.graded_at := null;

  return new;
end;
$$;

-- Enforce strict separation between student submission edits and teacher grading
create or replace function public.guard_submission_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_due_date timestamptz;
  v_max_score numeric(6,2);
begin
  -- Allow privileged migrations/service_role operations where auth.uid() is null
  if v_uid is null then
    new.updated_at := now();
    return new;
  end if;

  -- Immutable ownership identifiers
  if new.assignment_id is distinct from old.assignment_id
     or new.student_id is distinct from old.student_id then
    raise exception 'assignment_id and student_id cannot be modified';
  end if;

  if public.is_teacher() then
    -- Teachers may only modify grading fields, never student-submitted artifacts
    if new.content is distinct from old.content
       or new.file_path is distinct from old.file_path
       or new.file_name is distinct from old.file_name
       or new.file_size_bytes is distinct from old.file_size_bytes
       or new.file_mime_type is distinct from old.file_mime_type
       or new.submitted_at is distinct from old.submitted_at then
      raise exception 'Teachers cannot alter student submission content or files';
    end if;

    select max_score into v_max_score
    from public.assignments
    where id = new.assignment_id;

    if new.score is not null and v_max_score is not null and new.score > v_max_score then
      raise exception 'Score (%) cannot exceed assignment max_score (%)', new.score, v_max_score;
    end if;

    if new.status in ('graded', 'returned')
       or new.score is not null
       or new.grade is not null
       or new.feedback is not null then
      new.graded_by := v_uid;
      new.graded_at := coalesce(new.graded_at, now());
      if new.status in ('submitted', 'late') then
        new.status := 'graded';
      end if;
    end if;
  else
    -- Student edits: forbidden once graded/returned
    if old.status in ('graded', 'returned') or old.graded_at is not null then
      raise exception 'Graded submissions cannot be modified by students';
    end if;

    if new.score is not null
       or new.grade is not null
       or new.feedback is not null
       or new.graded_by is not null
       or new.graded_at is not null then
      raise exception 'Students cannot modify grading fields';
    end if;

    select due_date into v_due_date
    from public.assignments
    where id = new.assignment_id;

    new.submitted_at := now();
    if v_due_date is not null and new.submitted_at > v_due_date then
      new.status := 'late';
    else
      new.status := 'submitted';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

-- Automatically timestamp read_at when recipient marks a message as read
create or replace function public.set_message_read_timestamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_read = true and old.is_read = false then
    new.read_at := coalesce(new.read_at, now());
  elsif new.is_read = false then
    new.read_at := null;
  end if;
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. TRIGGERS
-- ----------------------------------------------------------------------------

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_user_email_updated();

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_announcements_updated_at on public.announcements;
create trigger set_announcements_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();

drop trigger if exists set_assignments_updated_at on public.assignments;
create trigger set_assignments_updated_at
  before update on public.assignments
  for each row execute function public.set_updated_at();

drop trigger if exists prepare_submissions_before_insert on public.submissions;
create trigger prepare_submissions_before_insert
  before insert on public.submissions
  for each row execute function public.prepare_submission_insert();

drop trigger if exists guard_submissions_before_update on public.submissions;
create trigger guard_submissions_before_update
  before update on public.submissions
  for each row execute function public.guard_submission_update();

drop trigger if exists set_messages_read_timestamp on public.messages;
create trigger set_messages_read_timestamp
  before update on public.messages
  for each row execute function public.set_message_read_timestamp();

-- ----------------------------------------------------------------------------
-- 6. REALTIME PUBLICATION
-- ----------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'announcements'
    ) then
      alter publication supabase_realtime add table public.announcements;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
    ) then
      alter publication supabase_realtime add table public.messages;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'submissions'
    ) then
      alter publication supabase_realtime add table public.submissions;
    end if;
  end if;
end;
$$;

-- ============================================================================
-- 002_rls_policies.sql
-- Teacher-Student Communication Portal - Row Level Security & Column Grants
-- ============================================================================

-- Enable RLS on all application tables
alter table public.profiles enable row level security;
alter table public.announcements enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.messages enable row level security;

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
-- Users read their own profile; teachers read all profiles; students read teacher profiles.
-- Direct INSERT/DELETE from client roles are omitted (managed by auth.users triggers).

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()));

drop policy if exists "Teachers read all profiles" on public.profiles;
create policy "Teachers read all profiles"
  on public.profiles
  for select
  to authenticated
  using (public.is_teacher());

drop policy if exists "Students read teacher profiles" on public.profiles;
create policy "Students read teacher profiles"
  on public.profiles
  for select
  to authenticated
  using (role = 'teacher');

-- Column-level restriction prevents users from mutating role, email, or id
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url, grade_level, subject_specialty, bio)
  on public.profiles to authenticated;

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- 2. ANNOUNCEMENTS
-- ----------------------------------------------------------------------------

drop policy if exists "Authenticated users read published announcements" on public.announcements;
create policy "Authenticated users read published announcements"
  on public.announcements
  for select
  to authenticated
  using (
    published_at <= now()
    or teacher_id = (select auth.uid())
  );

drop policy if exists "Teachers create announcements" on public.announcements;
create policy "Teachers create announcements"
  on public.announcements
  for insert
  to authenticated
  with check (
    public.is_teacher()
    and teacher_id = (select auth.uid())
  );

drop policy if exists "Teachers update own announcements" on public.announcements;
create policy "Teachers update own announcements"
  on public.announcements
  for update
  to authenticated
  using (
    public.is_teacher()
    and teacher_id = (select auth.uid())
  )
  with check (
    public.is_teacher()
    and teacher_id = (select auth.uid())
  );

drop policy if exists "Teachers delete own announcements" on public.announcements;
create policy "Teachers delete own announcements"
  on public.announcements
  for delete
  to authenticated
  using (
    public.is_teacher()
    and teacher_id = (select auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 3. ASSIGNMENTS
-- ----------------------------------------------------------------------------

drop policy if exists "Teachers read own assignments" on public.assignments;
create policy "Teachers read own assignments"
  on public.assignments
  for select
  to authenticated
  using (
    public.is_teacher()
    and teacher_id = (select auth.uid())
  );

drop policy if exists "Students read published assignments" on public.assignments;
create policy "Students read published assignments"
  on public.assignments
  for select
  to authenticated
  using (status = 'published');

drop policy if exists "Teachers create assignments" on public.assignments;
create policy "Teachers create assignments"
  on public.assignments
  for insert
  to authenticated
  with check (
    public.is_teacher()
    and teacher_id = (select auth.uid())
  );

drop policy if exists "Teachers update own assignments" on public.assignments;
create policy "Teachers update own assignments"
  on public.assignments
  for update
  to authenticated
  using (
    public.is_teacher()
    and teacher_id = (select auth.uid())
  )
  with check (
    public.is_teacher()
    and teacher_id = (select auth.uid())
  );

drop policy if exists "Teachers delete own assignments" on public.assignments;
create policy "Teachers delete own assignments"
  on public.assignments
  for delete
  to authenticated
  using (
    public.is_teacher()
    and teacher_id = (select auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 4. SUBMISSIONS
-- ----------------------------------------------------------------------------

drop policy if exists "Students read own submissions" on public.submissions;
create policy "Students read own submissions"
  on public.submissions
  for select
  to authenticated
  using (student_id = (select auth.uid()));

drop policy if exists "Teachers read submissions for their assignments" on public.submissions;
create policy "Teachers read submissions for their assignments"
  on public.submissions
  for select
  to authenticated
  using (
    public.is_teacher()
    and exists (
      select 1
      from public.assignments a
      where a.id = submissions.assignment_id
        and a.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Students submit published assignments" on public.submissions;
create policy "Students submit published assignments"
  on public.submissions
  for insert
  to authenticated
  with check (
    public.is_student()
    and student_id = (select auth.uid())
    and status in ('submitted', 'late')
    and score is null
    and grade is null
    and feedback is null
    and graded_by is null
    and graded_at is null
    and exists (
      select 1
      from public.assignments a
      where a.id = submissions.assignment_id
        and a.status = 'published'
    )
  );

drop policy if exists "Students update own ungraded submissions" on public.submissions;
create policy "Students update own ungraded submissions"
  on public.submissions
  for update
  to authenticated
  using (
    public.is_student()
    and student_id = (select auth.uid())
    and graded_at is null
    and status in ('submitted', 'late')
  )
  with check (
    public.is_student()
    and student_id = (select auth.uid())
    and status in ('submitted', 'late')
    and score is null
    and grade is null
    and feedback is null
    and graded_by is null
    and graded_at is null
    and exists (
      select 1
      from public.assignments a
      where a.id = submissions.assignment_id
        and a.status = 'published'
    )
  );

drop policy if exists "Teachers grade submissions for their assignments" on public.submissions;
create policy "Teachers grade submissions for their assignments"
  on public.submissions
  for update
  to authenticated
  using (
    public.is_teacher()
    and exists (
      select 1
      from public.assignments a
      where a.id = submissions.assignment_id
        and a.teacher_id = (select auth.uid())
    )
  )
  with check (
    public.is_teacher()
    and exists (
      select 1
      from public.assignments a
      where a.id = submissions.assignment_id
        and a.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Students delete own ungraded submissions" on public.submissions;
create policy "Students delete own ungraded submissions"
  on public.submissions
  for delete
  to authenticated
  using (
    public.is_student()
    and student_id = (select auth.uid())
    and graded_at is null
    and status in ('submitted', 'late')
  );

-- ----------------------------------------------------------------------------
-- 5. MESSAGES
-- ----------------------------------------------------------------------------

drop policy if exists "Participants read their messages" on public.messages;
create policy "Participants read their messages"
  on public.messages
  for select
  to authenticated
  using (
    sender_id = (select auth.uid())
    or recipient_id = (select auth.uid())
  );

drop policy if exists "Teacher-student pairs send messages" on public.messages;
create policy "Teacher-student pairs send messages"
  on public.messages
  for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and is_read = false
    and read_at is null
    and public.is_teacher_student_pair(sender_id, recipient_id)
  );

-- Recipients may only update read status, never message content or participants
revoke update on public.messages from authenticated;
grant update (is_read, read_at) on public.messages to authenticated;

drop policy if exists "Recipients mark messages as read" on public.messages;
create policy "Recipients mark messages as read"
  on public.messages
  for update
  to authenticated
  using (recipient_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()));

drop policy if exists "Senders delete own messages" on public.messages;
create policy "Senders delete own messages"
  on public.messages
  for delete
  to authenticated
  using (sender_id = (select auth.uid()));

-- ============================================================================
-- 003_storage_policies.sql
-- Teacher-Student Communication Portal - Private Storage Bucket & Security Policies
-- ============================================================================
-- Note: RLS on storage.objects is enabled by default in Supabase.

-- Create private bucket 'assignment-files' (10 MB max, restricted MIME types)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'assignment-files',
  'assignment-files',
  false,
  10485760,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/zip'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ----------------------------------------------------------------------------
-- FOLDER PATH CONVENTIONS inside 'assignment-files':
--   1) Teacher assignment materials:
--      assignments/<teacher_id>/<assignment_id>/<sanitized_filename>
--   2) Student submission files:
--      submissions/<assignment_id>/<student_id>/<sanitized_filename>
-- ----------------------------------------------------------------------------

-- 1. Teacher Assignment Attachments
drop policy if exists "Teachers upload assignment files" on storage.objects;
create policy "Teachers upload assignment files"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'assignment-files'
    and name !~ '\.\.'
    and array_length(storage.foldername(name), 1) = 3
    and (storage.foldername(name))[1] = 'assignments'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and public.is_teacher()
    and exists (
      select 1
      from public.assignments a
      where a.id::text = (storage.foldername(name))[3]
        and a.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Teachers update assignment files" on storage.objects;
create policy "Teachers update assignment files"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'assignment-files'
    and (storage.foldername(name))[1] = 'assignments'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and public.is_teacher()
  )
  with check (
    bucket_id = 'assignment-files'
    and name !~ '\.\.'
    and array_length(storage.foldername(name), 1) = 3
    and (storage.foldername(name))[1] = 'assignments'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and public.is_teacher()
  );

drop policy if exists "Teachers delete assignment files" on storage.objects;
create policy "Teachers delete assignment files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'assignment-files'
    and (storage.foldername(name))[1] = 'assignments'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and public.is_teacher()
  );

drop policy if exists "Teachers and students read assignment files" on storage.objects;
create policy "Teachers and students read assignment files"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'assignment-files'
    and (storage.foldername(name))[1] = 'assignments'
    and (
      (storage.foldername(name))[2] = (select auth.uid())::text
      or exists (
        select 1
        from public.assignments a
        where a.id::text = (storage.foldername(name))[3]
          and a.status = 'published'
      )
    )
  );

-- 2. Student Submission Files
drop policy if exists "Students upload submission files" on storage.objects;
create policy "Students upload submission files"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'assignment-files'
    and name !~ '\.\.'
    and array_length(storage.foldername(name), 1) = 3
    and (storage.foldername(name))[1] = 'submissions'
    and (storage.foldername(name))[3] = (select auth.uid())::text
    and public.is_student()
    and exists (
      select 1
      from public.assignments a
      where a.id::text = (storage.foldername(name))[2]
        and a.status = 'published'
    )
  );

drop policy if exists "Students update ungraded submission files" on storage.objects;
create policy "Students update ungraded submission files"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'assignment-files'
    and (storage.foldername(name))[1] = 'submissions'
    and (storage.foldername(name))[3] = (select auth.uid())::text
    and public.is_student()
    and not exists (
      select 1
      from public.submissions s
      where s.assignment_id::text = (storage.foldername(name))[2]
        and s.student_id = (select auth.uid())
        and s.graded_at is not null
    )
  )
  with check (
    bucket_id = 'assignment-files'
    and name !~ '\.\.'
    and array_length(storage.foldername(name), 1) = 3
    and (storage.foldername(name))[1] = 'submissions'
    and (storage.foldername(name))[3] = (select auth.uid())::text
    and public.is_student()
  );

drop policy if exists "Students delete ungraded submission files" on storage.objects;
create policy "Students delete ungraded submission files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'assignment-files'
    and (storage.foldername(name))[1] = 'submissions'
    and (storage.foldername(name))[3] = (select auth.uid())::text
    and public.is_student()
    and not exists (
      select 1
      from public.submissions s
      where s.assignment_id::text = (storage.foldername(name))[2]
        and s.student_id = (select auth.uid())
        and s.graded_at is not null
    )
  );

drop policy if exists "Students and owning teachers read submission files" on storage.objects;
create policy "Students and owning teachers read submission files"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'assignment-files'
    and (storage.foldername(name))[1] = 'submissions'
    and (
      (storage.foldername(name))[3] = (select auth.uid())::text
      or exists (
        select 1
        from public.assignments a
        where a.id::text = (storage.foldername(name))[2]
          and a.teacher_id = (select auth.uid())
      )
    )
  );

