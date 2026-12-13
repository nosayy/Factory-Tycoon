// Read-only runtime bridge for Playwright and automated QA.
(function initGameDebugBridge() {
  const MAX_ERRORS = 25;
  const MAX_OVERLAPS = 150;
  const runtimeErrors = [];
  let tickCount = 0;
  let fps = 0;
  let frameAccumulator = 0;
  let frameCounter = 0;
  let lastFrameTime = performance.now();

  function pushError(entry) {
    runtimeErrors.push(entry);
    if (runtimeErrors.length > MAX_ERRORS) runtimeErrors.shift();
  }

  window.addEventListener("error", (event) => {
    pushError({
      type: "error",
      message: event.message || ("Resource failed: " + (event.target?.src || event.target?.href || event.target?.tagName || "unknown")),
      source: event.filename ? event.filename + ":" + (event.lineno || 0) : "inline",
      time: Math.round(performance.now())
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    pushError({
      type: "promise",
      message: String(event.reason?.message || event.reason || "Unhandled rejection"),
      time: Math.round(performance.now())
    });
  });

  window.__GAME_DEBUG_TICK__ = function gameDebugTick(dt) {
    tickCount += 1;
    const now = performance.now();
    const measuredDelta = now - lastFrameTime;
    lastFrameTime = now;
    const delta = Number.isFinite(measuredDelta) && measuredDelta > 0
      ? measuredDelta
      : Math.max(0, Number(dt) || 0) * 1000;
    frameAccumulator += delta;
    frameCounter += 1;
    if (frameAccumulator >= 500) {
      fps = Math.round((frameCounter * 1000) / frameAccumulator);
      frameAccumulator = 0;
      frameCounter = 0;
    }
  };

  function visible(element) {
    if (!element || !element.isConnected) return false;
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.display !== "none" &&
      style.visibility !== "hidden" &&
      Number.parseFloat(style.opacity || "1") > 0 &&
      rect.width > 0 && rect.height > 0;
  }

  function elementName(element) {
    return element.id || (typeof element.className === "string" ? element.className.trim().split(/\s+/).slice(0, 2).join(".") : "") || element.tagName.toLowerCase();
  }

  function checkUiOverlaps(selector = '[data-ui], button, .hud-panel, .modal') {
    const elements = Array.from(document.querySelectorAll(selector)).filter(visible);
    const overlaps = [];
    for (let i = 0; i < elements.length; i += 1) {
      const a = elements[i];
      const ra = a.getBoundingClientRect();
      for (let j = i + 1; j < elements.length; j += 1) {
        const b = elements[j];
        if (a.contains(b) || b.contains(a)) continue;
        const rb = b.getBoundingClientRect();
        const left = Math.max(ra.left, rb.left);
        const top = Math.max(ra.top, rb.top);
        const right = Math.min(ra.right, rb.right);
        const bottom = Math.min(ra.bottom, rb.bottom);
        if (right - left <= 1 || bottom - top <= 1) continue;
        overlaps.push({
          a: elementName(a),
          b: elementName(b),
          intersection: {
            x: Math.round(left),
            y: Math.round(top),
            w: Math.round(right - left),
            h: Math.round(bottom - top)
          }
        });
        if (overlaps.length >= MAX_OVERLAPS) return overlaps;
      }
    }
    return overlaps;
  }

  function safeRead(provider, fallback) {
    try {
      const value = provider();
      return value === undefined ? fallback : value;
    } catch (error) {
      pushError({
        type: "provider",
        message: String(error?.message || error || "Debug provider failed"),
        time: Math.round(performance.now())
      });
      return fallback;
    }
  }

  const providers = {
    gameState: () => ({}),
    player: () => null,
    entities: () => [],
    economy: () => null,
    network: () => null,
    modals: () => []
  };

  window.__GAME_DEBUG__ = {
    providers,
    register(nextProviders = {}) {
      if (!nextProviders || typeof nextProviders !== "object") return false;
      for (const [key, provider] of Object.entries(nextProviders)) {
        if (Object.prototype.hasOwnProperty.call(providers, key) && typeof provider === "function") {
          providers[key] = provider;
        }
      }
      return true;
    },
    snapshot() {
      const canvas = document.querySelector("#gameCanvas, canvas");
      return {
        ok: runtimeErrors.length === 0,
        tick: tickCount,
        fps,
        viewport: { w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio || 1 },
        canvas: canvas ? { w: canvas.width, h: canvas.height } : null,
        state: safeRead(providers.gameState, {}),
        player: safeRead(providers.player, null),
        entitiesSummary: safeRead(providers.entities, []),
        economy: safeRead(providers.economy, null),
        network: safeRead(providers.network, null),
        modals: safeRead(providers.modals, []),
        uiOverlaps: checkUiOverlaps(),
        errors: runtimeErrors.map((entry) => ({ ...entry }))
      };
    },
    checkUiOverlaps,
    clearErrors() {
      runtimeErrors.length = 0;
    }
  };
})();
