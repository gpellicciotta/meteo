## Walkthrough & Validation

`js/pwa.js` now uses `attachInstallPrompt` from the vendored module. The `beforeinstallprompt`, `appinstalled`, and click-state code is gone.
The button stays hidden until installable. It hides in standalone mode and after a dismissed prompt.
`index.html` keeps the translated label attributes.

### Failing run before the switch

Command: `npx vitest run tests/pwa.test.js` (exit 1)

```
 ❯ tests/pwa.test.js (16 tests | 3 failed)
     × never reuses a prompt event: a dismissed prompt hides the button until the browser offers another
     × stays hidden when the app already runs standalone
     × no longer exposes the old install state
 Test Files  1 failed (1)
      Tests  3 failed | 13 passed (16)
```

### Completion check after the switch

Command: `python scripts/devops.py sw; python scripts/devops.py check` (exit 0)

```
All 6 markdown files passed linting.
integrity: PASS
conformance: PASS
Ran 48 tests in 25.433s
OK
 Test Files  9 passed (9)
      Tests  224 passed (224)
```

### Update browser scenario

Command: `node tests/update-browser.mjs` (exit 0)

```
ok - the first install precaches every asset and controls the page
ok - the changed worker installs and waits instead of taking over
ok - Update activates the waiting worker and reloads under it
ok - the new worker removes the old cache
ok - the reloaded page shows no Update toast
ok - no console, page or network errors
```

The output lists 21 `ok` lines in total and no failures. The excerpt above shows six of them.
