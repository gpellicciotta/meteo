## Walkthrough & Validation
Icons copied from support.webapp tag v0.6.0 (`git archive v0.6.0 src/img/app-icons`, tag commit `36f57e3b2b27f9cc9bc88ee700385019cd6526cb`).
`git diff v0.6.0 HEAD -- src/img/app-icons` in support.webapp is empty, so main holds the same set.

### Failing tests before the change
Command: `npx vitest run tests/app-icons.test.js tests/shell.test.js` (exit code 1)

```text
 ❯ tests/app-icons.test.js (12 tests | 3 failed) 30ms
 ❯ tests/shell.test.js (10 tests | 1 failed) 99ms
 FAIL  tests/app-icons.test.js > head icon links > link no PNG icon, since the dimensional 192 px icon is for installing
 FAIL  tests/app-icons.test.js > shared hexagon icon set > uses the hexagon SVG as the favicon
 FAIL  tests/app-icons.test.js > shared hexagon icon set > has retired the icon generation script
 FAIL  tests/shell.test.js > app icon and manifest > uses a weather favicon instead of the copied traffic sign
 Test Files  2 failed (2)
      Tests  4 failed | 18 passed (22)
```

The failures are the expected ones: the PNG head link, the old rounded-square SVG, the existing script, and the old `<title>Meteo</title>`.

### Full check after the change
Command: `python scripts/devops.py check` (exit code 0)

```text
All 6 markdown files passed linting.
integrity: PASS
conformance: PASS
Ran 48 tests in 22.808s
OK
 Test Files  15 passed (15)
      Tests  366 passed (366)
```

### Browser scenario
Command: `node tests/shell-browser.mjs` (exit code 0, first lines shown, every line began with `ok -`)

```text
ok - start view shows the Meteo title
ok - Dutch is active with ?lang=nl
ok - the page and manifest reference 8 distinct icon files
ok - manifest.webmanifest loads with HTTP 200
ok - assets/favicon.svg loads with HTTP 200
ok - favicon.ico loads with HTTP 200
ok - assets/icons/apple-touch-icon.png loads with HTTP 200
ok - assets/icons/icon-192.png loads with HTTP 200
ok - assets/icons/icon-512.png loads with HTTP 200
ok - assets/icons/icon-maskable-192.png loads with HTTP 200
ok - assets/icons/icon-maskable-512.png loads with HTTP 200
```

The harness fails on console errors and page errors.

### Screenshots
Rendered with Playwright from the old (`HEAD`) and new icon files: tab icon at 16 and 32 px, manifest `any` icon, and the maskable icon in a circle mask.
- Before: [icons-before.png](icons-before.png)
- After: [icons-after.png](icons-after.png)

These images are renderings of the files, not captures of a browser tab strip or an installed app window; no install was performed.
