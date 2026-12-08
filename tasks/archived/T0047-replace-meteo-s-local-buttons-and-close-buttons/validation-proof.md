# T0047 validation proof

## Inventory

Every `<button>` in `index.html` and `js/forecast-view.js` against the shared components:

| Control                                                             | Before                                           | After                                  |
| ------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------- |
| `#btn-about-back`, `#btn-config-close`                              | `modal-close view-close-btn btn-*-close`         | `icon-button`, glyph `close`           |
| `#btn-current-location`                                             | `btn-current-location`                           | `icon-button start-locate`             |
| `#btn-change-place`, `#btn-config`, `#btn-lang`, `#btn-about`, `#btn-install` | `start-meta-item start-meta-btn(-action)` | `icon-button`                          |
| `#btn-search`                                                       | `btn-primary btn-start-arrow`                    | `button start-submit`                  |
| `#btn-config-save`                                                  | `btn-primary`                                    | `button`                               |
| place choices (built in `forecast-view.js`)                         | `place-choice`                                   | `button button--secondary place-choice`|

No control is a secondary text action, so `link-button` has no user.
The pwa update toast button already comes from the shared toast.

## Red phase: new tests before the switch

Command: `npx vitest run tests/buttons.test.js`

```
 Test Files  1 failed (1)
      Tests  30 failed | 2 passed (32)
```

## Green phase

Command: `python scripts/devops.py check`

```
Ran 48 tests in 22.539s
OK
 Test Files  14 passed (14)
      Tests  330 passed (330)
```

Browser suites, each run with exit code 0:

```
node tests/shell-browser.mjs    exit 0
node tests/forecast-browser.mjs exit 0
node tests/update-browser.mjs   exit 0
```

`forecast-browser.mjs` first failed `light blue buttons use #ffffff text` because it read `#btn-config`, now a muted icon button.
The check now reads `#btn-search`, the shared primary button.
`design.test.js` lowered its focus-rule sanity floor from 5 to 1, because the local button focus rules are gone.

## Visual

Command: `node tests/switch-proof.mjs --out {{scratchpad}}/before --root {{main-checkout}}` and `--out {{scratchpad}}/after`.
It captures start, forecast, about, config, and offline at 390 px and 1440 px in light and dark.
Viewed: start and forecast at 390 px light, settings and about at 390 px dark.
The meta bar icons lose their filled accent circles, as the style guide now records.

## Service worker

`python scripts/devops.py sw` regenerated the cache name: `meteo-v1.3.1-pre-73d1a339284bf5bd` to `meteo-v1.3.1-pre-9dfd29f8dfda9507`.

### Screenshots

| Screen | Before | After |
| ------ | ------ | ----- |
| Start, 390 px light | [before](screenshots/before-start-390-light.png) | [after](screenshots/after-start-390-light.png) |
| Start, 390 px dark | [before](screenshots/before-start-390-dark.png) | [after](screenshots/after-start-390-dark.png) |
| About, 390 px light | [before](screenshots/before-about-390-light.png) | [after](screenshots/after-about-390-light.png) |
| About, 390 px dark | [before](screenshots/before-about-390-dark.png) | [after](screenshots/after-about-390-dark.png) |
| Config, 390 px light | [before](screenshots/before-config-390-light.png) | [after](screenshots/after-config-390-light.png) |
| Config, 390 px dark | [before](screenshots/before-config-390-dark.png) | [after](screenshots/after-config-390-dark.png) |


## Review round 1 rework

Blocking: `tests/dark-blue-browser.mjs` expected the hover fill on keyboard focus; the shared `button` keeps its resting fill and draws the focus glow. The test now expects the resting fill for `default` and `focus`.
Non-blocking: fixed the stale comment in `css/style.css`; `screens.js` now also sets the `hidden` attribute, so the shell's edge inset gives both close buttons the same right edge (386 px, margin-end -12px at 390 px). The Read log entry's count of nine buttons is a typo for ten.

```n$ python scripts/devops.py check   -> Ran 48 tests OK; Test Files 14 passed; Tests 330 passed
$ node tests/dark-blue-browser.mjs   exit 0
$ node tests/shell-browser.mjs      exit 0
$ node tests/forecast-browser.mjs   exit 0
$ node tests/update-browser.mjs     exit 0
```
