# Supabase Setup Guide — MY 2027: The Year of Becoming

1. Create a new Supabase project.
2. Open the **SQL Editor** in your Supabase Dashboard and run [0001_initial_schema.sql](./migrations/0001_initial_schema.sql).
3. In **Authentication → Providers**, enable Email/Password sign-in.
4. Copy `.env.example` to `.env.local` in the project root and fill in:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Never place `service_role` or any secret key in `.env.local` or frontend source code.
6. Sign up / sign in inside the app — your profile, 27 unticked Life Unlocked milestones, 15 Ideologies, and History records (kept separate from 2027) are automatically bootstrapped idempotently.
