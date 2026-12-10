const MAX_ENTRIES = 120;

function formatValue(value) {
  if (value instanceof Error) return value.stack || value.message;
  if (typeof value === "string") return value;
  try { return JSON.stringify(value); } catch (_) { return String(value); }
}

export function createDebugStore(limit = MAX_ENTRIES) {
  const entries = [];
  const listeners = new Set();
  return {
    entries,
    add(level, message, source = "runtime") {
      entries.push({ id: Date.now() + Math.random(), time: new Date().toLocaleTimeString(), level, source, message: String(message) });
      if (entries.length > limit) entries.splice(0, entries.length - limit);
      for (const listener of listeners) listener(entries);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    clear() {
      entries.length = 0;
      for (const listener of listeners) listener(entries);
    }
  };
}

export function installDebugConsole() {
  const store = createDebugStore();
  if (typeof window === "undefined" || typeof document === "undefined") return store;

  const originalError = console.error.bind(console);
  const originalWarn = console.warn.bind(console);
  console.error = (...args) => {
    store.add("error", args.map(formatValue).join(" "), "console");
    originalError(...args);
  };
  console.warn = (...args) => {
    store.add("warning", args.map(formatValue).join(" "), "console");
    originalWarn(...args);
  };

  window.addEventListener("error", (event) => {
    if (event.target && event.target !== window) {
      const target = event.target;
      store.add("error", "Nepodarilo sa načítať zdroj: " + (target.src || target.href || target.tagName || "neznámy zdroj"), "resource");
      return;
    }
    store.add("error", event.message || "Nezachytená chyba JavaScriptu", event.filename ? event.filename.split("/").pop() + ":" + (event.lineno || "?") : "runtime");
  });
  window.addEventListener("unhandledrejection", (event) => {
    store.add("error", formatValue(event.reason || "Neošetrené zamietnutie Promise"), "promise");
  });

  const root = document.createElement("section");
  root.id = "factory-debug";
  root.innerHTML = `
    <button id="factory-debug-toggle" type="button" aria-label="Otvoriť debug konzolu" aria-expanded="false">🐛</button>
    <div id="factory-debug-panel" class="hidden" role="dialog" aria-label="Debug konzola">
      <header><strong>DEBUG / DIAGNOSTIKA</strong><span id="factory-debug-count">0 problémov</span></header>
      <div id="factory-debug-summary">Zatiaľ bez zachytených problémov.</div>
      <ol id="factory-debug-list" aria-live="polite"></ol>
      <footer><button id="factory-debug-copy" type="button">KOPÍROVAŤ</button><button id="factory-debug-clear" type="button">VYMAZAŤ</button><button id="factory-debug-close" type="button">ZAVRIEŤ</button></footer>
    </div>`;
  document.body.appendChild(root);

  const panel = root.querySelector("#factory-debug-panel");
  const toggle = root.querySelector("#factory-debug-toggle");
  const list = root.querySelector("#factory-debug-list");
  const count = root.querySelector("#factory-debug-count");
  const summary = root.querySelector("#factory-debug-summary");
  const render = () => {
    const errors = store.entries.filter((entry) => entry.level === "error").length;
    const warnings = store.entries.filter((entry) => entry.level === "warning").length;
    count.textContent = errors + " chýb · " + warnings + " upozornení";
    summary.textContent = store.entries.length ? "Zachytené udalosti: " + store.entries.length + (store.entries.length === MAX_ENTRIES ? " (zobrazený limit)" : "") : "Zatiaľ bez zachytených problémov.";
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
  toggle.addEventListener("click", () => {
    const opening = panel.classList.contains("hidden");
    panel.classList.toggle("hidden", !opening);
    toggle.setAttribute("aria-expanded", String(opening));
  });
  root.querySelector("#factory-debug-close").addEventListener("click", () => {
    panel.classList.add("hidden");
    toggle.setAttribute("aria-expanded", "false");
  });
  root.querySelector("#factory-debug-clear").addEventListener("click", () => store.clear());
  root.querySelector("#factory-debug-copy").addEventListener("click", async () => {
    const text = store.entries.map((entry) => "[" + entry.time + "] " + entry.level.toUpperCase() + " (" + entry.source + ") " + entry.message).join("\\n") || "Bez zachytených problémov.";
    try {
      await navigator.clipboard.writeText(text);
      summary.textContent = "Diagnostika skopírovaná do schránky.";
    } catch (_) {
      summary.textContent = "Kopírovanie sa nepodarilo. Označ text v konzole ručne.";
    }
  });
  render();
  return store;
}
