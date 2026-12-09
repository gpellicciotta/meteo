---
id: T0059
owner: "@claude"
needs: []
branch: task/T0059-let-the-forecast-card-expand-to-use-all
worktree: .plan/work/T0059-let-the-forecast-card-expand-to-use-all
status: active
started_at: "2026-12-09T06:48:46Z"
ended_at: —
review: agent
preview: none
protocol: standard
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
- [ ] **[Read]**      Read the forecast and start-content CSS, the forecast view markup, and the existing forecast browser checks.
- [ ] **[Decide]**    Decide the width cap for ultra-wide screens and how the chart height grows; log the decision.
- [ ] **[Implement]** Author browser checks: card width and chart height fill the available room at each size, no new scroll bars.
- [ ] **[Verify]**    Run the new checks and record that they fail before the change.
- [ ] **[Implement]** Change the CSS so the card and chart use the available width and height.
- [ ] **[Verify]**    Run python scripts/devops.py check and the forecast browser suite; capture screenshots at each size.
- [ ] **[Doc]**       Update CHANGELOG.md, CHANGELOG.nl.md, and the visual style guide if it describes the card.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-09] **[Doc]**
  Companion task file scaffolded at task creation.
