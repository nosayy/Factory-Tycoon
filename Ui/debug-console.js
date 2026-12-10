import { analyzeProductionLines } from "../Core/production-planner.js";

const MAX_ENTRIES = 120;

function formatValue(value) {
  if (value instanceof Error) return value.stack || value.message;
  if (typeof value === "string") return value;
  try { return JSON.stringify(value); } catch (_) { return String(value); }
}

export function createDebugStore(limit = MAX_ENTRIES) {
  const entries = [];
  const listeners = new Set();
  const keys = new Set();
  return {
    entries,
    add(level, message, source = "runtime", key = null) {
      if (key && keys.has(key)) return false;
      if (key) keys.add(key);
      entries.push({ id: Date.now() + Math.random(), time: new Date().toLocaleTimeString(), level, source, message: String(message), key });
      if (entries.length > limit) {
        const removed = entries.splice(0, entries.length - limit);
        for (const entry of removed) if (entry.key) keys.delete(entry.key);
      }
      for (const listener of listeners) listener(entries);
      return true;
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    clear() {
      entries.length = 0;
      keys.clear();
      for (const listener of listeners) listener(entries);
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
  }
  const production = analyzeProductionLines(state);
  for (const machine of production.bottlenecks) {
    if (machine.status === "disabled" || machine.status === "input") continue;
    const level = machine.status === "broken" ? "error" : "warning";
    add(level, "production", machine.name + ": " + machine.label + ". " + machine.action, "production:" + machine.id + ":" + machine.status);
  }
  return findings;
}

export function installDebugConsole() {
  const store = createDebugStore();
  if (typeof window === "undefined" || typeof document === "undefined") return store;
  const originalError = console.error.bind(console);
  const originalWarn = console.warn.bind(console);
  console.error = (...args) => { store.add("error", args.map(formatValue).join(" "), "console"); originalError(...args); };
  console.warn = (...args) => { store.add("warning", args.map(formatValue).join(" "), "console"); originalWarn(...args); };
  window.addEventListener("error", (event) => {
    if (event.target && event.target !== window) {
      store.add("error", "Nepodarilo sa načítať zdroj: " + (event.target.src || event.target.href || event.target.tagName || "neznámy zdroj"), "resource");
      return;
    }
    store.add("error", event.message || "Nezachytená chyba JavaScriptu", event.filename ? event.filename.split("/").pop() + ":" + (event.lineno || "?") + ":" + (event.colno || "?") : "runtime");
  });
  window.addEventListener("unhandledrejection", (event) => store.add("error", formatValue(event.reason || "Neošetrené zamietnutie Promise"), "promise"));

  if (typeof PerformanceObserver !== "undefined") {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.duration >= 250) store.add("warning", "Dlhá úloha blokovala hlavné vlákno " + Math.round(entry.duration) + " ms.", "performance", "longtask:" + Math.floor(entry.startTime / 10000));
        }
      });
      observer.observe({ type: "longtask", buffered: true });
    } catch (_) {}
  }

  const root = document.getElementById("factory-debug");
  if (!root) return store;
  const panel = root.querySelector("#factory-debug-panel");
  const toggle = root.querySelector("#factory-debug-toggle");
  const list = root.querySelector("#factory-debug-list");
  const count = root.querySelector("#factory-debug-count");
  const summary = root.querySelector("#factory-debug-summary");
  for (const item of [...list.children].reverse()) {
    const level = item.classList.contains("debug-error") ? "error" : "warning";
    const meta = item.querySelector("small")?.textContent || "early-runtime";
    const message = item.querySelector("pre")?.textContent || item.textContent;
    store.add(level, message, meta.split(" · ")[1] || "early-runtime");
  }
  const render = () => {
    const errors = store.entries.filter((entry) => entry.level === "error").length;
    const warnings = store.entries.filter((entry) => entry.level === "warning").length;
    count.textContent = errors + " chýb · " + warnings + " upozornení";
    summary.textContent = store.entries.length ? "Zachytené udalosti: " + store.entries.length + (store.entries.length === MAX_ENTRIES ? " (limit histórie)" : "") : "Zatiaľ bez zachytených problémov.";
    list.replaceChildren();
    for (const entry of [...store.entries].reverse()) {
      const item = document.createElement("li");
      item.className = "debug-" + entry.level;
      const meta = document.createElement("small");
      meta.textContent = entry.time + " · " + entry.source + " · " + entry.level.toUpperCase();
      const message = document.createElement("pre");
      message.textContent = entry.message;
      item.append(meta, message);
      list.appendChild(item);
    }
    toggle.classList.toggle("has-errors", errors > 0);
    toggle.classList.toggle("has-warnings", errors === 0 && warnings > 0);
  };
  store.subscribe(render);
  document.addEventListener("click", (event) => {
    if (event.target.closest("#factory-debug-clear")) store.clear();
  });
  root.querySelector("#factory-debug-copy").addEventListener("click", async () => {
    const output = store.entries.map((entry) => "[" + entry.time + "] " + entry.level.toUpperCase() + " (" + entry.source + ") " + entry.message).join("\\n") || "Bez zachytených problémov.";
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(output);
        summary.textContent = "Diagnostika skopírovaná do schránky.";
        return;
      }
    } catch (_) {}
    // Clipboard API býva na mobile nedostupné mimo bezpečného kontextu.
    const fallback = document.createElement("textarea");
    fallback.value = output;
    fallback.setAttribute("readonly", "");
    fallback.setAttribute("aria-label", "Text diagnostiky na ručné skopírovanie");
    fallback.style.cssText = "position:fixed;left:8px;right:8px;top:8px;width:calc(100% - 16px);height:42vh;z-index:2147483647;background:#fff;color:#111;padding:8px;font:12px monospace;user-select:text;-webkit-user-select:text;";
    document.body.appendChild(fallback);
    fallback.focus();
    fallback.select();
    fallback.setSelectionRange(0, fallback.value.length);
    let copied = false;
    try { copied = Boolean(document.execCommand && document.execCommand("copy")); } catch (_) {}
    if (copied) {
      fallback.remove();
      summary.textContent = "Diagnostika skopírovaná do schránky.";
    } else {
      summary.textContent = "Text je označený. Podrž ho a zvoľ Kopírovať.";
      root.querySelector("#factory-debug-copy").textContent = "SKOPÍROVAŤ ZNOVA";
    }
  });
  render();
  return store;
}
