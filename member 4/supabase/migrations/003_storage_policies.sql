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
