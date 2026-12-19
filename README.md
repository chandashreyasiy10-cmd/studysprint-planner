<div align="center">

# StudySprint — Smart Study Planner

**A clean, mobile-first student study tracker built for the IAIB 2026 Buildathon (BUILD — Education Track).**  
Log study sessions, monitor rolling 7-day progress against a weekly study goal, identify weak subjects early, and stay focused for upcoming exams — **100% client-side with zero login, zero backend, and zero API keys.**

![React](https://img.shields.io/badge/React-TypeScript-20232A?style=flat&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Mobile--First_UI-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![TanStack Start](https://img.shields.io/badge/TanStack_Start-Vite-FF4154?style=flat&logo=vite&logoColor=white)
![Storage](https://img.shields.io/badge/Storage-Browser_localStorage-10B981?style=flat)
![Auth](https://img.shields.io/badge/Access-No_Login_Required-6366F1?style=flat)

<br />

**[Live Deployed App](https://studysprint-planner-sigma.vercel.app)** &nbsp;·&nbsp; **[Demo Walkthrough Video (Google Drive)](https://drive.google.com/file/d/1TIDwTDl9Fe419xOdLqz1EJtzbeSq1WpI/view?usp=drivesdk)** &nbsp;·&nbsp; **[GitHub Repository](https://github.com/chandashreyasiy10-cmd/studysprint-planner)**

</div>

---

## Overview

Students preparing for board and competitive examinations often lose track of actual weekly study hours, repeatedly revise comfortable subjects while neglecting weaker ones, and abandon complex productivity apps that force account creation.

**StudySprint** removes that friction. It opens instantly on smartphones and laptops without sign-up, comes pre-loaded with realistic sample sessions from the last 7 days so the analytics dashboard is immediately useful, and persists every update locally in the browser.

---

## Core & Bonus Features

| Module | Feature | Implementation Highlights |
| :--- | :--- | :--- |
| **F1** | **Add Study Session & Validation** | Controlled DatePicker, standard subjects plus a dedicated **Custom Subject** input, mandatory **Topic** field, Minutes Studied, and a 1–5 Confidence Rating with clear inline error messages. |
| **F2** | **Client-Side Persistence & Sample Data** | Automatically saves sessions, weekly goal, exam countdown, and theme preference in `localStorage` across refreshes. Pre-loads 7-day sample logs on first visit and includes a **Load Sample Data** button. |
| **F3** | **Study History (Edit & Delete)** | Lists all logged sessions newest-first with subject, topic, date, duration, and confidence rating. Supports seamless inline-form editing and safe deletion with instant dashboard recalculation. |
| **F4** | **Search & Multi-Filters** | Real-time keyword search across both **Subject** and **Topic**, Subject dropdown filter, From/To DatePicker range filter, and a one-tap **Clear Filters** reset. |
| **F5** | **Rolling 7-Day Dashboard & Chart** | Strictly evaluates the **last 7 days (today + previous 6 days)** across 4 summary cards (**Total Study Time**, **Weekly Goal Progress %**, **Weakest Subject** by lowest average confidence, and **Sessions Logged**) plus an interactive subject-wise **Recharts** bar chart. |
| **F6** | **Dynamic Smart Alerts** | Top alert banners that automatically flag subjects not studied recently and report remaining weekly study hours (or a goal-met celebration state) in real time. |
| **Bonus** | **Customizable Exam Countdown** | Editable target exam name (default: *HS Board Exam*) and date displaying exact remaining days — or elapsed days after the exam date. |
| **UX** | **Streak, Peer Pace & Theme Toggle** | Daily **Study Streak** indicator, weekly **Peer Study Pace** benchmark, and persistent **Light / Dark Mode** toggle designed for distraction-free mobile and desktop use. |

---

## Engineering & Edge-Case Refinements

- **Strict Weekly Goal Limits (`1–168` hours):** Blocks impossible goals (such as `0`, `300`, or `600` hours) with clear inline feedback and safely falls back to the default goal if out-of-range legacy values exist in `localStorage`.
- **Reliable Custom Subject State:** Uses dedicated state management so selecting *Custom Subject* keeps the text field open cleanly while typing, clearing, or editing an existing custom-subject entry.
- **Safe Edit-While-Deleting Flow:** Deleting a session that is currently loaded in Edit mode cleanly cancels editing and resets the form instead of locking the submit button.
- **Controlled DatePickers:** Selecting a date in the session form, exam countdown editor, or history filters immediately closes the calendar popover.
- **Accurate Past Exam Dates:** Computes absolute day counts after an exam date passes (e.g., *"5 days since exam"*) rather than clamping to `0`.
- **Backward-Compatible Topics:** Legacy sessions saved without a topic gracefully fall back to *"General study"* so existing user history never breaks.
- **Mobile Layout Polish:** Summary cards, Exam Countdown, Study Streak badges, and chart axes are tuned to prevent clipping or overlap on narrow smartphone viewports.

---

## Tech Stack & Libraries

| Category | Technologies Used |
| :--- | :--- |
| **Framework & Language** | React, TypeScript, TanStack Start (`@tanstack/react-router`), Vite |
| **UI & Styling** | Tailwind CSS, shadcn/ui (`Button`, `Calendar`, `Input`, `Popover`, `Select`), Lucide React |
| **Data Visualization & Dates** | Recharts, `date-fns` |
| **Storage Keys (`localStorage`)** | `studysprint.sessions.v1`, `studysprint.weekly-goal.v1`, `studysprint.exam.v1`, `studysprint.theme.v1` |

---

## Project Structure

- `public/` — Static assets
- `src/components/ui/` — Reusable UI primitives (`Button`, `Calendar`, `Input`, `Popover`, `Select`)
- `src/lib/study-planner.ts` — Rolling 7-day logic, validation rules, sample data & TypeScript types
- `src/routes/__root.tsx` — Root application shell
- `src/routes/index.tsx` — Main StudySprint dashboard, form, filters, chart & history UI
- `package.json` — Dependencies & build scripts
- `README.md` — Project documentation & AI usage disclosure

---

## Run Locally

No backend setup, environment variables, or API keys are required.

1. Clone the repository: `git clone https://github.com/chandashreyasiy10-cmd/studysprint-planner.git`
2. Navigate into the folder: `cd studysprint-planner`
3. Install dependencies: `npm install`
4. Start the development server: `npm run dev`

---

## AI Tools & Development Disclosure

In accordance with the **IAIB 2026 Buildathon** transparency guidelines, the following AI tools assisted during development:

| AI Tool | How It Was Used |
| :--- | :--- |
| **Lovable** | Initial application scaffolding, responsive UI/UX generation, and GitHub synchronization. |
| **Claude** | Code review and targeted TypeScript/React debugging (`1–168h` weekly goal validation, custom subject state, required topic field, controlled DatePickers, edit-delete edge case, and mobile spacing). |
| **Google Gemini** | Requirement auditing (F1–F6 + Bonus), edge-case QA testing guidance, and README documentation structure. |

---

## Submission Compliance Checklist

- [x] Public GitHub repository with documented `README.md`
- [x] Zero login, zero sign-up, zero backend server
- [x] No API keys, secrets, or personal details in code
- [x] Verified in Incognito mode on both mobile and desktop screens
- [x] Full data persistence across browser refreshes via `localStorage`
