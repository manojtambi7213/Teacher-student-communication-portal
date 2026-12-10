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
