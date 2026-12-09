## Walkthrough & Validation

Findings, after review round 1: the page never scrolled sideways, but two tooltip defects reproduce with classic scroll bars.
- The About button label tooltip shows a 15 px horizontal scroll bar of its own at every width, in English and Dutch: a nowrap name wider than the 192 px maximum, inside a popover that is overflow auto.
- The guide Sky tip holds content wider than itself at 320 px.
- The Close label tooltip slid under the 15 px vertical scroll bar at 320 and 390 px.

Fixes, in app code only: js/tooltips.js clamps tooltips to the width without the scroll bar, css/style.css lets tooltips wrap and never scroll, and the guide icon columns shrink.

### Before the CSS fix: node tests/tooltip-browser.mjs, exit 1 (first 8 of 20 lines, long lines cut)
```
ok - classic scroll bars are shown, taking 15px of the viewport width
Check failed: no tooltip adds a horizontal scroll bar or leaves the viewport in 2 languages at 320, 390, 768, 1280px:
en/320px/start hover #btn-about: tooltip "About this app (version, relea" shows a 15px horizontal scroll bar of its own (scrollWidth 354 > clientWidth 190)
en/320px/start focus #btn-about: tooltip "About this app (version, relea" shows a 15px horizontal scroll bar of its own (scrollWidth 354 > clientWidth 190)
en/320px/about hover #guide-chart > li:nth-child(12) .forecast-sky: tooltip "6. SkySky condition of each ho" holds content wider than itself (scrollWidth 254 > clientWidt
en/390px/start hover #btn-about: tooltip "About this app (version, relea" shows a 15px horizontal scroll bar of its own (scrollWidth 354 > clientWidth 190)
en/390px/start focus #btn-about: tooltip "About this app (version, relea" shows a 15px horizontal scroll bar of its own (scrollWidth 354 > clientWidth 190)
en/768px/start hover #btn-about: tooltip "About this app (version, relea" shows a 15px horizontal scroll bar of its own (scrollWidth 354 > clientWidth 190)
[... 12 lines omitted ...]
```

### After the fix: node tests/tooltip-browser.mjs, exit 0
```
ok - classic scroll bars are shown, taking 15px of the viewport width
ok - no tooltip adds a horizontal scroll bar or leaves the viewport in 2 languages at 320, 390, 768, 1280px
ok - no console, page or network errors
```

### node tests/forecast-browser.mjs, exit 0, 337 ok lines (last 3 lines)
```
ok - the forecast stays a focusable region while it fills the window
ok - the sky and wind rows stay hidden on a short window
ok - no card fill console, page or network errors
```

### python scripts/devops.py check, exit 0 (last 12 lines)
```
OK
Command: "C:\Program Files\nodejs\npm.CMD" test
Process ID: 22732
> meteo@1.4.1-pre test
> vitest run
 RUN  v5.0.5 C:/Dev-Projects/meteo/.plan/work/T0058-make-tooltips-never-cause-a-horizontal-scroll-bar
 Test Files  20 passed (20)
      Tests  441 passed (441)
   Start at  09:14:18
   Duration  5.99s (environment 66%, tests 30%, import 2%, worker 1%, transform 1%)
    Isolate  20 workers spawned · ~1.34s startup each (spawn + environment, per file)
             at least ~2.49s faster with isolate: false — reuses workers across files instead of one per file
```

### Earlier regression, fixed
The first clamp observer rewrote style.left forever under happy-dom, whose boxes are empty, and hung tests/tooltips.test.js. It now skips empty boxes and unchanged values, and a unit test covers the clamp.
