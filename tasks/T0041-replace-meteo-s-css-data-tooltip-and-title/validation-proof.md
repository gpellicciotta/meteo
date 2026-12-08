## Walkthrough & Validation

Replaced the CSS `data-tooltip` and native `title` tooltips with `js/tooltips.js`, built on the vendored `attachTooltip` and `attachLabelTooltips`.

### Red phase: tests written before `js/tooltips.js` existed

Command: `npx vitest run tests/tooltips.test.js` (exit code 1)

```text
 FAIL  tests/tooltips.test.js [ tests/tooltips.test.js ]
Error: Failed to resolve import "../js/tooltips.js" from "tests/tooltips.test.js". Does the file exist?
  Plugin: vite:import-analysis
 Test Files  1 failed (1)
      Tests  no tests
```

### Green phase: unit suite

Command: `npx vitest run` (exit code 0)

```text
 Test Files  11 passed (11)
      Tests  260 passed (260)
   Duration  4.92s (environment 78%, tests 18%, import 2%, worker 1%, transform 1%)
```

### Green phase: browser suite

Command: `npm run test:browser` (exit code 0); 458 `ok -` lines, 0 failures. Relevant lines:

```text
ok - the settings and language buttons expose their tooltip as a description, with no data-tooltip or title (1, 1, 0)
ok - closing Settings without saving reverts the preview
ok - the focused icon button is named exactly once (btn-current-location, 1 match)
ok - no console, page or network errors
```

A first browser run failed "closing Settings without saving reverts the preview": a hovered tooltip stayed open after its button hid and swallowed Escape. `closeHiddenTooltips` in `js/tooltips.js` fixes it, with a unit test.

### Service worker

Command: `python scripts/generate-sw.py generate` (exit code 0)

```text
Generated sw.js with 102 precached assets (version v1.3.1-pre).
```

It added `js/tooltips.js`, `vendor/design/js/tooltip.js`, and `vendor/design/js/anchor.js` to the precache.

### Visual verification

HTTP 200 and no console, page, or network errors in both captures (before: `git archive` of the base commit).
- Before, desktop hover on Settings: [before-hover-settings-desktop.png](before-hover-settings-desktop.png)
- After, desktop hover on Settings: [after-hover-settings-desktop.png](after-hover-settings-desktop.png)
- Before, phone keyboard focus on language: [before-focus-lang-phone.png](before-focus-lang-phone.png)
- After, phone keyboard focus on language: [after-focus-lang-phone.png](after-focus-lang-phone.png)

The new tooltip uses the shared light surface and sits below the button, so it briefly covers the copyright line.
Light and dark themes and 390px, 1280px, and 1440px widths run in the existing shell browser scenarios, which pass.
