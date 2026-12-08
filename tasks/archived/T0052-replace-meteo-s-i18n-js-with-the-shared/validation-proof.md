# T0052 validation proof

## Failing first

```text
> npx vitest run tests/language.test.js
Error: Failed to resolve import "../js/language.js" from "tests/language.test.js". Does the file exist?
 Test Files  1 failed (1)
```

## After the switch

```text
> npx vitest run
 Test Files  12 passed (12)
      Tests  269 passed (269)

> python scripts/devops.py check
Ran 48 tests ... OK
markdown lint clean; npm test: Tests  269 passed (269); exit 0

> npm run test:browser
shell-browser, forecast-browser, update-browser: only "ok - ..." lines, no "not ok"; exit 0
```
