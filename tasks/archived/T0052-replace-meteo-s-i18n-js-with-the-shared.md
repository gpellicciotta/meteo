---
id: T0052
owner: "@claude"
session: claude-20261208-4eeae6
needs: []
branch: task/T0052-replace-meteo-s-i18n-js-with-the-shared
worktree: .plan/work/T0052-replace-meteo-s-i18n-js-with-the-shared
status: completed
started_at: "2026-12-08T10:25:23Z"
ended_at: "2026-12-08T10:46:06Z"
review: agent
preview: none
protocol: standard
usage:
  worker: {turns: 1, duration_s: 893.5, input: 58, output: 15557, cache_read: 2092250, cache_write: 58883}
  review: {turns: 1, duration_s: 288.3, input: 147079, output: 14169, cache_read: 2777027}
review_status: approved
review_round: 1
review_requested_at: "2026-12-08T10:41:05Z"
reviewed_by: "@gemini"
review_session: antigravity-20261208-ab664f
work_duration: 1240.2
completion-commit: a60bfa3ef32f6b775abbd3eba85d97f73f1e7c69
---
# T0052: Replace meteo's i18n.js with the shared i18n module, keeping the data-i18n markup and both catalogs

## Goals
Replace `js/i18n.js` with the vendored `i18n.js`, keeping the `data-i18n`, `data-i18n-aria`, and `data-i18n-tooltip` markup and both catalogs.
Convert the catalogs to the shared flat format if they differ, and keep the `meteo_lang` stored key.
Keep the language button's runtime label and the language-change event.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [x] **[Read]**      Read the shared i18n module and spec against meteo's i18n.js and catalogs.
- [x] **[Decide]**    Decide how meteo's API maps onto the shared one; ask the user if the format differs.
- [x] **[Implement]** Author tests for lookup, interpolation, language switching, and the stored key.
- [x] **[Verify]**    Run the new tests and confirm they fail before the switch.
- [x] **[Implement]** Switch to the shared module, adapt callers, and regenerate the service worker.
- [x] **[Verify]**    Run `python scripts/devops.py check` and the browser suites.
- [x] **[Doc]**       Update CHANGELOG.md.
- [x] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.

- [2026-12-08] **[Decide]**
  Shared i18n only has setCatalog, t, applyTranslations; language detection, meteo_lang storage, catalog loading, and languagechange moved to new js/language.js. Catalogs already flat; data-i18n-html was unused.

- [2026-12-08] **[Decide]**
  Shared applyTranslations also writes title and data-tooltip for data-i18n-tooltip; language.js removes both again so tooltips.js stays the only tooltip.

- [2026-12-08] **[Verify]**
  tests/language.test.js failed before the switch (js/language.js missing); after it, 269 vitest tests, 48 python tests, devops.py check, and test:browser all passed.

- [2026-12-08] **[Doc]**
  Added changelog bullets in CHANGELOG.md and CHANGELOG.nl.md under v1.3.1-pre; regenerated sw.js.

- [2026-12-08] **[Read]**
  Read vendor/design/js/i18n.js (setCatalog, t, applyTranslations) against js/i18n.js and both flat catalogs; the app uses no data-i18n-html.

- [2026-12-08] **[Decided]**
  Keep language detection, meteo_lang, and catalog loading in a new js/language.js; callers import t from the vendored module and getLang from language.js.

- [2026-12-08] **[Implement]**
  Added tests/language.test.js covering lookup, interpolation, switching, stored key, event, detection, and tooltip attributes.

- [2026-12-08] **[Implement]**
  Added js/language.js, removed js/i18n.js, switched seven callers and two test mocks, and regenerated sw.js.

- [2026-12-08] **[Review]**
  Round 1 requested (mode: agent).

- [2026-12-08] **[Review]**
  Round 1 approved by @gemini: Approved with no blocking defects.
  - Findings: [review-findings-1.md](T0052-replace-meteo-s-i18n-js-with-the-shared/review-findings-1.md).

- [2026-12-08] **[Complete]**
  Task completed successfully.

