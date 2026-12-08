---
id: T0057
owner: "@claude"
session: claude-20261208-0b8e93
needs: []
branch: task/T0057-move-focus-to-the-forecast-region-after-the
worktree: .plan/work/T0057-move-focus-to-the-forecast-region-after-the
status: completed
started_at: "2026-12-08T18:55:47Z"
ended_at: "2026-12-08T19:09:37Z"
review: agent
preview: none
protocol: standard
usage:
  worker: {turns: 1, duration_s: 558.3, input: 56, output: 19306, cache_read: 2359058, cache_write: 108172}
  review: {turns: 1, duration_s: 225.8, input: 116590, output: 14510, cache_read: 1223337}
review_status: approved
review_round: 1
review_requested_at: "2026-12-08T19:05:45Z"
reviewed_by: "@gemini"
review_session: antigravity-20261208-8d75fe
work_duration: 829.9
completion-commit: 62afc2c79440af7b10e90ee0ce0bb1941aed4690
---
# T0057: Move focus to the forecast region after the user picks a new place, so Narrator reads the new prediction at once

## Goals
After the user picks a new place and its forecast shows, focus the forecast region, so Narrator announces the new prediction at once.
Cover choosing a place from the list, a single search result, and the current location button.
Do not move focus on start-up, background refreshes, language or unit changes, or when the saved forecast shows offline.
Move focus only after the forecast has rendered, and keep the focus ring visible.
The user verifies with Narrator in Edge; T0055 records it.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [x] **[Read]**      Read forecast-view.js, app.js, and every path that shows a forecast for a new place.
- [x] **[Implement]** Author tests: focus moves for each user-initiated path and stays put for refresh, start-up, and settings.
- [x] **[Verify]**    Run the new tests and confirm they fail before the change.
- [x] **[Implement]** Focus the forecast region after a user-picked place renders its forecast.
- [x] **[Verify]**    Run `python scripts/devops.py check` and the forecast browser suite.
- [x] **[Doc]**       Update CHANGELOG.md and the visual style guide.
- [x] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.

- [2026-12-08] **[Implement]**
  Added js/forecast-view.js focus option for place choice, submitted search, and current location, plus tests/forecast-focus.test.js and browser checks.

- [2026-12-08] **[Verify]**
  Devops check passes; forecast browser suite stops at a badge-offset check that also fails on main. See validation-proof.md.

- [2026-12-08] **[Read]**
  Read forecast-view.js and every path that loads a forecast: list pick, submitted search, current location, start-up, refresh, language and settings.

- [2026-12-08] **[Doc]**
  Updated CHANGELOG.md, CHANGELOG.nl.md, and the visual style guide with the focus behavior.

- [2026-12-08] **[Decide]**
  Chose an explicit focus option on loadForecast, since start-up and refresh share the same load path.

- [2026-12-08] **[Review]**
  Round 1 requested (mode: agent).

- [2026-12-08] **[Review]**
  Round 1 approved by @gemini: Approved.
  - Findings: [review-findings-1.md](T0057-move-focus-to-the-forecast-region-after-the/review-findings-1.md).

- [2026-12-08] **[Complete]**
  Task completed successfully.

