---
task: T0045
round: 1
verdict: rejected
blocking: 2
reviewer: "@gemini"
reviewed_at: 2026-12-08T09:59:14Z
reviewed_commit: "1dc2159"
base_commit: "2aa004e"
branch: task/T0045-precache-the-vendored-lexend-fonts-in-sw-js
session: antigravity-20261208-8c184b
session_agent: antigravity
session_created_at: 2026-12-08T09:54:44Z
---
# Review Findings: Task T0045 (Round 1)

## Summary
Rejected with 2 blocking defects. Commit `6e1c376` on `main` already added both vendored Lexend `.woff2` files to `sw.js`, updated `scripts/generate-sw.py`, and added the font `url()` precache test in `tests/design.test.js` (`npm test` passes 10 files / 245 tests; `npm run test:browser` passes all checks). However, this task's verification skipped the required offline reload integration check while marking it complete, and editing the precached changelogs after regenerating `sw.js` left `CACHE_NAME` stale again.

## Defects
1. **[Blocking] Unmet integration acceptance criterion and incomplete verification (`offline reload check` skipped).**
   - `technical-spec.md` requires: "Integration: load the app online, go offline, reload, and confirm `document.fonts.check('1em "Lexend Variable"')` is true."
   - The task file marks `- [x] **[Verify]** Run the full test suite and an offline reload check until they pass.` complete, yet `validation-proof.md` explicitly admits: "No dedicated offline reload check of the Lexend font was run."
   - `tests/update-browser.mjs` checks that install creates a cache (`caches.length === 1`), but never takes the browser offline, reloads, or verifies `document.fonts.check('1em "Lexend Variable"')`. Unlike the red-phase unit test (which could not fail because `6e1c376` already precached Lexend), this offline reload check is runnable today.
2. **[Blocking] `sw.js` `CACHE_NAME` is still stale relative to the committed tree.**
   - `scripts/generate-sw.py` hashes every asset in `PRECACHE_ASSETS`, including `CHANGELOG.md` and `CHANGELOG.nl.md` (`sw.js` lines 95-96).
   - `sw.js` was regenerated before updating the changelogs, committing `const CACHE_NAME = "meteo-v1.3.1-pre-1f7fcea9fe6d0762";` (the hash with the pre-edit changelogs from `2aa004e`), whereas `generate-sw.py` on the committed tree produces `const CACHE_NAME = "meteo-v1.3.1-pre-053fc30a67a545a5";`.
   - Because refreshing the stale cache name is the sole code change in commit `1dc2159`, leaving it out of sync with the committed precached assets defeats that deliverable.

## Process Gaps
- **Non-blocking (`CHANGELOG.md` formatting and style):** `CHANGELOG.md` line 20 introduces a blank line splitting the `## v1.3.1-pre` list into two lists (though `lint-markdown` passes). Both `CHANGELOG.md` and `CHANGELOG.nl.md` append the new bullet at the bottom instead of the top (reverse chronological order), exceed the 20-word cap (29 words in English), and describe internal test mechanics ("made the precache test follow the font references of every stylesheet").
- **Non-blocking (`devops.py check` coverage in proof):** `validation-proof.md` records `vitest` and `test:browser` runs, but omits `devops.py lint` and `vendor/design/bin/check.mjs` (both passed during review; `unittest` in `test_devops.py` hit an unrelated transient Windows `PermissionError` unlinking a temporary `.venv\Scripts\python.exe`).

## Required Rework
1. Run the offline reload integration check (and consider adding it to `tests/update-browser.mjs` so it stays covered): load the app online until the service worker controls the page, go offline, reload, wait for `document.fonts.ready`, confirm `document.fonts.check('1em "Lexend Variable"')` is `true` with no console/page/network errors, and record the observed result in `validation-proof.md`.
2. After finalizing any edits to `CHANGELOG.md`, `CHANGELOG.nl.md`, or other precached assets (including removing the stray blank line in `CHANGELOG.md` if touched), re-run `python scripts/generate-sw.py` as the final step before committing so `CACHE_NAME` in `sw.js` matches the committed tree, and re-run `npm test` and `npm run test:browser`.
