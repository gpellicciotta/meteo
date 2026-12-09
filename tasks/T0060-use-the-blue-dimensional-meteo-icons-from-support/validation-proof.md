# T0060 validation proof

## Read: icon comparison with support.webapp blue-dimensional (before the change)

```
assets/favicon.svg                  differs  (was blue-flat, 1701 bytes; source 3091)
favicon.ico                         differs  (was blue-flat, 32225 bytes; source 78279)
assets/icons/apple-touch-icon.png   identical
assets/icons/icon-192.png           identical
assets/icons/icon-512.png           identical
assets/icons/icon-maskable-192.png  identical
assets/icons/icon-maskable-512.png  identical
```

## Test failed before the copy

`npx vitest run tests/app-icons.test.js`:

```
Tests  2 failed | 13 passed (15)
FAIL ... uses the blue-dimensional SVG with its gradients as the favicon (expected <linearGradient)
FAIL ... names blue-dimensional for every icon in the README, and blue-flat for none
```

## After the change

`python scripts/devops.py check`: exit 0, `Test Files 20 passed (20)`, `Tests 440 passed (440)`.

Byte comparison (SHA-256) with `support.webapp/src/img/app-icons/blue-dimensional/meteo-*`:

```
assets/favicon.svg                  identical=True
favicon.ico                         identical=True
assets/icons/apple-touch-icon.png   identical=True
assets/icons/icon-192.png           identical=True
assets/icons/icon-512.png           identical=True
assets/icons/icon-maskable-192.png  identical=True
assets/icons/icon-maskable-512.png  identical=True
```

`python scripts/generate-sw.py generate`: `Generated sw.js with 112 precached assets (version v1.4.1-pre).`
