# Factory Tycoon — agent and Playwright instructions

## Cross-impact diagnosis before every change

Before editing any feature, component, or style:
1. Trace the complete implementation path: DOM/template, owning JavaScript/state, all relevant CSS selectors, specificity, source order, inherited layout, and every matching media query. Include shared parent/child/sibling rules, not only the selector being edited.
2. Identify every screen, viewport class, input mode, and game state that shares those rules or components. Check whether the change can affect portrait, landscape, tablet, desktop, Build Mode, menus, or other modals.
3. Record the measured baseline and the expected behavior before editing. For layout work, measure the full parent-to-child sizing chain and clipping/overflow; for behavior work, trace the real state transition and callers.
4. Prefer fixing or consolidating the authoritative rule over stacking another override. Do not change a test threshold merely to hide a real defect; thresholds must represent a documented usable behavior.
5. After the change, verify the target behavior and the identified neighboring surfaces. A passing build or one viewport is not evidence that shared CSS/logic is safe.

## Mandatory autonomous QA after every code change

Do not ask the user to test a change that can be tested autonomously. Before reporting a code change as complete:

1. Start the local game server if one is not already running, then run `npm run verify` for every ordinary code change.
2. Attach listeners for `console` errors, `pageerror`, and failed requests before interacting with the page. The browser console must contain zero errors.
3. Wait until the game is active and at least one animation frame has run. Call `window.__GAME_DEBUG__.snapshot()` and retain the JSON result.
4. Verify that `tick` increases between two snapshots, `fps > 30` while the page is foregrounded and the game is running, `snapshot.ok === true`, `snapshot.errors` is empty, and `snapshot.uiOverlaps` is empty. Do not silently waive a failed assertion. If a browser throttles a background tab, bring it to the foreground and repeat the measurement.
5. Exercise the affected feature with a realistic user action (click/tap, keyboard input, or touch where supported). Take another snapshot and assert the expected state change, not merely that the action was dispatched.
6. If any check fails, inspect the JSON and console output, fix the cause, and repeat the complete cycle until it passes.
7. After any network-layer, state-synchronization, or shared-player-action change, also run `npm run verify:coop`. This must use two isolated browser contexts and the real game relay/PeerJS transport; never stub connection state or packet delivery.
8. Take screenshots only for visual/CSS work, and only after logical and interaction tests pass. Do not generate screenshot tours on ordinary code commits.

## Stop-Loss rule for autonomous AI testing

- **Stop-Loss after 3 attempts:** If `npx playwright test` or verification through `window.__GAME_DEBUG__` fails three consecutive times for the same underlying error, stop all further code edits immediately.
- Before proposing another code change, print and preserve the current `window.__GAME_DEBUG__.snapshot()` JSON and `window.__GAME_DEBUG__.asciiMap()` output (when the bridge is available).
- State the suspected root cause, cite the failing assertion/log and the relevant snapshot/map evidence, then present exactly two concrete repair approaches with their trade-offs.
- Do not continue trying variants, changing unrelated files, or resetting the failure counter without evidence that the underlying error changed. Resume edits only after the user chooses an approach or explicitly authorizes one.

If Playwright CLI/MCP or a runnable browser is unavailable in the current environment, do not claim the change is autonomously tested or verified. Use the repository's CI Playwright workflow if it provides equivalent browser execution; otherwise report the exact blocker and leave verification explicitly pending. Never substitute a GitHub commit or a successful static check for a real browser test.

## UI overlap policy

- `window.__GAME_DEBUG__.checkUiOverlaps()` must return an empty array for the tested screen/state.
- Fix unintended overlap or narrow the checker selector to exclude only elements that are intentionally outside the interactive UI being tested. Document any deliberate exclusion and test the relevant hit targets separately.
- Do not whitelist an overlap merely to make a test green. Verify that controls remain visible, clickable, and unobstructed.

## Fast and multiplayer verification contract

- `npm run verify` is the required fast smoke test: one browser page, real new-game flow, live state, mobile 390×844 and desktop 1280×720 overlap checks, a real player movement input, zero browser errors, and network-module initialization.
- `npm run verify:coop` is mandatory after network, sync, or shared-action changes. It creates two isolated browser contexts, connects Host and Client through the production relay, verifies movement replication and a host-authoritative shared action, and checks packet counters.
- Do not use `waitForTimeout(...)` in tests. Wait for state changes with `page.waitForFunction`, Playwright expectations, or a render-frame boundary when only presentation is needed.
- `npm run test:e2e` is the extended browser suite; visual screenshot tests are not part of the fast verification path.

## State Bridge contract

- `window.__GAME_DEBUG__.snapshot()` is read-only and returns JSON-safe summaries.
- `window.__GAME_DEBUG_TICK__(dt)` is called once per game-loop frame.
- Providers are registered by `main.js`; do not expose mutable game objects, credentials, or room secrets.
- Clear bridge-captured errors only when a test explicitly starts a new diagnostic phase.
- Keep the bridge lightweight and avoid per-frame DOM scans; overlap checks run only when requested.


## Fast verification commands

- npm run verify must stay a single-page smoke test: start the real game, verify the live debug snapshot and zero browser errors, check overlap at 390×844 and 1280×720, execute real player movement, and confirm the multiplayer manager is initialized.
- npm run verify:coop must open two isolated browser contexts and exercise the real Host/Client connection, room code, movement replication, a host-authoritative action, and incoming packet counters. The test may select the production HTTP relay fallback to avoid external PeerJS signaling delays, but it must use the real local relay server and real CoopManager.
- Do not use fixed waitForTimeout(...) calls. Wait on state predicates with page.waitForFunction, Playwright expectations, or a render-frame boundary.
- Keep screenshot/visual suites out of ordinary verification and CI. Run them only for visual/CSS changes and only after functional checks pass.
- npm run test:e2e is the optional extended browser suite; npm test covers real game/network unit and relay-server tests.

## Screenshot-free AI test surface

- The bridge exposes live JSON providers for game state, player, entities, economy, network, modal state, UI bounds/clipping, tile-map ASCII view, and invariant violations. The world is an isometric 2.5D tile map with continuous player coordinates; keep the ASCII view because it represents the actual tile grid.
- Use `window.__GAME_DEBUG__.snapshot()` as the first diagnostic artifact; use `window.__GAME_DEBUG__.asciiMap()` for spatial context. Do not require screenshots for logical, map, layout-boundary, or multiplayer-state checks.
- Mutating QA actions are enabled only on localhost/127.0.0.1 or when the URL explicitly includes `?debug=1`; normal public sessions expose read-only diagnostics. The bridge exposes only registered live providers and bounded actions that call real game systems: `act.fastForward(seconds)` (maximum 30 seconds) for deterministic replay and the four live tuner setters. Do not add fake money/teleport shortcuts or no-op placeholders.
- Test multiplayer through the live network provider and dedicated host/client browser contexts. `network` must report real `role`, `roomId`, `connected`, `peerCount`, `transport`, and `lastPacketTick` from `CoopManager`; never fabricate peer IDs, connection state, or room credentials.
- Assert `snapshot.brokenRules` is empty, `snapshot.errors` is empty, and `snapshot.uiOverlaps` is empty for each tested screen. Also assert `snapshot.uiLayout.clipped` is empty where the active screen is expected to fit the viewport.
- Screenshots are optional final review evidence only, not a prerequisite or substitute for state, map, layout, and interaction assertions.
- The dedicated `.github/workflows/verify.yml` workflow runs `npm run verify` on every push and pull request targeting `main`; keep it independent of optional visual-evidence steps.
- `sfx.js` is the game-facing procedural SFX API. Reuse the existing Web Audio engine and the existing audio settings Mute control; do not add external audio assets.
- The live debug tuner is available only under `?debug=1`. Its speed, zoom, furnace-timing and selling-income controls must remain bounded, single-player only where they mutate simulation/economy, and must target real state variables.


## HANDOFF protocol

- At the end of every completed task, create or update the root `HANDOFF.md`.
- Keep `HANDOFF.md` to **15 lines maximum**.
- Include: completed code changes, the exact `npm run verify` result (pass/fail/not run with reason), and the nearest unresolved next item from `plan.md`.
- Never claim verification passed unless the command actually completed successfully; preserve the real failure or blocker.
- Keep the handoff concise and factual so another AI tool can continue without reconstructing the entire conversation.
