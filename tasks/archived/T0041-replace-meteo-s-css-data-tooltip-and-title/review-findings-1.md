---
task: T0041
round: 1
verdict: approved
blocking: 0
reviewer: "@gemini"
reviewed_at: 2026-12-08T10:25:04Z
reviewed_commit: "d3ca0d8"
base_commit: "8d1dc23"
branch: task/T0041-replace-meteo-s-css-data-tooltip-and-title
session: antigravity-20261208-4f5a46
session_agent: antigravity
session_created_at: 2026-12-08T10:19:31Z
---
# Review Findings: Task T0041 (Round 1)

## Summary
Approved. The change replaces meteo's CSS `data-tooltip` pseudo-elements and runtime `title` copies with `js/tooltips.js`, built on the vendored `createTooltip` (`attachTooltip`) and `attachLabelTooltips` from `support.webapp` v0.6.0.

- Settings, Install, and Language buttons expose their translated or runtime tooltip text via `aria-describedby` on `role="tooltip"` elements, with no `title` or `data-tooltip` leftovers.
- Name-only icon buttons (`btn-change-place`, `btn-about`, `btn-current-location`, `btn-about-back`, `btn-config-close`) use `attachLabelTooltips` (`aria-hidden="true"`, no `aria-describedby`), preventing duplicate screen-reader announcements.
- Old CSS tooltip rules, `body.suppress-tooltips`, `--shadow-tooltip`, the resize blur workaround in `js/app.js`, and unused tooltip string keys were cleanly removed while keeping `.guide-tip` tokens intact.
- `sw.js` matches `scripts/generate-sw.py` output (102 precached assets, including `js/tooltips.js`, `vendor/design/js/tooltip.js`, and `vendor/design/js/anchor.js`).
- Independent verification passed: `npx vitest run` (11 files, 260 passed), `npm run test:browser` (458 `ok -`, 0 failures), `node vendor/design/bin/check.mjs` (integrity and conformance PASS), and `python scripts/devops.py lint` (6 markdown files passed). Before/after desktop and phone screenshots match the documented behavior.

## Defects
None

## Process Gaps
- Non-blocking: `closeHiddenTooltips()` in `js/tooltips.js` closes description tooltips when a screen change or install hides their trigger, but does not close an open label tooltip (`labels`) if a non-click transition (such as pressing `F1` while hovering an icon button, or an async geolocation load hiding `#location-form`) hides the active label trigger.
- Non-blocking: `docs/specs/visual-style-guide.md` documents the other adopted shared components (offline banner, update toast, form controls) but does not yet mention the shared tooltip component.

## Required Rework
None
