# Factory Tycoon — handoff
Date: 2026-12-13 | Branch: main
- Game: isometric 2.5D, continuous player movement, mobile-first; Dropbox art is authoritative.
- Confirmed PeerJS P2P, host-authoritative packets and HTTP relay fallback.
- Debug bridge exposes live network state; no-op providers and fake QA cheats removed.
- `npm run verify`: real boot/state/UI/movement; `npm run verify:coop`: two-player relay E2E.
- Removed Playwright fixed waits; tests use real UI actions and state conditions.
- Fixed mobile dock overlap, host `player_move` relay allowlist, missing root `sfx.js`; phone zoom +/- hidden (pinch remains; tablet/PC retained).
- Research directory defaults to `all`; landscape scroll viewport, scroll action and close behavior PASS.
- Management title/nav geometry PASS at 360×800, 390×844, 412×915 and 844×390.
- Inventory drawer z-index raised to 85 above HUD top 60; real close-button hit-test/close PASS on three portrait sizes.
- `AGENTS.md` requires cross-impact diagnosis of DOM/JS/state, CSS cascade/media queries, shared selectors and affected viewports before every change.
- CI on `64afc31`: Pages PASS; syntax/build/unit PASS; `npm run verify` PASS; `npm run verify:coop` PASS.
- Next: Build Mode — inspect real exit control, rotate pointer lifecycle and submenu state before changing code. See `plan.md`.
