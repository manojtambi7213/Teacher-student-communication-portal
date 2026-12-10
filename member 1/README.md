# Teacher-Student Communication Portal

A responsive React frontend for a teacher-student communication portal, using
Supabase Auth for email/password authentication.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and add your Supabase project URL and anon key.

3. In Supabase Authentication settings, enable email/password auth and add the
   local app URL (`http://localhost:5173`) to the allowed redirect URLs.

4. Start the app:

   ```bash
   npm run dev
   ```

## Auth flow

- Signup sends a verification email and redirects to `/login?verified=true`.
- Password recovery emails redirect to `/forgot-password`.
- Authenticated users can access `/dashboard`; unauthenticated visitors are
  redirected to `/login`.
