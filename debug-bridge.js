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


  function canvasFingerprint() {
    const canvas = document.querySelector("#gameCanvas, canvas");
    if (!canvas || !canvas.width || !canvas.height) return { renderHash: 0, isBlank: true };
    try {
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return { renderHash: 0, isBlank: true };
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let hash = 2166136261;
      let first = null;
      let uniform = true;
      let sampled = 0;
      for (let i = 0; i < pixels.length; i += 4 * 25) {
        const rgba = [pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3]];
        if (first === null) first = rgba;
        else if (rgba.some((channel, index) => channel !== first[index])) uniform = false;
        for (const channel of rgba) {
          hash ^= channel;
          hash = Math.imul(hash, 16777619);
        }
        sampled += 1;
      }
      return { renderHash: hash >>> 0, isBlank: sampled === 0 || uniform };
    } catch (error) {
      return { renderHash: null, isBlank: null, error: "Canvas pixel read unavailable: " + String(error?.message || error) };
    }
  }

  function installBugReportButton() {
    if (new URLSearchParams(location.search).get("debug") !== "1" || document.getElementById("game-bug-report")) return;
    const install = () => {
      if (!document.body || document.getElementById("game-bug-report")) return;
      const button = document.createElement("button");
      button.id = "game-bug-report";
      button.type = "button";
      button.textContent = "📋 Bug";
      button.setAttribute("aria-label", "Skopírovať diagnostický bug report");
      Object.assign(button.style, {
        position: "fixed", right: "12px", top: "12px", zIndex: "9999",
        padding: "6px 9px", border: "1px solid rgba(130,155,175,.45)",
        borderRadius: "7px", background: "rgba(25,34,43,.88)", color: "#e5edf3",
        font: "12px/1.2 system-ui,sans-serif", opacity: ".78", cursor: "pointer",
        backdropFilter: "blur(5px)"
      });
      const status = document.createElement("span");
      status.id = "game-bug-report-status";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      Object.assign(status.style, {
        position: "fixed", right: "12px", top: "48px", zIndex: "9999",
        padding: "4px 7px", borderRadius: "5px", background: "rgba(20,28,36,.9)",
        color: "#9de8c1", font: "11px system-ui,sans-serif", display: "none"
      });
      button.addEventListener("click", async () => {
        const report = JSON.stringify({ snapshot: window.__GAME_DEBUG__.snapshot(), map: window.__GAME_DEBUG__.asciiMap() });
        try {
          await navigator.clipboard.writeText(report);
          status.textContent = "Skopírované";
          status.style.color = "#9de8c1";
        } catch (error) {
          status.textContent = "Kopírovanie zlyhalo";
          status.style.color = "#ffaaaa";
        }
        status.style.display = "block";
        window.setTimeout(() => { status.style.display = "none"; }, 1800);
      });
      document.body.append(button, status);
    };
    if (document.body) install();
    else document.addEventListener("DOMContentLoaded", install, { once: true });
  }


  function installDebugTuner() {
    if (new URLSearchParams(location.search).get("debug") !== "1" || document.getElementById("game-debug-tuner")) return;
    const install = () => {
      if (!document.body || document.getElementById("game-debug-tuner")) return;
      const root = document.createElement("section");
      root.id = "game-debug-tuner";
      Object.assign(root.style, {
        position: "fixed", right: "10px", bottom: "12px", zIndex: "9998", display: window.matchMedia("(pointer: coarse)").matches ? "none" : "block",
        width: "min(290px, calc(100vw - 20px))", color: "#e5edf3",
        font: "12px/1.35 system-ui,sans-serif", background: "rgba(19,28,37,.94)",
        border: "1px solid rgba(130,155,175,.5)", borderRadius: "9px",
        boxShadow: "0 5px 24px rgba(0,0,0,.35)", backdropFilter: "blur(8px)"
      });
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.textContent = "⚙ Ladiaci panel";
      Object.assign(toggle.style, {
        width: "100%", padding: "8px 10px", border: "0", borderRadius: "8px",
        background: "transparent", color: "inherit", textAlign: "left",
        font: "700 12px system-ui", touchAction: "manipulation"
      });
      const body = document.createElement("div");
      Object.assign(body.style, { display: "none", padding: "0 10px 10px", maxHeight: "55vh", overflowY: "auto" });
      const readState = () => {
        const snap = window.__GAME_DEBUG__?.snapshot?.() || {};
        return { speed: Number(snap.player?.speed) || 4.5, zoom: Number(snap.state?.zoom) || 1,
          furnace: Number(snap.state?.debugBalance?.furnaceProductionMultiplier) || 1,
          income: Number(snap.state?.debugBalance?.incomeMultiplier) || 1 };
      };
      const addSlider = (label, key, min, max, step, action, getter) => {
        const wrap = document.createElement("label");
        Object.assign(wrap.style, { display: "block", margin: "9px 0 5px" });
        const heading = document.createElement("div");
        Object.assign(heading.style, { display: "flex", justifyContent: "space-between", gap: "8px", marginBottom: "4px" });
        const name = document.createElement("span"); name.textContent = label;
        const value = document.createElement("output"); value.textContent = String(getter());
        heading.append(name, value);
        const input = document.createElement("input");
        input.type = "range"; input.min = String(min); input.max = String(max); input.step = String(step); input.value = String(getter());
        Object.assign(input.style, { width: "100%", accentColor: "#63c6e8", minHeight: "24px", touchAction: "pan-y" });
        input.addEventListener("input", () => {
          const number = Number(input.value);
          const ok = window.__GAME_DEBUG__?.act?.[action]?.(number);
          if (ok) value.textContent = number.toFixed(step < 1 ? 2 : 1);
          else value.textContent = "zamietnuté";
        });
        wrap.append(heading, input); body.append(wrap);
      };
      const initial = readState();
      addSlider("Rýchlosť hráča", "speed", 1, 12, 0.1, "setPlayerSpeed", () => initial.speed);
      addSlider("Zoom kamery", "zoom", 0.6, 1.8, 0.05, "setZoom", () => initial.zoom);
      addSlider("Rýchlosť tavenia", "furnace", 0.5, 2, 0.05, "setFurnaceProductionMultiplier", () => initial.furnace);
      addSlider("Výkupný príjem", "income", 0.5, 2, 0.05, "setIncomeMultiplier", () => initial.income);
      const copy = document.createElement("button");
      copy.type = "button"; copy.textContent = "Kopírovať hodnoty";
      Object.assign(copy.style, { width: "100%", marginTop: "8px", padding: "8px", border: "1px solid #53697a", borderRadius: "6px", background: "#263746", color: "#fff", font: "600 12px system-ui", touchAction: "manipulation" });
      const status = document.createElement("div");
      status.setAttribute("role", "status"); status.style.cssText = "min-height:16px;margin-top:5px;color:#9de8c1";
      copy.addEventListener("click", async () => {
        const snap = window.__GAME_DEBUG__?.snapshot?.() || {};
        const values = { playerSpeed: snap.player?.speed, cameraZoom: snap.state?.zoom,
          furnaceProductionMultiplier: snap.state?.debugBalance?.furnaceProductionMultiplier || 1,
          incomeMultiplier: snap.state?.debugBalance?.incomeMultiplier || 1 };
        try { await navigator.clipboard.writeText(JSON.stringify(values, null, 2)); status.textContent = "Skopírované"; }
        catch (_) { status.textContent = "Kopírovanie zlyhalo"; }
      });
      body.append(copy, status);
      toggle.addEventListener("click", () => { body.style.display = body.style.display === "none" ? "block" : "none"; });
      root.append(toggle, body); document.body.append(root);
    };
    if (document.body) install();
    else document.addEventListener("DOMContentLoaded", install, { once: true });
  }

  // Explicit contracts only: main.js must register every live provider/action.
  // Empty registries avoid silently reporting placeholder values as real game state.
  const PROVIDER_KEYS = new Set([
    "gameState", "player", "entities", "economy", "network",
    "modals", "asciiMap", "invariants", "uiLayout"
  ]);
  const ACTION_KEYS = new Set([
    "fastForward", "setPlayerSpeed", "setZoom",
    "setFurnaceProductionMultiplier", "setIncomeMultiplier"
  ]);
  const providers = Object.create(null);
  const act = Object.create(null);

  const qaEnabled = new URLSearchParams(location.search).get("debug") === "1" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  window.__GAME_DEBUG__ = {
    providers, act, qaEnabled,
    register({ providers: nextProviders = {}, act: nextActions = {} } = {}) {
      if (!nextProviders || typeof nextProviders !== "object" || !nextActions || typeof nextActions !== "object") return false;
      for (const [key, provider] of Object.entries(nextProviders)) {
        if (PROVIDER_KEYS.has(key) && typeof provider === "function") providers[key] = provider;
      }
      for (const [key, action] of Object.entries(nextActions)) {
        if (ACTION_KEYS.has(key) && typeof action === "function") act[key] = action;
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
        ...canvasFingerprint(),
        state, player, entitiesSummary, economy, network, modals, uiLayout,
        uiOverlaps: checkUiOverlaps(),
        brokenRules: Array.isArray(brokenRules) ? brokenRules : ["invariants provider must return an array"],
        errors
      };
    },
    asciiMap() { return safeRead(providers.asciiMap, ""); },
    async fuzz(steps = 100) {
      if (!qaEnabled) throw new Error("Chaos Monkey is available only in a local or ?debug=1 QA session");
      const count = Math.max(0, Math.min(1000, Math.floor(Number(steps) || 0)));
      const random = seededRandom((Date.now() ^ tickCount) >>> 0);
      const canvas = document.querySelector("#gameCanvas, canvas");
      const safeUi = Array.from(document.querySelectorAll("[data-fuzz-safe]")).filter((element) => visible(element) && !element.disabled);
      const keys = ["w", "a", "s", "d", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
      for (let index = 0; index < count; index += 1) {
        const choice = Math.floor(random() * 3);
        if (choice === 0) {
          const key = keys[Math.floor(random() * keys.length)];
          document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
          document.dispatchEvent(new KeyboardEvent("keyup", { key, bubbles: true, cancelable: true }));
        } else {
          const target = choice === 2 && safeUi.length ? safeUi[Math.floor(random() * safeUi.length)] : canvas;
          if (!target) continue;
          const rect = target.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) continue;
          const clientX = rect.left + random() * rect.width;
          const clientY = rect.top + random() * rect.height;
          target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX, clientY, button: 0 }));
        }
        if (index % 25 === 0) await Promise.resolve();
      }
      return this.snapshot();
    },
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
  installBugReportButton();
  installDebugTuner();
})();
