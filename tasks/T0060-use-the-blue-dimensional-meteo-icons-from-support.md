---
id: T0060
owner: "@claude"
needs: []
branch: task/T0060-use-the-blue-dimensional-meteo-icons-from-support
worktree: .plan/work/T0060-use-the-blue-dimensional-meteo-icons-from-support
status: active
started_at: "2026-12-09T07:05:53Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0060: Use the blue-dimensional meteo icons from support.webapp for the favicon files

## Goals
Use the blue-dimensional variant of the meteo icon everywhere, replacing the blue-flat favicon.
Copy meteo-icon.svg and meteo-icon.ico from the support.webapp folder src/img/app-icons/blue-dimensional over assets/favicon.svg and favicon.ico.
The apple touch icon and manifest PNGs already match that variant; confirm each with a byte comparison.
Update the README App Icons section, which names blue-flat for the favicon, and tests/app-icons.test.js.
Add a test that the SVG is the dimensional one, with its gradients.
Regenerate sw.js.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [ ] **[Read]**      Compare every meteo icon file with blue-dimensional and list which differ.
- [ ] **[Implement]** Author a test that the favicon SVG is dimensional with gradients, and the README names blue-dimensional.
- [ ] **[Verify]**    Run the new test and record that it fails before the copy.
- [ ] **[Implement]** Copy the dimensional SVG and ico, update the README, and regenerate sw.js.
- [ ] **[Verify]**    Run python scripts/devops.py check and byte-compare all icons with the source folder.
- [ ] **[Doc]**       Update CHANGELOG.md and CHANGELOG.nl.md.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-12-09] **[Doc]**
  Companion task file scaffolded at task creation.
