# Factory Tycoon — handoff
Date: 2026-12-13
Branch: main
- Added dedicated GitHub Actions verify.yml for push/PR to main.
- Added sfx.js API backed by the existing procedural Web Audio engine; wired build, coin, upgrade and error cues.
- Reused existing Settings Mute control and first-interaction AudioContext unlock.
- Added ?debug=1 live tuner for player speed, camera zoom, furnace speed and selling income.
- Added bounded QA-only tuning actions and applied multipliers to real simulation paths.
- Added Playwright coverage for tuner controls.
- Verification: npm run verify — waiting for new verify.yml Actions run; not yet confirmed.
- Next: complete nearest open portrait HUD task in plan.md (section 2.1).
