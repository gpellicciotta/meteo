## Walkthrough & Validation

Findings: no page ever scrolled sideways. The Close label tooltip did leave the visible viewport at 320 and 390 px, under the 15 px classic scroll bar, because the shared placement clamps to window.innerWidth. The fix clamps every tooltip to documentElement.clientWidth in js/tooltips.js.

### Before the fix: node tests/tooltip-browser.mjs, exit 1 (first 12 of 18 lines)
```
ok - classic scroll bars are shown, taking 15px of the viewport width
Check failed: no tooltip adds a horizontal scroll bar or leaves the viewport in 2 languages at 320, 390, 768, 1280px:
en/320px/config hover #btn-config-close: tooltip "Close" leaves the 305x600 viewport (247.8..310.2, 53.5..84.5)
en/320px/config focus #btn-config-close: tooltip "Close" leaves the 305x600 viewport (247.8..310.2, 53.5..84.5)
en/320px/about hover #btn-about-back: tooltip "Close" leaves the 305x600 viewport (247.8..310.2, 53.5..84.5)
en/320px/about focus #btn-about-back: tooltip "Close" leaves the 305x600 viewport (247.8..310.2, 53.5..84.5)
en/390px/config hover #btn-config-close: tooltip "Close" leaves the 375x600 viewport (317.8..380.2, 53.5..84.5)
en/390px/config focus #btn-config-close: tooltip "Close" leaves the 375x600 viewport (317.8..380.2, 53.5..84.5)
en/390px/about hover #btn-about-back: tooltip "Close" leaves the 375x600 viewport (317.8..380.2, 53.5..84.5)
en/390px/about focus #btn-about-back: tooltip "Close" leaves the 375x600 viewport (317.8..380.2, 53.5..84.5)
nl/320px/config hover #btn-config-close: tooltip "Sluiten" leaves the 305x600 viewport (242.8..315.2, 53.5..84.5)
nl/320px/config focus #btn-config-close: tooltip "Sluiten" leaves the 305x600 viewport (242.8..315.2, 53.5..84.5)
[... 6 lines omitted ...]
```

### After the fix: node tests/tooltip-browser.mjs, exit 0
```
ok - classic scroll bars are shown, taking 15px of the viewport width
ok - no tooltip adds a horizontal scroll bar or leaves the viewport in 2 languages at 320, 390, 768, 1280px
ok - no console, page or network errors
```

### node tests/forecast-browser.mjs, exit 0, 337 ok lines (last 4 lines)
```
ok - the card fills the column width and the chart the free height at 5 sizes in light and dark
ok - the forecast stays a focusable region while it fills the window
ok - the sky and wind rows stay hidden on a short window
ok - no card fill console, page or network errors
```

### python scripts/devops.py check, exit 0 (last 14 lines)
```
----------------------------------------------------------------------
Ran 49 tests in 29.259s
OK
Command: "C:\Program Files\nodejs\npm.CMD" test
Process ID: 9936
> meteo@1.4.1-pre test
> vitest run
 RUN  v5.0.5 C:/Dev-Projects/meteo/.plan/work/T0058-make-tooltips-never-cause-a-horizontal-scroll-bar
 Test Files  20 passed (20)
      Tests  441 passed (441)
   Start at  08:58:38
   Duration  6.55s (environment 69%, tests 28%, import 2%, worker 1%)
    Isolate  20 workers spawned · ~1.50s startup each (spawn + environment, per file)
             at least ~2.78s faster with isolate: false — reuses workers across files instead of one per file
```

### Regression found and fixed: vitest hung on tests/tooltips.test.js
The first observer version rewrote style.left forever under happy-dom, whose boxes are empty. The guard now skips empty boxes and unchanged values, and a unit test covers the clamp.
```

 Test Files  20 passed (20)
      Tests  441 passed (441)
   Start at  08:56:55
   Duration  6.56s (environment 68%, tests 27%, import 2%, worker 1%, transform 1%)

```
