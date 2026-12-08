---
id: T0042
owner: ~
needs: []
branch: —
worktree: —
status: ready
started_at: —
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0042: Make focusing the main forecast announce its prediction summary with a screen reader, verified with Narrator

## Goals
Make tabbing to the main forecast window announce the prediction summary, which Narrator currently does not.
Decide the pattern first: a focusable region with an accessible name, or a labelled group with the summary as its description.
Give it a name and a spoken summary, such as place, temperature, and conditions.
Keep it in sync when the forecast, language, or units change.
Verify by hand with Narrator and Edge, recording what is announced.
Narrator announces the section heading before the control; that is expected.

## Task Execution Steps
- [ ] **[Implement]** Implement required changes for T0042.
- [ ] **[Verify]**    Verify implementation with automated test suites.
- [ ] **[Doc]**       Update documentation and CHANGELOG.md.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-11-17] **[Doc]**
  Companion task file scaffolded at task creation.
