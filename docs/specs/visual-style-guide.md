# Meteo Visual Style Guide
Meteo reuses a shared design system and keeps only a few local colors and overrides.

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
- [tokens.css](../../css/tokens.css) holds meteo's own colors and its overrides of contract tokens.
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
- Meteo's overrides use `:root[data-accent="{{value}}"]`, which outranks them whatever the load order.
- Blue is the default, also when the root carries no `data-accent`.

## Theme
- Settings offers System, Light, and Dark through the shared [theme-switch](../../vendor/design/js/theme-switch.js), which applies and stores a change at once.
- The choice lives under `meteo.theme`; [theme-migrate.js](../../js/theme-migrate.js) moves the old `theme` of `meteo_preferences` there once.
- [theme-boot.js](../../vendor/design/js/theme-boot.js) sets `data-theme` before first paint; [boot-params.js](../../js/boot-params.js) then applies `?theme=` for the visit and the accent.
- System removes `data-theme`, so the OS decides: [tokens.css](../../css/tokens.css) repeats its dark rules in a `prefers-color-scheme: dark` media query on `:root:not([data-theme])`.
- A test keeps the media-query copy identical to the `data-theme="dark"` rules, so edit both together.
- [theme-color.js](../../js/theme-color.js) keeps `meta[name="theme-color"]` at `#0f172a` in dark, else the accent fill: `#1a56db`, `#ca8a04`, or `#dc2626`.

## Palette overrides
Every contract token that [tokens.css](../../css/tokens.css) overrides, with the look's own value.
"Default" applies in both themes; "Dark" applies to every dark accent.
Tokens missing here keep the look's value, such as `--color-link-hover` for blue.
The token test of support.webapp does not cover these overrides; the ratios below come from meteo's tests.

| Case         | Token                    | meteo     | bright    | Reason                                                        |
| :----------- | :----------------------- | :-------- | :-------- | :------------------------------------------------------------ |
| Default      | `--color-bg`             | `#f5f7fa` | `#f4f7f9` | Keeps meteo's background; meteo's own rules read it too.      |
| Default      | `--color-text`           | `#1f2933` | `#011a26` | Keeps meteo's text color, at 13.74 or more.                   |
| Default      | `--color-text-muted`     | `#6b7280` | `#53646c` | Keeps meteo's muted text, at 4.50 or more.                    |
| Default      | `--radius-round`         | `50%`     | `50%`     | Equal to bright; meteo's own rules read it too.               |
| Light blue   | `--color-primary`        | `#1a56db` | `#006796` | Keeps meteo's blue fill, which predates bright's cerulean.    |
| Light blue   | `--color-primary-hover`  | `#163f9e` | `#004c6f` | Keeps meteo's darker blue hover.                              |
| Light blue   | `--color-primary-active` | `#163f9e` | `#004c6f` | Repeats hover, as meteo's pressed controls do.                |
| Light blue   | `--color-on-primary`     | `#ffffff` | `#ffffff` | Equal to bright.                                              |
| Light blue   | `--color-link`           | `#1a56db` | `#004c6f` | Keeps meteo's accent links, at 5.75 or more.                  |
| Light blue   | `--color-focus`          | `#1a56db` | `#006796` | Keeps meteo's blue ring.                                      |
| Light yellow | `--color-primary`        | `#b88000` | `#b88000` | Equal to bright, replacing meteo's `#ca8a04`.                 |
| Light yellow | `--color-primary-hover`  | `#a16207` | `#b88000` | Keeps meteo's darker hover; bright's equals its fill.         |
| Light yellow | `--color-primary-active` | `#a16207` | `#b88000` | Repeats hover, as meteo's pressed controls do.                |
| Light yellow | `--color-on-primary`     | `#ffffff` | `#111827` | Keeps white labels: a deliberate AA exception.                |
| Light yellow | `--color-link`           | `#a16207` | `#004c6f` | Yellow links, at 4.58 or more; meteo's `#ca8a04` fails AA.    |
| Light yellow | `--color-link-hover`     | `#854d0e` | `#004c6f` | Darker yellow on hover, meteo's AA text color.                |
| Light yellow | `--color-focus`          | `#b88000` | `#006796` | Yellow ring in the accent fill, at 3.19 or more.              |
| Light red    | `--color-primary`        | `#dc2626` | `#db2157` | Keeps meteo's red fill, which predates bright's raspberry.    |
| Light red    | `--color-primary-hover`  | `#b91c1c` | `#b71747` | Keeps meteo's darker red hover.                               |
| Light red    | `--color-primary-active` | `#b91c1c` | `#b71747` | Repeats hover, as meteo's pressed controls do.                |
| Light red    | `--color-on-primary`     | `#ffffff` | `#ffffff` | Equal to bright.                                              |
| Light red    | `--color-link`           | `#b91c1c` | `#004c6f` | Red links; meteo's `#dc2626` fails AA on `bg`.                |
| Light red    | `--color-link-hover`     | `#991b1b` | `#004c6f` | Darker red on hover, meteo's AA text color.                   |
| Light red    | `--color-focus`          | `#dc2626` | `#006796` | Red ring, at 4.49 or more.                                    |
| Dark         | `--color-bg`             | `#0f172a` | `#011a26` | Keeps meteo's navy background; meteo's own rules read it too. |
| Dark         | `--color-text`           | `#f1f5f9` | `#f4f7f9` | Keeps meteo's text color, at 13.28 or more.                   |
| Dark         | `--color-text-muted`     | `#94a3b8` | `#8ba6b3` | Keeps meteo's muted text, at 5.67 or more.                    |
| Dark blue    | `--color-primary`        | `#60a5fa` | `#00adf6` | Keeps meteo's light blue fill, which passes AA.               |
| Dark blue    | `--color-primary-hover`  | `#93c5fd` | `#7bc9fc` | Keeps meteo's lighter blue hover.                             |
| Dark blue    | `--color-primary-active` | `#bfdbfe` | `#b2dffd` | Keeps meteo's lightest blue for pressed shared controls.      |
| Dark blue    | `--color-on-primary`     | `#0f172a` | `#011a26` | Keeps meteo's navy labels, which pass AA.                     |
| Dark blue    | `--color-link`           | `#93c5fd` | `#7bc9fc` | Light blue links; meteo's `#2563eb` fails AA as text.         |
| Dark blue    | `--color-focus`          | `#60a5fa` | `#00adf6` | Keeps meteo's blue ring.                                      |
| Dark yellow  | `--color-primary`        | `#d97706` | `#d97706` | Equal to bright.                                              |
| Dark yellow  | `--color-primary-hover`  | `#b45309` | `#d97706` | Keeps meteo's darker hover; bright's equals its fill.         |
| Dark yellow  | `--color-primary-active` | `#b45309` | `#d97706` | Repeats hover, as meteo's pressed controls do.                |
| Dark yellow  | `--color-on-primary`     | `#ffffff` | `#111827` | Keeps white labels: a deliberate AA exception.                |
| Dark yellow  | `--color-link`           | `#d97706` | `#7bc9fc` | Yellow links, at 4.56 or more.                                |
| Dark yellow  | `--color-link-hover`     | `#fde68a` | `#7bc9fc` | Light yellow on hover; meteo's `#b45309` fails AA.            |
| Dark yellow  | `--color-focus`          | `#d97706` | `#00adf6` | Yellow ring, at 4.56 or more.                                 |
| Dark red     | `--color-primary`        | `#dc2626` | `#f77086` | Keeps meteo's fill; as an icon, at 3.01 or more.              |
| Dark red     | `--color-primary-hover`  | `#b91c1c` | `#fba4af` | Keeps meteo's hover, with white labels at 6.47.               |
| Dark red     | `--color-primary-active` | `#b91c1c` | `#fdcace` | Repeats hover, as meteo's pressed controls do.                |
| Dark red     | `--color-on-primary`     | `#ffffff` | `#011a26` | Keeps white labels, at 4.82 on the fill.                      |
| Dark red     | `--color-link`           | `#fca5a5` | `#7bc9fc` | Light red links; meteo's `#dc2626` fails AA as text.          |
| Dark red     | `--color-link-hover`     | `#fca5a5` | `#7bc9fc` | Equal to the link; meteo's `#b91c1c` fails AA.                |
| Dark red     | `--color-focus`          | `#dc2626` | `#00adf6` | Red ring, at 3.01 or more.                                    |

## AA exceptions
Every contrast pair in meteo's palette that misses WCAG 2.2 AA.
Each row names the worst shared ground: `bg`, `surface`, or `surface-sunken`.
Ratios are truncated to two decimals, so none reads higher than it is.
ADR-0002 rounds instead, giving 3.43 and 3.19 for the yellow labels.

| Case         | Foreground           | Background        | Ratio | Minimum | Reason                                                          |
| :----------- | :------------------- | :---------------- | :---- | :------ | :-------------------------------------------------------------- |
| Light yellow | `--color-on-primary` | `--color-primary` | 3.42  | 4.5     | Deliberate: white labels on yellow, as ADR-0002 allows.         |
| Dark yellow  | `--color-on-primary` | `--color-primary` | 3.18  | 4.5     | Deliberate: white labels on yellow, as in light.                |
| Light yellow | `--color-primary`    | `--color-bg`      | 3.19  | 4.5     | Accent headings; the component switch moves them to an AA role. |
| Light red    | `--color-primary`    | `--color-bg`      | 4.49  | 4.5     | Accent headings; the component switch moves them to an AA role. |
| Dark red     | `--color-primary`    | `--color-surface` | 3.01  | 4.5     | Accent headings; the component switch moves them to an AA role. |

The yellow hover and pressed fills keep white labels at AA: 4.92 in light and 5.02 in dark.

## Component gaps
The search and Save buttons, the close and meta icon buttons, and the place choices use the shared `button` and `icon-button` components, with no local look.
Keyboard focus uses the shared `--focus-glow`, a 2 px `--color-focus` contour with a soft halo:
- The buttons use the shared components, which draw their own focus glow.
- The search input, the settings selects, the settings checkboxes, and the theme switch use the shared `field`, `checkbox`, and `segmented` components, which draw their own focus glow.
- The transparent outline stays, so forced colors still draw the ring.
- A unit test fails when a focus rule sets a `box-shadow` without the glow.

## Decisions
- Meteo keeps its accents and colors where they pass AA, else the look's value or meteo's AA text color.
- White labels on yellow stay by choice, as ADR-0002 allows meteo through an app override.
- **[Decided]** Dark blue keeps meteo's `#60a5fa` fill and `#0f172a` labels, which pass AA.
  Hover uses `#93c5fd`; pressed shared controls use `#bfdbfe`.
- **[Decided]** Support.webapp v0.3.0 refreshed bright's blue, red, and slate primitives, so the bright column differs from meteo's overrides.
  Meteo keeps the overrides for now; dropping them adopts the refreshed palette.
- **[Decided]** The two forecast toggles use the shared `checkbox`, not the `switch`, because the Save button commits them.
- **[Decided]** The meta bar buttons are plain icon buttons, so they lose their filled accent circles; the language button shows its code as the glyph.
- **[Decided]** No meteo control is a secondary text action, so the shared `link-button` stays unused.
- **[Decided]** The search input keeps the small `--font-size-sm` text, so its placeholder fits between the two buttons at 390 px.
- Headings keep `--color-primary` until the component switch moves them to an AA text role.
- The `?theme-color=` parameter and the stored `themeColor` preference keep their names, so links and settings survive.
