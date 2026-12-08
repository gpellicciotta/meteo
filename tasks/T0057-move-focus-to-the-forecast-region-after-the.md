---
id: T0057
owner: "@claude"
needs: []
branch: task/T0057-move-focus-to-the-forecast-region-after-the
worktree: .plan/work/T0057-move-focus-to-the-forecast-region-after-the
status: active
started_at: "2026-12-08T18:55:47Z"
ended_at: —
review: agent
preview: none
protocol: standard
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
- [ ] **[Read]**      Read forecast-view.js, app.js, and every path that shows a forecast for a new place.
- [ ] **[Implement]** Author tests: focus moves for each user-initiated path and stays put for refresh, start-up, and settings.
- [ ] **[Verify]**    Run the new tests and confirm they fail before the change.
- [ ] **[Implement]** Focus the forecast region after a user-picked place renders its forecast.
- [ ] **[Verify]**    Run `python scripts/devops.py check` and the forecast browser suite.
- [ ] **[Doc]**       Update CHANGELOG.md and the visual style guide.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.
