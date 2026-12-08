# StudySprint UI and widget upgrade

## Build
- Preserve all existing study-session, goal, alert, chart, history, filter, validation, and localStorage behavior.
- Add an accessible light/dark switch with a readable deep-slate dark palette, compact two-by-two summary cards on phones, pastel subject badges, compact history cards with top-right actions, and a small-screen-safe subject chart.
- Add localStorage-backed exam name/date settings with a 90-day default countdown.
- Derive a supportive current study streak from saved session dates and provide a one-day freeze state without changing the saved study history.
- Show a rolling seven-day leaderboard for the user and Aarav (14h), Diya (11h), and Kabir (8h), with live rank and next-classmate gap.
- Keep all added data in the browser; no login or backend.

## Technical details
- Extend the existing pure planner helpers and tests for streak and pace calculations; keep browser storage access inside effects and event handlers.
- Add semantic theme tokens for both color schemes and subject badges, and test the core calculations with exact values.
- Verify the live page at phone and laptop widths, including persistence after a reload.
