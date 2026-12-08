---
task: T0046
round: 1
verdict: rejected
blocking: 2
reviewer: "@gemini"
reviewed_at: 2026-12-08T12:14:19Z
reviewed_commit: "afe7964"
base_commit: "caf237f"
branch: task/T0046-drop-every-meteo-override-of-bright-contract-tokens
session: antigravity-20261208-eeec6b
session_agent: antigravity
session_created_at: 2026-12-08T12:09:43Z
---
# Review Findings: Task T0046 (Round 1)

## Summary
Core palette changes are solid: `css/tokens.css` overrides zero contract or vendored tokens, `docs/specs/visual-style-guide.md` empties the override table and lists only the two remaining AA exceptions, and `python scripts/devops.py check`, `python scripts/devops.py lint`, and `npm run test:browser` all pass. However, two blocking issues require rework before approval: the browser test `tests/dark-blue-browser.mjs` fails against the new bright palette, and `sw.js` was not regenerated after changing precached assets.

## Defects
1. **[Blocking] Failing browser test `tests/dark-blue-browser.mjs`**:
   - Running `node tests/dark-blue-browser.mjs` exits 1 with `Error: Check failed: light default fill is rgb(0, 103, 150)` at `tests/dark-blue-browser.mjs:61`.
   - Lines 58–62 still assert the removed meteo blue overrides (`rgb(26, 86, 219)` / `rgb(22, 63, 158)` in light; `rgb(96, 165, 250)` / `rgb(147, 197, 253)` and label `rgb(15, 23, 42)` in dark) instead of bright's cerulean fills and labels (`rgb(0, 103, 150)` / `rgb(0, 76, 111)` in light; `rgb(0, 173, 246)` / `rgb(123, 201, 252)` and label `rgb(1, 26, 38)` in dark).
   - This test is actively maintained (updated in the immediately preceding commit `caf237f`) and must be updated to match the new palette.
2. **[Blocking] Stale service worker cache digest in `sw.js`**:
   - `css/tokens.css`, `CHANGELOG.md`, and `CHANGELOG.nl.md` are precached in `sw.js` (`PRECACHE_ASSETS`), which serves static assets cache-first.
   - `sw.js` still has the previous commit's `CACHE_NAME` (`meteo-v1.3.1-pre-6903bc94e4ed861a`) rather than the current asset digest (`meteo-v1.3.1-pre-b5a42339401ab15d`).
   - Because `sw.js` did not change, installed PWAs will not detect an update and will keep serving the cached old `css/tokens.css` with the old overrides.

## Process Gaps
- Minor wording leftovers still refer to meteo "overrides" in `docs/specs/visual-style-guide.md` (lines 2 and 26), `README.md` (lines 122 and 124), and `tests/accent.test.js` (line 175).
- In `css/tokens.css` line 68, light blue `--color-primary-dark` stayed at `#163f9e` (old cobalt) rather than bright's `#004c6f`, whereas light red, dark blue, and dark red aligned `--color-primary-dark` with bright's hover value (non-blocking: `#163f9e` passes AA).
- Minor formatting glitches: `tests/shell-browser.mjs` line 289 has `};{` on one line, and `docs/specs/visual-style-guide.md` line 55 has no blank line before `## Component gaps`.
- Execution Log reports `Files touched: 5` and `Lines touched: 363`, while commit `afe7964` changed 7 files (365 lines).

## Required Rework
1. Update the expected light/dark blue fill, hover, and label RGB values in `tests/dark-blue-browser.mjs` to the refreshed bright palette, and verify `node tests/dark-blue-browser.mjs` passes.
2. Regenerate `sw.js` with `python scripts/devops.py sw` so `CACHE_NAME` reflects the updated precached files, then re-run `python scripts/devops.py check` and `npm run test:browser`.
