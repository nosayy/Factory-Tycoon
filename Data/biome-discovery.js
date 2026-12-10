// Príbehová kostra objavovania AETHEL-4.
// Tento modul zatiaľ iba definuje obsah a väzby na existujúce systémy;
// nemení odomykanie sektorov ani staršie uložené pozície.

export const BIOME_DISCOVERY_STORIES = {
  rustlands: {
    id: "rustlands",
    title: "Prvý signál",
    zoneId: "start_zone",
    role: "prologue",
    transmission: "…ak niekto prijíma… jadro siete stále vysiela. Neotvárajte severný kanál…",
    premise: "V archíve prvej kolónie sa nachádza záznam, ktorý nemal byť nikdy odoslaný.",
    clues: [
      {
        id: "rust_archive",
        source: "ruin",
        sourceId: "ruin_rust_archive",
        title: "Záznam, ktorý chýba",
        description: "Archív spomína päť nezávislých výskumných staníc, no ich mená sú odstránené."
      },
      {
        id: "rust_signal",
        source: "expedition",
        sourceId: "salvage",
        title: "Záznam zo záchrannej výpravy",
        description: "Záchranný tím prinesie zo skladu poškodený prijímač, ktorý zachytáva odpoveď z miest mimo aktuálnej mapy."
      }
    ],
    reveal: {
      title: "Mapa je neúplná",
      description: "Do mapy pribudli štyri neznáme oblasti. Ich signály sa líšia, ale používajú rovnaký protokol."
    }
  },
  copper_dunes: {
    id: "copper_dunes",
    title: "Medený šepot",
    zoneId: "east_copper_zone",
    role: "biome",
    transmission: "…relé tri až päť odpovedajú. Prenos je uložený v medených vrstvách…",
    premise: "Zvláštne pulzy sa šíria cez medené žily a opustený komunikačný uzol.",
    clues: [
      {
        id: "copper_relay",
        source: "ruin",
        sourceId: "ruin_copper_relay",
        title: "Relé bez napájania",
        description: "Vysielač obsahuje časť súradníc ďalšej výskumnej stanice."
      },
      {
        id: "copper_expedition",
        source: "expedition",
        sourceId: "relay",
        title: "Obnovený prenos",
        description: "Expedičný tím obnoví krátky úsek správy a potvrdí, že signál pokračuje cez južný priesmyk ku kremíkovým výšinám."
      }
    ],
    reveal: {
      title: "Duny odpovedajú",
      description: "Medená pláň sa sprístupní a v hmle sa objavia stopy starého komunikačného koridoru."
    }
  },
  silicon_highlands: {
    id: "silicon_highlands",
    title: "Svetlo v kameni",
    zoneId: "north_silicon_zone",
    role: "biome",
    transmission: "…rezonancia nie je porucha. Kryštály uchovávajú posledný obraz…",
    premise: "Kryštálové útvary opakujú svetelný vzor, ktorý sa objavuje aj v archívnych dátach.",
    clues: [
      {
        id: "silicon_lab",
        source: "ruin",
        sourceId: "ruin_silicon_lab",
        title: "Laboratórium ozvien",
        description: "Výskumné záznamy naznačujú, že kryštály dokážu uchovávať energetické aj obrazové stopy."
      },
      {
        id: "silicon_survey",
        source: "expedition",
        sourceId: "survey",
        title: "Rezonančná mapa",
        description: "Vedecký prieskum zosúladí kryštálový vzor so súradnicami južného koridoru uhoľnej panvy."
      }
    ],
    reveal: {
      title: "Hrebeň sa rozžiari",
      description: "Kremíkové výšiny sa odhalia cez rozsvietenú reťaz kryštálov, ktorá ukazuje cestu ďalej."
    }
  },
  carbon_basin: {
    id: "carbon_basin",
    title: "Pod hladinou ticha",
    zoneId: "west_coal_zone",
    role: "biome",
    transmission: "…čerpadlá bežia naprázdno. Posádka odišla, ale záznamy zostali…",
    premise: "Opustená čerpacia stanica zachytáva signál z hlbokej vrstvy pod panvou.",
    clues: [
      {
        id: "carbon_pump",
        source: "ruin",
        sourceId: "ruin_carbon_pump",
        title: "Posledná zmena",
        description: "Záznam čerpacej stanice opisuje evakuáciu a presun dát do vulkanického trezoru."
      },
      {
        id: "carbon_expedition",
        source: "expedition",
        sourceId: "deepwell",
        title: "Hlbinná odozva",
        description: "Prieskum studne zachytí rovnaký protokol, ktorý sa objavil v prvom archíve."
      }
    ],
    reveal: {
      title: "Panva odkrýva cestu",
      description: "Hmla nad uhoľnou panvou sa rozostúpi a odhalí starú zásobovaciu trasu k vulkanickej rokline."
    }
  },
  volcanic_rift: {
    id: "volcanic_rift",
    title: "Posledný záznam",
    zoneId: "deep_volcano_zone",
    role: "finale",
    transmission: "…AETHEL-4 nebola opustená. Uzol stále čaká na autorizáciu…",
    premise: "Vulkanický dátový trezor je posledným známym miestom, ktoré pozná pôvod signálu.",
    clues: [
      {
        id: "volcanic_vault",
        source: "ruin",
        sourceId: "ruin_volcanic_vault",
        title: "Trezor poslednej posádky",
        description: "Záznamy odhalia, že všetky stanice boli súčasťou jedného planetárneho výskumného uzla."
      },
      {
        id: "volcanic_signal",
        source: "expedition",
        sourceId: "signal",
        title: "Odpoveď z jadra",
        description: "Záverečná expedícia obnoví spojenie s centrálnym uzlom a uzavrie príbehovú stopu AETHEL-4."
      }
    ],
    reveal: {
      title: "AETHEL-4 odpovedá",
      description: "Posledná oblasť sa otvorí spolu s odhalením pôvodu signálu a skutočného účelu výskumných staníc."
    }
  }
};

export const BIOME_DISCOVERY_ORDER = [
  "rustlands",
  "copper_dunes",
  "silicon_highlands",
  "carbon_basin",
  "volcanic_rift"
];

export function getBiomeDiscoveryStory(biomeId) {
  return BIOME_DISCOVERY_STORIES[biomeId] || null;
}

export function getBiomeDiscoveryStoryForZone(zoneId) {
  return Object.values(BIOME_DISCOVERY_STORIES).find((story) => story.zoneId === zoneId) || null;
}

export function getBiomeDiscoveryClue(biomeId, source, sourceId) {
  const story = getBiomeDiscoveryStory(biomeId);
  if (!story || !["ruin", "expedition"].includes(source)) return null;
  return story.clues.find((clue) => clue.source === source && clue.sourceId === sourceId) || null;
}

export function recordBiomeDiscoveryClue(state, biomeId, source, sourceId) {
  const clue = getBiomeDiscoveryClue(biomeId, source, sourceId);
  if (!clue || !state) return null;
  state.research = state.research || {};
  const recorded = Array.isArray(state.research.biomeStoryClues)
    ? state.research.biomeStoryClues
    : (state.research.biomeStoryClues = []);
  if (recorded.includes(clue.id)) return null;
  recorded.push(clue.id);
  return clue;
}

export const BIOME_ZONE_DISCOVERY_REQUIREMENTS = {
  east_copper_zone: {
    title: "Ozvena prvej kolónie",
    biome: "rustlands",
    clueIds: ["rust_archive", "rust_signal"],
    description: "Preskúmaj archív prvej kolónie a dokonči záchrannú expedíciu v Planine železnej hrdze."
  },
  north_silicon_zone: {
    title: "Medený šepot",
    biome: "copper_dunes",
    clueIds: ["copper_relay", "copper_expedition"],
    description: "Preskúmaj medený komunikačný uzol a obnov relé expedíciou."
  },
  west_coal_zone: {
    title: "Svetlo v kameni",
    biome: "silicon_highlands",
    clueIds: ["silicon_lab", "silicon_survey"],
    description: "Preskúmaj kryštálové laboratórium a dokonči vedecký prieskum kryštálov."
  },
  deep_volcano_zone: {
    title: "Pod hladinou ticha",
    biome: "carbon_basin",
    clueIds: ["carbon_pump", "carbon_expedition"],
    description: "Preskúmaj opustenú čerpaciu stanicu a dokonči expedíciu do hlbinnej studne."
  }
};

export function createBiomeDiscoveryReveal(state, zoneId) {
  const story = getBiomeDiscoveryStoryForZone(zoneId);
  if (!state || !story || story.role === "prologue") return null;
  const startedAt = Math.max(0, Number(state.environment?.elapsed) || 0);
  state.biomeDiscoveryReveal = { zoneId, biomeId: story.id, startedAt };
  return story.reveal;
}

export function getBiomeZoneDiscoveryRequirement(zoneId) {
  return BIOME_ZONE_DISCOVERY_REQUIREMENTS[zoneId] || null;
}

export function getBiomeZoneDiscoveryStatus(state, zoneId) {
  const requirement = getBiomeZoneDiscoveryRequirement(zoneId);
  if (!requirement) return { required: false, ready: true, found: [], missing: [] };
  const recorded = new Set(state?.research?.biomeStoryClues || []);
  const found = requirement.clueIds.filter((id) => recorded.has(id));
  const missing = requirement.clueIds.filter((id) => !recorded.has(id));
  return { required: true, ready: missing.length === 0, found, missing, requirement };
}


// Vizuálny stav signálu nad nepreskúmaným sektorom. Neodhaľuje obsah mapy
// a nemení pravidlá odomykania; iba zobrazuje, koľko stôp už hráč našiel.
export function getBiomeZoneSignalProfile(state, zoneId) {
  const requirement = getBiomeZoneDiscoveryRequirement(zoneId);
  if (!requirement) return null;
  const status = getBiomeZoneDiscoveryStatus(state, zoneId);
  const total = requirement.clueIds.length;
  const found = status.found.length;
  return {
    zoneId,
    title: requirement.title,
    found,
    total,
    ready: status.ready,
    strength: total ? found / total : 0,
    label: status.ready ? "SIGNÁL POTVRDENÝ" : found ? "SIGNÁL ČIASTOČNE ZACHYTENÝ" : "SLABÝ VZDIALENÝ SIGNÁL",
    color: status.ready ? "#86efac" : found ? "#67e8f9" : "#facc15",
    missing: [...status.missing]
  };
}
