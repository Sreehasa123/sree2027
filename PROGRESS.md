# PROGRESS.md — MY 2027: The Year of Becoming

> Working Rule: One phase at a time. Never drop a requirement. Never pre-mark anything done. State honestly what is tested vs. untested.

## Phase 1 (P1) — Design System, Auth, Database & App Shell
- [x] `SPEC.md` and `AGENTS.md` saved
- [x] Vite + React + TypeScript + Tailwind CSS + Framer Motion + Lucide React + `@supabase/supabase-js` setup (`npm run build` verified)
- [x] Supabase SQL schema (`supabase/migrations/0001_initial_schema.sql`) with all 23 tables, `YYYY-MM-DD` date columns, strict Row Level Security (`auth.uid() = user_id`), and `private-media` Storage bucket + RLS *(executed cleanly in your Supabase project)*
- [x] Default user bootstrap / idempotent seed helper (`src/lib/bootstrap.ts`)
- [x] Editorial design system (`#FFF9F5`, `#FBE4EA`, `#F4B8C8`, `#D9CCF1`, `#B3163B`, `#B76E79`, `#3A2432`, `Fraunces`, `DM Sans`, `Caveat`, 8px spacing, polaroid & washi-tape cards, progress rings, one floating motif per screen, light & soft-dark themes, reduced motion, decoration toggle, optional music toggle) — verified in browser
- [x] Supabase Auth & Settings UI (`src/pages/AuthPage.tsx`, `src/pages/SettingsPage.tsx`)
- [x] App Shell & Navigation (all 21 routes + `/style-preview` + `/widget`, Global Search modal with Escape/`role="dialog"`, `"+"` Quick Add modal with Escape/`role="dialog"`, responsive IST clock) — verified in browser

## Phase 2 (P2) — Home, 2027 Calendar & End-of-Day Journal
- [x] Home dashboard (`src/pages/HomePage.tsx`: `"HELLO, SREEHASA! 🎀"`, IST live clock, day # of 2027, days left, Oct 3 birthday countdown, rotating motivation, daily progress ring, 10 live module cards, `"your little wins today"`, upcoming reminders, 9:30 PM EOD nudge)
- [x] Animated Storybook Widgets (`LivingSkyHero.tsx`, `HabitTilesGrid.tsx`, `PouringWaterCard.tsx`, `GrowthTreeCard.tsx`, `BreatheCard.tsx`, `ReadingShelfCard.tsx` + `supabase/migrations/0002_reading_shelf.sql`)
- [x] 2027 Calendar (`src/pages/CalendarPage.tsx`, `src/pages/CalendarDayPage.tsx`, `src/lib/calendar2027.ts`: all 365 days, 1 Jan = Friday, Feb = 28 days, Year/Month/Week views, Prev/Next/Today, date search, module filters, coloured activity dots, unified Day Page sharing live records with all trackers)
- [x] End-of-Day & Journal (`src/pages/JournalPage.tsx`: editable 9:30 PM prompt `"what did you do today?"`, mood, one win, tomorrow's top 3, optional 9-prompt long diary, auto-save + manual save, edit, delete with confirmation, image uploads, tags, search, date filters, monthly summaries, yearly archive)

## Phase 3 (P3) — DSA (Striver A2Z), Placements & Academics, Career
- [x] DSA Tracker (`src/pages/DsaPage.tsx`: 17 Striver A2Z topics, manual add + CSV import without invented data, full problem fields, targets, totals, real streak, revision queue, 365-day 2027 activity heatmap, `"One problem today is better than zero."`)
- [x] Placements & Academics (`src/pages/AcademicsPlacementPage.tsx`: editable 2027 roadmap across all 16 domains + company eligibility/rounds, CGPA, backlogs, attendance, exams)
- [x] Career Tracker (`src/pages/CareerPage.tsx`: applications, 8 statuses, date-based follow-up reminders, opt-in browser notifications, edit & complete)

## Phase 4 (P4) — Glow-Up, Life Unlocked, Monthly/Weekly Planners & Personal Development
- [x] Glow-Up (`src/pages/GlowUpPage.tsx`: pouring water glass, one-tap + custom add, weekly/monthly hydration charts, AM/PM skincare + custom steps, products/skin condition/acne/texture/notes, sleep, exercise, screen time, mood, energy, monthly reflection, no medical claims)
- [x] Life Unlocked (`src/pages/LifeUnlockedPage.tsx`: 27 editable items initially unticked, date unlocked, photo upload, confetti on real unlock)
- [x] Monthly/Weekly Planner (`src/pages/PlannerPage.tsx`: 12 monthly pages + weekly planner pages synced with calendar weeks)
- [x] Personal Development (`src/pages/PersonalDevPage.tsx`: monthly self-ratings 1–10 across all 17 dimensions)

## Phase 5 (P5) — History, 2027 Records, Memories, Ideologies, Birthday & Yearbook
- [x] Projects (`src/pages/ProjectsPage.tsx`: 2027 vs History separation, gallery, timeline, monthly progress, tech chart, yearly report, screenshots)
- [x] `"MY NSS DIARIES — LEADERSHIP, SERVICE & MEMORIES"` (`src/pages/NssPage.tsx`: `"+ ADD NEW NSS ACTIVITY"`, 2027 vs History incl. Dec 22→23 Angalakuduru `"confirm outcome"`, photos, posters, reports, yearly report)
- [x] Leadership (`src/pages/LeadershipPage.tsx`: 2027 vs History, events, responsibilities, participants, collaborations, challenges, lessons, photos, achievements)
- [x] Hackathons (`src/pages/HackathonsPage.tsx`: full details, submission link, tech stack, rank, prize, certificate upload, experience, lessons)
- [x] Achievement Wall (`src/pages/AchievementsPage.tsx`: talks, publications, competitions, awards, certifications, milestones, college events, certificate upload)
- [x] Research Journal (`src/pages/ResearchPage.tsx`: 2027 vs History incl. Final Shot Prompting & SCIS 2026 Canberra Nov 21–22 2026)
- [x] Memories (`src/pages/MemoriesPage.tsx`: 7 categories incl. `"things that made me smile"`, polaroids, outfits, 2027 vs History dance memories)
- [x] Ideologies (`src/pages/IdeologiesPage.tsx`: 15 core principles + `"The Girl I'm Becoming"` 7 sections)
- [x] Birthday & Bucket List (`src/pages/BirthdayPage.tsx`: 3 October page, countdown, confetti, polaroid photos, achievements recap, bucket list, experiences before 20, journal, letter to future self)
- [x] 2027 Yearbook (`src/pages/YearbookPage.tsx`: `"LOOK HOW FAR I'VE COME"`, strictly real computed totals, `"TO THE GIRL WHO STARTED 2027..."`, PDF print/export)

## Phase 6 (P6) — Offline PWA & Tauri v2 Windows Desktop Widget
- [x] Offline PWA (`public/manifest.webmanifest`, `public/sw.js`, `public/icon.svg`, service worker registration in `src/main.tsx`, offline banner in `AppShell.tsx`)
- [x] Desktop Widget UI (`src/pages/DesktopWidgetPage.tsx` at `/widget`: compact pink glass card, IST date/clock, day #/days left/birthday, DSA, water, skincare, priority, reminders, motivation, quick water `+250 ml`, write my day, `"OPEN MY PLANNER"`, verified in browser)
- [x] Tauri v2 Windows Desktop Widget Rust crate (`src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, `src-tauri/capabilities/default.json`, `src-tauri/src/lib.rs`, `src-tauri/src/main.rs`)

## Phase 7 (P7) — Verification, Sync, Deployment & Installer (Remaining Live Tests)
- [x] Full TypeScript + Vite production build (`npm run build`: 2,091 modules compiled cleanly, exit code 0)
- [x] Browser verification of `/`, `/style-preview`, `/widget`, and sidebar removal of pending badges (0 console errors, 0 horizontal overflow)
- [ ] Run `supabase/migrations/0002_reading_shelf.sql` in Supabase SQL Editor and test live authenticated CRUD, private photo uploads, and restart persistence across all 21 modules in the browser
- [ ] Install Rust/Cargo (`rustup`) and `@tauri-apps/cli`, then run `npx tauri dev` and `npx tauri build` to test native desktop window drag/position/tray/autostart and produce the Windows `.msi`/`.exe` installer
- [ ] Production web deployment (e.g., Vercel/Netlify/Cloudflare) and live web ↔ widget sync test
