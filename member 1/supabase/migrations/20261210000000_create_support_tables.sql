create table if not exists public.faculty_queries (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  student_name text not null,
  course text not null,
  faculty_name text not null,
  query_type text not null,
  description text not null,
  priority text not null check (priority in ('Low', 'Medium', 'High')),
  attachment_name text,
  attachment_size bigint,
  attachment_data text,
  submitted_at timestamptz not null default now(),
  status text not null default 'Pending'
    check (status in ('Pending', 'Under Review', 'Resolved')),
  created_at timestamptz not null default now()
);

create table if not exists public.mentor_support_requests (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  student_name text not null,
  mentor_name text not null,
  support_category text not null,
  description text not null,
  preferred_contact text not null,
  priority text not null check (priority in ('Low', 'Medium', 'High')),
  submitted_at timestamptz not null default now(),
  status text not null default 'Submitted'
    check (status in ('Submitted', 'Assigned', 'In Progress', 'Resolved')),
  created_at timestamptz not null default now()
);

create index if not exists faculty_queries_user_submitted_idx
  on public.faculty_queries (user_id, submitted_at desc);

create index if not exists mentor_support_requests_user_submitted_idx
  on public.mentor_support_requests (user_id, submitted_at desc);

alter table public.faculty_queries enable row level security;
alter table public.mentor_support_requests enable row level security;

create policy "Authenticated users can read own faculty queries"
  on public.faculty_queries
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Authenticated users can insert own faculty queries"
  on public.faculty_queries
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Authenticated users can read own mentor support requests"
  on public.mentor_support_requests
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Authenticated users can insert own mentor support requests"
  on public.mentor_support_requests
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

grant select, insert on public.faculty_queries to authenticated;
grant select, insert on public.mentor_support_requests to authenticated;
