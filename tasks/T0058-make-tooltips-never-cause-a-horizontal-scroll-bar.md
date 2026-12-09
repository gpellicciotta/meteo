---
id: T0058
owner: "@claude"
session: claude-20261209-b684f0
needs: []
branch: task/T0058-make-tooltips-never-cause-a-horizontal-scroll-bar
worktree: .plan/work/T0058-make-tooltips-never-cause-a-horizontal-scroll-bar
status: active
started_at: "2026-12-09T07:11:05Z"
ended_at: —
review: agent
preview: none
protocol: standard
usage:
  worker: {turns: 1, duration_s: 1800.6, input: 2, output: 6}
work_duration: 1808.8
---
# T0058: Make tooltips never cause a horizontal scroll bar

## Goals
Reproduce and prevent horizontal scroll bars caused by tooltips, with classic scroll bars shown.
Playwright hides them by default, so launch Chrome with ignoreDefaultArgs ["--hide-scrollbars"].
Cover the button tooltips (label and described), the forecast, and the About guide tip, in English and Dutch.
Test at 320, 390, 768, and 1280 px wide, by mouse hover and keyboard focus.
Assert documentElement.scrollWidth stays within clientWidth and each open tooltip sits inside the viewport.
An earlier probe found no overflow without scroll bars; if the test still finds none, keep it as a guard and report that.
Fix in app code only; never edit vendor/design.
Completion check: python scripts/devops.py check and node tests/forecast-browser.mjs

## Task Execution Steps
- [ ] **[Read]**      Read js/tooltips.js, js/guide.js, the tooltip CSS in css/style.css, and the vendored tooltip and anchor code.
- [ ] **[Implement]** Author a browser check hovering and focusing every tooltip trigger with scroll bars shown, in both languages.
- [ ] **[Verify]**    Run the new check and record whether it fails before any change.
- [ ] **[Implement]** Fix any overflow or off-screen tooltip in app code, or document that none reproduces.
- [ ] **[Verify]**    Run python scripts/devops.py check and the forecast browser suite.
- [ ] **[Doc]**       Update CHANGELOG.md and CHANGELOG.nl.md.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-09] **[Doc]**
  Companion task file scaffolded at task creation.
