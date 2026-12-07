# StudySprint — Smart Study Planner

## Build
- Replace the home placeholder with a mobile-first study dashboard in the requested crisp indigo-and-slate style.
- Keep sessions and the editable weekly goal in browser localStorage only; ship with five fictional sessions from the last seven days and a reload-samples action when empty.
- Implement session entry and strict inline validation, confidence ratings, newest-first history with edit/delete, subject/date filters, and search.
- Derive the rolling seven-day totals, goal progress, weakest subject, subject-time chart, inactivity reminders, and target-gap message from current data so all views update together.
- Add route-specific page metadata and tests for rolling-week and validation/business rules.

## Technical details
- Use React state with a hydration-safe localStorage read/write effect; no login, backend, or network persistence.
- Keep pure date/statistics/validation helpers separate from the page so calculation rules can be tested.
- Use existing Shadcn controls and Recharts where suitable; update the global semantic tokens in `src/styles.css`.
