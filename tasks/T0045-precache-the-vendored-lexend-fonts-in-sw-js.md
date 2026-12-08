---
id: T0045
owner: "@claude"
needs: []
branch: task/T0045-precache-the-vendored-lexend-fonts-in-sw-js
worktree: .plan/work/T0045-precache-the-vendored-lexend-fonts-in-sw-js
status: active
started_at: "2026-12-08T09:51:03Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0045: Precache the vendored Lexend fonts in sw.js and make the precache test follow font url() references

## Goals
Keep meteo fully offline after support.webapp's bright look switches to self-hosted Lexend fonts.
Start after vendoring the first support.webapp release that ships support.webapp task T0042.
Add the vendored Lexend `.woff2` files to `PRECACHE_ASSETS` in `sw.js` and bump the cache version.
Make the precache test follow `url()` references of precached stylesheets, so missing fonts fail it.
See the technical specification for files and tests.

## Task Execution Steps
- [ ] **[Read]**      Read the vendored bright fonts.css and the precache test in tests/design.test.js.
- [ ] **[Implement]** Extend the precache test to collect url() references of every precached stylesheet.
- [ ] **[Verify]**    Run the test and record its failure on the missing Lexend files in validation-proof.md.
- [ ] **[Implement]** Add the Lexend files to PRECACHE_ASSETS and bump the service worker cache version.
- [ ] **[Verify]**    Run the full test suite and an offline reload check until they pass.
- [ ] **[Doc]**       Update CHANGELOG.md.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-11-23] **[Doc]**
  Companion task file scaffolded at task creation.

- [2026-11-23] **[Doc]**
  Created from support.webapp T0042, which bundles Lexend for the bright look at the user's request.
