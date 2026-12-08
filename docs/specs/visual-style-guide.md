# Meteo Visual Style Guide
Meteo reuses a shared design system and keeps only a few local app colors.

## Design System
- [icons.js](../../js/icons.js) references external symbols while preserving caller sizes, strokes, colors, and labels.
- Close, search, help, and settings use the unchanged bright sprite.
- [icons.svg](../../assets/icons.svg) retains weather and other glyphs absent from the pinned bright sprite.
- Both sprites are precached for offline use.
- Reproduce the migration with `node scripts/migrate-icons.mjs`, using the recorded original geometry fixture.
- Meteo uses [support.webapp](https://github.com/gpellicciotta/support.webapp) with its `bright` look.
- [design.json](../../design.json) pins the version; the release is vendored in [vendor/design](../../vendor/design).
- The look's own page is [bright.md](https://github.com/gpellicciotta/support.webapp/blob/main/docs/specs/looks/bright.md).
- [style.css](../../css/style.css) imports the public [index.css](../../vendor/design/looks/bright/index.css), then [tokens.css](../../css/tokens.css).
- [tokens.css](../../css/tokens.css) holds meteo's own colors, with no override of a contract token.
  It is the only app stylesheet with raw colors.
- Meteo has no gallery of its own yet; the shared gallery shows the look.
- The offline indicator uses the shared warning banner and offline sprite icon.
- Service worker updates use the shared persistent toast and polite live region; Update activates the worker and reloads.
- App-generated icons retain their dimensions through `app-icon`; `icon` belongs to shared sprite icons.

## Accents
- Users pick a blue, yellow, or red accent in Settings or with `?theme-color=`.
- The app sets the accent as `data-accent` on the root element, next to `data-theme`; [boot-params.js](../../js/boot-params.js) sets it before first paint.
- `data-accent` is the look's variant attribute, as [ADR-0002](https://github.com/gpellicciotta/support.webapp/blob/main/docs/adrs/ADR-0002-looks.md) defines.
- The look's variant rules use a bare `[data-accent="{{value}}"]` selector.
- Meteo's own accent tokens use `:root[data-accent="{{value}}"]`, which outranks the look's rules whatever the load order.
- Blue is the default, also when the root carries no `data-accent`.

## Theme
- Settings offers System, Light, and Dark through the shared [theme-switch](../../vendor/design/js/theme-switch.js), which applies and stores a change at once.
- The choice lives under `meteo.theme`; [theme-migrate.js](../../js/theme-migrate.js) moves the old `theme` of `meteo_preferences` there once.
- [theme-boot.js](../../vendor/design/js/theme-boot.js) sets `data-theme` before first paint; [boot-params.js](../../js/boot-params.js) then applies `?theme=` for the visit and the accent.
- System removes `data-theme`, so the OS decides: [tokens.css](../../css/tokens.css) repeats its dark rules in a `prefers-color-scheme: dark` media query on `:root:not([data-theme])`.
- A test keeps the media-query copy identical to the `data-theme="dark"` rules, so edit both together.
- **[Decided]** The dark card tokens follow the bright dark surfaces: `--color-card` is `#132c37`, `--color-card-subtle` is `#05222e`, and `--color-card-border` and `--color-border-subtle` are `#294350`.
- [theme-color.js](../../js/theme-color.js) keeps `meta[name="theme-color"]` at `#132c37` in dark, the bright look's dark top-bar surface, else the accent fill: `#006796`, `#b88000`, or `#db2157`.
- **[Decided]** The manifest `theme_color` is the default blue fill `#006796` and its `background_color` is the light page background `#f4f7f9`, since a manifest cannot follow the theme or the accent. [chrome-colors.test.js](../../tests/chrome-colors.test.js) derives all of these from the bright look files.

## Palette overrides
None. Meteo overrides no contract token, so the bright look alone sets the palette in both themes and every accent.
[tokens.css](../../css/tokens.css) holds only app tokens the contract lacks: feedback and rain colors, the changelog badges, and each accent's tint, border, text, dark, and shadow companions.
A test fails when a contract token appears in it, also in the System copy.

## AA exceptions
Every contrast pair of the look's accent roles that misses WCAG 2.2 AA.
Each row names the worst shared ground: `bg`, `surface`, or `surface-sunken`.
Ratios are truncated to two decimals, so none reads higher than it is.
A test fails when this table differs from the measured pairs.

| Case         | Foreground        | Background   | Ratio | Minimum | Reason                                                          |
| :----------- | :---------------- | :----------- | :---- | :------ | :-------------------------------------------------------------- |
| Light yellow | `--color-primary` | `--color-bg` | 3.18  | 4.5     | Accent headings; the component switch moves them to an AA role. |
| Light red    | `--color-primary` | `--color-bg` | 4.46  | 4.5     | Accent headings; the component switch moves them to an AA role. |

The look's labels pass AA on every fill: the dark labels on yellow in both themes, and white or dark labels on blue and red.
Links, focus rings, and the app's accent text pass on every shared ground.

## Component gaps
The search and Save buttons, the close and meta icon buttons, and the place choices use the shared `button` and `icon-button` components, with no local look.
Keyboard focus uses the shared `--focus-glow`, a 2 px `--color-focus` contour with a soft halo:
- The buttons use the shared components, which draw their own focus glow.
- The search input, the settings selects, the settings checkboxes, and the theme switch use the shared `field`, `checkbox`, and `segmented` components, which draw their own focus glow.
- The transparent outline stays, so forced colors still draw the ring.
- A unit test fails when a focus rule sets a `box-shadow` without the glow.

## Decisions
- **[Decided]** Meteo overrides no contract token, adopting the refreshed bright palette: cerulean blue, raspberry red, and amber yellow fills.
  The accents keep the look's AA labels, so yellow takes dark labels instead of white; the old white-on-yellow exception is gone.
- **[Decided]** Rain colors follow the accent fill, so light yellow rain uses `#b88000`, which passes 3:1 on cards.
- **[Decided]** Dark yellow and dark red take lighter `--color-primary-dark` values, which pass AA as text on their tints.
- **[Decided]** The forecast toggles use the shared `checkbox`, not the `switch`, because the Save button commits them.
- **[Decided]** The meta bar buttons are plain icon buttons, so they lose their filled accent circles; the language button shows its code as the glyph.
- **[Decided]** No meteo control is a secondary text action, so the shared `link-button` stays unused.
- **[Decided]** The search input keeps the small `--font-size-sm` text, so its placeholder fits between the two buttons at 390 px.
- Headings keep `--color-primary` until the component switch moves them to an AA text role.
- The `?theme-color=` parameter and the stored `themeColor` preference keep their names, so links and settings survive.