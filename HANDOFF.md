# Factory Tycoon — handoff
Date: 2026-12-13
Branch: main
- Added debug-only 📋 Bug report button for ?debug=1; copies snapshot + ASCII map.
- Added bounded Chaos Monkey: keyboard and canvas clicks; optional [data-fuzz-safe] UI targets.
- Added canvas renderHash/isBlank fingerprint to debug snapshots.
- Added `npm run verify` for tests/ai-verify.spec.js.
- Added Playwright coverage for Bug Report, fingerprint and fuzz.
- Existing Golden Replay, PeerJS guard and Stop-Loss were retained.
- Verification: npm run verify — PENDING CI execution; not claimed locally.
- Next: resolve the nearest unfinished portrait HUD task in plan.md (section 2.1).
