# Factory Tycoon — agent and Playwright instructions

## Browser QA order

1. Attach Playwright console, pageerror, and failed-request listeners before interacting with the page.
2. Wait for at least one animation frame, check the browser console, then call `window.__GAME_DEBUG__.snapshot()`. Save the returned JSON with the test result.
3. Validate logical state before visual review: `ok`, `errors`, player coordinates, game state, entity/economy summaries, network state, modal state, and `tick`/FPS.
4. Run `window.__GAME_DEBUG__.checkUiOverlaps()` and inspect each reported pair. Treat intentional overlays as expected only when their containment and interaction are designed; investigate unexpected overlaps and hit-target interception.
5. Exercise affected controls and verify their state transitions through the bridge.
6. Take screenshots only as the final step, after console checks, state assertions, interaction checks, and UI-overlap review pass. Screenshots remain necessary for visual quality; the bridge does not replace visual inspection.

## State Bridge contract

- `window.__GAME_DEBUG__.snapshot()` is read-only and returns JSON-safe summaries.
- `window.__GAME_DEBUG_TICK__(dt)` is called once per visible game-loop frame.
- Providers are registered by `main.js`; do not expose mutable game objects, credentials, or room secrets.
- Clear bridge-captured errors only when a test explicitly starts a new diagnostic phase.
- Keep the bridge lightweight and avoid per-frame DOM scans; overlap checks run only when requested.
