# Factory Tycoon — handoff
Date: 2026-12-13 | Branch: main
- Game: isometric 2.5D, continuous player movement, mobile-first; Dropbox art is authoritative.
- Confirmed PeerJS P2P, host-authoritative packets and HTTP relay fallback.
- Debug bridge exposes live network state; no-op providers and fake QA cheats removed.
- `npm run verify`: real boot/state/UI/movement; `npm run verify:coop`: two-player relay E2E.
- Removed Playwright fixed waits; tests use real UI actions and state conditions.
- Fixed mobile dock overlap, host `player_move` relay allowlist and missing root `sfx.js` build inclusion.
- Phone zoom +/- hidden; pinch remains; tablet/PC controls retained (CI passed).
- Research default is full directory (`all`); no filter selected on entry.
- CI on 8a3e399: static/build/unit PASS (562); co-op E2E PASS; main verify FAIL: landscape research viewport was 80px.
- CSS commit 4c0ae6a hides secondary research hero text/stats in short landscape; main heading remains.
- Playwright commit bdc1ebe requires >100px research viewport and actual scrolling; fresh CI pending.
- After green CI: inspect management title/nav clipping, then portrait inventory close-button layering.
