# Working Rules — MY 2027: The Year of Becoming

1. **One phase at a time.** Never drop a requirement; list unfinished work in `PROGRESS.md`.
2. **No fake data, placeholder buttons, or invented facts.** Never pre-mark anything done. All blanks stay blank until entered by the user; computed stats/charts/yearbook numbers come strictly from real user records.
3. **Test in the browser and show screenshots.** Say honestly what is untested (and what was tested vs. unverified).
4. **Tech Stack**:
   - Frontend: React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React
   - Backend & Auth: Supabase (Authentication + PostgreSQL + Row Level Security + private Storage; never ship `service_role` or secret keys in the client app)
   - Desktop Widget: Tauri v2 (Windows compact resizable glass card, synced with Supabase)
5. **Timezone & Date Standards**:
   - All clocks, day-of-year calculations, countdowns, and end-of-day prompts use timezone `Asia/Kolkata` (`IST`, UTC+05:30).
   - Store all calendar days as ISO `YYYY-MM-DD` strings (`date` columns in PostgreSQL).
6. **Design & Tone Guardrails**:
   - Minimal soft-girl Gen-Z editorial aesthetic (`#FFF9F5` cream, `#FBE4EA` powder pink, `#F4B8C8` blush, `#D9CCF1` lilac, `#B3163B` cherry, `#B76E79` rose gold, `#3A2432` plum text; `Fraunces`, `DM Sans`, `Caveat`).
   - Warm, supportive copy—never guilt-tripping. No medical claims in Glow-Up.
   - Respect reduced motion, decoration toggles, light/soft-dark themes, and zero layout overflow.
