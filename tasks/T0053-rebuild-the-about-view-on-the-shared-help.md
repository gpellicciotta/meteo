---
id: T0053
owner: "@claude"
needs: []
branch: task/T0053-rebuild-the-about-view-on-the-shared-help
worktree: .plan/work/T0053-rebuild-the-about-view-on-the-shared-help
status: active
started_at: "2026-12-08T15:28:16Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0053: Rebuild the About view on the shared help-page component, with its guide as FAQ topics and release notes

## Goals
Rebuild the About view on the vendored `help-page` component: search, topic chips, FAQ collapsibles, and release notes.
Turn the forecast guide, icon meanings, data sources, and support links into FAQ topics, keeping every explanation and its translation.
Keep the numbered forecast sample as app content inside the guide topic.
Delete the replaced `.about-*` and `.guide-*` rules that the shared component covers.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [ ] **[Read]**      Read help-page.js, its spec, and the About markup, guide.js, and guide-sample.js.
- [ ] **[Decide]**    Decide the topics and the order, and what stays app-local; ask the user.
- [ ] **[Implement]** Author tests that every guide entry is reachable and translated in the shared help page.
- [ ] **[Verify]**    Run the new tests and confirm they fail before the switch.
- [ ] **[Implement]** Build the About view on createHelpPage and delete the replaced markup, code, and CSS.
- [ ] **[Visual]**    Capture before and after screenshots of the About view in both languages.
- [ ] **[Verify]**    Run `python scripts/devops.py check` and the browser suites.
- [ ] **[Doc]**       Update CHANGELOG.md and the visual style guide.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.
