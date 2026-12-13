# Factory Tycoon — handoff
Date: 2026-12-13
Branch: main
- Added dedicated GitHub Actions verify.yml for push/PR to main.
- Added sfx.js API on the existing procedural Web Audio engine; wired build, coin, upgrade and error cues.
- Reused existing Settings Mute control and first-interaction AudioContext unlock.
- Added ?debug=1 live tuner: player speed, camera zoom, furnace speed and selling income.
- Added bounded QA-only actions; multipliers affect real furnace/selling simulation paths.
- Added Playwright coverage for the live tuner.
- Verification: npm run verify PASS — Actions run 49094060569 (commit 19630837).
- Fixed malformed step boundary in the existing ci.yml workflow.
- Next: plan.md section 7.1 — fix mobile research-list height and reconcile default filter/UI test.
