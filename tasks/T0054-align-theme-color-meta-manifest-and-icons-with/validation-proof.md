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
- **[Decided]** Dark meta is `#132c37`, the computed `.app__top-bar` background (`--color-surface`), which the browser chrome meets. The meteo dark `--color-card` override `#1e293b` does not touch the chrome.
- **[Decided]** Manifest `theme_color` is `#006796`, `background_color` is `#f4f7f9` (`--slate-75`, the light page background).
- **[Decided]** Icons need no change: the previous commit adopted the shared hexagon set, whose flat icon keeps its own fixed brand blue.
- Not run: `forecast-browser.mjs` and `update-browser.mjs`, which assert no chrome colors.
