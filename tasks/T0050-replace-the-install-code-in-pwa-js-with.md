---
id: T0050
owner: "@claude"
session: claude-20261208-f69256
needs: []
branch: task/T0050-replace-the-install-code-in-pwa-js-with
worktree: .plan/work/T0050-replace-the-install-code-in-pwa-js-with
status: completed
started_at: "2026-12-08T09:27:04Z"
ended_at: "2026-12-08T09:37:42Z"
review: agent
preview: none
protocol: standard
usage:
  worker: {turns: 1, duration_s: 412.9, input: 60, output: 12123, cache_read: 2389434, cache_write: 67683}
  review: {turns: 1, duration_s: 173.7, input: 89872, output: 10282, cache_read: 815751}
review_status: approved
review_round: 1
review_requested_at: "2026-12-08T09:34:44Z"
reviewed_by: "@gemini"
review_session: antigravity-20261208-0df805
work_duration: 643.1
completion-commit: c8b346a0e6ce01b941d1af6e1b70ae84f8b2e0cd
---
# T0050: Replace the install code in pwa.js with the shared install-prompt module

## Goals
Replace the `beforeinstallprompt`, `appinstalled`, and button handling in `js/pwa.js` with the vendored `attachInstallPrompt`.
Keep the install button hidden until installable, and its translated label.
Delete the replaced code and its tests, keeping the offline indicator and update toast code.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [x] **[Read]**      Read install-prompt.js, the install code in pwa.js, and tests/pwa.test.js.
- [x] **[Implement]** Author tests for the installable, installed, and standalone states through the shared module.
- [x] **[Verify]**    Run the new tests and confirm they fail before the switch.
- [x] **[Implement]** Switch to attachInstallPrompt and delete the replaced code.
- [x] **[Verify]**    Run `python scripts/devops.py check` and the update browser scenario.
- [x] **[Doc]**       Update CHANGELOG.md.
- [x] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.

- [2026-12-08] **[Implement]**
  Switched pwa.js to attachInstallPrompt, removed the replaced code, and precached the module in sw.js.
  - Dismissed prompt now hides button until a new event.

- [2026-12-08] **[Verify]**
  Check and update browser scenario passed; proof recorded.
  - 224 vitest tests, 48 unittest tests passed.

- [2026-12-08] **[Verify]**
  Recorded task outcomes.
  - Files touched: 3.
  - Lines touched: 127.
  - Reopenings: 0.

- [2026-12-08] **[Read]**
  Read install-prompt.js, pwa.js, app.js usage, and tests; no install tests existed.

- [2026-12-08] **[Verify]**
  New install tests failed before the switch.
  - 3 of 16 failed in pwa.test.js.

- [2026-12-08] **[Doc]**
  Added English and Dutch CHANGELOG entries under v1.3.1-pre.

- [2026-12-08] **[Review]**
  Round 1 requested (mode: agent).

- [2026-12-08] **[Review]**
  Round 1 approved by @gemini: Approved.
  - Findings: [review-findings-1.md](T0050-replace-the-install-code-in-pwa-js-with/review-findings-1.md).

- [2026-12-08] **[Complete]**
  Task completed successfully.

