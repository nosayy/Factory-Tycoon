// Read-only diagnostics plus explicit, bounded QA actions for Factory Tycoon.
(function initGameDebugBridge() {
  const MAX_ERRORS = 25;
  const MAX_OVERLAPS = 250;
  const runtimeErrors = [];
  let tickCount = 0;
  let fps = 0;
  let frameAcc = 0;
  let frameCnt = 0;
  let lastTime = performance.now();

  function pushError(entry) {
    runtimeErrors.push(entry);
    if (runtimeErrors.length > MAX_ERRORS) runtimeErrors.shift();
  }

  window.addEventListener("error", (event) => pushError({
    type: "error", msg: event.message || "Resource or script error",
    source: event.filename || "", line: event.lineno || 0,
    time: Math.round(performance.now())
  }));
  window.addEventListener("unhandledrejection", (event) => pushError({
    type: "promise", msg: String(event.reason?.message || event.reason || "Unhandled rejection"),
    time: Math.round(performance.now())
  }));

  window.__GAME_DEBUG_TICK__ = function gameDebugTick(dt) {
    tickCount += 1;
    const now = performance.now();
    const delta = Math.max(0, now - lastTime) || Math.max(0, Number(dt) || 0) * 1000;
    frameAcc += delta;
    lastTime = now;
    frameCnt += 1;
    if (frameAcc >= 500) {
      fps = Math.round(frameCnt * 1000 / frameAcc);
      frameAcc = 0;
      frameCnt = 0;
    }
  };

  function visible(element) {
    if (!element?.isConnected) return false;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.display !== "none" && style.visibility !== "hidden" &&
      Number.parseFloat(style.opacity || "1") > 0 && rect.width > 0 && rect.height > 0;
  }
  function elementName(element) {
    return element.id || (typeof element.className === "string"
      ? element.className.trim().split(/\s+/).slice(0, 2).join(".")
      : element.tagName.toLowerCase());
  }
  function checkUiOverlaps(selector = '[data-ui], button, .hud-panel, .modal') {
    const elements = Array.from(document.querySelectorAll(selector)).filter(visible);
    const overlaps = [];
    for (let i = 0; i < elements.length; i += 1) {
      const a = elements[i], ra = a.getBoundingClientRect();
      for (let j = i + 1; j < elements.length; j += 1) {
        const b = elements[j];
        if (a.contains(b) || b.contains(a)) continue;
        const rb = b.getBoundingClientRect();
        const left = Math.max(ra.left, rb.left), top = Math.max(ra.top, rb.top);
        const right = Math.min(ra.right, rb.right), bottom = Math.min(ra.bottom, rb.bottom);
        if (right - left <= 1 || bottom - top <= 1) continue;
        overlaps.push({ a: elementName(a), b: elementName(b),
          intersection: { x: Math.round(left), y: Math.round(top), w: Math.round(right-left), h: Math.round(bottom-top) } });
        if (overlaps.length >= MAX_OVERLAPS) return overlaps;
      }
    }
    return overlaps;
  }
  function safeRead(provider, fallback) {
    try { const value = provider(); return value === undefined ? fallback : value; }
    catch (error) {
      pushError({ type: "provider", msg: String(error?.message || error), time: Math.round(performance.now()) });
      return fallback;
    }
  }

  const providers = {
    gameState: () => ({}), player: () => null, entities: () => ({}),
    economy: () => null, network: () => null, modals: () => [],
    asciiMap: () => "", invariants: () => [], uiLayout: () => ({})
  };
  const act = {
    addMoney: () => false, teleport: () => false, fastForward: () => false, openModal: () => false
  };

  const qaEnabled = new URLSearchParams(location.search).get("debug") === "1" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  window.__GAME_DEBUG__ = {
    providers, act, qaEnabled,
    register({ providers: nextProviders = {}, act: nextActions = {} } = {}) {
      if (!nextProviders || typeof nextProviders !== "object" || !nextActions || typeof nextActions !== "object") return false;
      for (const [key, provider] of Object.entries(nextProviders)) {
        if (Object.hasOwn(providers, key) && typeof provider === "function") providers[key] = provider;
      }
      for (const [key, action] of Object.entries(nextActions)) {
        if (Object.hasOwn(act, key) && typeof action === "function") act[key] = action;
      }
      return true;
    },
    snapshot() {
      const state = safeRead(providers.gameState, {});
      const player = safeRead(providers.player, null);
      const entitiesSummary = safeRead(providers.entities, {});
      const economy = safeRead(providers.economy, null);
      const network = safeRead(providers.network, null);
      const modals = safeRead(providers.modals, []);
      const uiLayout = safeRead(providers.uiLayout, {});
      const brokenRules = safeRead(providers.invariants, ["invariants provider unavailable"]);
      const errors = runtimeErrors.map((entry) => ({ ...entry }));
      return {
        ok: errors.length === 0 && Array.isArray(brokenRules) && brokenRules.length === 0,
        tick: tickCount, fps,
        viewport: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio || 1 },
        canvas: (() => { const c = document.querySelector("#gameCanvas, canvas"); return c ? { w: c.width, h: c.height } : null; })(),
        state, player, entitiesSummary, economy, network, modals, uiLayout,
        uiOverlaps: checkUiOverlaps(),
        brokenRules: Array.isArray(brokenRules) ? brokenRules : ["invariants provider must return an array"],
        errors
      };
    },
    asciiMap() { return safeRead(providers.asciiMap, ""); },
    checkUiOverlaps,
    clearErrors() { runtimeErrors.length = 0; }
  };
})();
