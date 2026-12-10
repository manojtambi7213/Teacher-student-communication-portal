# Classroom — Teacher Portal

A responsive teacher dashboard built with React, TypeScript, Tailwind CSS, and Supabase. It includes teacher authentication, assignment CRUD, announcements, submission review and grading, student overview, and teacher-to-student messaging.

## Run locally

1. Create a Supabase project and copy its project URL and anon/publishable key.
2. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Run `supabase/schema.sql` in the Supabase SQL Editor.
4. Install and start the app:

   ```sh
   npm install
   npm run dev
   ```

5. Create a teacher account in the app. Student accounts can be linked to the class by creating an auth user and adding a `students` row with that user's ID in `auth_user_id` and the teacher's auth ID in `teacher_id`.

The schema enables row-level security. Teachers can only access records associated with their authenticated user ID. Students linked through `students.auth_user_id` can read class announcements and published assignments, submit work, and exchange messages with their teacher.

Only the Supabase anon/publishable key belongs in frontend environment variables. Never expose a service-role key in the browser.
