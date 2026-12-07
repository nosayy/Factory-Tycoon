const SAVE_KEY = "factory_tycoon_save_v1";

export function saveGameState(state) {
  try {
    const cleanState = {
      ...state,
      input: undefined
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(cleanState));
    return true;
  } catch (_) {
    return false;
  }
}

export function loadGameState(fallbackFactory) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return fallbackFactory();
    const parsed = JSON.parse(raw);
    const base = fallbackFactory();
    return {
      ...base,
      ...parsed,
      hub: {
        ...base.hub,
        ...(parsed.hub || {}),
        storage: { ...base.hub.storage, ...(parsed.hub?.storage || {}) }
      },
      furnaceSite: { ...base.furnaceSite, ...(parsed.furnaceSite || {}) },
      player: { ...base.player, ...(parsed.player || {}), mineProgress: 0 },
      input: base.input
    };
  } catch (_) {
    return fallbackFactory();
  }
}

export function clearGameState() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (_) {}
}
