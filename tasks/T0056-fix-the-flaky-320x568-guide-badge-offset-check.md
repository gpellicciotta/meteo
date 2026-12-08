---
id: T0056
owner: "@claude"
session: claude-20261208-2b83eb
needs: []
branch: task/T0056-fix-the-flaky-320x568-guide-badge-offset-check
worktree: .plan/work/T0056-fix-the-flaky-320x568-guide-badge-offset-check
status: active
started_at: "2026-12-08T19:43:21Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0056: Fix the flaky 320x568 guide badge offset check in forecast-browser.mjs, which fails about half the runs on main

## Goals
Find why the check `ten badges sit on their elements at 320x568` in `tests/forecast-browser.mjs` fails in about half the runs, then fix the cause.
It fails with a constant 52.8 px offset and passes with 0.0 px; an isolated probe of the About view never reproduces it.
`positionBadges` in `js/guide.js` runs only from a ResizeObserver on the sample, which may miss layout changes that keep the sample's size.
Decide whether it is an app bug, where users see misplaced badges, or a test race, and fix that side.
Do not add retries or widen the 2 px tolerance.
Completion check: ten consecutive runs of `node tests/forecast-browser.mjs` pass.

## Task Execution Steps
- [ ] **[Read]**      Read the guide scenario of forecast-browser.mjs and positionBadges in guide.js; see the Read log entry.
- [ ] **[Implement]** Author a failing test that reproduces the stale badge offset deterministically, without repeated runs.
- [ ] **[Verify]**    Run the new test and confirm it fails with the 52.8 px offset.
- [ ] **[Decide]**    Record whether the cause is in the app or in the test, with the evidence.
- [ ] **[Implement]** Fix the cause, in the app or in the test's wait for a settled layout.
- [ ] **[Verify]**    Run `node tests/forecast-browser.mjs` ten times in a row and record every result.
- [ ] **[Verify]**    Run `python scripts/devops.py check`.
- [ ] **[Doc]**       Update CHANGELOG.md when the app changed.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.

- [2026-12-08] **[Read]**
  Reproduced in 2 of 4 runs: badge offset 52.8px at 320x568 only, else 0.0px. Isolated probe never reproduces it.
  - positionBadges runs only from a ResizeObserver on the sample.
  - Offsets are stale for under 50 ms after a resize.

