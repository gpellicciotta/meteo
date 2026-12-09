---
id: T0059
owner: "@claude"
session: claude-20261209-a1b3fc
needs: []
branch: task/T0059-let-the-forecast-card-expand-to-use-all
worktree: .plan/work/T0059-let-the-forecast-card-expand-to-use-all
status: completed
started_at: "2026-12-09T06:48:46Z"
ended_at: "2026-12-09T07:05:34Z"
review: agent
preview: none
protocol: standard
usage:
  worker: {turns: 1, duration_s: 776.1, input: 70, output: 21366, cache_read: 3751013, cache_write: 146457}
  review: {turns: 1, duration_s: 217.4, input: 145882, output: 13810, cache_read: 1155204}
review_status: approved
review_round: 1
review_requested_at: "2026-12-09T07:01:52Z"
reviewed_by: "@gemini"
review_session: antigravity-20261209-d09001
work_duration: 1007.6
completion-commit: 573fcd8818deecd2b5cbcfb04def625feb20b842
---
# T0059: Let the forecast card expand to use all available width and height

## Goals
Make the forecast card fill the room the start screen offers, instead of the 640 px wide column it uses now.
Remove the width cap, so the card spans the content area; record any cap kept for ultra-wide screens as a decision.
Let the hourly chart grow in height to fill the space between the intro and the action bar, never below today's height.
The page must not gain a vertical or horizontal scroll bar where it had none.
Keep the focusable region, focus ring, summary, place line, and the rules that hide sky and wind rows on short screens.
Check 320, 390, 768, 1280, and 1920 px wide, in light and dark.
Completion check: python scripts/devops.py check and node tests/forecast-browser.mjs

## Task Execution Steps
- [x] **[Read]**      Read the forecast and start-content CSS, the forecast view markup, and the existing forecast browser checks.
- [x] **[Decide]**    Decide the width cap for ultra-wide screens and how the chart height grows; log the decision.
- [x] **[Implement]** Author browser checks: card width and chart height fill the available room at each size, no new scroll bars.
- [x] **[Verify]**    Run the new checks and record that they fail before the change.
- [x] **[Implement]** Change the CSS so the card and chart use the available width and height.
- [x] **[Verify]**    Run python scripts/devops.py check and the forecast browser suite; capture screenshots at each size.
- [x] **[Doc]**       Update CHANGELOG.md, CHANGELOG.nl.md, and the visual style guide if it describes the card.
- [x] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-09] **[Doc]**
  Companion task file scaffolded at task creation.

- [2026-12-09] **[Decided]**
  Kept the shell's 55 rem main column as the width cap, since About, Settings, and shell tests pin it; removed the 640 px and 580 px caps. Bar tracks flex to the free height.

- [2026-12-09] **[Verify]**
  Scenario 19 failed before the CSS change and passes after; devops check and the forecast browser suite exit 0.
  - Proof and screenshots in companion directory.

- [2026-12-09] **[Doc]**
  Updated CHANGELOG.md, CHANGELOG.nl.md, and the visual style guide.

- [2026-12-09] **[Read]**
  Read forecast CSS, start markup, vendored shell widths, and the forecast browser suite; the card sat under a 640 px cap and a 580 px screen cap.

- [2026-12-09] **[Implement]**
  Added browser scenario 19 measuring card width, bar height, and scroll bars at 320, 390, 768, 1280, and 1920 px in light and dark.

- [2026-12-09] **[Verify]**
  Scenario 19 failed on the unchanged CSS at 768 px and up, with the card 580 px wide and 115 to 255 px unused.

- [2026-12-09] **[Implement]**
  Removed both width caps and made the forecast, card, and chart flex, so bar tracks absorb free height above their old minimum.

- [2026-12-09] **[Verify]**
  Recorded task outcomes.
  - Files touched: 3.
  - Lines touched: 150.
  - Reopenings: 0.

- [2026-12-09] **[Review]**
  Round 1 requested (mode: agent).

- [2026-12-09] **[Review]**
  Round 1 approved by @gemini: Approved with no blocking defects.
  - Findings: [review-findings-1.md](T0059-let-the-forecast-card-expand-to-use-all/review-findings-1.md).

- [2026-12-09] **[Complete]**
  Task completed successfully.

