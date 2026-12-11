# StudySprint topic, syllabus, and mobile refinements

## Build
- Keep the existing planner, theme switch, exam countdown, study streak, peer pace, and localStorage persistence intact.
- Add a required Topic field to session creation/editing, persist it with each session, show it in history, and include topic text in search; preserve earlier saved sessions with a neutral legacy topic.
- Add a compact Syllabus Progress tracker per standard and logged custom subject, with adjustable chapter totals, completed-chapter +/- controls, progress bars, and localStorage persistence.
- Add a sticky Overview / + Quick Log / History jump bar, place exam and streak side-by-side, and render Study History immediately after the quick-log area.
- Increase the chart’s left margin so longer hour/minute labels remain visible on narrow phones.

## Technical details
- Extend the existing pure study planner helpers and tests for required topics, topic search, legacy session restoration, and syllabus bounds.
- Reuse the current semantic subject colors and localStorage effects; introduce no login or backend.
- Verify the updated flows at phone and laptop widths and confirm values survive refresh.
