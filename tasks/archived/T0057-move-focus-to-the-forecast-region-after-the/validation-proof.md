# T0057 validation proof

## Walkthrough & Validation

### Failing before the change
```text
> npx vitest run tests/forecast-focus.test.js
 Tests  5 failed | 8 passed (13)
 × moves to the forecast region after a place is chosen from the list
 × moves to the forecast region after a single search result shows
 × moves to the forecast region after the current location shows
 × moves only once the forecast has rendered
 × stays put while the forecast is still loading
```

### After the change
```text
> npx vitest run tests/forecast-focus.test.js
 Tests  13 passed (13)

> node tests/forecast-browser.mjs
ok - picking a place from the list focuses the forecast region
ok - the focused forecast region shows its focus ring after a pointer pick
ok - the current location button focuses the forecast region
Check failed: ten badges sit on their elements at 320x568 (max offset 52.8px)

> python scripts/devops.py check
integrity: PASS
conformance: PASS
Ran 49 tests in 45.777s
OK
 Test Files  20 passed (20)
      Tests  440 passed (440)
```

The browser suite stops at the badge check. The same check fails on the unmodified main checkout, so it predates T0057.

### Not verified
Narrator in Edge. The task assigns that to the user, recorded by T0055.
