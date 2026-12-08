---
id: T0041
owner: "@claude"
needs: []
branch: task/T0041-replace-meteo-s-css-data-tooltip-and-title
worktree: .plan/work/T0041-replace-meteo-s-css-data-tooltip-and-title
status: active
started_at: "2026-12-08T10:06:13Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0041: Replace meteo's CSS data-tooltip and title tooltips with the package attachTooltip, so descriptions are announced

## Goals
Adopt the package `attachTooltip` for the top-bar buttons, replacing `data-tooltip` and the runtime `title` copy in `js/i18n.js`.
Narrator with Edge hid `title` when it equaled the name ("Search another place"), and read "Install as App" then "Install App" for Install.
The CSS tooltip is no `aria-describedby` description, so it is not reliably announced.
Keep translated text and the language button's runtime label.
Details: see the support.webapp spec for the tooltip component, and its Narrator results.
Needs T0044: the vendored copy then includes `tooltip.js` and `attachLabelTooltips`, which names icon buttons since v0.5.0.

## Task Execution Steps
- [ ] **[Implement]** Implement required changes for T0041.
- [ ] **[Verify]**    Verify implementation with automated test suites.
- [ ] **[Doc]**       Update documentation and CHANGELOG.md.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-11-17] **[Doc]**
  Companion task file scaffolded at task creation.
