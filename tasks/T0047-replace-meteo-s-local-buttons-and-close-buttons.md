---
id: T0047
owner: "@claude"
needs: []
branch: task/T0047-replace-meteo-s-local-buttons-and-close-buttons
worktree: .plan/work/T0047-replace-meteo-s-local-buttons-and-close-buttons
status: active
started_at: "2026-12-08T11:22:24Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0047: Replace meteo's local buttons and close buttons with the shared button and icon-button components

## Goals
Replace meteo's own `.btn-primary`, `.modal-close`, `.btn-current-location` and start-meta button styles with `button`, `icon-button`, and `link-button`.
Close buttons become icon buttons with the shared glyphs and accessible names.
Delete the replaced rules from `css/style.css`, keeping layout rules for the app's own areas.
Keep the forecast chart and guide visuals local.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [ ] **[Read]**      Inventory every button in index.html and js against components.md button, icon-button, and link-button.
- [ ] **[Implement]** Author tests that each control uses a shared component class and no removed class remains.
- [ ] **[Verify]**    Run the new tests and confirm they fail before the switch.
- [ ] **[Implement]** Switch the markup and scripts to the shared classes and delete the replaced CSS.
- [ ] **[Visual]**    Capture before and after screenshots of the three screens in light and dark.
- [ ] **[Verify]**    Run `python scripts/devops.py check` and the browser suites.
- [ ] **[Doc]**       Update CHANGELOG.md and the visual style guide.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.
