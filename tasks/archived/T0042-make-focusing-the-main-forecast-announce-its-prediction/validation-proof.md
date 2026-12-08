# Validation proof

## Failing before the change

```text
$ npx vitest run tests/forecast-region.test.js (exit 1)
 ❯ tests/forecast-region.test.js (10 tests | 10 failed) 103ms
⎯⎯⎯⎯⎯⎯ Failed Tests 10 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  tests/forecast-region.test.js > the forecast region markup > is a focusable region that Tab reaches
 FAIL  tests/forecast-region.test.js > the forecast region markup > takes its name from script, not from the place heading alone
 FAIL  tests/forecast-region.test.js > the forecast region markup > has name strings in both languages
 FAIL  tests/forecast-region.test.js > renderRegion > names the place and the temperature
$ node tests/forecast-browser.mjs (exit 1)
Check failed: Tab reaches the forecast region
Check failed: the region name follows the units (null)
```

## Passing after the change

```text
$ python scripts/devops.py check (exit 0)
Ran 49 tests in 90.249s
OK
 Test Files  19 passed (19)
      Tests  427 passed (427)
   Duration  8.02s (environment 74%, tests 21%, import 3%, worker 2%, transform 1%)
$ node tests/shell-browser.mjs (exit 0)
$ node tests/update-browser.mjs (exit 0)
$ node tests/forecast-browser.mjs (exit 1, only the pre-existing flake)
ok - Tab reaches the forecast region
ok - the focused forecast region shows the shared focus ring
ok - the forecast is a focusable region named by script
ok - the region name holds the place and the temperature (Gent, Flanders, Belgium, 10 °C)
ok - the region description is the prediction summary (Rain expected from 13:00 (up to 2.6 mm per hour). Temperature between 10 and 15 °C. Wind up to 40 km/h, gusts up to 70 km/h.)
ok - the region name follows the language switch (Gent, Vlaanderen, België, 10 °C)
ok - the region description follows the language switch (Regen verwacht vanaf 13:00 (tot 2,6 mm per uur). Temperatuur tussen 10 en 15 °C. Wind tot 40 km/u, windstoten tot 70 km/u.)
Check failed: ten badges sit on their elements at 320x568 (max offset 52.8px)
ok - the region name follows the units (Gent, Flanders, Belgium, 49 °F)
ok - the region description follows the units (Rain expected from 13:00 (up to 0.10 in per hour). Temperature between 49 and 59 °F. Wind up to 25 mph, gusts up to 43 mph.)
ok - the region name adds the conditions when shown (Gent, Flanders, Belgium, 49 °F, rain)
```

The 320x568 badge check also fails on main in 5 of 8 runs, so it is a pre-existing flake, not caused by this task.

