# Project Planning
An overview of all tasks and their planning.

## Next Milestone
- [ ] T0056 Fix the flaky 320x568 guide badge offset check in forecast-browser.mjs, which fails about half the runs on main.
- [~] T0057 [owner: @claude] Move focus to the forecast region after the user picks a new place, so Narrator reads the new prediction at once.
- [ ] T0055 [protocol: adhoc] Verify with Narrator in Edge that Tab reaches the main forecast and announces its summary, and record the result.
- [x] T0054 Align theme-color meta, manifest, and icons with the refreshed bright accent fills and the dark card tokens.
- [x] T0042 Make focusing the main forecast announce its prediction summary with a screen reader, verified with Narrator.
- [x] T0044 Vendor support.webapp v0.6.0 and compare the screenshots.
- [x] T0050 Replace the install code in pwa.js with the shared install-prompt module.
- [x] T0048 Replace the settings and search form controls with the shared field, checkbox, and switch components.
- [x] T0045 Precache the vendored Lexend fonts in sw.js and make the precache test follow font url() references.
- [x] T0041 Replace meteo's CSS data-tooltip and title tooltips with the package attachTooltip, so descriptions are announced.
- [x] T0052 Replace meteo's i18n.js with the shared i18n module, keeping the data-i18n markup and both catalogs.
- [x] T0049 Replace meteo's theme.js and inline theme boot with the shared theme-boot and theme-switch modules.
- [x] T0047 Replace meteo's local buttons and close buttons with the shared button and icon-button components.
- [x] T0046 Drop every meteo override of bright contract tokens, adopting the refreshed bright palette and its AA labels.
- [x] T0043 Replace the meteo icons, favicons, and manifest icons with the shared support.webapp hexagon icon set.
- [x] T0051 Replace meteo's changelog renderer in the About view with the shared release-notes component.
- [x] T0053 Rebuild the About view on the shared help-page component, with its guide as FAQ topics and release notes.

## Backlog
*(Currently no tasks)*
