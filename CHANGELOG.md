# Versioned Changes

A summarized overview of all changes, per version of this project.

> Entries will be added in reverse chronological order, so with the most recent at the top.
>
> The top-most version heading is always the active in-development version, identified by a `-pre`
> suffix on its version number (e.g. `## v1.1.1-pre`) instead of a status tag. Once a version is frozen
> or released, that suffix is replaced by one of these status codes:
> - `[{{date}}]` - frozen/finalized on {{date}}
> - `[released: {{date}}]` - released to package manager or production on {{date}}
> - `[broken]` - considered broken and not be used

---

## v1.5.1-pre
- Docs: Adopted the shared MIT license text and listed third-party components in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## v1.5.0 [released: 2026-12-09]
- FrontEnd: Replaced the flat blue favicon in `assets/favicon.svg` and `favicon.ico` with the blue-dimensional meteo icon from support.webapp, so every app icon now uses that variant, and regenerated [sw.js](sw.js).
- FrontEnd: Let the forecast card span the whole main column instead of 640 px, and let the hourly bars grow to the height left between the intro and the action bar, never below their old height and without adding a scroll bar.
- FrontEnd: Kept every tooltip inside the visible viewport beside classic scroll bars, where the Close tooltip on 320 and 390 px screens slid under the scroll bar, by clamping it to the width without the scroll bar in [js/tooltips.js](js/tooltips.js).
- FrontEnd: Stopped the About button tooltip from showing its own horizontal scroll bar with classic scroll bars, by letting long tooltip names wrap and by never letting a tooltip scroll, and let the two icon columns of the guide Sky tip shrink so its names wrap on narrow screens.
- DevEx: Added [tests/tooltip-browser.mjs](tests/tooltip-browser.mjs), which shows classic scroll bars and checks in English and Dutch at 320, 390, 768, and 1280 px that hovering or focusing each tooltip trigger and the About guide sample never adds a horizontal scroll bar to the page or a tooltip, never overflows a tooltip, and never leaves the viewport.

## v1.4.0 [released: 2026-12-08]
- FrontEnd: Moved the Save button in Settings to the right edge of the action bar.
- DevEx: Made the review server serve web files with fixed MIME types, so Windows registries that map `.js` to `text/plain` no longer break module scripts.
- DevEx: Replaced the fixed 100 ms wait in the guide badge browser check with a wait for a settled layout, ending its random failures at 320 px.
- FrontEnd: Moved focus to the forecast region once the forecast of a place the user picked renders, from the list, a single search result, or the current location button, so a screen reader announces the new prediction at once; start-up, background refreshes, language and unit changes, and a saved forecast shown offline leave focus alone.
- FrontEnd: Made the forecast a focusable region that Tab reaches, so a screen reader announces "Weather forecast for", the place, and the whole prediction summary as its name, which follows the language and units.
- FrontEnd: Rebuilt the About view on the shared help page: search, topic chips, and FAQ items now hold the forecast guide, the icon meanings, the data sources, the support links, and the release notes, while the numbered sample card, its hover tips, and every translation stay; the About cards and their styles are gone.
- FrontEnd: Replaced the About view's own changelog renderer `js/changelog.js` and its `.changelog-*` styles with the shared release-notes component: releases collapse with the newest open, show a status chip and date, and keep the area names as badges, while links in entries now show as plain text.
- FrontEnd: Moved the dark card tokens from the old Tailwind slate to the bright dark surfaces: cards are `#132c37`, subtle cards `#05222e`, and card and subtle borders `#294350`, in both the Dark theme and the System copy.
- FrontEnd: Aligned the `theme-color` meta, the manifest `theme_color`, and the manifest `background_color` with the bright look: the accent fills are now `#006796`, `#b88000`, and `#db2157`, dark uses the `#132c37` top-bar surface, and the splash background is `#f4f7f9`.
- FrontEnd: Replaced the app icon with the shared hexagon icon set from support.webapp v0.6.0: the flat blue icon for the tab, `favicon.ico`, and `assets/favicon.svg`, and the dimensional blue icon for the apple touch icon and the manifest `any` and `maskable` icons, keeping every file path and removing the redundant PNG icon link from the head.
- Tooling: Retired `scripts/generate-pwa-icons.py`, since support.webapp renders every icon rendition, and regenerated [sw.js](sw.js) so installed clients fetch the new icons.
- FrontEnd: Replaced `js/i18n.js` with the shared i18n module, keeping the `data-i18n` markup, both string catalogs, the `meteo_lang` stored key, and the language-change event; language detection and catalog loading moved to [js/language.js](js/language.js).
- FrontEnd: Replaced the CSS and native title tooltips of the icon buttons with the shared tooltip, so screen readers announce the settings, install, and language tooltips as descriptions and the other buttons show their name.
- FrontEnd: Precached the vendored Lexend font files in the service worker, so the font works offline.
- FrontEnd: Moved the vendored design system to v0.6.0, adding the Lexend font, the focus glow, and refreshed component and banner spacing.
- FrontEnd: Replaced the install button code with the shared install-prompt module, which hides the button in the installed app and after a dismissed prompt.
- FrontEnd: Replaced the search input and the settings selects and checkboxes with the shared field and checkbox components, keeping their labels, ids, and saved values.
- FrontEnd: Replaced `js/theme.js` and the inline startup script with the shared theme-boot and theme-switch modules; Settings now offers System, Light, and Dark as a segmented control that applies and stores the choice at once, and the System theme follows the OS through CSS. The stored theme moved from `meteo_preferences` to `meteo.theme` and is migrated once, `?theme=` and `?theme-color=` still override for a visit, and `data-accent` and the accent setting are unchanged.
- FrontEnd: Removed the unscoped `label` rule from [css/style.css](css/style.css), which leaked a margin and bold weight into the shared segmented, field, and checkbox labels.
- FrontEnd: Replaced the local buttons, close buttons, and meta bar buttons with the shared button and icon-button components, so the meta bar icons lose their filled accent circles, and removed their styles and unused tokens.
- FrontEnd: Dropped every override of a bright contract token from [css/tokens.css](css/tokens.css), adopting the refreshed bright palette: cerulean blue, raspberry red, and amber yellow fills, a teal-black dark ground, and the look's AA labels, so yellow takes dark labels instead of white; the visual style guide lists no palette override and only two remaining AA exceptions.

## v1.3.0 [released: 2026-11-15]
- FrontEnd: Adopted accessible light-blue fills and dark labels for dark blue, removing its contrast exceptions.
- DevEx: Lint and format now use the running interpreter's pinned support-python instead of a global launcher.
- DevEx: `devops.py lint` and `format` now also cover [docs/index.md](docs/index.md) and the [visual style guide](docs/specs/visual-style-guide.md).
- DevEx: [devops.py](scripts/devops.py) now runs only on the pinned support-python, switching to the project or primary-checkout `.venv` and failing otherwise.
- FrontEnd: Moved icons to external sprites while preserving glyphs, presentation, and offline availability.
- DevEx: Rebuilt [devops.py](scripts/devops.py) on support-python v3.2.0 DevopsCli, adding `test --slow`, `format`, `release`, and a project-local `.venv`.
- FrontEnd: Removed unused quiz leftovers: 16 icons, 12 style classes, and 9 tokens, with no visual change.
- FrontEnd: Moved the three screens into the support.webapp app shell: sticky top and action bars, a narrow centered column, and no wide-screen card.
- FrontEnd: Added a skip link, visible keyboard focus rings, and reduced-motion handling from the shared design system.
- FrontEnd: Darkened the light yellow accent to `#b88000`, the bright look's AA fill, keeping white labels.
- DevEx: Vendored support.webapp 0.1.0 with the bright look, pinned in [design.json](design.json) and checked by `devops.py check`.
- FrontEnd: Renamed the root attribute `data-theme-color` to `data-accent`, the bright look's variant attribute, with no visual change.
- DevEx: Added a [visual style guide](docs/specs/visual-style-guide.md) listing every palette override and AA exception, including white labels on yellow.
- FrontEnd: Adopted the shared offline banner, accessible update notification, and public bright stylesheet entry point.

## v1.2.0 [released: 2026-11-02]
- DevEx: Added unified [devops.py](scripts/devops.py) CLI for testing, linting, review server, service worker, and deployment.
- DevEx: Consolidated review server operations into [devops.py](scripts/devops.py) and removed obsolete run-review-server.py.

## v1.1.0 [released: 2026-10-29]
- FrontEnd: Added an off-by-default wind setting with the wind summary and, on tall screens, hourly speeds and direction arrows.
- FrontEnd: Added an off-by-default sky setting showing the summary condition icon and, on tall screens, hourly condition icons.
- FrontEnd: Added °F, inch, mph and m/s unit settings, prefilled from the current location's country, else metric.
- FrontEnd: Added an About guide numbering every part of a full sample forecast, with icon meanings, mouse tooltips and F1 access.
- FrontEnd: Removed the forecast legend and data source links below the forecast, which the About view now covers.
- FrontEnd: Switched the yellow accent buttons to white text, keeping the current yellow shades.

## v1.0.0 [released: 2026-10-28]
- FrontEnd: Colored the rain bars, amounts and wet forecast summary with the chosen accent color.
- FrontEnd: Hid the search row once a forecast is shown, with a footer search button to show it again.
- FrontEnd: Centered the start view title and description, which sat 24 pixels left of center.
- FrontEnd: Put each forecast summary sentence on its own line in a smaller font.
- FrontEnd: Named the current location by town, province and country from OpenStreetMap, keeping the coordinates when the lookup fails.
- FrontEnd: Showed the last saved forecast from the current hour on when starting offline, resuming offline, or when a refresh fails.
- FrontEnd: Labeled the current forecast hour "Now" in bold, saying "now" in the summary when rain is already falling.
- FrontEnd: Refreshed a forecast older than 15 minutes in the background when the app becomes visible again.
- FrontEnd: Spaced forecast time labels every two hours on phones, preserving all hourly bars and accessible descriptions.
- FrontEnd: Limited place searches and forecasts, including response bodies, to 10 seconds, showing the existing network error on timeout.
- FrontEnd: Added a theme-colored current-weather icon with day/night variants and localized accessible labels before the forecast summary.
- FrontEnd: Added maximum wind speed and gusts from 50 km/h to the forecast summary in English and Dutch.
- FrontEnd: Moved the location button beside the search field and the place and update lines below the forecast card.

## v0.1.0 [released: 2026-10-28]
- FrontEnd: Replaced the copied traffic-sign icon with a Meteo rain-cloud app icon and manifest name.
- FrontEnd: Added place search and current location with a 12-hour forecast of hourly rain bars and temperatures from Open-Meteo.
- FrontEnd: Started Meteo from the Verkeersregels Quiz shell with its start, About and Settings views in English and Dutch.
