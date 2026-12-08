---
task: T0049
round: 1
verdict: rejected
blocking: 1
reviewer: "@gemini"
reviewed_at: 2026-12-08T11:09:36Z
reviewed_commit: "7e826a1"
base_commit: "a60bfa3"
branch: task/T0049-replace-meteo-s-theme-js-and-inline-theme
session: antigravity-20261208-586eff
session_agent: antigravity
session_created_at: 2026-12-08T11:03:24Z
---
# Review Findings: Task T0049 (Round 1)

## Summary
The core theme migration and shared-module integration (`theme-boot.js`, `theme-switch.js`, `theme-migrate.js`, `boot-params.js`, `theme-color.js`, `theme-setup.js`, System dark CSS mirror, service worker regeneration, and documentation) are clean, well-tested, and pass `python scripts/devops.py check` (298 Vitest tests, 48 Python tests, design conformance, markdown lint) and `npm run test:browser` (all 3 Playwright suites). However, inspecting the rendered Settings screen reveals one blocking visual defect: the legacy unscoped `label` rule in `css/style.css` leaks `margin-bottom: 6px` and `font-weight: 600` onto the new `<label class="segmented__option">` controls in `#config-theme-switch`, distorting the segmented control track alignment and erasing the checked/unchecked font-weight distinction.

## Defects
1. **[Blocking] Unscoped `label` rule in `css/style.css` corrupts the new `.segmented` theme switch layout and typography (`css/style.css:74-79`, `index.html:392-399`)**
   - `css/style.css` defines a bare element rule `label { display: block; font-weight: 600; margin-bottom: 6px; color: var(--color-text); }`.
   - `vendor/design/css/components/segmented.css` relies on `<label class="segmented__option">` having zero margin (so `.segmented__options` provides equal `var(--space-1)` / `4px` padding on all sides) and normal weight when unchecked (switching to `font-weight: var(--weight-semibold)` / `600` only on `:has(:checked)`).
   - Measured in Chromium on `?lang=en&config=1` (1280px and 390px, light and dark):
     - Every `.segmented__option` computes `margin-bottom: 6px`, producing a `4px` top gap and `10px` bottom gap inside the `.segmented__options` track (`topGap: 4`, `bottomGap: 10`), and inflating vertical row spacing when wrapped to two rows at `390px`.
     - Every unchecked `.segmented__option` computes `font-weight: 600`, identical to the checked option, removing the active-state weight contrast designed by the shared component.
   - Note that every `<label>` left in `index.html` now belongs to a shared design-system component (`.field__label`, `.checkbox`, or `.segmented__option`), so the legacy bare `label` rule is either obsolete or must exclude shared component labels.

## Process Gaps
- **[Non-blocking]** `docs/specs/visual-style-guide.md` under `## Component gaps` (line 113) lists the shared `field` and `checkbox` components for settings controls; it could also mention the new `segmented` theme switch for completeness.

## Required Rework
1. Prevent the legacy `label` rule in `css/style.css` from leaking `margin-bottom: 6px` and `font-weight: 600` into `#config-theme-switch .segmented__option` (either remove the obsolete bare `label` rule if no unstyled `<label>` remains and verify `field`/`checkbox` spacing, or scope it away from shared component labels such as `.segmented__option`).
2. Add a browser assertion in `tests/shell-browser.mjs` (or unit/browser check) confirming `#config-theme-switch .segmented__option` has `margin-bottom: 0px` (symmetric top/bottom gap inside `.segmented__options`) and regular font weight when unchecked versus semibold when checked.
3. Re-run `python scripts/devops.py check` and `npm run test:browser` after the fix and update `validation-proof.md`.
