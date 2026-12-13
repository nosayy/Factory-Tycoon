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
- CI on a06c241: static/build/unit PASS (562); co-op E2E PASS; main verify FAIL: research list stayed 80px.
- Hiding research hero text did not help; root cause is broken flex/grid height allocation in short-landscape CSS.
- Commit 5005a74 restores a continuous flex column from drawer to scroll list; fresh CI pending.
- After green CI: inspect management title/nav clipping, then portrait inventory close-button layering.
