---
task: T0047
round: 1
verdict: rejected
blocking: 1
reviewer: "@gemini"
reviewed_at: 2026-12-08T11:47:12Z
reviewed_commit: "7b516b6"
base_commit: "dea1236"
branch: task/T0047-replace-meteo-s-local-buttons-and-close-buttons
session: antigravity-20261208-ce3305
session_agent: antigravity
session_created_at: 2026-12-08T11:41:37Z
---
# Review Findings: Task T0047 (Round 1)

## Summary
The component switch itself is clean and meets the task goals: all ten HTML buttons and the dynamic place-choice buttons use the shared `button` and `icon-button` components, replaced CSS rules and unused tokens are removed, `sw.js` matches the generator, `docs/specs/visual-style-guide.md` and both changelogs are updated, and `python scripts/devops.py check` plus the three `npm run test:browser` suites (`shell-browser.mjs`, `forecast-browser.mjs`, `update-browser.mjs`) pass.

However, the checked-in browser test `tests/dark-blue-browser.mjs` now fails because switching `#btn-config-save` from `.btn-primary` to `.button` changed its `:focus-visible` fill from the hover color to the resting primary fill, and `tests/dark-blue-browser.mjs` was not updated to match. Rejected for this one blocking failing test.

## Defects
1. **[Blocking] Failing browser test `tests/dark-blue-browser.mjs` after switching `#btn-config-save` to `.button`.**
   - Running `node tests/dark-blue-browser.mjs` exits with code 1 at `tests/dark-blue-browser.mjs:59`:
     `Error: Check failed: light focus fill is rgb(26, 86, 219)`
   - Cause: Previously, `.btn-primary:hover, .btn-primary:focus-visible` in `css/style.css` darkened the fill on keyboard focus. The shared `.button` component in `vendor/design/css/components/button.css` keeps `background-color: var(--color-primary)` on `:focus-visible` (using `--focus-glow` for focus indication) and changes fill only on `:hover` / `:active`.
   - `tests/dark-blue-browser.mjs:56-58` still expects the hover fill (`rgb(22, 63, 158)` in light, `rgb(147, 197, 253)` in dark) for every state other than `"default"`, breaking `"focus"` in both light and dark themes.

## Process Gaps
- **[Non-blocking] Stale comment in `css/style.css:68`:** The comment above `:where(.app__main, .app__action-bar) p` still says `Paragraphs and buttons of the app's own areas` after the button rule was deleted.
- **[Non-blocking] Close-button right-edge alignment asymmetry (`index.html:34-35`):** Because `screens.js` toggles `.hidden` rather than `[hidden]`, `vendor/design/css/shell.css`'s edge-inset rule (`.icon-button:not(:has(~ :not([popover], [hidden])))`) applies `-12px` `margin-inline-end` to `#btn-config-close` (last child in `.app__top-actions`) on Settings, but not to `#btn-about-back` on About (followed by `#btn-config-close` without `[hidden]`), shifting the About close glyph 12 px inward compared to Settings.
- **[Non-blocking] Execution Log count typo:** The Read log entry says "Inventoried all nine buttons", whereas `index.html` has ten `<button>` elements (accurately counted in `tests/buttons.test.js` and `validation-proof.md`).

## Required Rework
1. Update `tests/dark-blue-browser.mjs:55-61` so the `"focus"` state expects the shared `.button` resting fill (`--color-primary`: `rgb(26, 86, 219)` in light and `rgb(96, 165, 250)` in dark) while `"hover"` keeps expecting `--color-primary-hover` (`rgb(22, 63, 158)` in light and `rgb(147, 197, 253)` in dark).
2. Re-run `node tests/dark-blue-browser.mjs` and `python scripts/devops.py check` and confirm both exit 0.
