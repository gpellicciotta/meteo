## Walkthrough & Validation

Changes: `css/tokens.css` sets no contract token any more; the style guide lists no override and two AA exceptions; the accent tests and browser suites expect the bright look's values.

Screenshots, 390 px wide, forecast, settings, and about pages in light and dark for blue, yellow, and red:
- Before: [before/](before/), for example [forecast-light-yellow](before/forecast-light-yellow.png).
- After: [after/](after/), for example [forecast-light-yellow](after/forecast-light-yellow.png), [forecast-dark-red](after/forecast-dark-red.png), and [config-dark-blue](after/config-dark-blue.png).

### New tests fail on the old overrides
Command: `npx vitest run tests/accent.test.js` before editing `css/tokens.css`, exit code 1.

```text
     × overrides no contract token, in the plain rules or in the System copy 15ms
     × keeps only tokens the contract lacks 2ms
     × Light yellow: labels pass AA on the fill and on its hover and pressed fills 1ms
     × Dark yellow: labels pass AA on the fill and on its hover and pressed fills 1ms
     × Light yellow: the app's accent text and rain colors pass on their grounds 1ms
     × Dark yellow: the app's accent text and rain colors pass on their grounds 1ms
     × Dark red: the app's accent text and rain colors pass on their grounds 1ms
     × lists no palette override, with no table in that section 6ms
 Test Files  1 failed (1)
      Tests  8 failed | 32 passed (40)
```

### Unit tests after the change
Command: `npx vitest run`, exit code 0.

```text
 Test Files  14 passed (14)
      Tests  354 passed (354)
```

### Full check
Command: `python scripts/devops.py check`, exit code 0 (integrity, conformance, 48 Python tests, 354 vitest tests).

```text
integrity: PASS
conformance: PASS
Ran 48 tests in 101.601s
OK
 Test Files  14 passed (14)
      Tests  354 passed (354)
```

### Markdown lint
Command: `python scripts/devops.py lint`, exit code 0.

```text
All 6 markdown files passed linting.
```

### Browser suites
Command: `npm run test:browser` (shell, forecast, and update suites), exit code 0 with 484 `ok` lines and no `not ok` line.

```text
exit 0
ok - no palette console, page or network errors
ok - no System-theme console, page or network errors
ok - no failed forecast console, page or network errors
```

### Review round 1 rework
Fixes: `tests/dark-blue-browser.mjs` expects the bright blues, `sw.js` regenerated with `python scripts/devops.py sw`, light blue `--color-primary-dark` is `#004c6f`, leftover "override" wording removed, and two formatting glitches fixed.
Command: `node tests/dark-blue-browser.mjs`, exit code 0.

```text
ok - dark hover fill is rgb(123, 201, 252)
ok - dark focus fill is rgb(0, 173, 246)
ok - dark focus label is rgb(1, 26, 38)
ok - no console, page or network errors:
```

Command: `python scripts/devops.py check`, exit code 0.

```text
All 6 markdown files passed linting.
integrity: PASS
conformance: PASS
Ran 48 tests in 47.170s
OK
 Test Files  14 passed (14)
      Tests  354 passed (354)
```

Command: `npm run test:browser`, exit code 0 with 484 `ok` lines and no `not ok` line.
