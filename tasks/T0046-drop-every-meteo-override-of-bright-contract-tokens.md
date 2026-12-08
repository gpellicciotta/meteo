---
id: T0046
owner: "@claude"
needs: []
branch: task/T0046-drop-every-meteo-override-of-bright-contract-tokens
worktree: .plan/work/T0046-drop-every-meteo-override-of-bright-contract-tokens
status: active
started_at: "2026-12-08T11:55:40Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0046: Drop every meteo override of bright contract tokens, adopting the refreshed bright palette and its AA labels

## Goals
Remove every meteo override of bright contract tokens from `css/tokens.css`, so the vendored bright look alone sets the palette.
Accept the visible changes: refreshed blue and red accents, and the look's dark labels on yellow instead of white.
Keep only app tokens the contract lacks, such as rain colors and changelog badges.
Empty the override table of the visual style guide, and drop the AA exceptions that no override carries.
Update the accent tests and the switch proof to the new intended values.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [ ] **[Read]**      List each override in tokens.css and whether the vendored look defines the token.
- [ ] **[Implement]** Author tests asserting no contract token is overridden, and AA contrast for every accent.
- [ ] **[Verify]**    Run the new tests and confirm they fail on the current overrides.
- [ ] **[Implement]** Delete the overrides, adjust app rules that read old values, and update the style guide.
- [ ] **[Visual]**    Capture before and after screenshots of all accents in light and dark.
- [ ] **[Verify]**    Run `python scripts/devops.py check` and the browser suites.
- [ ] **[Doc]**       Update CHANGELOG.md with the palette changes.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.
