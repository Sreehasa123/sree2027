# MY 2027: The Year of Becoming — Product & Technical Specification

> "Romanticize your routine. Build your dreams. Become her."

## Overview
Build **"MY 2027: The Year of Becoming"**, a private life and placement planner (web application, offline PWA, and mandatory Tauri v2 Windows desktop widget).

## Working Rules
- One phase at a time. Never drop a requirement; list unfinished work in `PROGRESS.md`.
- No fake data, placeholder buttons or invented facts. Never pre-mark anything done.
- Test in the browser and show screenshots. Say honestly what is untested.
- React, TypeScript, Vite, Tailwind, Framer Motion, Lucide, Supabase (login + Row Level Security, no secret keys in the app), Tauri v2.
- Timezone `Asia/Kolkata`. Store calendar days as `YYYY-MM-DD`.

## Profile (ME — editable)
- **Name**: Mandalapu Gnana Sreehasa
- **Education**: B.Tech CSE (AI & ML), Vignan's Foundation for Science, Technology and Research, 2024–2028, third year, CGPA 8.09
- **Goal**: AI/ML Engineer, preparing for placements
- **GitHub**: `Sreehasa123`
- **Birthday**: 3 October; turns 20 in 2027

## Design System: Minimal Soft-Girl Gen-Z Editorial
- **Palette**:
  - Cream: `#FFF9F5`
  - Powder pink: `#FBE4EA`
  - Blush: `#F4B8C8`
  - Lilac: `#D9CCF1`
  - Cherry: `#B3163B`
  - Rose gold: `#B76E79`
  - Plum text: `#3A2432`
- **Typography**:
  - Headings: `Fraunces`
  - Body: `DM Sans`
  - Personal notes: `Caveat`
- **Layout & Aesthetics**:
  - 8px spacing grid, rounded cards, soft shadows, generous white space, polaroid photos, washi-tape accents
  - One floating effect per screen (butterflies, stars or flowers)
  - Smooth transitions, progress rings, confetti for real wins
  - Light and soft dark themes
  - Optional music, decoration toggle, reduced motion, responsive, kind empty states
  - Warm copy, never guilt-tripping

## Navigation
- Home
- Calendar
- Journal
- DSA
- Glow-Up
- Projects
- Career
- Hackathons
- Achievements
- NSS Diaries
- Leadership
- Research
- Academics & Placement
- Personal Development
- Memories
- Monthly/Weekly Planner
- Ideologies
- Birthday & Bucket List
- 2027 Yearbook
- Settings
- Life Unlocked
- Global search and `"+"` quick add

## Feature Specifications

### 1. Home
- Greeting: `"HELLO, SREEHASA! 🎀"`
- Current date, weekday, live clock (`Asia/Kolkata`)
- Day number of 2027, days left in 2027, birthday countdown
- Rotating motivation
- Quote/banner: `"Little progress every day. A completely different me by December."`
- Daily progress ring
- Summary cards for:
  - DSA
  - Water
  - Skincare
  - Sleep
  - Study
  - Habits
  - Projects
  - Career
  - NSS
  - Journal
- `"your little wins today"`
- Upcoming reminders

### 2. Calendar (Most Important)
- All 365 days of 2027, with Year / Month / Week views
- 1 Jan 2027 is Friday; February 2027 has 28 days
- Controls: Previous, Next, Today, date search, filters, coloured activity markers
- Every date opens a dedicated day page containing:
  - Journal (multiple notes)
  - What I did
  - Learned
  - DSA
  - Study
  - Water
  - Skincare
  - Sleep
  - Projects
  - Applications
  - NSS
  - Hackathons
  - Achievements
  - Memories
  - Mood
  - Photos
  - Tomorrow's priorities
- Shares records directly with the individual trackers (single source of truth via `YYYY-MM-DD`)

### 3. End of Day & Journal
- At 9:30 PM (editable reminder time), prompt: `"what did you do today?"` with mood, one win, and tomorrow's top 3 priorities
- Optional long diary with prompts:
  - Happy moment
  - Accomplishment
  - Learning
  - DSA
  - Project
  - Self-care
  - Career
  - Gratitude
  - Improvement
- Auto-save and manual save
- Edit and delete with confirmation
- Images, tags, search, date filters, monthly summaries, yearly archive

### 4. Placements and Academics
- Editable 2027 roadmap
- Tracked areas: Aptitude, DBMS, OS, CN, OOP, SQL, Python, ML, Deep Learning, Agentic AI, Resume, LinkedIn, GitHub, Communication, Mock Interviews, Company eligibility and rounds
- Academics: CGPA, backlogs, attendance, exams

### 5. DSA (Striver A2Z)
- Topics: Basics, Sorting, Arrays, Binary Search, Strings, Linked Lists, Recursion, Bit Manipulation, Stack/Queue, Sliding Window/Two Pointers, Heaps, Greedy, Binary Trees, BST, Graphs, DP, Tries
- Per problem fields: name, topic, link, difficulty, status (`Not Started` / `Attempted` / `Solved` / `Needs Revision`), dates, time spent, notes, mistakes, approach, revision date
- Manual add and CSV import (do not invent the problem list)
- Daily/weekly/monthly targets, totals, streak, revision queue, activity heatmap
- Encouraging copy: `"One problem today is better than zero."`

### 6. Career (Applications & Opportunities)
- Fields: company, role, link, applied date, deadline, follow-up date, assessment date, interview date, result, notes
- Statuses: `Interested`, `Preparing`, `Applied`, `Assessment`, `Interview`, `Selected`, `Rejected`, `No Response`
- Date-based reminders (e.g., `"you applied for X at Y on Z, follow up today"`)
- Browser notifications only with explicit user permission
- Edit and mark reminders complete

### 7. Glow-Up (Wellness & Self-Care)
- Water: daily goal, one-tap and custom add, animated glass, weekly and monthly charts
- AM skincare: cleanse, moisturise, sunscreen
- PM skincare: cleanse, moisturise, custom steps
- Skincare details: products, skin condition, acne, texture, notes
- Wellness metrics: sleep, exercise, screen time, mood, energy
- Monthly reflection
- Note: No medical claims

### 8. Life Unlocked
- Editable checklist, initially unticked, each item supporting date unlocked and photo:
  - First internship and offer
  - Clear all subjects
  - Certification
  - Hackathon
  - Stage talk
  - Live app
  - Resume
  - Open-source contribution
  - Mock interview
  - Referral
  - Budget
  - Savings
  - First income
  - Gift for parents
  - Cook a meal
  - Bank task
  - Organise documents
  - First aid
  - Independent trip
  - Learn to drive or ride
  - Health check-up
  - Digital detox
  - Say no kindly
  - New hobby
  - Read a book
  - Family photo
  - Watch a sunrise

### 9. History (Separate from 2027, Editable, Blanks Stay Blank)
- **Projects**:
  - Autonomous AI Lab Assistant Using Deep Learning
  - AI Fashion Design Generator
  - AI Pattern Generator
  - Secret Santa, Sorted
  - Campus Job Finding Agent
  - Intelligent Timetable Generator
  - HackPilot
- **Research**:
  - `"Final Shot Prompting: Structured Single-Pass Prompt Engineering Framework"`
  - SCIS 2026 presentation: `"Final Shot Prompting: A Completeness-Driven Framework for Structured AI Code and UI Generation"`, 3rd International Conference on Sustainable Computing and Intelligent Systems, University of Canberra, 21–22 November 2026
- **NSS Roles**:
  - Chief Organizer, Coordinator, department leadership, volunteering, village awareness, event planning, student coordination, public awareness
- **NSS Activities**:
  - Ethics on AI
  - Awareness on Organic Farming
  - Safe Water, Healthy Village
  - Mosquito-Free Village
  - Awareness on Emerging AI Technologies
  - AI for Disaster Management and Early Warning
  - Bringing AI to Villages
  - PCOD Awareness
  - YOGA GRAM – Building a Healthy Village
  - AI Yuva Shakti – Introducing Career Opportunities in AI to Rural Youth
  - *(Note: The last two — YOGA GRAM and AI Yuva Shakti — were planned 22 Dec 2026, postponed to 23 Dec, 1:30–3:30 PM, Angalakuduru; status `"confirm outcome"`)*
- **Leadership**:
  - NSS Chief Organizer, NSS Coordinator, ACSE Chief Organizer, Dance Club Coordinator, VISIT Technical Competitions Coordinator
- **Dance Memories**:
  - Mahosthav, Bala Mahosthav, coordination, teaching juniors, choreography

### 10. 2027 Records
- **Projects**: description, problem, tech stack, start/end dates, GitHub link, live link, screenshots, status (`Idea`, `Planning`, `In Development`, `Testing`, `Completed`, `Deployed`), challenges, lessons, improvements; gallery, timeline, monthly progress, tech chart, yearly report
- **NSS Diaries (`"MY NSS DIARIES — LEADERSHIP, SERVICE & MEMORIES"`)**: `"+ ADD NEW NSS ACTIVITY"` button; name, date, village, category (`Village`, `Health`, `Technology`, `Environment`, `Community`, `Event Organisation`, `Leadership`, `Volunteering`, `Other`), objective, description, responsibilities, participants, team, photos, posters, reports, outcomes, achievements, experience, lessons; yearly report
- **Leadership**: events, responsibilities, participants, collaborations, challenges, lessons, photos, achievements
- **Hackathons**: name, date, team, problem, submission, tech, position, prize, certificate, experience, lessons
- **Achievements, Research & College Events**: Achievement wall (talks, publications, competitions, awards, certifications, milestones), certificates, research journal, college events

### 11. Growth, Memories, Plans, Ideologies, Birthday & Yearbook
- **Personal Development (Monthly Self-Ratings)**: technical, English, vocabulary, speaking, confidence, networking, fashion, styling, UI/UX, Canva, Figma, photography, discipline, time, independence, self-respect, emotional growth
- **Memories**: friends, family, college, dance, travel, special days, photos, outfits, `"things that made me smile"`
- **Monthly / Weekly Planner**:
  - 12 monthly pages: goals, academics, DSA, self-care, projects, internships, NSS, money, personal, dates, achievements, reflection
  - Weekly pages: priorities, DSA, study, projects, personal, wins, improvements
- **Ideologies (editable)**:
  - Independence, make parents proud, consistency, no comparing, self-appreciation, celebrate small wins, balance, keep learning, express myself, make memories, explore, build independently, lead and collaborate, enjoy college, grow in every way
  - `"The Girl I'm Becoming"`: beliefs, non-negotiables, boundaries, dreams, fears, lessons, promises
- **Birthday & Bucket List**:
  - Special 3 October page, countdown, confetti, photos, achievements, bucket list, experiences before 20, journal, letter to future self
- **2027 Yearbook (`"LOOK HOW FAR I'VE COME"`)**:
  - Computed from real data only: totals for DSA, projects, applications, interviews, hackathons, achievements, skills, NSS, leadership, water, skincare, growth, memories, photos, lessons
  - `"TO THE GIRL WHO STARTED 2027..."`
  - PDF export

### 12. Windows Desktop Widget (Mandatory, Not a PWA)
- Tauri v2 desktop app: compact resizable pink glass card
- Displays: date, clock, day of year, days left, birthday countdown, DSA, water, skincare, priority, next reminders, motivation
- Quick actions: quick water, write my day, `"OPEN MY PLANNER"`
- Behaviour: draggable, remembers position, always-on-top toggle, system tray, optional launch at startup, works without the browser, syncs with the web app (Supabase)
- *(Android home widget is a later native phase)*

### 13. Quality & Cross-Cutting Requirements
- Persistent data in Supabase with Auth + Row Level Security (no secret keys in the client)
- Private photo uploads (Supabase Storage with private bucket & signed URLs/RLS)
- Search, filter, and sort across modules
- Export (JSON/CSV/PDF yearbook), backup & restore
- Offline PWA support
- Loading and error states, consistent alignment, zero horizontal/layout overflow

## Phased Delivery Plan
- **P1**: Design system, Supabase login + database schema + RLS, app shell & navigation
- **P2**: Home, 2027 Calendar (365 days), End-of-Day & Journal *(target: ready before 1 January 2027)*
- **P3**: DSA (Striver A2Z + CSV import), Placements & Academics, Career tracker
- **P4**: Glow-Up, Life Unlocked, Monthly/Weekly Planners & Personal Development
- **P5**: History & 2027 Records (Projects, NSS Diaries, Leadership, Hackathons, Achievements, Research), Memories, Ideologies, Birthday & Bucket List, 2027 Yearbook (PDF export)
- **P6**: Offline PWA & Tauri v2 Windows Desktop Widget
- **P7**: End-to-end verification of all features, web-widget sync, restart persistence, deployment & Windows installer
