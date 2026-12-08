---
id: T0051
owner: "@claude"
needs: []
branch: task/T0051-replace-meteo-s-changelog-renderer-in-the-about
worktree: .plan/work/T0051-replace-meteo-s-changelog-renderer-in-the-about
status: active
started_at: "2026-12-08T12:30:45Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0051: Replace meteo's changelog renderer in the About view with the shared release-notes component

## Goals
Replace `js/changelog.js` and the `.changelog-*` styles with the vendored `createReleaseNotes` component in the About view.
Keep the English and Dutch changelog files and the category badges from the area names.
Adopt its filters, paging, and collapsibles only where they fit the narrow column; record the choice.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [ ] **[Read]**      Read release-notes.js and its spec, and the changelog parser in changelog.js.
- [ ] **[Decide]**    Decide which release-notes options the About view enables; ask the user.
- [ ] **[Implement]** Author tests that the About view renders both languages through the shared component.
- [ ] **[Verify]**    Run the new tests and confirm they fail before the switch.
- [ ] **[Implement]** Switch to the shared component, delete changelog.js and its CSS, and regenerate the service worker.
- [ ] **[Visual]**    Capture before and after screenshots of the About changelog in both languages.
- [ ] **[Verify]**    Run `python scripts/devops.py check` and the browser suites.
- [ ] **[Doc]**       Update CHANGELOG.md.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.
