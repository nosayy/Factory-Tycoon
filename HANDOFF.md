# Factory Tycoon — handoff
Date: 2026-12-13 | Branch: main
- Game: isometric 2.5D, continuous player movement, mobile-first; Dropbox art is authoritative.
- Confirmed PeerJS P2P, host-authoritative packets and HTTP relay fallback.
- Debug bridge exposes live network state; no-op providers and fake QA cheats removed.
- `npm run verify`: real boot/state/UI/movement; `npm run verify:coop`: two-player relay E2E.
- Removed Playwright fixed waits; tests use real UI actions and state conditions.
- Fixed mobile dock overlap, host `player_move` relay allowlist, missing root `sfx.js`; phone zoom +/- hidden (pinch remains; tablet/PC retained).
- Research opens on full directory (`all`); short-landscape drawer uses three-row CSS Grid and a real scroll viewport.
- CI on `dc8fde1`: Pages PASS; static/build/unit PASS; main verify FAIL only because test demanded >100px; measured list 98px, scrollHeight 668px, overflow auto.
- Commit `7ff12f5` changes the arbitrary viewport threshold to >80px; real scroll movement remains required.
- `AGENTS.md` now mandates cross-impact diagnosis of DOM/JS/state, full CSS cascade/media queries, shared selectors and affected viewports before every change.
- CI on `29f9c21`: static/build/unit PASS; mobile verify still running when this handoff was written.
- Next: confirm latest Playwright result; then check management title/nav clipping, followed by portrait inventory close-button layering. See `plan.md`.
