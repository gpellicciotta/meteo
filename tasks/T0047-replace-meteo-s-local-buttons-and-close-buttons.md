---
id: T0047
owner: "@claude"
session: claude-20261208-04b0af
needs: []
branch: task/T0047-replace-meteo-s-local-buttons-and-close-buttons
worktree: .plan/work/T0047-replace-meteo-s-local-buttons-and-close-buttons
status: active
started_at: "2026-12-08T11:22:24Z"
ended_at: —
review: agent
preview: none
protocol: standard
usage:
  worker: {turns: 2, duration_s: 1362.4, input: 124, output: 30243, cache_read: 6877053, cache_write: 127533}
  review: {turns: 1, duration_s: 331.2, input: 259404, output: 20128, cache_read: 5619843}
review_status: pending
review_round: 2
review_requested_at: "2026-12-08T11:51:14Z"
review_session: antigravity-20261208-ce3305
work_duration: 1488.8
---
# T0047: Replace meteo's local buttons and close buttons with the shared button and icon-button components

## Goals
Replace meteo's own `.btn-primary`, `.modal-close`, `.btn-current-location` and start-meta button styles with `button`, `icon-button`, and `link-button`.
Close buttons become icon buttons with the shared glyphs and accessible names.
Delete the replaced rules from `css/style.css`, keeping layout rules for the app's own areas.
Keep the forecast chart and guide visuals local.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [x] **[Read]**      Inventory every button in index.html and js against components.md button, icon-button, and link-button.
- [x] **[Implement]** Author tests that each control uses a shared component class and no removed class remains.
- [x] **[Verify]**    Run the new tests and confirm they fail before the switch.
- [x] **[Implement]** Switch the markup and scripts to the shared classes and delete the replaced CSS.
- [x] **[Visual]**    Capture before and after screenshots of the three screens in light and dark.
- [x] **[Verify]**    Run `python scripts/devops.py check` and the browser suites.
- [x] **[Doc]**       Update CHANGELOG.md and the visual style guide.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.

- [2026-12-08] **[Read]**
  Inventoried all nine buttons and the place choices; none needs link-button.

- [2026-12-08] **[Verify]**
  Added tests/buttons.test.js; 30 of 32 failed before the switch.

- [2026-12-08] **[Implement]**
  Switched markup, forecast-view.js, CSS and tokens to shared classes; regenerated sw.js.

- [2026-12-08] **[Visual]**
  Captured before and after screenshots with switch-proof.mjs; meta icons lose their filled circles.

- [2026-12-08] **[Verify]**
  devops.py check and three browser suites pass; proof in validation-proof.md.

- [2026-12-08] **[Doc]**
  Updated both changelogs and the visual style guide.

- [2026-12-08] **[Review]**
  Round 1 requested (mode: agent).

- [2026-12-08] **[Review]**
  Round 1 rejected by @gemini: The component switch itself is clean and meets the task goals: all ten HTML buttons and the dynamic place-choice buttons.
  - Findings: [review-findings-1.md](T0047-replace-meteo-s-local-buttons-and-close-buttons/review-findings-1.md).

- [2026-12-08] **[Verify]**
  Review round 1 rework: dark-blue focus test, stale comment, close-button edge fixed; read log's nine buttons is a typo for ten.

- [2026-12-08] **[Review]**
  Round 2 requested (mode: agent).

