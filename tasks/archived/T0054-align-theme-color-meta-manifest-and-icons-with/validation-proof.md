# T0054 Validation Proof

## Failing tests first
`npx vitest run tests/chrome-colors.test.js` before implementing: 8 failed (8), for example:

```
AssertionError: expected '#1a56db' to be '#006796'
AssertionError: expected '#ca8a04' to be '#b88000'
AssertionError: expected '#dc2626' to be '#db2157'
AssertionError: expected '#0f172a' to be '#132c37'
AssertionError: expected '#f5f7fa' to be '#f4f7f9'
```

## After implementing
`npx vitest run`:

```
 Test Files  16 passed (16)
      Tests  374 passed (374)
```

`node tests/shell-browser.mjs`: every line `ok`, exit code 0, including:

```
ok - the dark theme sets the dark theme-color
ok - the dark theme-color matches the dark top bar
ok - the System theme with a light OS sets the blue theme-color
ok - previewing the red accent sets the red theme-color
ok - System with a dark OS sets the dark theme-color
ok - System follows the OS back to the yellow theme-color
```

## Decisions
- **[Decided]** Light accent meta uses the bright `--color-primary` fills: `#006796`, `#b88000`, `#db2157`.
- **[Decided]** Dark meta is `#132c37`, the computed `.app__top-bar` background (`--color-surface`), which the browser chrome meets. The dark card tokens are app-local tokens outside the contract; see round 1 rework below.
- **[Decided]** Manifest `theme_color` is `#006796`, `background_color` is `#f4f7f9` (`--slate-75`, the light page background).
- **[Decided]** Icons need no change: the previous commit adopted the shared hexagon set, whose flat icon keeps its own fixed brand blue.
- Round 1 ran only `shell-browser.mjs`; the rework below ran the full `npm run test:browser`.

## Review round 1 rework
- **[Decided]** Dark card tokens in `css/tokens.css` (Dark theme and System copy) now match bright primitives: card `#132c37`, card-subtle `#05222e`, card-border and border-subtle `#294350`.
- New tests in `tests/chrome-colors.test.js` failed against the old tokens (2 failed: dark theme, System copy) and pass now.
- `python scripts/devops.py sw` regenerated sw.js. `python scripts/devops.py check`: exit 0, 48 Python tests OK, vitest 16 files, 377 tests passed.
- `npm run test:browser` exit 0; `node tests/dark-blue-browser.mjs` exit 0; no `not ok` lines.
