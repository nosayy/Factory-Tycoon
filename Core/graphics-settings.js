const KEY = "factory-tycoon-graphics-v1";
const DEFAULTS = Object.freeze({ quality: "balanced", atmosphere: true });

export function getGraphicsSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    return {
      quality: ["performance", "balanced", "quality"].includes(saved?.quality) ? saved.quality : DEFAULTS.quality,
      atmosphere: typeof saved?.atmosphere === "boolean" ? saved.atmosphere : DEFAULTS.atmosphere
    };
  } catch (_) {
    return { ...DEFAULTS };
  }
}

export function setGraphicsSettings(patch = {}) {
  const current = getGraphicsSettings();
  const next = {
    quality: ["performance", "balanced", "quality"].includes(patch.quality) ? patch.quality : current.quality,
    atmosphere: typeof patch.atmosphere === "boolean" ? patch.atmosphere : current.atmosphere
  };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (_) {}
  return next;
}

export function getGraphicsDprLimit() {
  const quality = getGraphicsSettings().quality;
  return quality === "performance" ? 1 : quality === "quality" ? 2 : 1.5;
}
