## Walkthrough & Validation

The About view now builds releases with `parseChangelog` in `js/about-changelog.js` and draws them with the vendored `createReleaseNotes`.
Options: collapsible, newest open, status chip and date, area badges via `categoryLabels`, no filter, no paging, no Latest badge.

### New tests fail before the switch

Command: `npx vitest run tests/about-changelog.test.js` (before `js/about-changelog.js` existed), exit code 1.

```text
Error: Failed to resolve import "../js/about-changelog.js" from "tests/about-changelog.test.js". Does the file exist?
  Plugin: vite:import-analysis
 Test Files  1 failed (1)
      Tests  no tests
```

### Unit suite after the switch

Command: `npx vitest run`, exit code 0.

```text
 Test Files  16 passed (16)
      Tests  377 passed (377)
```

### Completion check

Command: `python scripts/devops.py check`, exit code 0.

```text
Ran 48 tests in 38.584s
OK
> meteo@1.3.1-pre test
> vitest run
 Test Files  16 passed (16)
      Tests  377 passed (377)
```

### Browser suites

Command: `npm run test:browser`, exit code 0. Last lines:

```text
ok - an already-waiting worker uses the loaded startup language
ok - Escape dismisses the focused toast on about
ok - Escape keeps about open when the toast consumes it
ok - the new worker removes the old cache
ok - the reloaded page shows no Update toast
ok - no console, page or network errors
```

### Screenshots (420px wide About card)

- Before: [English](before-en.png), [Dutch](before-nl.png)
- After: [English](after-en.png), [Dutch](after-nl.png)
