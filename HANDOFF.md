# Factory Tycoon — handoff
Date: 2026-12-13
Branch: main
- Audited real game input, tile/isometric world, economy/entities/modals and PeerJS + HTTP relay.
- Removed bridge no-op providers and fake addMoney/teleport/openModal QA shortcuts.
- Network provider now reports roomId, connected, peerCount and validated lastPacketTick from CoopManager.
- Added fast one-page npm run verify and two-context production-relay npm run verify:coop.
- Added cached Chromium install to verify.yml; ci.yml now runs only lint/build/unit tests.
- Replaced fixed Playwright sleeps with live movement/render-frame conditions; replay tests use real Build Mode.
- Verification: pending fresh Actions run after both scripts are committed.
- Next: run both verification commands green; then resume plan.md section 7.1.
