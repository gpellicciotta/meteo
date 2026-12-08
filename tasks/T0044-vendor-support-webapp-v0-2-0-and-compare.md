---
id: T0044
owner: "@claude"
needs: []
branch: task/T0044-vendor-support-webapp-v0-2-0-and-compare
worktree: .plan/work/T0044-vendor-support-webapp-v0-2-0-and-compare
status: active
started_at: "2026-12-08T08:29:19Z"
ended_at: —
review: agent
preview: none
protocol: standard
---
# T0044: Vendor support.webapp v0.6.0 and compare the screenshots.

## Goals
Move the vendored design system from v0.1.0 to [support.webapp v0.6.0](https://github.com/gpellicciotta/support.webapp/releases/tag/v0.6.0), the latest release, with the `vendor` command.
Review the [changelog](https://github.com/gpellicciotta/support.webapp/blob/v0.6.0/CHANGELOG.md) from v0.2.0: the focus glow, component polish, the shell top bar, and the v0.3.0 bright refresh with new blue, red, and slate primitives and self-hosted Lexend.
Keep meteo's `tokens.css` overrides for now, since T0046 drops them and adopts the refreshed palette.
Adapt app styles, markup, and the switch proof to the intended differences, keeping the checks green.
Compare before and after screenshots as [ADR-0007](https://github.com/gpellicciotta/support.webapp/blob/v0.6.0/docs/adrs/ADR-0007-documentation-and-verification.md) describes.
Completion check: python scripts/devops.py check

## Task Execution Steps
- [ ] **[Read]**      Read the changelog since v0.1.0 and list the components and shell parts the app uses.
- [ ] **[Visual]**    Capture before screenshots of the main screens in light and dark, wide and narrow.
- [ ] **[Implement]** Run `vendor` for v0.6.0 into the app's existing vendor folder and pinned look.
- [ ] **[Implement]** Adapt app markup, styles, and the switch proof to the changes the screenshots reveal.
- [ ] **[Verify]**    Run `python scripts/devops.py check` and the vendored integrity check.
- [ ] **[Visual]**    Capture after screenshots and compare them with the before set.
- [ ] **[Doc]**       Update CHANGELOG.md with the vendored version and any visible changes.
- [ ] **[Review]**    Obtain review approval of the finished work before completion.

## Execution Log
- [2026-11-17] **[Doc]**
  Created after the support.webapp v0.2.0 release (published as v0.2.1), which the user approved on 2026-11-17.

- [2026-12-08] **[Decided]**
  Retargeted to v0.6.0, the latest release. T0045 needs v0.3.0 or later, and v0.3.0 changes the bright palette meteo overrides.

- [2026-12-08] **[Decided]**
  The user chose maximum design system use without overrides. This task keeps the overrides; T0046 removes them.
