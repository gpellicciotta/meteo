---
id: T0050
owner: "@claude"
needs: []
branch: task/T0050-replace-the-install-code-in-pwa-js-with
worktree: .plan/work/T0050-replace-the-install-code-in-pwa-js-with
status: active
started_at: "2026-12-08T09:27:04Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0050: Replace the install code in pwa.js with the shared install-prompt module

## Goals
Replace the `beforeinstallprompt`, `appinstalled`, and button handling in `js/pwa.js` with the vendored `attachInstallPrompt`.
Keep the install button hidden until installable, and its translated label.
Delete the replaced code and its tests, keeping the offline indicator and update toast code.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [ ] **[Read]**      Read install-prompt.js, the install code in pwa.js, and tests/pwa.test.js.
- [ ] **[Implement]** Author tests for the installable, installed, and standalone states through the shared module.
- [ ] **[Verify]**    Run the new tests and confirm they fail before the switch.
- [ ] **[Implement]** Switch to attachInstallPrompt and delete the replaced code.
- [ ] **[Verify]**    Run `python scripts/devops.py check` and the update browser scenario.
- [ ] **[Doc]**       Update CHANGELOG.md.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.
