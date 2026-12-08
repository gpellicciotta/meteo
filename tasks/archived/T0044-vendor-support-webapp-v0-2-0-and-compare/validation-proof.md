## Walkthrough & Validation

Vendored support.webapp v0.6.0 over v0.1.0 and adapted tests and docs.
Screenshots: [before](before/) and [after](after/), 32 PNGs each, plus [style-diff.txt](style-diff.txt).

### Vendor

Command: `npx --yes @gpellicciotta/support.webapp@0.6.0 vendor --look bright --to vendor/design`, exit code 0.

```text
vendor/design/looks/bright/fonts.css
vendor/design/looks/bright/icons.svg
vendor/design/looks/bright/index.css
vendor/design/looks/bright/LICENSE.txt
vendor/design/looks/bright/look.css
vendor/design/looks/bright/primitives.css
vendor/design/bin/check.mjs
vendor/design/manifest.json
design.json
```

### Red phase after vendoring

Command: `npx vitest run`, exit code 1.

```text
 FAIL  tests/accent.test.js > style guide > dark blue adopts bright's --color-primary
AssertionError: expected '#60a5fa' to be '#00adf6' // Object.is equality
 FAIL  tests/accent.test.js > style guide > lists every contract token override with meteo's and the look's value
 FAIL  tests/accent.test.js > style guide > lists each AA exception with its measured ratio below the minimum
 FAIL  tests/design.test.js > vendored design system > pins support.webapp 0.1.0 with the bright look and checks the app stylesheets
 FAIL  tests/design.test.js > vendored design system > precaches every stylesheet, module, and sprite the page loads, so the shell works offline
 Test Files  2 failed | 7 passed (9)
      Tests  8 failed | 212 passed (220)
```

Browser tests after vendoring (`npm run test:browser`): the four focus checks failed with `solid 2px rgba(0, 0, 0, 0)`, because v0.2.0 draws the focus ring as a box-shadow glow over a transparent outline.
Before vendoring, `shell-browser.mjs` and `forecast-browser.mjs` already failed on stale dark-blue expectations (`#2563eb`, white labels).

### Green phase

Command: `python scripts/devops.py check`, exit code 0.

```text
All 6 markdown files passed linting.
integrity: PASS
conformance: PASS
Ran 48 tests in 20.811s
OK
 Test Files  9 passed (9)
      Tests  216 passed (216)
```

Command: `node vendor/design/bin/check.mjs`, exit code 0.

```text
integrity: PASS
conformance: PASS
```

Commands: `npm run test:browser` and `node tests/dark-blue-browser.mjs`, exit code 0 for both.

```text
ok - keyboard focus shows the shared 2px focus glow at 1440px dark (solid 2px rgb(96, 165, 250) 0px 0px 0px 2px, color(srgb 0.376471 0.647059 0.980392 / 0.2) 0px 0px 4px 2px)
ok - no failed forecast console, page or network errors
```

The first `devops.py check` run failed once with `PermissionError: [WinError 5]` while the Python test suite deleted a temporary `.venv\Scripts\python.exe`.
A rerun with no code change passed.

### Visual comparison

Command: `node tests/switch-proof.mjs --compare before/styles.json after/styles.json`, which reported 20 differing selector properties, all intended:
- Font: Lexend replaces the system font, so text widths and heights move (`#location-input`, `#btn-search`, `.forecast-temp`, headings, about links).
- Offline banner: raspberry border and icon in light and dark, from the refreshed danger color, and a smaller end padding (16 px to 8 px), so the text wraps to two lines at 390 px (58 px to 82 px).
- Dark surfaces: the top bar, action bar, and banners take the look's teal `--color-surface`, while meteo's `--color-bg` override keeps the page navy, so they differ.
  Dropping the overrides resolves this.
- No selector went missing, and the console, page, and network checks stayed clean in every capture.

### Rework after review round 1

Findings: app buttons and controls lost the focus glow because their own `box-shadow` rules overrode it, and the Lexend `.woff2` files were not precached.
Tests came first.

Command: `npx vitest run tests/design.test.js` before the fix, exit code 1.

```text
 ❯ tests/design.test.js (17 tests | 2 failed) 210ms
 FAIL  tests/design.test.js > vendored design system > precaches the font files the stylesheets declare, so the self-hosted font works offline
 FAIL  tests/design.test.js > app stylesheets > keep the shared focus glow on every focus rule that sets a box-shadow
 Test Files  1 failed (1)
      Tests  2 failed | 15 passed (17)
```

Command: `node tests/shell-browser.mjs` before the fix, exit code 1.

```text
Check failed: keyboard focus keeps the focus glow on #btn-search at 390px light (rgba(26, 86, 219, 0.35) 0px 3px 8px 0px)
Check failed: keyboard focus keeps the focus glow on #btn-search at 390px dark (rgba(37, 99, 235, 0.45) 0px 3px 8px 0px)
Check failed: keyboard focus keeps the focus glow on #btn-search at 1440px light (rgba(26, 86, 219, 0.35) 0px 3px 8px 0px)
Check failed: keyboard focus keeps the focus glow on #btn-search at 1440px dark (rgba(37, 99, 235, 0.45) 0px 3px 8px 0px)
```

Fix: `css/style.css` lists `var(--focus-glow)` on every focus rule, and `scripts/generate-sw.py` precaches stylesheet font files, giving 96 assets.

Command: `python scripts/devops.py check`, exit code 0.

```text
All 6 markdown files passed linting.
integrity: PASS
conformance: PASS
Ran 48 tests in 111.959s
OK
 Test Files  9 passed (9)
      Tests  218 passed (218)
```

Commands: `node vendor/design/bin/check.mjs`, `npm run test:browser`, and `node tests/dark-blue-browser.mjs`, exit code 0 for all three.

```text
integrity: PASS
conformance: PASS
ok - keyboard focus keeps the focus glow on #btn-search at 390px light (rgb(26, 86, 219) 0px 0px 0px 2px, color(srgb 0.101961 0.337255 0.858824 / 0.2) 0px 0px 4px 2px, rgb...
```

Switch proof: the proof now also reads `.app__top-bar` and `.app__action-bar`, so both sets were recaptured from the base commit and the current tree.
`style-diff.txt` shows no `box-shadow` change at rest.
The bars differ as intended: v0.2.0 top bar padding (8 px to 16 px at 390 px, 280 px at 1440 px) and the look's teal dark surface (`rgb(30, 41, 59)` to `rgb(19, 44, 55)`).
