# T0056 validation proof

## Cause (before the fix)

Instrumented copy of the test, 320x568, 100 ms pause then read, per-badge offsets:

```
PROBE stale at 320 offsets 17.4,34.8,34.8,34.8,34.8,34.8,34.8,34.8,52.8,52.8
PROBE + 25 ms 52.8   (run 1; settled 0.0 at +50 ms)
PROBE + 25 ms 52.8, +50, +75, +100 52.8, +125 0.0   (run 2)
```

Offsets are multiples of 17.4 px (one summary line), so badges still hold the 390x844 layout.
Every probe settled to 0.0 px within 125 ms, so the app places the badges correctly; the test read before the frame that delivers ResizeObserver.

Plain run before the fix: `Check failed: ten badges sit on their elements at 320x568 (max offset 52.8px)` in 6 of 6 consecutive runs under load, and 2 of 4 earlier runs.

## Deterministic check after the fix

`node tests/forecast-browser.mjs` output line:

```
ok - the guide badges follow a layout change after the next frame (17.4px at once, 0.0px after)
```

## Ten consecutive runs of `node tests/forecast-browser.mjs` after the fix

```
run 1 exit=0 | ok - ten badges sit on their elements at 320x568 (max offset 0.0px)
run 2 exit=0 | ok - ten badges sit on their elements at 320x568 (max offset 0.0px)
run 3 exit=0 | ok - ten badges sit on their elements at 320x568 (max offset 0.0px)
run 4 exit=0 | ok - ten badges sit on their elements at 320x568 (max offset 0.0px)
run 5 exit=0 | ok - ten badges sit on their elements at 320x568 (max offset 0.0px)
run 6 exit=0 | ok - ten badges sit on their elements at 320x568 (max offset 0.0px)
run 7 exit=0 | ok - ten badges sit on their elements at 320x568 (max offset 0.0px)
run 8 exit=0 | ok - ten badges sit on their elements at 320x568 (max offset 0.0px)
run 9 exit=0 | ok - ten badges sit on their elements at 320x568 (max offset 0.0px)
run 10 exit=0 | ok - ten badges sit on their elements at 320x568 (max offset 0.0px)
```

## `python scripts/devops.py check`

```
Ran 49 tests in 38.968s
OK
Test Files  20 passed (20)
     Tests  437 passed (437)
```
