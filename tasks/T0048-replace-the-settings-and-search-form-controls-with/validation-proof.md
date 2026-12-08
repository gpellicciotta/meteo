# T0048 validation proof

## Walkthrough & Validation

### Failing tests before the switch
Command: `npx vitest run tests/form-controls.test.js`

```text
 ❯ tests/form-controls.test.js (21 tests | 20 failed)
 × location-input sits in the shared field skeleton
 × config-show-wind sits in the shared checkbox skeleton
 × class config-select is nowhere in the stylesheet, markup, or scripts
 Tests  20 failed | 1 passed (21)
```

The passing test checks the unchanged select values.

### After the switch
Command: `python scripts/devops.py check` (exit code 0)

```text
All 6 markdown files passed linting.
Ran 48 tests in 20.222s
OK
Test Files  10 passed (10)
Tests  245 passed (245)
```

Command: `npm run test:browser` (shell, forecast, and update suites; exit code 0, no `not ok` line)

```text
ok - no shell console, page or network errors at 390px light
ok - no shell console, page or network errors at 1440px dark
ok - an unknown place shows an error naming it
ok - Update activates the waiting worker and reloads under it
ok - no console, page or network errors
```

### Screenshots
The start and settings screens at 390 and 1440 px wide, light and dark.
The first after shots showed the search placeholder cut off at 390 px with the shared font size.
The search control now keeps `--font-size-sm`, and the placeholder fits.

| Screen | Before | After |
|--------|--------|-------|
| Start, 390 px light | [before](screenshots/before-start-390-light.png) | [after](screenshots/after-start-390-light.png) |
| Start, 390 px dark | [before](screenshots/before-start-390-dark.png) | [after](screenshots/after-start-390-dark.png) |
| Start, 1440 px light | [before](screenshots/before-start-1440-light.png) | [after](screenshots/after-start-1440-light.png) |
| Settings, 390 px light | [before](screenshots/before-config-390-light.png) | [after](screenshots/after-config-390-light.png) |
| Settings, 390 px dark | [before](screenshots/before-config-390-dark.png) | [after](screenshots/after-config-390-dark.png) |
| Settings, 1440 px light | [before](screenshots/before-config-1440-light.png) | [after](screenshots/after-config-1440-light.png) |
