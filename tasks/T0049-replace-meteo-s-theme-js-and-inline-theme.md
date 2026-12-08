---
id: T0049
owner: "@claude"
needs: []
branch: task/T0049-replace-meteo-s-theme-js-and-inline-theme
worktree: .plan/work/T0049-replace-meteo-s-theme-js-and-inline-theme
status: active
started_at: "2026-12-08T10:46:29Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0049: Replace meteo's theme.js and inline theme boot with the shared theme-boot and theme-switch modules

## Goals
Replace `js/theme.js` and the inline pre-paint script in `index.html` with the vendored `theme-boot.js` and `theme-switch.js`.
Keep the `?theme=` and `?theme-color=` URL parameters, the stored settings, and the `data-accent` attribute.
Migrate stored theme settings, so existing users keep their choice.
Keep the `theme-color` meta values in sync with the look.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [ ] **[Read]**      Read theme-boot.js, theme-switch.js, theme.js, params.js, and the inline boot script.
- [ ] **[Decide]**    Decide how the URL parameters and the accent setting map onto the shared modules.
- [ ] **[Implement]** Author tests for boot, stored-setting migration, URL parameters, and the theme-color meta.
- [ ] **[Verify]**    Run the new tests and confirm they fail before the switch.
- [ ] **[Implement]** Switch to the shared modules, delete theme.js, and regenerate the service worker.
- [ ] **[Verify]**    Run `python scripts/devops.py check` and the browser suites.
- [ ] **[Doc]**       Update CHANGELOG.md and the visual style guide.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.
