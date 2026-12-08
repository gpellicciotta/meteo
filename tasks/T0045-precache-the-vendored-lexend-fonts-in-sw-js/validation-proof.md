# T0045 validation proof

## Finding: most of the task already existed on main

Commit 6e1c376 ("Vendor support.webapp v0.6.0 and compare the screenshots.") already did these before this task started:

- `sw.js` lists both `vendor/design/looks/bright/fonts/lexend/*.woff2` files in `PRECACHE_ASSETS`.
- `scripts/generate-sw.py` emits them through `stylesheet_font_assets()`.
- `tests/design.test.js` has "precaches the font files the stylesheets declare", which follows `url(...woff/woff2)` references of every stylesheet reachable from `css/style.css`.

No failing-test run on the missing Lexend files was possible, so the red phase was not recorded. The test passed on the untouched branch (`npx vitest run tests/design.test.js`: 1 file, 17 tests passed).

## Change made in this task

`python scripts/generate-sw.py` produced a new cache name, because the committed one was stale after commit 2aa004e changed precached JS:

```
-const CACHE_NAME = "meteo-v1.3.1-pre-aa15d1a2e100b46b";
+const CACHE_NAME = "meteo-v1.3.1-pre-1f7fcea9fe6d0762";
```

Generator output: `Generated sw.js with 99 precached assets (version v1.3.1-pre).`

## Verification

- `npx vitest run`: 10 files passed, 245 tests passed.
- `npm run test:browser`: all checks `ok`, including "the first install precaches every asset and controls the page" and the worker update flow.
- No dedicated offline reload check of the Lexend font was run. The browser test confirms that install precaches every asset in `PRECACHE_ASSETS`, which includes both font files.
