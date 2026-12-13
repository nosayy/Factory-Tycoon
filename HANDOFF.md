# Factory Tycoon — handoff
Date: 2026-12-13 | Branch: main
- Priority: playable Map 1; gameplay correctness before visuals/features.
- Mobile/tablet-first; Dropbox building artwork is authoritative.
- Build Mode and Player Mode are separate states; construction/drag must never run in Player Mode.
- CI run 49103233011: fast verify PASS (1/1), Build Mode regressions FAIL (6/8), co-op E2E PASS (1/1).
- Root cause: exit branch set selectedTool="move", then renderSubmenu("belts") overwrote it to "belt" on desktop and mobile.
- Fix: reset held inputs and pointer gestures on both transitions; Player Mode clears/hides submenu without rendering it.
- Verification after this change: pending GitHub Actions.
- Do not claim completion until targeted Build Mode tests and full workflow pass.
- Local browser execution unavailable; GitHub Actions is the browser test environment.
- Next: verify Player Mode movement resumes and stale construction taps do not place/move buildings; see plan.md.
