---
id: T0051
owner: "@claude"
session: claude-20261208-0cb066
needs: []
branch: task/T0051-replace-meteo-s-changelog-renderer-in-the-about
worktree: .plan/work/T0051-replace-meteo-s-changelog-renderer-in-the-about
status: active
started_at: "2026-12-08T15:09:20Z"
ended_at: —
review: agent
preview: none
protocol: standard
usage:
  worker: {turns: 2, duration_s: 591.7, input: 90, output: 26525, cache_read: 4600066, cache_write: 169925}
work_duration: 63.3
review_status: pending
review_round: 1
review_requested_at: "2026-12-08T15:18:24Z"
---
# T0051: Replace meteo's changelog renderer in the About view with the shared release-notes component

## Goals
Replace `js/changelog.js` and the `.changelog-*` styles with the vendored `createReleaseNotes` component in the About view.
Keep the English and Dutch changelog files and the category badges from the area names.
Adopt its filters, paging, and collapsibles only where they fit the narrow column; record the choice.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [x] **[Read]**      Read release-notes.js and its spec, and the changelog parser in changelog.js.
- [x] **[Decide]**    Decide which release-notes options the About view enables; ask the user.
- [x] **[Implement]** Author tests that the About view renders both languages through the shared component.
- [x] **[Verify]**    Run the new tests and confirm they fail before the switch.
- [x] **[Implement]** Switch to the shared component, delete changelog.js and its CSS, and regenerate the service worker.
- [x] **[Visual]**    Capture before and after screenshots of the About changelog in both languages.
- [x] **[Verify]**    Run `python scripts/devops.py check` and the browser suites.
- [x] **[Doc]**       Update CHANGELOG.md.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.

- [2026-12-08] **[Read]**
  Read release-notes.js and changelog.js; component takes parsed release objects, so meteo needs its own markdown-to-releases parser.
  - Changelog areas: FrontEnd, DevEx, Tooling.
  - Component flattens links to plain labels.

- [2026-12-08] **[Decide]**
  **[Feedback Needed]** Approve proposed options: collapsible, openFirst, no filter, no paging, showStatus, area badges via categoryLabels, links flattened.
  - Alternative: groupByArea headings instead of badges.
  - Alternative: pageSize 3 for older releases.

- [2026-12-08] **[Decided]**
  User approved the proposed release-notes options: collapsible, openFirst, no filter, no paging, showStatus, area badges, links flattened.

- [2026-12-08] **[Verify]**
  New tests fail before the switch: js/about-changelog.js does not exist yet.

- [2026-12-08] **[Visual]**
  Captured before and after About changelog screenshots in English and Dutch at 420px width.
  - Files: before-en.png, before-nl.png, after-en.png, after-nl.png.

- [2026-12-08] **[Doc]**
  Updated CHANGELOG.md, CHANGELOG.nl.md, and the style guide; all checks and browser suites pass.

- [2026-12-08] **[Implement]**
  Authored tests/about-changelog.test.js for the parser and both-language rendering through the shared component.

- [2026-12-08] **[Implement]**
  Switched to the shared component via js/about-changelog.js; deleted changelog.js, its CSS, and unused tokens; regenerated sw.js.

- [2026-12-08] **[Verify]**
  Ran devops check and browser suites; all passed.
  - 377 unit tests passed.
  - 48 devops tests passed.
  - Browser suites exit 0.

- [2026-12-08] **[Verify]**
  Recorded task outcomes. Size note: 12 files exceed the typical line because removing the renderer touches its styles, tokens, catalogs, and tests.
  - Files touched: 12.
  - Lines touched: 135.
  - Reopenings: 0.

- [2026-12-08] **[Review]**
  Round 1 requested (mode: agent).

