---
id: T0043
owner: "@claude"
needs: []
branch: task/T0043-replace-the-meteo-icons-favicons-and-manifest-icons
worktree: .plan/work/T0043-replace-the-meteo-icons-favicons-and-manifest-icons
status: active
started_at: "2026-12-08T12:22:27Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0043: Replace the meteo icons, favicons, and manifest icons with the shared support.webapp hexagon icon set

## Goals
Adopt the shared `meteo` hexagon icon, following the support.webapp [app icons spec](https://github.com/gpellicciotta/support.webapp/blob/main/docs/specs/app-icons.md).
Use `blue-flat` for `assets/favicon.svg`, `favicon.ico`, and any app logo shown in the page.
Use `blue-dimensional` for the apple touch icon and the manifest's `any` and `maskable` icons.
Keep the current file paths, so the manifest and the service worker list stay valid.
Copy the files from support.webapp `src/img/app-icons/` from a checkout at the tag T0044 vendors, v0.6.0, and record the tag in the log.
The release packages leave the icons out; v0.1.0 has no hexagon set.
Retire `scripts/generate-pwa-icons.py`, since support.webapp now generates every rendition.

## Task Execution Steps
- [ ] **[Read]**      Read the app icons spec and every icon, favicon, and manifest reference in the app and scripts.
- [ ] **[Implement]** Author failing tests for the manifest icons, their purposes, and the head icon links.
- [ ] **[Verify]**    Run the new tests and confirm they fail for the expected reason.
- [ ] **[Implement]** Copy the icon files, update the head, retire the icon script, and regenerate the service worker.
- [ ] **[Verify]**    Run `python scripts/devops.py check` and the browser scenario of the technical spec.
- [ ] **[Visual]**    Capture before and after screenshots of the tab icon and the installed app icon.
- [ ] **[Doc]**       Update CHANGELOG.md and the docs that describe `generate-pwa-icons.py`.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-11-17] **[Doc]**
  Created from the support.webapp app icon set; the user chose flat icons in the app and dimensional install icons.
