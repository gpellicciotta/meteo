---
task: T0054
round: 1
verdict: rejected
blocking: 2
reviewer: "@gemini"
reviewed_at: 2026-12-08T14:59:09Z
reviewed_commit: "415f5c2"
base_commit: "bab6164"
branch: task/T0054-align-theme-color-meta-manifest-and-icons-with
session: antigravity-20261208-b51807
session_agent: antigravity
session_created_at: 2026-12-08T14:53:54Z
---
# Review Findings: Task T0054 (Round 1)

## Summary
The browser-chrome updates (`index.html`, `js/theme-color.js`, `manifest.webmanifest`, `sw.js`, and tests) are clean and verified: Vitest (16 files, 374 tests), Python unittest (48 tests), `node vendor/design/bin/check.mjs`, and all four Playwright browser suites (`shell-browser.mjs`, `forecast-browser.mjs`, `update-browser.mjs`, `dark-blue-browser.mjs`) pass, and leaving the shared T0043 hexagon icons untouched is well-justified. However, two blocking defects require rework before approval: `python scripts/devops.py check` fails markdown linting on `docs/specs/visual-style-guide.md`, and the dark card tokens in `css/tokens.css` were left on the pre-bright Tailwind slate hexes instead of being aligned with the bright dark palette.

## Defects
1. **[Blocking] Failing markdown lint (`python scripts/devops.py check` exits 1)**:
   - Running `python scripts/devops.py check` fails in `lint-markdown` with:
     `docs\specs\visual-style-guide.md:36:202: MD019 [file-references-as-links] Repository file reference 'tests/chrome-colors.test.js' in prose must be formatted as markdown link [filename](path)`
   - Line 36 of `docs/specs/visual-style-guide.md` writes `` `tests/chrome-colors.test.js` `` as inline code rather than a relative markdown link (e.g., `[chrome-colors.test.js](../../tests/chrome-colors.test.js)`).
2. **[Blocking] Unmet goal: dark card tokens in `css/tokens.css` were not aligned with the bright dark surfaces**:
   - T0054's goal ("Align theme-color meta, manifest, and icons with the refreshed bright accent fills and the dark card tokens") was created as the follow-up to T0046 (`T0046` Execution Log: `follow-up T0054 covers theme-color, manifest, icons, and dark card tokens`).
   - While icons were already replaced by T0043 (`bab6164`), `css/tokens.css` still defines the dark card tokens in both `:root[data-theme="dark"]` (lines 102–104, 108) and the `@media (prefers-color-scheme: dark)` mirror (lines 170–172, 176) using the old Tailwind blue-gray slate palette (`--color-card: #1e293b`, `--color-card-subtle: #141f33`, `--color-card-border: #334155`, `--color-border-subtle: #334155`) instead of bright's teal-slate dark surfaces (`--slate-900: #132c37` for `--color-card` / `--color-surface`, `--slate-925: #05222e` for `--color-card-subtle` / `--color-surface-sunken`, and `--slate-800: #294350` for `--color-card-border` and `--color-border-subtle` / `--color-border`).
   - The implementation interpreted "and the dark card tokens" only as a candidate value for `meta[name="theme-color"]` and did not update `css/tokens.css`.

## Process Gaps
- `python scripts/devops.py check` (which runs `lint`, the vendored design check, Python `unittest`, and `vitest`) was not run before requesting review; running it would have caught the `MD019` lint failure immediately.
- `validation-proof.md` line 35 refers to `--color-card` as a "meteo dark `--color-card` override", whereas `--color-card` is an app-local token absent from `vendor/design/contract.json` rather than a contract token override.

## Required Rework
1. Format the reference to `tests/chrome-colors.test.js` on line 36 of `docs/specs/visual-style-guide.md` as a markdown link (`[chrome-colors.test.js](../../tests/chrome-colors.test.js)`).
2. Align the dark card tokens in `css/tokens.css` (`--color-card`, `--color-card-subtle`, `--color-card-border`, and `--color-border-subtle`) with the bright look's dark surfaces (`#132c37`, `#05222e`, `#294350`) in both `:root[data-theme="dark"]` and its `@media (prefers-color-scheme: dark)` System copy, add unit test coverage verifying they match bright's dark primitives, and update both changelogs (`CHANGELOG.md`, `CHANGELOG.nl.md`) to reflect the dark card alignment.
3. Regenerate `sw.js` with `python scripts/devops.py sw` after modifying `css/tokens.css` and the changelogs, then run `python scripts/devops.py check` and `npm run test:browser` and confirm both exit 0.
