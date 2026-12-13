# Factory Tycoon — handoff
Date: 2026-12-13 | Branch: main
- Priority: playable Map 1; gameplay correctness before visuals/features.
- Mobile/tablet-first; Dropbox building artwork is authoritative.
- Build Mode and Player Mode are separate states; never allow construction or building drag in Player Mode.
- Latest code 5daa7ad: reset held input/pointer state on both transitions; force Player Mode tool to move; clear/hide build submenu.
- Explicit Build Mode guards added to category selection, placement, rotation and drag-construction paths.
- Regression must verify: exit Build Mode, no building count change on Enter/canvas tap, no movingBuildingId, player movement restored.
- Latest pre-change CI: 8/8 targeted desktop+mobile Build Mode tests, co-op E2E, static/unit, build and Pages deploy PASS.
- Current change awaits CI; do not report it as verified yet.
- Use one coherent commit for code/tests/docs; avoid serial micro-commits and redundant CI runs.
- Browser execution is unavailable in the assistant's local container (network DNS blocked); GitHub Actions is currently the executable browser environment.
- Next: finish Build Mode/Player Mode regressions, then continue portrait touch gameplay and other priority tasks.
- See plan.md for full checklist and current verification evidence.
