# Factory Tycoon — Architecture

This document describes the current repository layout. It is an orientation guide, not a claim that every module has already been split into its final form.

## Runtime entry points

- `index.html` — browser entry point, canvas, HUD, menu markup and static UI elements.
- `main.js` — composition root: creates/loads game state, wires systems and UI modules, runs the game loop.
- `style.css` — global layout, responsive HUD, menus and overlays.
- `server.js` — optional Node.js Co-op relay and local development server. It is not required for the static single-player game.
- `render.yaml` — deployment configuration for the Node relay service.
- `scripts/build.js` — static build into `dist/`; verifies required files and relative JavaScript imports.

## Source directories

| Directory | Responsibility | Notes |
| --- | --- | --- |
| `Core/` | Game state, simulation, logistics, environment, audio and graphics settings | `simulation.js` is currently a large module and should be decomposed by responsibility in later, tested steps. |
| `Data/` | Static definitions and campaign data: buildings, items, planets, quests, research, orders and discovery | Keep data definitions free of DOM/UI behavior. |
| `Render/` | Canvas rendering and atlas layout helpers | `renderer.js` is currently a large module; split rendering subsystems only when their boundaries and shared state are understood. |
| `Ui/` | Input controls, menu, inventory, management, transfer, guide, minimap, mobile layout and diagnostics | UI modules may read/write game state through their explicit setup/API boundary. |
| `Coop/` | Peer/relay multiplayer coordination | Keep network transport and message validation separate from rendering. |
| `Assets/` | Source SVG atlases used by the renderer | Paths are relative to the importing module and must be preserved during moves. |
| `lib/` | Vendored browser dependency (PeerJS) | Do not delete or replace without checking the license and runtime script reference. |
| `tests/` | Node tests and Playwright browser tests | Tests are development/CI assets, not part of the browser runtime. |
| `public/` | Files copied into the static build output | Review contents before moving anything: public files become deployable URLs. |

## Current runtime wiring

### Dependency map verified against the current source

- Browser shell: `index.html` loads `style.css`, `lib/peerjs.min.js` and `main.js`; the HTML also owns the static HUD/menu/debug elements.
- Composition root: `main.js` wires state + simulation + renderer + controls + menu + inventory + management + transfer + guide + minimap + mobile + Co-op + audio + environment + graphics settings + diagnostics.
- Simulation chain: `Core/simulation.js` depends on state, logistics, building hitboxes, item/building/planet/research/order/quest/discovery data, environment and biome events.
- Logistics chain: `Core/logistics.js` depends on state and item/building/research data; `Core/production-planner.js` analyzes logistics and production networks and is used by management and diagnostics.
- Rendering chain: `Render/renderer.js` depends on state, simulation, logistics, environment, biome events/discovery, planet/building/item data and `Render/textureAtlases.js`; the atlas definitions point to the five SVG files in `Assets/`.
- UI chain: controls use the renderer's shared floating-action state; management uses simulation, logistics, production planning and renderer helpers; inventory/transfer use state, simulation, logistics and data; guide is content-driven; minimap uses state, simulation and planet/item data.
- Co-op chain: `Coop/coopManager.js` uses state and host/client simulation actions; the optional Node relay is `server.js` and its Express dependency is declared in `package.json`.
- Data modules are imported by runtime systems; no dynamic `import(...)` calls were found in the reviewed runtime JavaScript modules. HTML script/link references and CSS asset URLs were also checked.

Two duplicate imports of the same data module were found and consolidated: `Render/renderer.js` now has one `Data/items.js` import, and `Core/simulation.js` now has one `Data/planets.js` import. This is a readability-only change; exported APIs and runtime behavior are unchanged.

### Renderer decomposition

- `Render/visual-profiles.js` owns the pure visual-profile helpers for building sprites, conveyor routing, drones, colonists, bots and robot animation. It depends only on building/item data and the logistics output-port helper.
- `Render/renderer.js` imports those helpers for its drawing pipeline and re-exports the same public helper names for compatibility with existing tests and callers.
- The extraction intentionally leaves the canvas drawing pipeline, atlas drawing and world composition in `renderer.js`; later renderer splits must follow the same compatibility-first pattern.

### Renderer decomposition

- `Render/visual-profiles.js` owns the pure visual-profile helpers for building sprites, conveyor routing, drones, colonists and robots, including the atlas footprint transform.
- `Render/machine-profiles.js` also owns the canonical building facing-to-angle conversion used by sprites and placement previews.
- `Render/biome-profiles.js` owns pure biome, deposit, ruin, fog and atmosphere profiles. Both profile modules are side-effect-free and can be tested without a canvas.
- `Render/renderer.js` re-exports their public helpers for compatibility and retains the drawing orchestration. The next extraction stage will move canvas drawing subsystems behind narrow renderer helper APIs.

- `Render/atlas-renderer.js` owns atlas image loading, bitmap fallback, atlas cell selection and draw helpers. It is kept in the same directory as `renderer.js` so relative asset URLs resolve exactly as before.
- `Render/biome-renderer.js` owns terrain, deposit, vegetation, transition, landmark and atmosphere drawing. Its profile data remains in `biome-profiles.js`; the frame renderer controls when each layer is drawn.
- `Render/structure-renderer.js` owns world structures: furnace/launch construction stages, expedition and market buildings, ruins, hub and building ground identity. It uses atlas drawing helpers and exposes stable visual profile exports through `renderer.js`.
- `Data/planets.js` owns five deterministic low-frequency biome fields. `getBiomeFieldRegionAt` samples continuous world coordinates; `getBiomeRegionAt` resolves the same field at tile centers for gameplay ownership and unlocks.
- `Render/world-surface-renderer.js` converts the five field regions into smoothed vector boundary loops, then draws continuous material gradients and broad contours independent of the construction grid. Boundary paths are cached per planet.
- `Render/terrain-renderer.js` now owns only tile-addressed gameplay decoration and continuous terrain features such as lava; it no longer paints the base as square tiles. It is called before the map's world-object layers and before the final Fog of War pass.
- `Render/character-profiles.js` owns avatar facing/gait calculations and cached colonist visual pathfinding. It depends on state and collision/unlock queries, but not on canvas rendering.
- `Render/character-renderer.js` draws the human and robot worker avatar from those profiles. The main render loop retains the entity ordering and passes its canvas/timing context through a thin adapter.
- `Render/drone-renderer.js` draws the drone body, rotors, cargo and status labels. Drone routes and cargo state remain computed by the visual-profile module; only the sprite drawing is extracted.
- `Render/actor-renderer.js` draws colonists, the player's destination path and local/remote player avatars. It composes character profiles and the shared avatar sprite renderer.
- `Render/world-layer-renderer.js` draws the world-space landmarks, ruins, HUB/furnace/expedition/market/launch structures, placed buildings and conveyor tiles. It receives the world transform and visible bounds from the frame orchestrator.
- `Render/build-preview-renderer.js` draws the placement/move ghost, footprint validation and direction arrow; it uses the atlas readiness API rather than reaching into the atlas image internals.
- `Render/machine-profiles.js` owns machine status, logistics connection/transfer, animation, extraction and storm visual profiles. It depends on simulation and logistics queries, but not on canvas drawing.
- `Render/machine-renderer.js` owns machine sprites, operational indicators, miner/transport overlays and direction arrows. It consumes machine profiles and atlas helpers; the main renderer keeps the world-level call order.

### File groups

| Group | Current files | Treatment |
| --- | --- | --- |
| Browser runtime | `index.html`, `main.js`, `style.css`, `Core/`, `Data/`, `Render/`, `Ui/`, `Coop/`, `Assets/` | Keep in the runtime tree. |
| Hosting/build | `server.js`, `render.yaml`, `scripts/build.js`, `package.json`, `.github/workflows/ci.yml` | Keep; each has a live build, local-server, relay or CI role. |
| Vendor | `lib/peerjs.min.js` | Keep; explicitly loaded by the HTML shell. |
| Tests | `tests/`, `playwright.config.js` | Keep; used by npm scripts and CI, not copied into the game build. |
| Reference archive | `public/assets/aistudio/` (four text references and one screenshot) | Not imported by game code, but copied into the static build and publicly addressable. Preserve until the user decides whether these references should remain public or move to a private archive. |
| Project documentation | `ARCHITECTURE.md`, `plan.md` | Keep as developer handoff/source-of-truth documents. |


`main.js` imports the active menu from `Ui/menu-v2.js`, not the former `Ui/menu.js`. The legacy `Ui/menu.js` module was removed after confirming it was not imported by the runtime entry point. The active menu remains in place.

The renderer imports data definitions, simulation helpers, logistics, environment/biome helpers and `Render/textureAtlases.js`. The simulation imports state, data definitions, logistics, environment, biome events and campaign definitions. This is a high-level map; it is not yet a complete symbol-by-symbol dependency graph.

## Build and deployment boundaries

- `npm test` runs the Node test suite.
- `npm run lint` syntax-checks JavaScript files.
- `npm run build` copies the static runtime directories and checks local imports.
- `npm run test:e2e` runs Playwright/Chromium gameplay tests.
- GitHub Pages serves the static game. The Node relay is deployed separately using `render.yaml`.

Do not move `server.js`, `render.yaml`, `lib/peerjs.min.js`, `scripts/build.js`, `index.html`, `style.css` or `public/` contents as if they were unused game code: each has a hosting, build, dependency or public-asset role.

## Rules for future changes

1. Keep one clear owner for each responsibility; avoid duplicate implementations and parallel legacy modules.
2. Keep data definitions in `Data/`; do not move game rules into UI or renderer code.
3. Keep simulation rules in `Core/`; keep canvas drawing in `Render/`; keep DOM/input behavior in `Ui/`.
4. Keep network protocol and relay concerns in `Coop/` and `server.js`.
5. Use explicit named exports and stable relative imports. If a module is imported with a query-string cache version, all imports that must share its module-level state must use the exact same URL.
6. Move or delete one logical group at a time, then run tests, lint, build and browser tests before continuing.
7. Do not remove historical/reference documents from `public/` until their intended public availability and all URL references have been checked.

## Audit still open

- Complete file-by-file reference scan, including dynamic imports, DOM script/link references and tests.
- Decide whether the archived AI Studio material belongs in `public/` or a non-public documentation archive.
- Decompose oversized simulation and renderer modules into focused submodules without changing behavior.
- Run a clean CI pass after the legacy menu removal and verify the deployed Pages build.
