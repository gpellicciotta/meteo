# T0049 validation proof

## Walkthrough & Validation

Boot scripts, switch, migration, URL overrides, and theme-color follow the Decided design in the task log.

## Red run before the switch

Command: npx vitest run tests/theme.test.js

```text
FAIL  tests/theme.test.js [ tests/theme.test.js ]
Error: Failed to resolve import "../js/theme-color.js" from "tests/theme.test.js". Does the file exist?
Test Files  1 failed (1)
```


## Green run after the switch

Command: python scripts/devops.py check (exit 0)

```text
----------------------------------------------------------------------
Ran 48 tests in 34.377s
OK
Command: "C:\Program Files\nodejs\npm.CMD" test
Process ID: 44412
> meteo@1.3.1-pre test
> vitest run
 RUN  v5.0.5 C:/Dev-Projects/meteo/.plan/work/T0049-replace-meteo-s-theme-js-and-inline-theme
 Test Files  13 passed (13)
      Tests  298 passed (298)
   Start at  11:59:55
   Duration  4.61s (environment 76%, tests 19%, import 3%, worker 1%, transform 1%)
    Isolate  13 workers spawned · ~1.63s startup each (spawn + environment, per file)
             at least ~1.40s faster with isolate: false — reuses workers across files instead of one per file
```

Command: npm run test:browser (shell, forecast, update suites; exit 0; 481 ok lines, 0 failed checks)

```text
ok - Settings starts on the System theme
ok - the System theme leaves data-theme to the stylesheet
ok - choosing the dark theme applies it at once
ok - the theme is stored under meteo.theme at once
ok - the dark theme sets the dark theme-color
ok - closing Settings keeps the chosen theme
ok - the stored theme applies again after a reload
ok - Settings shows the stored theme
ok - choosing System removes data-theme again
ok - the System theme with a light OS sets the blue theme-color
ok - choosing the yellow accent previews it as data-accent
ok - closing Settings without saving reverts the accent preview
ok - previewing the red accent sets the red theme-color
ok - the saved accent applies again after a reload
ok - saving stores no theme in the preferences blob
ok - F1 in Settings reverts the unsaved accent preview
ok - the light blue page sets data-accent="blue"
ok - the dark blue page sets data-accent="blue"
ok - the light yellow page sets data-accent="yellow"
ok - the dark yellow page sets data-accent="yellow"
ok - the light red page sets data-accent="red"
ok - the dark red page sets data-accent="red"
ok - System with a dark OS leaves data-theme unset
ok - System with a dark OS uses the dark yellow --color-bg
ok - System with a dark OS uses the dark yellow --color-text
ok - System with a dark OS uses the dark yellow --color-primary
ok - System with a dark OS sets the dark theme-color
ok - System follows the OS back to light without a reload
ok - System follows the OS back to the yellow theme-color
ok - a theme stored in the old preferences keeps applying
```

Command: python scripts/devops.py lint (exit 0): All 6 markdown files passed linting.



## Review round 1 rework: bare label rule removed

Red: the new theme-options assertion against the old css/style.css (git show HEAD version restored temporarily):

```text
Check failed: the theme options have no bottom margin (6px, 6px, 6px)
```

Green: python scripts/devops.py check (exit 0)

```text
> meteo@1.3.1-pre test
> vitest run
 RUN  v5.0.5 C:/Dev-Projects/meteo/.plan/work/T0049-replace-meteo-s-theme-js-and-inline-theme
 Test Files  13 passed (13)
      Tests  298 passed (298)
   Start at  12:12:46
   Duration  4.42s (environment 77%, tests 19%, import 3%, worker 1%, transform 1%)
    Isolate  13 workers spawned · ~1.61s startup each (spawn + environment, per file)
             at least ~1.38s faster with isolate: false — reuses workers across files instead of one per file
```

Green: npm run test:browser (exit 0; 484 ok lines, 0 failed checks), including:

```text
ok - the theme options have no bottom margin (0px, 0px, 0px)
ok - only the checked theme option is semibold (system 400, light 400, dark 600)
ok - the theme options sit evenly inside their track (top 4,4,4, bottom 4,4,4)
```

