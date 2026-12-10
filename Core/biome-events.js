import { getBiomeRegionAt } from "../Data/planets.js";
export const BIOME_FIELD_EVENTS = {
  rustlands: { id: "iron_rain", name: "Železný dážď", resource: "iron_ore", multiplier: 1.35, description: "Magnetické zrážky uvoľňujú železnú rudu." },
  copper_dunes: { id: "charged_sands", name: "Nabitý piesok", resource: "copper_ore", multiplier: 1.35, description: "Elektrostatické víry odhaľujú medené žily." },
  silicon_highlands: { id: "crystal_resonance", name: "Kryštálová rezonancia", resource: "silicon_ore", multiplier: 1.35, description: "Rezonancia kryštálov zvyšuje výťažnosť kremíka." },
  carbon_basin: { id: "peat_bloom", name: "Rašelinový výron", resource: "oil", multiplier: 1.35, description: "Tlakové bubliny odhaľujú nové ropné kapsy." },
  volcanic_rift: { id: "thermal_surge", name: "Termálny výboj", resource: "titanium", multiplier: 1.35, description: "Tepelný výboj sprístupňuje titánové žily." }
};

const BIOME_FIELD_EVENT_VISUALS = Object.freeze({
  rustlands: { color: "#e5a15d", glow: "rgba(220, 145, 78, 0.075)", motion: "falling", density: 10, label: "MAGNETIC IRON RAIN" },
  copper_dunes: { color: "#f6c477", glow: "rgba(245, 180, 95, 0.07)", motion: "sweeping", density: 12, label: "ELECTROSTATIC SANDS" },
  silicon_highlands: { color: "#a5f3fc", glow: "rgba(103, 232, 249, 0.08)", motion: "resonance", density: 9, label: "CRYSTAL RESONANCE" },
  carbon_basin: { color: "#b7d3a2", glow: "rgba(134, 190, 132, 0.07)", motion: "bubbling", density: 8, label: "PEAT BLOOM" },
  volcanic_rift: { color: "#ff956b", glow: "rgba(255, 104, 64, 0.085)", motion: "embers", density: 11, label: "THERMAL SURGE" }
});
export function getBiomeFieldEventVisualProfile(biomeId) {
  const profile = BIOME_FIELD_EVENT_VISUALS[biomeId];
  return profile ? { ...profile } : null;
}

const BIOME_ORDER = ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"];
export function createBiomeEventState() {
  return { cooldown: 90, activeBiome: null, activeRemaining: 0, eventIndex: 0, totalEvents: 0 };
}
export function advanceBiomeEvents(state, dt) {
  if (!state || !Number.isFinite(Number(dt)) || Number(dt) <= 0) return null;
  const events = state.biomeEvents && typeof state.biomeEvents === "object"
    ? state.biomeEvents
    : (state.biomeEvents = createBiomeEventState());
  let remaining = Math.min(5, Number(dt));
  let started = null;
  let transitions = 0;
  while (remaining > 0 && transitions < 3) {
    if (events.activeBiome) {
      const step = Math.min(remaining, Math.max(0, Number(events.activeRemaining) || 0));
      events.activeRemaining -= step;
      remaining -= step;
      if (events.activeRemaining <= 0) {
        events.activeBiome = null;
        events.activeRemaining = 0;
        events.cooldown = 90;
        transitions += 1;
      }
    } else {
      const step = Math.min(remaining, Math.max(0, Number(events.cooldown) || 0));
      events.cooldown -= step;
      remaining -= step;
      if (events.cooldown <= 0) {
        const biome = BIOME_ORDER[(Math.max(0, Number(events.eventIndex) || 0)) % BIOME_ORDER.length];
        events.activeBiome = biome;
        events.activeRemaining = 60;
        events.eventIndex = (events.eventIndex + 1) % BIOME_ORDER.length;
        events.totalEvents = Math.max(0, Number(events.totalEvents) || 0) + 1;
        started = { biome, ...BIOME_FIELD_EVENTS[biome] };
        transitions += 1;
      }
    }
    if (remaining > 0 && transitions >= 3) break;
    if (remaining > 0 && !events.activeBiome && events.cooldown <= 0) continue;
    if (remaining > 0 && events.activeBiome && events.activeRemaining <= 0) continue;
  }
  return started;
}
export function getBiomeEventMiningMultiplier(state, deposit) {
  if (!state || !deposit) return 1;
  const event = BIOME_FIELD_EVENTS[state.biomeEvents?.activeBiome];
  if (!event || deposit.item !== event.resource) return 1;
  const region = getBiomeRegionAt(state.planetId, deposit.x, deposit.y);
  const zone = region && (state.zones || []).find((item) => item.id === region.zoneId && item.unlocked);
  return zone && region.biome === state.biomeEvents.activeBiome ? event.multiplier : 1;
}
