# MY 2027: The Year of Becoming 🎀

> *"Romanticize your routine. Build your dreams. Become her."*

A private, editorial-style **2027 life, wellness, and placement planner** built as an installable web app (PWA) and a companion **Tauri v2 Windows desktop widget**, backed by **Supabase Auth, PostgreSQL (with strict Row Level Security), and private Storage**.

---

## ✨ Design & Tactile Stationery Experience

- **Minimal Soft-Girl Gen-Z Editorial Aesthetic:** Cream (`#FFF9F5`), Powder Pink (`#FBE4EA`), Blush (`#F4B8C8`), Lilac (`#D9CCF1`), Cherry (`#B3163B`), Rose Gold (`#B76E79`), and Plum text (`#3A2432`), paired with `Fraunces`, `DM Sans`, and `Caveat`.
- **Realistic Physical Stationery UI:**
  - Hardcover linen planner shell with stitched margins, embossed wax seals, swaying satin ribbon bookmarks, and 3D page-turn transitions.
  - Two-page open hardcover **Monthly & Weekly Planner spreads** with metallic rose-gold twin-wire spiral rings, die-cut month index tabs (`Jan`–`Dec`), dot-grid and ruled paper cards, and washi-tape polaroid frames.
  - Supports **Cream Light** & **Soft Dark** themes, decoration toggle, reduced-motion preference, and an optional gentle Web Audio ambient chord pad.
- **Zero Fake Data:** All progress rings, heatmaps, charts, and yearbook totals start blank/zero and compute strictly from real user records.
- **IST Timezone First:** All clocks, day-of-2027 counters, birthday countdowns (`3 October`), and 9:30 PM end-of-day prompts run in `Asia/Kolkata` (`UTC+05:30`) using `YYYY-MM-DD` date keys.

---

## 🌸 Modules & Features

### Daily Sanctuary
- **Home Dashboard (`/`):** Living time-of-day animated sky garden (`LivingSkyHero`), tactile daily habit stickers (`HabitTilesGrid`), animated pouring water glass + mood picker (`PouringWaterCard`), 2027 Cherry Blossom growth tree (`GrowthTreeCard`), 4–4–6 guided breathing orb (`BreatheCard`), interactive wooden reading shelf with open two-page book spreads (`ReadingShelfCard`), 10 live module glance cards, `"Your Little Wins Today"`, and upcoming reminders.
- **2027 Calendar (`/calendar` & `/calendar/:date`):** All 365 days of 2027 (starting Friday, 1 Jan 2027; 28-day Feb) with Year / Month / Week views, activity filter markers, date jump, and shared single-day pages pulling live records from every module.
- **Journal & End-of-Day (`/journal`):** Editable 9:30 PM `"What did you do today?"` check-in (mood, one win, tomorrow's top 3), optional 9-prompt long diary, debounced auto-save + manual save, image uploads, tags, search, and monthly/yearly archives.
- **Monthly & Weekly Planner (`/planner`):** Open two-page hardcover spread for all 12 months (with a live synced 2027 mini-calendar) and weekly spreads (with a synced 7-day daily log strip).
- **Glow-Up (`/glow-up`):** Hydration glass tracker + weekly/monthly charts, AM/PM skincare routines + custom steps, sleep, exercise, screen time, mood, energy, and monthly reflections.

### Placements, Academics & Growth
- **DSA Tracker (`/dsa`):** Striver A2Z topic breakdown across 17 topics, manual add + CSV import, daily/weekly/monthly targets, streak, revision queue, and 365-day activity heatmap.
- **Placements & Academics (`/academics-placement`):** Editable 2027 roadmap across 16 CS/AI&ML domains plus CGPA, backlogs, attendance, exams, and company rounds.
- **Career Tracker (`/career`):** Internship & job application pipeline across 8 statuses with date-based follow-up reminders and opt-in browser notifications.
- **Projects (`/projects`):** 2027 vs History builds, gallery, timeline, monthly progress, tech chart, and yearly report.
- **Personal Development (`/personal-development`):** Monthly 1–10 self-ratings across 17 personal & professional dimensions.

### Story, Memories & Reflections
- **Hackathons (`/hackathons`)**, **Achievement Wall (`/achievements`)**, **NSS Diaries (`/nss`)**, **Leadership (`/leadership`)**, **Research Journal (`/research`)**, **Memories (`/memories`)**, **Life Unlocked (`/life-unlocked`)**, **Ideologies (`/ideologies`)**, **Birthday & Bucket List (`/birthday`)**, **2027 Yearbook (`/yearbook`)**, **Settings (`/settings`)**, **Style Preview (`/style-preview`)**, and **Desktop Widget (`/widget`)**.
- **Global Search (`Ctrl+K`)** & **`+` Quick Add** modal available from any page.

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Framer Motion, Lucide React, `canvas-confetti`, React Router v7
- **Backend & Auth:** Supabase (`@supabase/supabase-js` — Authentication, PostgreSQL with Row Level Security `auth.uid() = user_id`, private Storage bucket `private-media`)
- **PWA:** `public/manifest.webmanifest` + `public/sw.js` (offline caching & home-screen install shortcuts for `/`, `/widget`, and `/planner`)
- **Desktop Widget:** Tauri v2 (`src-tauri/`) — frameless, transparent, always-on-top compact pink glass card (`360×480`) with system tray menu

---

## 📁 Project Structure

```text
├── public/
│   ├── icon.svg
│   ├── manifest.webmanifest
│   ├── sw.js
│   └── _redirects
├── src/
│   ├── components/
│   │   ├── home/          # LivingSkyHero, HabitTilesGrid, PouringWaterCard, GrowthTreeCard, BreatheCard, ReadingShelfCard
│   │   ├── shell/         # AppShell, GlobalSearchModal, QuickAddModal
│   │   └── ui/            # EditorialPrimitives (WashiTape, SpiralRingRow, WaxSealStamp, RibbonBookmark, PolaroidCard), PrivatePhotoGallery
│   ├── context/           # AppContext (Supabase session, profile, settings, theme/motion preferences)
│   ├── lib/               # supabase.ts, bootstrap.ts, calendar2027.ts, dateIst.ts, navigation.ts, storage.ts
│   ├── pages/             # All 23 routes including HomePage, PlannerPage, CalendarPage, DesktopWidgetPage, StylePreviewPage
│   └── types/             # database.ts
├── src-tauri/             # Tauri v2 Windows Desktop Widget Rust crate
├── supabase/
│   └── migrations/
│       ├── 0001_initial_schema.sql
│       └── 0002_reading_shelf.sql
├── SPEC.md                # Full product & technical specification
├── PROGRESS.md            # Phase-by-phase progress checklist
└── vercel.json            # SPA route rewrites for Vercel
```

---

## 🚀 Local Setup

### 1. Prerequisites
- Node.js 18+ and `npm`
- A Supabase project

### 2. Database Setup
Run both SQL migrations in your **Supabase SQL Editor** in order:
1. [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)
2. [`supabase/migrations/0002_reading_shelf.sql`](supabase/migrations/0002_reading_shelf.sql)

### 3. Environment Variables
Copy `.env.example` to `.env.local` and fill in your public Supabase credentials *(never put `service_role` or secret keys in the client app)*:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

### 4. Run Locally
```bash
npm install
npm run dev
```

Build for production:
```bash
npm run build
```

---

## 🌐 Deploying & Adding to Home Screen

1. Deploy this repository to **Vercel**, **Netlify**, or **Cloudflare Pages** (build command: `npm run build`, output directory: `dist`).
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your hosting provider's Environment Variables.
3. Add your live `https://...` URL to **Supabase → Authentication → URL Configuration → Site URL & Redirect URLs**.
4. Open your deployed site (or `/widget`) in Chrome, Edge, or Safari and choose **Install App / Add to Home Screen**.

---

## 🪟 Windows Desktop Widget (Tauri v2)

To run or package the floating always-on-top Windows desktop widget (`/widget`):
1. Install [Rust (`rustup`)](https://rustup.rs/) and the `@tauri-apps/cli` dev dependency.
2. Run in development mode:
   ```bash
   npx tauri dev
   ```
3. Build the Windows `.msi` / `.exe` installer:
   ```bash
   npx tauri build
   ```
