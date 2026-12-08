# T0045 Technical Specification
Precache the vendored Lexend fonts in sw.js and make the precache test follow font url() references.

---

## Context
support.webapp task T0042 replaces the bright look's system font stack with self-hosted Lexend.
The vendored look then imports `looks/bright/fonts.css`, which loads two `.woff2` files by relative `url()`.
The current precache test checks stylesheets, modules, and the sprite, but not `url()` references.
Without this task, fonts are cached only at first online use; offline pages fall back to system fonts.

## Declared Files
- sw.js
- tests/design.test.js

Size estimate: 2 files, 40 lines

### Tests
- Unit: the precache test resolves `url()` references in every precached stylesheet and fails on the missing Lexend files first.
- Integration: load the app online, go offline, reload, and confirm `document.fonts.check('1em "Lexend Variable"')` is true.

Completion check: `npm test`, exit code 0
