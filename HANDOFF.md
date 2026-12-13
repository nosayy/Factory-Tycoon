# Factory Tycoon — handoff
Date: 2026-12-13
Branch: main
- Audited real game: isometric 2.5D tile map, continuous player coords, keyboard/joystick/canvas/HTML controls, economy/buildings/modals.
- Confirmed PeerJS P2P + host-authoritative packets and HTTP relay fallback; removed bridge no-op providers and fake QA cheats.
- Network diagnostics now expose role, roomId, connected, peerCount, transport and validated lastPacketTick.
- Added one-page npm run verify and two-context real-relay npm run verify:coop; removed duplicate/stale bridge tests.
- Removed every Playwright waitForTimeout; replay now tests the real Build Mode button.
- Fixed real mobile overlap by moving Build Mode outside the blurred dock; allowed authenticated host player_move through relay.
- Updated relay/security tests to use schema-valid packets; build now includes root sfx.js.
- Verification on 87acbf3: verify PASS (1 test, 3.9s); verify:coop PASS (1 test, 7.0s).
- CI on 87acbf3: lint PASS, build PASS, npm test PASS (562 tests, 0 failures); Chromium cache hit.
- Phone Build Mode: hide redundant +/− zoom buttons; pinch zoom remains, tablet/PC controls stay available; CI passed.
- Research default remains full directory (`all`, no active filter). CI on 8a3e399 found short-landscape list only 80px tall (scroll worked, but viewport was too small).
- Fixed short-landscape hero by hiding secondary paragraph/stats; title remains. Commit 4c0ae6a.
- Strengthened Playwright to require >100px list height plus real scrolling. Commit bdc1ebe; fresh CI pending.
- Latest prior CI: static/build/unit PASS (562 tests); co-op E2E PASS; main verify FAIL only at research height assertion.
- Next after green CI: inspect management title/nav clipping, then portrait inventory close-button layering.
