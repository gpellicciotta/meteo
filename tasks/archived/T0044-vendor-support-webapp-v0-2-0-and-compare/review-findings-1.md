---
task: T0044
round: 1
verdict: rejected
blocking: 2
reviewer: "@gemini"
reviewed_at: 2026-12-08T08:57:03Z
reviewed_commit: "416af73"
base_commit: "e08a781"
branch: task/T0044-vendor-support-webapp-v0-2-0-and-compare
session: antigravity-20261208-eb434f
session_agent: antigravity
session_created_at: 2026-12-08T08:51:30Z
---
# Review Findings: Task T0044 (Round 1)

## Summary
Vendoring `support.webapp` v0.6.0, updating `design.json`, updating `docs/specs/visual-style-guide.md`, updating changelogs, and capturing/comparing before-and-after screenshots were done cleanly, and all existing checks pass (`python scripts/devops.py check`, `node vendor/design/bin/check.mjs`, `npm run test:browser`, and `node tests/dark-blue-browser.mjs`). However, two blocking regressions introduced by the v0.6.0 upgrade were missed because `css/style.css` and `scripts/generate-sw.py` were not adapted: (1) primary buttons, action-bar buttons, and other app controls lost their visible keyboard focus indicator because their `box-shadow` rules overwrite v0.2.0's `:focus-visible { box-shadow: var(--focus-glow) }` while inheriting `outline: 2px solid transparent`, and (2) the two self-hosted Lexend `.woff2` font files referenced by `vendor/design/looks/bright/fonts.css` are not precached in `sw.js`.

## Defects
1. **[Blocking] Keyboard focus indicator lost on app buttons and controls (`css/style.css`, `tests/shell-browser.mjs`)**
   - In `support.webapp` v0.1.0 (`main`), `vendor/design/css/reset.css` drew `:focus-visible` with `outline: var(--focus-ring-width) solid var(--color-focus)`. Because `css/style.css` sets no `outline` rules, every interactive control in Meteo showed the 2 px `--color-focus` outline.
   - In v0.6.0, `vendor/design/css/reset.css` draws `:focus-visible` with `outline: var(--focus-ring-width) solid transparent; box-shadow: var(--focus-glow);` (where `--focus-glow` is a public contract token in `vendor/design/contract.json`, and components with elevation shadows such as `vendor/design/css/components/fab.css:32-34` combine `box-shadow: var(--focus-glow), var(--elevation-2);`).
   - Because `css/style.css` was not adapted, its own `box-shadow` declarations overwrite `var(--focus-glow)` while inheriting a transparent `outline`. Verified in headless Chromium via Tab navigation (`:focus-visible`):
     - `#btn-search` (`.btn-primary`, `.btn-start-arrow`, `css/style.css:144-151, 422-431`): `outline: 2px solid rgba(0, 0, 0, 0)`, `box-shadow: rgba(26, 86, 219, 0.35) 0px 3px 8px 0px` (no focus ring/glow).
     - `#btn-config-save` (`.btn-primary`, `css/style.css:144-151`): `outline: 2px solid rgba(0, 0, 0, 0)`, `box-shadow: rgba(26, 86, 219, 0.35) 0px 3px 8px 0px` (no focus ring/glow).
     - `#btn-config`, `#btn-lang`, `#btn-about`, `#btn-change-place`, `#btn-install` (`.start-meta-item`, `.start-meta-btn-action`, `css/style.css:463, 482, 485-501`): `outline: 2px solid rgba(0, 0, 0, 0)`, `box-shadow: rgba(26, 86, 219, 0.35) 0px 4px 10px 0px` (no focus ring/glow).
     - `.place-choice:focus-visible` (`css/style.css:622-625`), `.location-input:focus` (`css/style.css:401-404`), `.config-select:focus` (`css/style.css:1321-1324`), `input[type="text"]:focus` (`css/style.css:92-95`), and `.btn-about-close`/`.btn-config-close`/`.view-close-btn`/`.modal-close:focus-visible` (`css/style.css:334-341`): all overwrite `var(--focus-glow)` with their legacy low-contrast `box-shadow` values while losing the 2 px `--color-focus` outline they had in v0.1.0.
   - Note that the base class rules (`.btn-primary`, `.btn-start-arrow`, `.start-meta-item`, `.start-meta-btn-action`) also have specificity `(0,1,0)` and appear after `reset.css`'s `:focus-visible` `(0,1,0)`, so their `:focus-visible` rules must explicitly include `var(--focus-glow)`.
   - `tests/shell-browser.mjs` only checked `#btn-current-location` (the sole button without a `box-shadow`), so this regression went undetected.

2. **[Blocking] Self-hosted Lexend font files are omitted from service worker precaching (`scripts/generate-sw.py`, `sw.js`, `tests/design.test.js`)**
   - `vendor/design/looks/bright/fonts.css` (added in v0.3.0) is precached in `sw.js` and declares `@font-face` rules for `fonts/lexend/lexend-latin-ext-wght-normal.woff2` and `fonts/lexend/lexend-latin-wght-normal.woff2` so the app works offline without third-party font fetches.
   - `scripts/generate-sw.py` only traverses CSS `@import url(...)` statements and does not collect `@font-face` `url(...)` assets, so neither `.woff2` file appears in `PRECACHE_ASSETS` or contributes to the `CACHE_NAME` content hash in `sw.js`.
   - After a fresh service worker install or update, loading or updating offline fails to serve the self-hosted Lexend font files from the precache and falls back to the system font.

## Process Gaps
- **[Non-blocking]** `docs/specs/visual-style-guide.md:101-108` ("Component gaps") still states that inputs, selects, and close buttons hide the 2 px `--color-focus` ring via `outline: none`, which is stale (`css/style.css` has no `outline: none` and v0.6.0 uses `--focus-glow` via `box-shadow`). Refresh that note when adapting `css/style.css`.
- **[Non-blocking]** `tests/switch-proof.mjs` does not include `.app__top-bar` or `.app__action-bar` in its computed-style selectors, so the dark surface shift on those bars was only visible in screenshots rather than `style-diff.txt`.

## Required Rework
1. Adapt `css/style.css` so every interactive app control whose rule sets `box-shadow` preserves the shared `var(--focus-glow)` on `:focus-visible` (combining it with elevation shadows where desired, e.g., `box-shadow: var(--focus-glow), ...`, matching `vendor/design/css/components/fab.css`). Cover at least `.btn-primary`, `.btn-start-arrow`, `.start-meta-item`, `.start-meta-btn-action`, `.place-choice`, `.location-input`, `.config-select`, `input[type="text"]`, and `.btn-about-close`/`.btn-config-close`/`.view-close-btn`/`.modal-close`.
2. Extend `tests/shell-browser.mjs` (or add a focused browser check) to verify that keyboard-focused controls with `box-shadow` (at minimum `#btn-search`, `#btn-config`, and `#btn-config-save`) actually compute `box-shadow` starting with the shared 2 px `--color-focus` contour.
3. Update `scripts/generate-sw.py` to also include relative `url(...)` assets referenced by precached stylesheets (specifically the two `vendor/design/looks/bright/fonts/lexend/*.woff2` font files from `fonts.css`), regenerate `sw.js`, and extend `tests/design.test.js` so precaching covers stylesheet font assets as well.
4. Re-run `python scripts/devops.py check`, `node vendor/design/bin/check.mjs`, `npm run test:browser`, and `node tests/dark-blue-browser.mjs`, and update `validation-proof.md` (and `after/` screenshots / `style-diff.txt` if any resting computed styles changed).
