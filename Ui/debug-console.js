import { analyzeProductionLines } from "../Core/production-planner.js";

const MAX_ENTRIES = 500;
let nextEntryId = 1;

function formatValue(value) {
  if (value instanceof Error) return value.stack || value.message;
  if (typeof value === "string") return value;
  try { return JSON.stringify(value); } catch (_) { return String(value); }
}

export function createDebugStore(limit = MAX_ENTRIES) {
  const entries = [];
  const listeners = new Set();
  const keys = new Set();
  const actions = [];
  const issueMarkers = [];
  const sessionStartedAt = Date.now();
  let context = {};
  const notify = () => { for (const listener of listeners) listener(entries, context); };
  return {
    entries,
    add(level, message, source = "runtime", key = null, details = null) {
      if (key && keys.has(key)) return false;
      if (key) keys.add(key);
      entries.push({
        id: nextEntryId++,
        timestamp: new Date().toISOString(),
        time: new Date().toLocaleTimeString(),
        level, source, message: String(message), key,
        details: details == null ? null : formatValue(details)
      });
      if (entries.length > limit) {
        const removed = entries.splice(0, entries.length - limit);
        for (const entry of removed) if (entry.key) keys.delete(entry.key);
      }
      notify();
      return true;
    },
    setContext(value) { context = value && typeof value === "object" ? value : {}; notify(); },
    getContext() { return context; },
    recordAction(type, details = {}) {
      actions.push({ at: new Date().toISOString(), elapsedMs: Date.now() - sessionStartedAt, type, details });
      if (actions.length > 250) actions.shift();
    },
    getActions() { return [...actions, ...issueMarkers].sort((a, b) => a.elapsedMs - b.elapsedMs); },
    markIssue(description) {
      const marker = { at: new Date().toISOString(), elapsedMs: Date.now() - sessionStartedAt, type: "USER_MARKER", description: String(description || "Používateľ označil problém.") };
      issueMarkers.push(marker);
      if (issueMarkers.length > 100) issueMarkers.shift();
      this.add("warning", "HRÁČ OZNAČIL PROBLÉM: " + marker.description, "user-marker");
      return marker;
    },
    getReport(extra = {}) {
      return {
        reportVersion: 2,
        session: { startedAt: new Date(sessionStartedAt).toISOString(), durationMs: Date.now() - sessionStartedAt },
        actionTimeline: this.getActions(),
        generatedAt: new Date().toISOString(),
        page: typeof location !== "undefined" ? location.href : "",
        userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
        context,
        ...extra,
        counts: entries.reduce((result, entry) => {
          result[entry.level] = (result[entry.level] || 0) + 1;
          return result;
        }, {}),
        events: entries.map(({ id, timestamp, level, source, message, details }) => ({ id, timestamp, level, source, message, details }))
      };
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    clear() {
      entries.length = 0;
      actions.length = 0;
      issueMarkers.length = 0;
      keys.clear();
      notify();
    }
  };
}

export function collectGameDiagnostics(state) {
  const findings = [];
  const add = (level, source, message, key) => findings.push({ level, source, message, key });
  if (!state || typeof state !== "object") {
    add("error", "state", "Herný stav chýba alebo nie je objekt.", "state:missing");
    return findings;
  }
  for (const [label, value] of [["kredity", state.credits], ["energia spotreba", state.powerUsed], ["energia výroba", state.powerGenerated], ["efektivita energie", state.powerEfficiency]]) {
    if (value !== undefined && !Number.isFinite(Number(value))) add("error", "state", "Neplatná číselná hodnota: " + label + " = " + String(value), "state:number:" + label);
  }
  const player = state.player;
  if (!player || !Number.isFinite(Number(player.x)) || !Number.isFinite(Number(player.y))) {
    add("error", "player", "Pozícia hráča obsahuje neplatné súradnice.", "player:position");
  } else if (player.x < 0 || player.y < 0 || player.x >= 80 || player.y >= 80) {
    add("warning", "player", "Hráč je mimo hraníc mapy: " + player.x + ", " + player.y, "player:outside-map");
  }
  for (const [item, amount] of Object.entries(player?.inventory || {})) {
    if (!Number.isFinite(Number(amount)) || Number(amount) < 0) add("error", "inventory", "Neplatné množstvo položky " + item + ": " + String(amount), "inventory:" + item);
  }
  const buildings = Array.isArray(state.placedBuildings) ? state.placedBuildings : [];
  const ids = new Set();
  for (const building of buildings) {
    if (!building || typeof building !== "object") {
      add("error", "buildings", "Zoznam budov obsahuje neplatný záznam.", "building:invalid-record");
      continue;
    }
    if (building.id != null && ids.has(building.id)) add("error", "buildings", "Duplicitné ID budovy: " + building.id, "building:duplicate:" + building.id);
    ids.add(building.id);
    if (!Number.isFinite(Number(building.x)) || !Number.isFinite(Number(building.y))) add("error", "buildings", "Budova " + (building.id ?? building.type ?? "?") + " má neplatnú pozíciu.", "building:position:" + (building.id ?? "unknown"));
    if (!building.type || typeof building.type !== "string") add("error", "buildings", "Budova " + (building.id ?? "?") + " nemá platný typ.", "building:type:" + (building.id ?? "unknown"));
    if (building.dir && (!Number.isFinite(Number(building.dir.dx)) || !Number.isFinite(Number(building.dir.dy)) || (!building.dir.dx && !building.dir.dy))) {
      add("warning", "buildings", "Budova " + (building.id ?? "?") + " má neplatný smer.", "building:direction:" + (building.id ?? "unknown"));
    }
    if (building.durability !== undefined && (!Number.isFinite(Number(building.durability)) || Number(building.durability) < 0)) {
      add("warning", "buildings", "Budova " + (building.id ?? "?") + " má neplatnú odolnosť.", "building:durability:" + (building.id ?? "unknown"));
    }
  }
  if (state.selectedBuildingId && !buildings.some((building) => building?.id === state.selectedBuildingId)) {
    add("warning", "selection", "Vybraná budova už v zozname neexistuje: " + state.selectedBuildingId, "selection:missing-building");
  }
  if (state.movingBuildingId && !buildings.some((building) => building?.id === state.movingBuildingId)) {
    add("error", "build-mode", "Presúvaná budova už v zozname neexistuje.", "build:missing-moving-building");
  }
  if (state.buildMode && !state.input) add("warning", "input", "Build Mode je aktívny, ale chýba objekt vstupov.", "input:missing");
  const production = analyzeProductionLines(state);
  for (const machine of production.bottlenecks) {
    if (machine.status === "disabled" || machine.status === "input") continue;
    const level = machine.status === "broken" ? "error" : "warning";
    add(level, "production", machine.name + ": " + machine.label + ". " + machine.action, "production:" + machine.id + ":" + machine.status);
  }
  return findings;
}

function safeTarget(target) {
  if (!target) return "neznámy cieľ";
  const element = target.closest?.("button, a, input, select, textarea, [role=button]") || target;
  return [element.tagName?.toLowerCase(), element.id ? "#" + element.id : "", element.getAttribute?.("aria-label") || element.textContent?.trim().slice(0, 48) || ""].filter(Boolean).join(" ");
}

export function installDebugConsole() {
  const store = createDebugStore();
  if (typeof window === "undefined" || typeof document === "undefined") return store;

  const originalError = console.error.bind(console);
  const originalWarn = console.warn.bind(console);
  const originalInfo = console.info.bind(console);
  console.error = (...args) => { store.add("error", args.map(formatValue).join(" "), "console"); originalError(...args); };
  console.warn = (...args) => { store.add("warning", args.map(formatValue).join(" "), "console"); originalWarn(...args); };
  console.info = (...args) => { store.add("info", args.map(formatValue).join(" "), "console"); originalInfo(...args); };

  let autoOpenOnError = null;
  window.addEventListener("error", (event) => {
    if (event.target && event.target !== window) {
      const url = event.target.src || event.target.href || event.target.currentSrc || event.target.tagName || "neznámy zdroj";
      store.add("error", "Nepodarilo sa načítať zdroj: " + url, "resource", "resource:" + url);
      autoOpenOnError?.();
      return;
    }
    const source = event.filename ? event.filename.split("/").pop() + ":" + (event.lineno || "?") + ":" + (event.colno || "?") : "runtime";
    store.add("error", event.message || "Nezachytená chyba JavaScriptu", source, null, event.error?.stack || null);
    autoOpenOnError?.();
  }, true);
  window.addEventListener("unhandledrejection", (event) => {
    store.add("error", formatValue(event.reason || "Neošetrené zamietnutie Promise"), "promise", null, event.reason?.stack || null);
    autoOpenOnError?.();
  });
  window.addEventListener("online", () => store.add("info", "Sieťové pripojenie obnovené.", "network"));
  window.addEventListener("offline", () => store.add("warning", "Prehliadač hlási stratu sieťového pripojenia.", "network"));
  window.addEventListener("pagehide", () => store.add("info", "Stránka prechádza do režimu pozadia.", "lifecycle"));
  document.addEventListener("visibilitychange", () => store.add("info", "Viditeľnosť stránky: " + (document.hidden ? "pozadie" : "aktívna"), "lifecycle"));
  const describeControl = (target) => {
    const control = target?.closest?.("button, a, input, select, textarea, [role=button]");
    if (!control || rootContainsDebug(control)) return null;
    return { target: safeTarget(control), disabled: Boolean(control.disabled), visible: Boolean(control.getClientRects().length) };
  };
  function rootContainsDebug(element) { return Boolean(element?.closest?.("#factory-debug")); }
  document.addEventListener("click", (event) => {
    const details = describeControl(event.target);
    if (!details) return;
    store.recordAction("CLICK", details);
    store.add("trace", "Kliknutie: " + details.target, "ui", null, details);
  }, true);
  document.addEventListener("pointerdown", (event) => {
    if (rootContainsDebug(event.target)) return;
    const rect = document.getElementById("gameCanvas")?.getBoundingClientRect();
    store.recordAction("POINTER_DOWN", {
      pointerType: event.pointerType, button: event.button,
      x: rect ? Math.round((event.clientX - rect.left) / Math.max(1, rect.width) * 1000) / 10 : null,
      y: rect ? Math.round((event.clientY - rect.top) / Math.max(1, rect.height) * 1000) / 10 : null
    });
  }, { capture: true, passive: true });
  document.addEventListener("pointerup", (event) => {
    if (rootContainsDebug(event.target)) return;
    store.recordAction("POINTER_UP", { pointerType: event.pointerType, pointerId: event.pointerId });
  }, { capture: true, passive: true });
  document.addEventListener("keydown", (event) => {
    if (rootContainsDebug(event.target) || event.target?.matches?.("input, textarea, select, [contenteditable=true]")) return;
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," ","w","a","s","d","e","r","Escape","Enter"].includes(event.key)) {
      store.recordAction("KEY_DOWN", { key: event.key, repeat: event.repeat });
    }
  }, true);

  // Observe fetch failures and slow requests without reading or changing request bodies.
  if (typeof window.fetch === "function" && !window.fetch.__factoryDebugWrapped) {
    try {
      const originalFetch = window.fetch.bind(window);
      const wrappedFetch = async (...args) => {
        const started = performance.now();
        const requestUrl = typeof args[0] === "string" ? args[0] : args[0]?.url || "fetch";
        try {
          const response = await originalFetch(...args);
          const duration = Math.round(performance.now() - started);
          if (!response.ok) store.add("error", "HTTP " + response.status + " " + response.statusText + " · " + requestUrl, "network", null, { durationMs: duration });
          else if (duration > 2500) store.add("warning", "Pomalá požiadavka " + duration + " ms · " + requestUrl, "network", null);
          return response;
        } catch (error) {
          store.add("error", "Požiadavka zlyhala · " + requestUrl + " · " + (error?.message || error), "network", null, error?.stack);
          throw error;
        }
      };
      wrappedFetch.__factoryDebugWrapped = true;
      const ownDesc = Object.getOwnPropertyDescriptor(window, "fetch");
      const proto = Object.getPrototypeOf(window);
      const protoDesc = proto ? Object.getOwnPropertyDescriptor(proto, "fetch") : null;
      const desc = ownDesc || protoDesc;
      if (!desc || desc.writable || typeof desc.set === "function") {
        window.fetch = wrappedFetch;
      } else if (!ownDesc || ownDesc.configurable) {
        Object.defineProperty(window, "fetch", {
          configurable: true,
          enumerable: ownDesc ? ownDesc.enumerable : true,
          get: () => wrappedFetch
        });
      }
    } catch (_) {
      // Embedded previews/iframes may expose window.fetch as a non-configurable getter.
    }
  }

  if (typeof PerformanceObserver !== "undefined") {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.duration >= 250) store.add("warning", "Dlhá úloha blokovala hlavné vlákno " + Math.round(entry.duration) + " ms.", "performance", "longtask:" + Math.floor(entry.startTime / 10000));
        }
      });
      observer.observe({ type: "longtask", buffered: true });
    } catch (_) {}
    try {
      const resources = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.duration > 3000 && !/analytics|fonts\.googleapis/i.test(entry.name)) {
            store.add("warning", "Pomalé načítanie zdroja " + Math.round(entry.duration) + " ms · " + entry.name.split("/").pop(), "performance", "resource-slow:" + entry.name);
          }
        }
      });
      resources.observe({ type: "resource", buffered: true });
    } catch (_) {}
  }

  const root = document.getElementById("factory-debug");
  if (!root) return store;
  // Signal that the module has installed the real handlers; index.html keeps only a fallback.
  window.__factoryDebugConsoleInstalled = true;
  const panel = root.querySelector("#factory-debug-panel");
  const toggle = root.querySelector("#factory-debug-toggle");
  const list = root.querySelector("#factory-debug-list");
  const count = root.querySelector("#factory-debug-count");
  const summary = root.querySelector("#factory-debug-summary");
  const metrics = root.querySelector("#factory-debug-metrics");
  const copyButton = root.querySelector("#factory-debug-copy");
  const copyFallback = root.querySelector("#factory-debug-copy-fallback");
  const copyFallbackText = root.querySelector("#factory-debug-copy-text");
  const markButton = root.querySelector("#factory-debug-mark");
  const markForm = root.querySelector("#factory-debug-mark-form");
  const markInput = root.querySelector("#factory-debug-mark-input");
  const markCancel = root.querySelector("#factory-debug-mark-cancel");
  const openPanel = (open) => {
    panel.classList.toggle("hidden", !open);
    toggle.setAttribute("aria-expanded", String(open));
  };
  autoOpenOnError = () => {
    if (window.__factoryDebugMode === true) openPanel(true);
  };
  // Debug menu entry is available only when the page was explicitly opened with ?debug.
  document.getElementById("btn-menu-debug")?.addEventListener("click", () => openPanel(true));
  // Open/close is handled by the early capture listener in index.html so the
  // console remains operable even if this module partially fails to initialize.
  root.querySelector("#factory-debug-clear")?.addEventListener("click", () => store.clear());
  const closeMarkForm = () => {
    markForm?.classList.add("hidden");
    if (markInput) markInput.value = "";
  };
  const saveIssueMarker = () => {
    const description = markInput?.value?.trim().slice(0, 240) || "";
    if (!description) {
      if (summary) summary.textContent = "Najprv napíš, čo sa pokazilo.";
      markInput?.focus();
      return false;
    }
    store.markIssue(description);
    closeMarkForm();
    summary.textContent = "Označenie uložené v reporte: " + description;
    return true;
  };
  const openMarkForm = () => {
    if (!markForm || !markInput) return;
    markForm.classList.remove("hidden");
    markForm.style.display = "flex";
    markForm.style.pointerEvents = "auto";
    markInput.disabled = false;
    markInput.readOnly = false;
    markInput.removeAttribute("readonly");
    markInput.value = "";
    requestAnimationFrame(() => {
      markForm.scrollIntoView?.({ block: "nearest" });
      markInput.focus({ preventScroll: true });
    });
  };
  markButton?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (markForm?.classList.contains("hidden")) openMarkForm();
    else closeMarkForm();
  });
  // Keep the text field interactive on touch screens even when the game canvas
  // has global touch/selection suppression rules.
  markInput?.addEventListener("pointerdown", (event) => event.stopPropagation());
  markInput?.addEventListener("touchstart", (event) => event.stopPropagation(), { passive: true });
  markInput?.addEventListener("input", () => {
    if (summary?.textContent === "Najprv napíš, čo sa pokazilo.") summary.textContent = "Stlač ULOŽIŤ OZNAČENIE a problém sa pridá do reportu.";
  });
  markForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    saveIssueMarker();
  });
  root.querySelector("#factory-debug-mark-save")?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    saveIssueMarker();
  });
  markCancel?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    closeMarkForm();
  });
  markInput?.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMarkForm();
      markButton?.focus();
    }
  });

  const render = () => {
    const errors = store.entries.filter((entry) => entry.level === "error").length;
    const warnings = store.entries.filter((entry) => entry.level === "warning").length;
    const traces = store.entries.filter((entry) => entry.level === "trace").length;
    count.textContent = errors + " chýb · " + warnings + " upozornení · " + traces + " UI";
    summary.textContent = store.entries.length ? "Záznamov: " + store.entries.length + " / " + MAX_ENTRIES : "Zatiaľ bez zachytených problémov.";
    if (metrics) {
      const context = store.getContext();
      metrics.textContent = Object.entries(context).map(([key, value]) => key + ": " + (typeof value === "object" ? JSON.stringify(value) : String(value))).join("  |  ");
    }
    list.replaceChildren();
    for (const entry of [...store.entries].reverse()) {
      const item = document.createElement("li");
      item.className = "debug-" + entry.level;
      const meta = document.createElement("small");
      meta.textContent = entry.time + " · " + entry.source + " · " + entry.level.toUpperCase();
      const message = document.createElement("pre");
      message.textContent = entry.message + (entry.details ? "\n" + entry.details : "");
      item.append(meta, message);
      list.appendChild(item);
    }
    toggle.classList.toggle("has-errors", errors > 0);
    toggle.classList.toggle("has-warnings", errors === 0 && warnings > 0);
  };
  store.subscribe(render);
  for (const item of [...list.children].reverse()) {
    const level = item.classList.contains("debug-error") ? "error" : "warning";
    const meta = item.querySelector("small")?.textContent || "early-runtime";
    const message = item.querySelector("pre")?.textContent || item.textContent;
    store.add(level, message, meta.split(" · ")[1] || "early-runtime");
  }

  const showCopyFallback = (output) => {
    if (!copyFallback || !copyFallbackText) {
      summary.textContent = "Schránka nie je dostupná. Skús znova cez zabezpečenú stránku.";
      return;
    }
    copyFallbackText.value = output;
    copyFallback.classList.remove("hidden");
    copyFallbackText.removeAttribute("readonly");
    copyFallbackText.focus({ preventScroll: true });
    copyFallbackText.select();
    copyFallbackText.setSelectionRange(0, copyFallbackText.value.length);
    summary.textContent = "Text reportu je označený. Podrž označený text a vyber Kopírovať.";
  };
  copyButton?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const output = JSON.stringify(store.getReport(), null, 2);
    // Start the modern clipboard write directly in the trusted tap handler.
    let clipboardWrite = null;
    try {
      if (navigator.clipboard?.writeText && window.isSecureContext) {
        clipboardWrite = navigator.clipboard.writeText(output);
      }
    } catch (_) {}
    if (clipboardWrite) {
      clipboardWrite.then(() => {
        copyFallback?.classList.add("hidden");
        summary.textContent = "Kompletný JSON report skopírovaný do schránky.";
      }).catch(() => showCopyFallback(output));
      return;
    }
    // Legacy synchronous copy is retained for browsers that expose it.
    const temporary = document.createElement("textarea");
    temporary.value = output;
    temporary.setAttribute("aria-label", "Diagnostický report na skopírovanie");
    temporary.setAttribute("readonly", "");
    temporary.style.cssText = "position:fixed;left:8px;top:8px;width:2px;height:2px;opacity:.01;z-index:2147483647;";
    document.body.appendChild(temporary);
    temporary.focus({ preventScroll: true });
    temporary.select();
    temporary.setSelectionRange(0, temporary.value.length);
    let copied = false;
    try { copied = Boolean(document.execCommand?.("copy")); } catch (_) {}
    temporary.remove();
    if (copied) {
      copyFallback?.classList.add("hidden");
      summary.textContent = "Kompletný JSON report skopírovaný do schránky.";
    } else {
      showCopyFallback(output);
    }
  });
  root.querySelector("#factory-debug-copy-select")?.addEventListener("click", () => {
    if (!copyFallbackText) return;
    copyFallbackText.focus({ preventScroll: true });
    copyFallbackText.select();
    copyFallbackText.setSelectionRange(0, copyFallbackText.value.length);
    summary.textContent = "Celý report je označený. Podrž text a zvoľ Kopírovať.";
  });
  root.querySelector("#factory-debug-copy-close")?.addEventListener("click", () => {
    copyFallback?.classList.add("hidden");
  });

  render();
  return store;
}
