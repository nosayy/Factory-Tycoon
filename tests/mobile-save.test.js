import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState, loadGame, clearSave } from "../Core/state.js";
import { setupMobile, handleBack } from "../Ui/mobile.js";

test("mobile pagehide saves the currently active slot instead of overwriting slot one", () => {
  const previousStorage = globalThis.localStorage;
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const values = new Map();
  const windowHandlers = {};
  const documentHandlers = {};

  globalThis.localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  globalThis.window = {
    coopManager: null,
    addEventListener: (name, callback) => { windowHandlers[name] = callback; }
  };
  globalThis.document = {
    visibilityState: "visible",
    addEventListener: (name, callback) => { documentHandlers[name] = callback; }
  };

  try {
    const state = createInitialState();
    state.credits = 777;
    setupMobile(state, () => 3);

    windowHandlers.pagehide();

    assert.equal(loadGame(1), null, "slot one must remain untouched");
    assert.equal(loadGame(3)?.credits, 777, "active slot three must receive the save");
    clearSave(3);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});


test("Android back closes the visible main menu using its real toggle button", () => {
  const previousDocument = globalThis.document;
  let closed = false;
  globalThis.document = {
    getElementById(id) {
      if (id === "main-menu") {
        return { classList: { contains: () => false }, style: { display: "flex" } };
      }
      if (id === "btn-menu-toggle") return { click: () => { closed = true; } };
      return null;
    }
  };

  try {
    handleBack();
    assert.equal(closed, true);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
