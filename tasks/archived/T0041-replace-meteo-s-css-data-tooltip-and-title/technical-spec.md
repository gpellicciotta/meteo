## Technical Specifications

### Declared Files
- index.html
- js/app.js
- js/i18n.js
- js/tooltips.js
- css/style.css
- css/tokens.css
- data/strings.en.json
- data/strings.nl.json
- sw.js
- tests/tooltips.test.js
- tests/forecast-browser.mjs

### Tests
- Unit: tests/tooltips.test.js checks the markup and sources, the descriptions, Escape, hidden triggers, and label tooltips.
- Integration: tests/forecast-browser.mjs checks in Chrome that the settings and language buttons expose their description.

Completion check: npx vitest run && npm run test:browser

### Decisions
- Buttons whose tooltip text only repeated their name use `attachLabelTooltips`: current location, search another place, About, both close buttons.
- Settings, Install, and Language use `attachTooltip`, so their text is the accessible description; the language text stays runtime-built.
- The tooltip look is the shared `.tooltip` surface; the old dark CSS tooltip and its `--shadow-tooltip` token are removed.
