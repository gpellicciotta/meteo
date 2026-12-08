# T0053 validation proof

## Failing tests before the switch

Command: `npx vitest run tests/about-help.test.js` (exit code 1)

```text

 RUN  v5.0.5 C:/Dev-Projects/meteo/.plan/work/T0053-rebuild-the-about-view-on-the-shared-help

 ❯ tests/about-help.test.js (0 test)

⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/about-help.test.js [ tests/about-help.test.js ]
```


## New tests after the switch

Command: `npx vitest run tests/about-help.test.js tests/about-changelog.test.js` (exit code 0)

```text
 RUN  v5.0.5 C:/Dev-Projects/meteo/.plan/work/T0053-rebuild-the-about-view-on-the-shared-help
 Test Files  2 passed (2)
      Tests  39 passed (39)
   Duration  2.73s (tests 59%, environment 39%, import 1%, worker 1%, transform 1%)
```

## Browser suites

Command: `npm run test:browser` (exit code 0; 490 ok lines, 0 failed checks)

```text
ok - Escape keeps about open when the toast consumes it
ok - the Update toast stays above the taller start action bar
ok - the toast text keeps the text color, not the app's muted paragraphs (rgb(1, 26, 38))
ok - the Update toast stays past the 8 second expiry of ordinary toasts
ok - Update activates the waiting worker and reloads under it
ok - the new worker removes the old cache
ok - the reloaded page shows no Update toast
ok - no console, page or network errors
```

## Completion check

Command: `python scripts/devops.py check` (exit code 0)

```text
Process ID: 23200
..........................warning: in the working copy of 'CHANGELOG.md', LF will be replaced by CRLF the next time Git touches it
.warning: in the working copy of 'CHANGELOG.md', LF will be replaced by CRLF the next time Git touches it
.warning: in the working copy of 'CHANGELOG.md', LF will be replaced by CRLF the next time Git touches it
.warning: in the working copy of 'CHANGELOG.md', LF will be replaced by CRLF the next time Git touches it
.warning: in the working copy of 'CHANGELOG.md', LF will be replaced by CRLF the next time Git touches it
.warning: in the working copy of 'CHANGELOG.md', LF will be replaced by CRLF the next time Git touches it
.................
----------------------------------------------------------------------
Ran 48 tests in 24.595s
OK
Command: "C:\Program Files\nodejs\npm.CMD" test
Process ID: 35588
> meteo@1.3.1-pre test
> vitest run
 RUN  v5.0.5 C:/Dev-Projects/meteo/.plan/work/T0053-rebuild-the-about-view-on-the-shared-help
 Test Files  18 passed (18)
      Tests  416 passed (416)
   Start at  16:46:23
   Duration  5.86s (environment 70%, tests 26%, import 3%, worker 1%, transform 1%)
    Isolate  18 workers spawned · ~1.56s startup each (spawn + environment, per file)
             at least ~2.46s faster with isolate: false — reuses workers across files instead of one per file
```

## Screenshots

- Before: [en 390](before-en-390.png), [en 1280](before-en-1280.png), [nl 390](before-nl-390.png), [nl 1280](before-nl-1280.png)
- After: [en 390](after-en-390.png), [en 1280](after-en-1280.png), [nl 390](after-nl-390.png), [nl 1280](after-nl-1280.png)

