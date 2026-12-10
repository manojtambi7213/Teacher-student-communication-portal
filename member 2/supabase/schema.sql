create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  role text check (role in ('student', 'teacher')),
  student_id text,
  avatar_url text
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  subject text,
  due_date timestamptz
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  file_path text not null,
  file_name text not null,
  submitted_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);

alter table public.profiles enable row level security;
alter table public.announcements enable row level security;
alter table public.assignments enable row level security;
alter table public.messages enable row level security;
alter table public.assignment_submissions enable row level security;

create policy "Profiles are viewable by authenticated users"
on public.profiles for select to authenticated using (true);

create policy "Authenticated users can read announcements"
on public.announcements for select to authenticated using (true);

create policy "Authenticated users can read assignments"
on public.assignments for select to authenticated using (true);

create policy "Users can read their messages"
on public.messages for select to authenticated
using (auth.uid() = sender_id or auth.uid() = recipient_id);

create policy "Users can send messages"
on public.messages for insert to authenticated
with check (auth.uid() = sender_id);

create policy "Recipients can update read state"
on public.messages for update to authenticated
using (auth.uid() = recipient_id)
with check (auth.uid() = recipient_id);

create policy "Students can view own submissions"
on public.assignment_submissions for select to authenticated
using (auth.uid() = student_id);

create policy "Students can create submissions"
on public.assignment_submissions for insert to authenticated
with check (auth.uid() = student_id);

insert into storage.buckets (id, name, public)
values ('assignment-files', 'assignment-files', false)
on conflict (id) do nothing;

create policy "Students upload assignment files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'assignment-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);



