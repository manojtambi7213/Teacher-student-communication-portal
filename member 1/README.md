# Teacher-Student Communication Portal

A responsive React frontend for a teacher-student communication portal, using
Supabase Auth for email/password authentication.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env`, add your Supabase project URL and anon key,
   and set `VITE_APP_URL` to your deployed HTTPS site URL.

3. In Supabase Authentication settings, enable email/password auth and add
   `https://teacher-student-portal-omega.vercel.app/**` to the allowed redirect
   URLs. For local development, also add `http://localhost:5173/**`.

4. Start the app:

   ```bash
   npm run dev
   ```

## Auth flow

- Signup sends a verification email and redirects to `/login?verified=true`.
- Password recovery emails redirect to `/forgot-password`.
- Authenticated users can access `/dashboard`; unauthenticated visitors are
  redirected to `/login`.

## Student data source

All student, mentor, attendance, and course information is stored in
`src/data/studentData.js`. Dashboard components and the public overview read
from this object; do not duplicate profile values in UI components.

## Communication center

The student dashboard separates academic faculty queries from non-academic
mentor support. Faculty queries and mentor support requests use separate
local-storage keys and reusable ticket components. The faculty form starts
without a preselected faculty; students can enter the faculty name manually.
