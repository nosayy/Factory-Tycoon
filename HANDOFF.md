# Factory Tycoon — handoff
Date: 2026-12-13
Branch: main
- Added debug-only 📋 Bug report button for ?debug=1; copies snapshot + ASCII map.
- Added bounded Chaos Monkey: keyboard and canvas clicks; optional [data-fuzz-safe] UI targets.
- Added canvas renderHash/isBlank fingerprint to debug snapshots.
- Added `npm run verify` for tests/e2e/ai-verify.spec.js and an explicit CI step.
- Added Playwright coverage for Bug Report, fingerprint and fuzz; existing Golden Replay and PeerJS guard retained.
- Verification: `npm run verify` PASS in GitHub Actions run 49093311517.
- Broader `npm test` and management screenshot capture failed in that run; these are separate existing-suite failures, not a passing full CI.
- Next: resolve the nearest unfinished portrait HUD task in plan.md (section 2.1).
