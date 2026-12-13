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

  // Console schema failures are promoted into the bridge error stream so snapshot().ok fails.
  const nativeConsoleError = console.error.bind(console);
  console.error = (...args) => {
    if (args[0] === "[NET_SCHEMA_ERROR]") {
      let detail = "";
      try { detail = JSON.stringify(args.slice(1)); } catch (_) { detail = String(args[1] || ""); }
      pushError({ type: "network-schema", msg: "[NET_SCHEMA_ERROR] " + detail, time: Math.round(performance.now()) });
    }
    nativeConsoleError(...args);
  };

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


  // Golden Replay records input intent relative to the game's frame counter.
  let recordingSession = null;
  let lastRecording = null;
  function inputTarget(target) {
    if (target === window || target === document) return { target: "document" };
    const actionable = target?.closest?.("[id], [data-testid], button, [role='button']") || target;
    if (actionable?.id) return { target: "id", value: actionable.id };
    const testId = actionable?.getAttribute?.("data-testid");
    if (testId) return { target: "testid", value: testId };
    if (actionable?.matches?.("button, [role='button']")) {
      return { target: "button-text", value: String(actionable.getAttribute("aria-label") || actionable.textContent || "").trim() };
    }
    return { target: "tag", value: actionable?.tagName?.toLowerCase() || "canvas" };
  }
  function recordInput(event) {
    if (!recordingSession) return;
    const entry = { tick: tickCount, type: event.type, ...inputTarget(event.target) };
    if (event.type === "click") {
      entry.button = Number(event.button) || 0;
      entry.clientX = Number(event.clientX) || 0;
      entry.clientY = Number(event.clientY) || 0;
    } else {
      entry.key = String(event.key || "");
      entry.code = String(event.code || "");
      entry.repeat = Boolean(event.repeat);
    }
    recordingSession.events.push(entry);
  }
  window.addEventListener("keydown", recordInput, true);
  window.addEventListener("keyup", recordInput, true);
  window.addEventListener("click", recordInput, true);
  function resolveInputTarget(event) {
    if (event.target === "id") return document.getElementById(event.value);
    if (event.target === "testid") return document.querySelector('[data-testid="' + CSS.escape(event.value) + '"]');
    if (event.target === "button-text") {
      return Array.from(document.querySelectorAll("button, [role='button']"))
        .find((element) => String(element.getAttribute("aria-label") || element.textContent || "").trim() === event.value) || null;
    }
    if (event.target === "tag") return document.querySelector(event.value);
    return document;
  }
  function seededRandom(seed) {
    let value = (Number(seed) >>> 0) || 0x6d2b79f5;
    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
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
    startRecording() {
      if (recordingSession) return false;
      const gameState = safeRead(providers.gameState, {});
      recordingSession = { seed: gameState?.seed ?? gameState?.randomSeed ?? 1, events: [] };
      return true;
    },
    stopRecording() {
      if (!recordingSession) return lastRecording ? JSON.parse(JSON.stringify(lastRecording)) : { seed: 1, events: [] };
      lastRecording = JSON.parse(JSON.stringify(recordingSession));
      recordingSession = null;
      return lastRecording;
    },
    async replay(recording) {
      if (!recording || !Array.isArray(recording.events)) throw new TypeError("Invalid Golden Replay recording");
      const originalRandom = Math.random;
      const ordered = recording.events.map((event, index) => ({ ...event, _index: index }))
        .sort((a, b) => (Number(a.tick) || 0) - (Number(b.tick) || 0) || a._index - b._index);
      let currentTick = 0;
      Math.random = seededRandom(recording.seed);
      try {
        for (const event of ordered) {
          const targetTick = Math.max(currentTick, Number(event.tick) || 0);
          const elapsedTicks = targetTick - currentTick;
          if (elapsedTicks > 0 && typeof act.fastForward === "function") {
            let remaining = elapsedTicks / 60;
            while (remaining > 0) {
              const step = Math.min(30, remaining);
              if (act.fastForward(step) === false) break;
              remaining -= step;
            }
          }
          currentTick = targetTick;
          const target = resolveInputTarget(event);
          if (!target) throw new Error("Golden Replay target not found: " + event.target + ":" + event.value);
          if (event.type === "click") {
            target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: event.button || 0, clientX: event.clientX || 0, clientY: event.clientY || 0 }));
          } else if (event.type === "keydown" || event.type === "keyup") {
            target.dispatchEvent(new KeyboardEvent(event.type, { bubbles: true, cancelable: true, key: event.key || "", code: event.code || "", repeat: Boolean(event.repeat) }));
          } else {
            throw new Error("Unsupported Golden Replay event: " + event.type);
          }
          await Promise.resolve();
        }
      } finally {
        Math.random = originalRandom;
      }
      return this.snapshot();
    },
    checkUiOverlaps,
    clearErrors() { runtimeErrors.length = 0; }
  };
})();
