# MSc IT & Data Science Academic Portal

A production-oriented postgraduate academic management platform built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (PostgreSQL, Auth, Storage, SSR)**, **React Hook Form + Zod**, and **Lucide React**.

## Core Features

- **Role-Based Academic Portals**: Dedicated dashboards and workspaces for **Administrators**, **Faculty**, and **Students** protected by server-side session checks (`proxy.ts` + `lib/auth/session.ts`) and PostgreSQL Row Level Security (RLS) on all 23 tables.
- **Controlled Student Onboarding**: Public registration supports **student accounts only**, tied to **MSc IT** or **MSc Data Science** and an active admission batch, requiring email verification and administrator approval before academic access unlocks.
- **Unit-Gated Practical Workflow**: Faculty manage units (`Not Started` -> `In Progress` -> `Completed`), upload unit study materials, and can create/publish practical assignments **only after** marking the corresponding unit as `Completed` (enforced in UI, Server Actions, database triggers, and the `publish_unit_task` transactional RPC).
- **Direct-to-Storage Private File Management**: 5 private Supabase Storage buckets (`syllabus`, `study-materials`, `task-attachments`, `student-submissions`, `profile-assets`) using authorized signed upload URLs and short-lived signed download URLs.
- **Submission History & Faculty Evaluation**: Multi-attempt tracking, deadline & late-submission controls in `Asia/Kolkata (IST)` (stored in UTC), marks validation (`<= max_marks`), revision requests, and in-app notifications.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16.5.1 (App Router) |
| Language | TypeScript 5.9.3 |
| Styling & UI | Tailwind CSS 4 + reusable UI primitives + Lucide Icons |
| Database / Auth / Storage | Supabase PostgreSQL + Supabase Auth + Supabase Storage |
| SSR Integration | `@supabase/ssr` + `@supabase/supabase-js` |
| Forms & Validation | React Hook Form + Zod |
| Testing | Vitest |

---

## Local Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and populate your Supabase project credentials:

```bash
cp .env.example .env.local
```

Required variables:

- `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase Project URL
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Your Supabase Publishable / Anon Key
- `SUPABASE_SECRET_KEY` — Your Supabase Service Role / Secret Key (**server-only; never prefix with `NEXT_PUBLIC_`**)
- `NEXT_PUBLIC_SITE_URL` — `http://localhost:3000` locally, or your production Vercel URL

### 3. Apply Database Migrations & Initial Seed

Using Supabase CLI:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

Or execute the SQL files in order inside the Supabase SQL Editor:
1. `supabase/migrations/202612090001_initial_schema.sql`
2. `supabase/migrations/202612090002_workflow_functions_and_triggers.sql`
3. `supabase/migrations/202612090003_rls_policies.sql`
4. `supabase/migrations/202612090004_storage_buckets_and_policies.sql`
5. `supabase/seed.sql` (seeds **MSc IT** and **MSc Data Science** programmes)

In Supabase Dashboard -> **Authentication -> URL Configuration**, add:
- Site URL: `http://localhost:3000` (and your Vercel URL in production)
- Redirect URLs: `http://localhost:3000/auth/callback`, `https://your-domain.vercel.app/auth/callback`

### 4. Bootstrap the First Administrator Account

Public registration can never create administrators or faculty. Provision the initial administrator safely using the server-side bootstrap script:

```bash
# Set BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD, BOOTSTRAP_ADMIN_NAME in .env.local
npm run bootstrap:admin
```

Or pass flags directly:

```bash
npm run bootstrap:admin -- --email=admin@university.edu --password="StrongPassword@123" --name="Department Admin"
```

After signing in as Admin:
1. Create an **Academic Year** (`/admin/academic-years`).
2. Create **Admission Batches / Cohorts** for MSc IT and MSc Data Science (`/admin/cohorts`) so students can register.
3. Configure **Semesters**, **Subjects**, and **Subject Offerings**.
4. Provision **Faculty Accounts** (`/admin/faculty`) and assign them to offerings (`/admin/faculty-assignments`).
5. Approve pending student registrations (`/admin/students/approvals`) and enroll them into subject offerings (`/admin/student-enrollments`).

### 5. Run Development Server

```bash
npm run dev
```

---

## Testing & Verification

```bash
# TypeScript typecheck
npm run typecheck

# Linter
npm run lint

# Unit, migration integrity, and (when .env.local is configured) live RLS integration tests
npm run test

# Production build
npm run build
```

---

## Deploying to Vercel via GitHub

1. **Push to GitHub**:
   ```bash
   git add .
   git commit -m "Initial MSc IT & Data Science Academic Portal"
   git remote add origin https://github.com/<your-org>/<your-repo>.git
   git push -u origin main
   ```
2. **Import into Vercel**:
   - Connect your GitHub repository in Vercel.
   - Framework Preset: **Next.js**.
3. **Set Vercel Environment Variables** (Production & Preview):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY` (keep encrypted/server-only)
   - `NEXT_PUBLIC_SITE_URL` (`https://<your-vercel-domain>.vercel.app`)
4. **Update Supabase Auth Redirect URLs**:
   - Add `https://<your-vercel-domain>.vercel.app/auth/callback` to Supabase Auth Redirect URLs.
5. **Deploy**: Trigger deployment on Vercel and verify `/login`, `/register`, and `/admin/dashboard`.
