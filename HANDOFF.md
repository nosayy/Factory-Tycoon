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
- CI run 49098030537 exposed research viewport at 30px (scrollHeight 695px); scrolling itself worked.
- Commit a29adfe replaces short-landscape flex sizing with explicit drawer grid rows: header / flexible content / footer.
- Commit 4bfe9d8 adds parent-by-parent layout metrics to the Playwright failure output.
- plan.md records the current diagnosis and next checks; latest CI is pending.
- After green CI: inspect management title/nav clipping, then portrait inventory close-button layering.
