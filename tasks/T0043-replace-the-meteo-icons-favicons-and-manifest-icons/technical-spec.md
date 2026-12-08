## Icon Mapping
Source folders are `src/img/app-icons/{{style}}/` in support.webapp; see the [app icons spec](https://github.com/gpellicciotta/support.webapp/blob/main/docs/specs/app-icons.md).

| Use                       | Style              | Source file                                     | Target                                            |
| :------------------------ | :----------------- | :---------------------------------------------- | :------------------------------------------------ |
| SVG favicon               | `blue-flat`        | `meteo-icon.svg`                                | `assets/favicon.svg`                              |
| Favicon                   | `blue-flat`        | `meteo-icon.ico`                                | `favicon.ico`                                     |
| Apple touch icon          | `blue-dimensional` | `meteo-apple-touch-icon.png`                    | `assets/icons/apple-touch-icon.png`               |
| Manifest `any` icons      | `blue-dimensional` | `meteo-icon-192.png`, `meteo-icon-512.png`      | `assets/icons/icon-192.png`, `icon-512.png`       |
| Manifest `maskable` icons | `blue-dimensional` | `meteo-icon-maskable-{192,512}.png`             | `assets/icons/icon-maskable-{192,512}.png`        |

Notes:
- Remove `<link rel="icon" type="image/png" sizes="192x192">` from `index.html`, since `icon-192.png` becomes dimensional.
- Delete `scripts/generate-pwa-icons.py` and its references in docs and devops commands.
- Regenerate the service worker with `scripts/generate-sw.py`, so clients fetch the new icons.

Mechanical command: python scripts/generate-sw.py
Mechanical files: service-worker.js

### Declared Files
- index.html
- docs/devops.md

### Tests
- Unit: a test checks manifest `any` and `maskable` entries at 192 and 512 px point to existing files.
- Unit: a test checks the head links `favicon.ico`, the SVG icon, and the apple touch icon, without a PNG icon.
- Integration: load the app in Playwright; every icon URL returns 200 without console errors.

Completion check: python scripts/devops.py check
Size estimate: 2 files, 30 lines
