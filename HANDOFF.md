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
- CI on 9047a23: Pages deploy PASS; static/build/unit PASS; Co-op E2E PASS; main verify FAIL.
- CI previously measured research viewport at 30px (scrollHeight 695px); scroll itself worked.
- Commit a29adfe replaces short-landscape flex sizing with explicit grid rows: header / content / footer.
- Commit 4bfe9d8 adds parent-by-parent layout metrics to the Playwright failure output.
- Exact failure output and screenshot are unavailable (GitHub job log returned BlobNotFound); no more blind CSS edits.
- Next: obtain full Playwright failure output or reproduce locally, then fix only the confirmed layout-chain issue. See plan.md.
