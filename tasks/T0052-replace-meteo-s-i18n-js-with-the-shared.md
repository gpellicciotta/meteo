---
id: T0052
owner: "@claude"
needs: []
branch: task/T0052-replace-meteo-s-i18n-js-with-the-shared
worktree: .plan/work/T0052-replace-meteo-s-i18n-js-with-the-shared
status: active
started_at: "2026-12-08T10:25:23Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0052: Replace meteo's i18n.js with the shared i18n module, keeping the data-i18n markup and both catalogs

## Goals
Replace `js/i18n.js` with the vendored `i18n.js`, keeping the `data-i18n`, `data-i18n-aria`, and `data-i18n-tooltip` markup and both catalogs.
Convert the catalogs to the shared flat format if they differ, and keep the `meteo_lang` stored key.
Keep the language button's runtime label and the language-change event.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [ ] **[Read]**      Read the shared i18n module and spec against meteo's i18n.js and catalogs.
- [ ] **[Decide]**    Decide how meteo's API maps onto the shared one; ask the user if the format differs.
- [ ] **[Implement]** Author tests for lookup, interpolation, language switching, and the stored key.
- [ ] **[Verify]**    Run the new tests and confirm they fail before the switch.
- [ ] **[Implement]** Switch to the shared module, adapt callers, and regenerate the service worker.
- [ ] **[Verify]**    Run `python scripts/devops.py check` and the browser suites.
- [ ] **[Doc]**       Update CHANGELOG.md.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.
