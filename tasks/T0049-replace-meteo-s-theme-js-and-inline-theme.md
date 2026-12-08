---
id: T0049
owner: "@claude"
session: claude-20261208-f0d223
needs: []
branch: task/T0049-replace-meteo-s-theme-js-and-inline-theme
worktree: .plan/work/T0049-replace-meteo-s-theme-js-and-inline-theme
status: completed
started_at: "2026-12-08T10:46:29Z"
ended_at: "2026-12-08T11:22:05Z"
review: agent
preview: none
protocol: standard
usage:
  worker: {turns: 2, duration_s: 1339.0, input: 152, output: 61093, cache_read: 11629181, cache_write: 178447}
  review: {turns: 2, duration_s: 746.9, input: 292808, output: 29643, cache_read: 4485717}
review_status: approved
review_round: 2
review_requested_at: "2026-12-08T11:15:34Z"
review_session: antigravity-20261208-2c1213
work_duration: 2136.0
reviewed_by: "@gemini"
completion-commit: dea1236410de263613599c0be7a5b14eabf90076
---
# T0049: Replace meteo's theme.js and inline theme boot with the shared theme-boot and theme-switch modules

## Goals
Replace `js/theme.js` and the inline pre-paint script in `index.html` with the vendored `theme-boot.js` and `theme-switch.js`.
Keep the `?theme=` and `?theme-color=` URL parameters, the stored settings, and the `data-accent` attribute.
Migrate stored theme settings, so existing users keep their choice.
Keep the `theme-color` meta values in sync with the look.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [x] **[Read]**      Read theme-boot.js, theme-switch.js, theme.js, params.js, and the inline boot script.
- [x] **[Decide]**    Decide how the URL parameters and the accent setting map onto the shared modules.
- [x] **[Implement]** Author tests for boot, stored-setting migration, URL parameters, and the theme-color meta.
- [x] **[Verify]**    Run the new tests and confirm they fail before the switch.
- [x] **[Implement]** Switch to the shared modules, delete theme.js, and regenerate the service worker.
- [x] **[Verify]**    Run `python scripts/devops.py check` and the browser suites.
- [x] **[Doc]**       Update CHANGELOG.md and the visual style guide.
- [x] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.

- [2026-12-08] **[Decide]**
  Read shared theme modules and meteo theme code; chose a split design with two classic boot scripts and a settings radio switch.
  - theme-boot cannot read meteo_preferences JSON, so a migration script runs first.
  - System theme needs dark tokens under a prefers-color-scheme media query.
  - Theme changes apply and save at once; accent keeps preview and save.

- [2026-12-08] **[Implement]**
  Switched to shared theme-boot and theme-switch, deleted theme.js, regenerated sw.js; check, vitest, and browser suites pass.
  - Added theme-migrate, boot-params, theme-color, theme-setup modules and System dark CSS.

- [2026-12-08] **[Verify]**
  Ran devops check, lint, and browser suites; all exit 0; output recorded in validation-proof.md.

- [2026-12-08] **[Doc]**
  Updated both changelogs, README, and the visual style guide with a Theme section.

- [2026-12-08] **[Read]**
  Read theme-boot.js, theme-switch.js, theme.js, params.js, and the inline boot script.

- [2026-12-08] **[Implement]**
  Authored tests/theme.test.js and updated accent, shell, and form tests for boot, migration, URL overrides, and theme-color.

- [2026-12-08] **[Verify]**
  Ran tests/theme.test.js before the switch; it failed because the shared-module wiring did not exist.

- [2026-12-08] **[Decided]**
  Settings theme applies and stores at once through the shared switch, while the accent keeps preview and save.
  - The package key meteo.theme replaces meteo_preferences.theme.
  - The key test now allows meteo.theme.

- [2026-12-08] **[Review]**
  Round 1 requested (mode: agent).

- [2026-12-08] **[Review]**
  Round 1 rejected by @gemini: The core theme migration and shared-module integration (`theme-boot.js`, `theme-switch.js`, `theme-migrate.js`, `boot-params.js`, `theme-color.js`, `theme-setup.js`, System dark CSS mirror, service worker regeneration,.
  - Findings: [review-findings-1.md](T0049-replace-meteo-s-theme-js-and-inline-theme/review-findings-1.md).

- [2026-12-08] **[Implement]**
  Removed the bare label rule leaking margin and weight into segmented options; added a browser assertion, regenerated sw.js, and reran all checks.
  - Review round 1 blocking defect fixed.
  - Style guide now names the segmented theme switch.

- [2026-12-08] **[Review]**
  Round 2 requested (mode: agent).

- [2026-12-08] **[Review]**
  Round 2 approved by @gemini: Approved.
  - Findings: [review-findings-2.md](T0049-replace-meteo-s-theme-js-and-inline-theme/review-findings-2.md).

- [2026-12-08] **[Complete]**
  Task completed successfully.

