---
id: T0048
owner: "@claude"
needs: []
branch: task/T0048-replace-the-settings-and-search-form-controls-with
worktree: .plan/work/T0048-replace-the-settings-and-search-form-controls-with
status: active
started_at: "2026-12-08T09:38:00Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0048: Replace the settings and search form controls with the shared field, checkbox, and switch components

## Goals
Replace the local `.location-input`, `.config-select`, `.config-check` and `.config-checkbox` styles with the shared `field`, `checkbox`, and `switch` components.
Use `createField` or `attachField` where hints or validation apply, and keep the translated labels.
Delete the replaced rules from `css/style.css`.
Keep keyboard behavior and the saved settings unchanged.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [ ] **[Read]**      Inventory every input, select, and checkbox against the field, checkbox, and switch skeletons.
- [ ] **[Implement]** Author tests that each control uses the shared skeleton and keeps its label and id.
- [ ] **[Verify]**    Run the new tests and confirm they fail before the switch.
- [ ] **[Implement]** Switch the markup and scripts to the shared components and delete the replaced CSS.
- [ ] **[Visual]**    Capture before and after screenshots of the start and settings screens.
- [ ] **[Verify]**    Run `python scripts/devops.py check` and the browser suites.
- [ ] **[Doc]**       Update CHANGELOG.md and the visual style guide.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-08] **[Doc]**
  Companion task file scaffolded at task creation.
