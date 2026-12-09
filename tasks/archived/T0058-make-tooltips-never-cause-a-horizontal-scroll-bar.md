---
id: T0058
owner: "@claude"
session: claude-20261209-b684f0
needs: []
branch: task/T0058-make-tooltips-never-cause-a-horizontal-scroll-bar
worktree: .plan/work/T0058-make-tooltips-never-cause-a-horizontal-scroll-bar
status: completed
started_at: "2026-12-09T07:11:05Z"
ended_at: "2026-12-09T08:20:09Z"
review: agent
preview: none
protocol: standard
usage:
  worker: {turns: 4, duration_s: 3440.9, input: 106, output: 22278, cache_read: 7663188, cache_write: 60000}
  review: {turns: 2, duration_s: 621.2, input: 227854, output: 30976, cache_read: 3184235}
work_duration: 4144.3
review_status: approved
review_round: 2
review_requested_at: "2026-12-09T08:16:16Z"
review_session: antigravity-20261209-b471b3
reviewed_by: "@gemini"
completion-commit: 6e140a2b63f0bbaae6b24e32038d98daa8e98890
---
# T0058: Make tooltips never cause a horizontal scroll bar

## Goals
Never show a scroll bar on a tooltip box or on the page because of a tooltip.
The user saw the Dutch About button tooltip, "Over deze app (versie, release notes & bronnen)", with its own horizontal scroll bar in Edge; a refresh removed it.
Probes found none in Chrome, so test with classic scroll bars (launch with ignoreDefaultArgs ["--hide-scrollbars"]) and a stale service worker cache.
Cover every button tooltip and the About guide tip, in English and Dutch, at 320, 390, 768, and 1280 px, by hover and focus.
Assert each open tooltip has scrollWidth within clientWidth, sits inside the viewport, and the page does not overflow.
Fix in app code only; never edit vendor/design.
If nothing reproduces, keep the test as a guard and report that.
Completion check: python scripts/devops.py check and node tests/forecast-browser.mjs

## Task Execution Steps
- [x] **[Read]**      Read js/tooltips.js, js/guide.js, the tooltip CSS in css/style.css, and the vendored tooltip and anchor code.
- [x] **[Implement]** Author a browser check hovering and focusing every tooltip trigger with scroll bars shown, in both languages.
- [x] **[Verify]**    Run the new check and record whether it fails before any change.
- [x] **[Implement]** Fix any overflow or off-screen tooltip in app code, or document that none reproduces.
- [x] **[Verify]**    Run python scripts/devops.py check and the forecast browser suite.
- [x] **[Doc]**       Update CHANGELOG.md and CHANGELOG.nl.md.
- [x] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-09] **[Doc]**
  Companion task file scaffolded at task creation.

- [2026-12-09] **[Verify]**
  Check failed before the fix: Close tooltip left the viewport under the scroll bar at 320 and 390 px; none scrolled sideways.
  - Fixed in js/tooltips.js.
  - devops check, forecast suite, new check pass.

- [2026-12-09] **[Implement]**
  Observer clamp looped in happy-dom and hung vitest; guarded it and added a unit test.

- [2026-12-09] **[Read]**
  Read tooltips.js, guide.js, tooltip CSS, and the vendored tooltip and anchor code.
  - placeLabel and anchorPanel clamp to innerWidth.

- [2026-12-09] **[Implement]**
  Authored tests/tooltip-browser.mjs with classic scroll bars, hover and focus, en and nl, four widths.

- [2026-12-09] **[Verify]**
  Ran devops check, vitest, forecast and tooltip browser suites; all pass.
  - 441 vitest tests, 337 forecast checks.

- [2026-12-09] **[Doc]**
  Added changelog entries in English and Dutch.

- [2026-12-09] **[Verify]**
  Recorded task outcomes.
  - Files touched: 7.
  - Lines touched: 270.
  - Reopenings: 0.

- [2026-12-09] **[Review]**
  Round 1 requested (mode: agent).

- [2026-12-09] **[Review]**
  Round 1 rejected by @gemini: The branch cleanly fixes tooltips sliding under a classic 15 px vertical scroll bar (such as Close on Settings and.
  - Findings: [review-findings-1.md](T0058-make-tooltips-never-cause-a-horizontal-scroll-bar/review-findings-1.md).

- [2026-12-09] **[Implement]**
  Round 1 rework: the check now tests each tooltip's own overflow; it failed on the About tooltip and Sky tip.
  - Fixed with tooltip CSS and guide icon columns.

- [2026-12-09] **[Verify]**
  Reran devops check, forecast and tooltip browser suites after the CSS fix; all pass.
  - 441 vitest tests, 337 forecast checks.

- [2026-12-09] **[Doc]**
  Updated both changelogs and the validation proof for round 1.

- [2026-12-09] **[Review]**
  Round 2 requested (mode: agent).

- [2026-12-09] **[Review]**
  Round 2 approved by @gemini: Approved.
  - Findings: [review-findings-2.md](T0058-make-tooltips-never-cause-a-horizontal-scroll-bar/review-findings-2.md).

- [2026-12-09] **[Complete]**
  Task completed successfully.

