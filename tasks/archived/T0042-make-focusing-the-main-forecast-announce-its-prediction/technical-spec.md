### Declared Files
- index.html
- js/forecast-view.js
- css/style.css
- data/strings.en.json
- data/strings.nl.json
- tests/forecast-region.test.js
- tests/forecast-browser.mjs
- docs/specs/visual-style-guide.md

### Tests
- Unit: tests/forecast-region.test.js checks the region markup, the name and description strings, and the render hook.
- Integration: tests/forecast-browser.mjs checks focus, role, name, and description after language and unit changes.

Completion check: python scripts/devops.py check
