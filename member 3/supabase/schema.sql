-- Run this file in the Supabase SQL Editor before using the teacher portal.
create extension if not exists pgcrypto;

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  grade text not null default '',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subject text not null,
  description text not null default '',
  due_date date not null,
  status text not null default 'published' check (status in ('published', 'draft')),
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  submitted_at timestamptz not null default now(),
  status text not null default 'submitted' check (status in ('submitted', 'graded', 'late')),
  grade text,
  feedback text,
  unique (student_id, assignment_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  sender_role text not null check (sender_role in ('teacher', 'student')),
  body text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists students_teacher_name_idx on public.students (teacher_id, name);
create index if not exists assignments_teacher_due_idx on public.assignments (teacher_id, due_date);
create index if not exists announcements_teacher_created_idx on public.announcements (teacher_id, created_at desc);
create index if not exists submissions_teacher_submitted_idx on public.submissions (teacher_id, submitted_at desc);
create index if not exists messages_teacher_student_created_idx on public.messages (teacher_id, student_id, created_at);

alter table public.students enable row level security;
alter table public.assignments enable row level security;
alter table public.announcements enable row level security;
alter table public.submissions enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Teachers manage their students" on public.students;
create policy "Teachers manage their students" on public.students
  for all to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()));

drop policy if exists "Students read their own profile" on public.students;
create policy "Students read their own profile" on public.students
  for select to authenticated
  using (auth_user_id = (select auth.uid()));

drop policy if exists "Teachers manage assignments" on public.assignments;
create policy "Teachers manage assignments" on public.assignments
  for all to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()));

drop policy if exists "Students read published assignments" on public.assignments;
create policy "Students read published assignments" on public.assignments
  for select to authenticated
  using (
    status = 'published'
    and exists (
      select 1 from public.students s
      where s.teacher_id = assignments.teacher_id and s.auth_user_id = (select auth.uid())
    )
  );

drop policy if exists "Teachers manage announcements" on public.announcements;
create policy "Teachers manage announcements" on public.announcements
  for all to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()));

drop policy if exists "Students read class announcements" on public.announcements;
create policy "Students read class announcements" on public.announcements
  for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.teacher_id = announcements.teacher_id and s.auth_user_id = (select auth.uid())
    )
  );

drop policy if exists "Teachers read and grade submissions" on public.submissions;
create policy "Teachers read and grade submissions" on public.submissions
  for all to authenticated
  using (teacher_id = (select auth.uid()))
  with check (
    teacher_id = (select auth.uid())
    and exists (select 1 from public.students s where s.id = student_id and s.teacher_id = teacher_id)
    and exists (select 1 from public.assignments a where a.id = assignment_id and a.teacher_id = teacher_id)
  );

drop policy if exists "Students manage their submissions" on public.submissions;
create policy "Students manage their submissions" on public.submissions
  for all to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.id = submissions.student_id and s.auth_user_id = (select auth.uid())
        and s.teacher_id = submissions.teacher_id
    )
  )
  with check (
    status in ('submitted', 'late')
    and grade is null and feedback is null
    and exists (
      select 1 from public.students s
      where s.id = submissions.student_id and s.auth_user_id = (select auth.uid())
        and s.teacher_id = submissions.teacher_id
    )
    and exists (
      select 1 from public.assignments a
      where a.id = submissions.assignment_id and a.teacher_id = submissions.teacher_id
        and a.status = 'published'
    )
  );

drop policy if exists "Participants read classroom messages" on public.messages;
create policy "Participants read classroom messages" on public.messages
  for select to authenticated
  using (
    teacher_id = (select auth.uid())
    or exists (
      select 1 from public.students s
      where s.id = messages.student_id and s.auth_user_id = (select auth.uid())
        and s.teacher_id = messages.teacher_id
    )
  );

drop policy if exists "Participants send classroom messages" on public.messages;
create policy "Participants send classroom messages" on public.messages
  for insert to authenticated
  with check (
    (sender_role = 'teacher' and teacher_id = (select auth.uid()))
    or (
      sender_role = 'student'
      and exists (
        select 1 from public.students s
        where s.id = messages.student_id and s.auth_user_id = (select auth.uid())
          and s.teacher_id = messages.teacher_id
      )
    )
  );

drop policy if exists "Participants update message read state" on public.messages;
revoke update on public.messages from authenticated;
grant update (read_at) on public.messages to authenticated;
create policy "Participants update message read state" on public.messages
  for update to authenticated
  using (
    (teacher_id = (select auth.uid()) and sender_role = 'student')
    or exists (
      select 1 from public.students s
      where s.id = messages.student_id and s.auth_user_id = (select auth.uid())
        and s.teacher_id = messages.teacher_id and messages.sender_role = 'teacher'
    )
  )
  with check (
    (teacher_id = (select auth.uid()) and sender_role = 'student')
    or exists (
      select 1 from public.students s
      where s.id = messages.student_id and s.auth_user_id = (select auth.uid())
        and s.teacher_id = messages.teacher_id and messages.sender_role = 'teacher'
    )
  );
