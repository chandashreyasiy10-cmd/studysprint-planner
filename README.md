# StudySprint Planner

Build a clean, modern, mobile-first web application called "StudySprint — Smart Study Planner" for students. It must work smoothly on both small phone screens and laptops.



STRICT TECHNICAL RULES:

- NO login, NO sign-up, NO backend server.

- Save all data in browser localStorage so entries and weekly goals persist after refresh.

- Pre-load 5 realistic fictional sample study logs from the last 7 days (e.g., Maths, Physics, Chemistry, Biology, English) so the dashboard looks alive immediately, with a "Load Sample Data" button if the user clears everything.



MANDATORY FEATURES:

1. Goal & Dashboard (F5):

- Allow the user to set/edit a "Weekly Study Hours Goal" (default: 10 hours).

- Define "This week" strictly as the last 7 days (today + the previous 6 days).

- Show 4 clean summary cards:

  a) Total hours studied in the last 7 days

  b) Weekly goal progress bar with percentage

  c) Weakest subject (calculated from the lowest average confidence rating)

  d) Total sessions logged this week

- Include a clean interactive bar chart showing Study Time (in hours/minutes) per Subject for the last 7 days.



2. Smart Alerts Section (F6):

- Show at least 2 dynamic alert banners at the top of the dashboard that update immediately when data changes:

  a) Date-based inactivity alert: Check if any logged subject (or Science/Physics) hasn't been studied in 3 or more days, and show e.g. "You haven’t studied [Subject] for [X] days. Time to revise it!" (This alert must disappear or update immediately when a recent session for that subject is added).

  b) Weekly target gap alert: Calculate remaining hours for the last 7 days and show e.g. "You’re [X] hours short of this week’s target." (Or a congratulatory message if the goal is met).



3. Add Study Session Form (F1):

- Fields: Date (date picker, default today), Subject (dropdown with Maths, Physics, Chemistry, Biology, Science, English, History + option to type custom subject), Minutes Studied (number), Confidence Rating (1 to 5 interactive stars or buttons).

- Strict validation: Reject blank fields, zero or negative minutes, and future/impossible dates with clear red inline error messages.



4. Saved History, Edit & Delete (F2 & F3):

- Show all saved study logs sorted newest first.

- Every entry must have working "Edit" and "Delete" buttons. Editing or deleting must immediately recalculate all dashboard totals, charts, progress bars, and smart alerts.



5. Filter & Search (F4):

- Above the history list, include a Search box (by subject), a Subject filter dropdown, and a Date Range filter (From Date – To Date) with a "Clear Filters" button.



DESIGN:

- Sleek, distraction-free student UI with a crisp light/dark-friendly indigo and slate color palette, clear typography, rounded cards, and easy-to-tap buttons for mobile screens.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/99e0a1c7-7349-4e47-88e3-f90b33c03243).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
