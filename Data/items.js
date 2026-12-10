export const ITEMS = {
  iron_ore: {
    id: "iron_ore",
    name: "Železná ruda",
    category: "ore",
    color: "#94a3b8",
    stackSize: 50,
    sellPrice: 13,
    desc: "Surová železná ruda z kôry Aethel-4. Vhodná na tavenie v peci."
  },
  copper_ore: {
    id: "copper_ore",
    name: "Medená ruda",
    category: "ore",
    color: "#f97316",
    stackSize: 50,
    sellPrice: 16,
    desc: "Surová medená ruda. Po roztavení slúži na výrobu drôtov a cievok."
  },
  silicon_ore: {
    id: "silicon_ore",
    name: "Kremíková ruda",
    category: "ore",
    color: "#38bdf8",
    stackSize: 50,
    sellPrice: 21,
    desc: "Kremík pre pokročilé konštrukčné a elektronické zostavy modulu."
  },
  nickel_ore: { id: "nickel_ore", name: "Niklová ruda", category: "ore", color: "#b8a99a", stackSize: 30, sellPrice: 48, desc: "Vzácna zliatinová ruda z hrdzavých vrstiev Rustlands." },
  malachite: { id: "malachite", name: "Malachit", category: "ore", color: "#34d399", stackSize: 30, sellPrice: 52, desc: "Zelený medený minerál z hlbokých vrstiev Copper Dunes." },
  prism_shard: { id: "prism_shard", name: "Prizmatický úlomok", category: "ore", color: "#a5f3fc", stackSize: 30, sellPrice: 68, desc: "Vzácny optický kryštál zo Silicon Highlands." },
  sulfur_crystal: { id: "sulfur_crystal", name: "Sírový kryštál", category: "ore", color: "#fde047", stackSize: 30, sellPrice: 58, desc: "Nestabilný minerál z tlakových výronov Carbon Basin." },
  geothermal_core: { id: "geothermal_core", name: "Geotermálne jadro", category: "ore", color: "#fb7185", stackSize: 20, sellPrice: 95, desc: "Energeticky nabité jadro z vulkanických puklín." },
  nickel_ingot: { id: "nickel_ingot", name: "Niklový ingot", category: "ingot", color: "#d6c6b2", stackSize: 30, sellPrice: 65, desc: "Rafinovaný niklový kov pre špecializované zliatiny." },
  malachite_ingot: { id: "malachite_ingot", name: "Medený malachitový ingot", category: "ingot", color: "#6ee7b7", stackSize: 30, sellPrice: 70, desc: "Čistý medený koncentrát z malachitových žíl." },
  prism_lens: { id: "prism_lens", name: "Prizmatická šošovka", category: "component", color: "#bae6fd", stackSize: 20, sellPrice: 88, desc: "Presne tvarovaný optický prvok z prizmatického úlomku." },
  sulfur_compound: { id: "sulfur_compound", name: "Rafinovaná sírna zlúčenina", category: "component", color: "#fef08a", stackSize: 30, sellPrice: 75, desc: "Stabilizovaná sírna zlúčenina pre chemické výrobné reťazce." },
  geothermal_cell: { id: "geothermal_cell", name: "Geotermálny článok", category: "component", color: "#fda4af", stackSize: 20, sellPrice: 125, desc: "Uzatvorený článok premieňajúci geotermálne jadro na prenosnú energiu." },
  aethel_alloy: { id: "aethel_alloy", name: "Aethelová zliatina", category: "component", color: "#c4b5fd", stackSize: 20, sellPrice: 190, desc: "Vysokopevnostná zliatina spájajúca nikel, malachit a sírne stabilizátory." },
  prism_array: { id: "prism_array", name: "Prizmatické pole", category: "component", color: "#67e8f9", stackSize: 20, sellPrice: 230, desc: "Optická zostava stabilizovaná geotermálnym článkom." },
  thermal_composite: { id: "thermal_composite", name: "Termálny kompozit", category: "component", color: "#fb7185", stackSize: 20, sellPrice: 260, desc: "Odolný panel pre extrémne teploty a hlboké priemyselné prevádzky." },
  iron_ingot: {
    id: "iron_ingot",
    name: "Železný ingot",
    category: "ingot",
    color: "#cbd5e1",
    stackSize: 50,
    sellPrice: 18,
    desc: "Vytavený železný blok. Základ pre konštrukčné pláty a rámy."
  },
  copper_ingot: {
    id: "copper_ingot",
    name: "Medený ingot",
    category: "ingot",
    color: "#fb923c",
    stackSize: 50,
    sellPrice: 22,
    desc: "Vytavený medený blok. Používa sa na ťahanie drôtov a zostavy."
  },
  silicon_wafer: {
    id: "silicon_wafer",
    name: "Kremíkový blok",
    category: "ingot",
    color: "#7dd3fc",
    stackSize: 50,
    sellPrice: 28,
    desc: "Čistý kremíkový blok pre pokročilé fázy Štartovacieho modulu."
  },
  wire_coil: {
    id: "wire_coil",
    name: "Medený drôt",
    category: "component",
    color: "#facc15",
    stackSize: 50,
    sellPrice: 26,
    desc: "Navinutý medený drôt vyrobený v lise z medeného ingotu."
  },
  iron_plate: {
    id: "iron_plate",
    name: "Konštrukčný plát",
    category: "component",
    color: "#e2e8f0",
    stackSize: 50,
    sellPrice: 22,
    desc: "Lisovaný železný plát pre trupy, držiaky a rozvodné konštrukcie."
  },
  power_coil: {
    id: "power_coil",
    name: "Indukčná cievka",
    category: "component",
    color: "#c084fc",
    stackSize: 50,
    sellPrice: 100,
    desc: "Pokročilá cievka kombinujúca medený drôt a kremíkový blok."
  },
  coal: {
    id: "coal",
    name: "Uhlie",
    category: "ore",
    color: "#64748b",
    stackSize: 50,
    sellPrice: 12,
    desc: "Uhlie potrebné na opravu centrálnej pece a výskum základnej automatizácie."
  },
  oil: {
    id: "oil",
    name: "Surová ropa",
    category: "ore",
    color: "#1e293b",
    stackSize: 50,
    sellPrice: 22,
    desc: "Uhlíkatá kvapalina pre rafinérie a pokročilú chémiu."
  },
  titanium: {
    id: "titanium",
    name: "Titánová ruda",
    category: "ore",
    color: "#94a3b8",
    stackSize: 50,
    sellPrice: 32,
    desc: "Pevný kov pre pokročilé konštrukcie a pancierovanie."
  },
  crystal: {
    id: "crystal",
    name: "Energetický kryštál",
    category: "ore",
    color: "#06b6d4",
    stackSize: 50,
    sellPrice: 55,
    desc: "Vzácny kryštál s vysokou vodivosťou a energetickou kapacitou."
  },
  uranium: {
    id: "uranium",
    name: "Uranová ruda",
    category: "ore",
    color: "#22c55e",
    stackSize: 50,
    sellPrice: 65,
    desc: "Rádioaktívna ruda pre vysokoenergetické jadrové reaktory."
  },
  titanium_ingot: {
    id: "titanium_ingot",
    name: "Titánový ingot",
    category: "ingot",
    color: "#cbd5e1",
    stackSize: 50,
    sellPrice: 42,
    desc: "Vytavený titán pre ľahké a odolné priemyselné konštrukcie."
  },
  crystal_core: {
    id: "crystal_core",
    name: "Energetické jadro",
    category: "component",
    color: "#22d3ee",
    stackSize: 50,
    sellPrice: 72,
    desc: "Stabilizované jadro z energetického kryštálu pre pokročilé elektrické zostavy."
  },
  uranium_pellet: {
    id: "uranium_pellet",
    name: "Uránový pellet",
    category: "component",
    color: "#86efac",
    stackSize: 50,
    sellPrice: 85,
    desc: "Spracovaná uránová surovina určená pre uzavreté energetické moduly."
  },
  titanium_frame: {
    id: "titanium_frame",
    name: "Titánový rám",
    category: "component",
    color: "#e2e8f0",
    stackSize: 50,
    sellPrice: 65,
    desc: "Ľahký a pevný rám pre pokročilé stroje a rozšírenia kolónie."
  },
  crystal_capacitor: {
    id: "crystal_capacitor",
    name: "Kryštálový kondenzátor",
    category: "component",
    color: "#67e8f9",
    stackSize: 50,
    sellPrice: 60,
    desc: "Vysokokapacitný prvok pre stabilizáciu energetických systémov."
  },
  ration_pack: {
    id: "ration_pack",
    name: "Dávka potravín",
    category: "colony_supply",
    color: "#86efac",
    stackSize: 50,
    sellPrice: 8,
    desc: "Zabalená potravinová dávka určená na zásobovanie kolónie."
  },
  fuel: {
    id: "fuel",
    name: "Rafinované palivo",
    category: "component",
    color: "#f59e0b",
    stackSize: 50,
    sellPrice: 28,
    desc: "Energeticky husté palivo vyrobené rafináciou surovej ropy."
  },
  polymer: {
    id: "polymer",
    name: "Priemyselný polymér",
    category: "component",
    color: "#fbbf24",
    stackSize: 50,
    sellPrice: 34,
    desc: "Odolná polymérová surovina vyrábaná z rafinovaného paliva a kremíka."
  },
  composite_panel: {
    id: "composite_panel",
    name: "Kompozitný panel",
    category: "component",
    color: "#a5b4fc",
    stackSize: 50,
    sellPrice: 165,
    desc: "Ľahký konštrukčný panel spájajúci polymér a titánový rám."
  },
  aethel_alloy: {
    id: "aethel_alloy",
    name: "Aethelová zliatina (nikel + malachit + síra)",
    inputs: { nickel_ingot: 1, malachite_ingot: 1, sulfur_compound: 1 },
    output: "aethel_alloy", outputQty: 1, time: 6.0
  },
  prism_array: {
    id: "prism_array",
    name: "Prizmatické pole (šošovka + geotermálny článok)",
    inputs: { prism_lens: 1, geothermal_cell: 1, wire_coil: 1 },
    output: "prism_array", outputQty: 1, time: 6.0
  },
  thermal_composite: {
    id: "thermal_composite",
    name: "Termálny kompozit (zliatina + prizmatické pole)",
    inputs: { aethel_alloy: 1, prism_array: 1, titanium_frame: 1 },
    output: "thermal_composite", outputQty: 1, time: 8.0
  },
  uranium_cell: {
    id: "uranium_cell",
    name: "Uzavretý uránový článok",
    category: "component",
    color: "#4ade80",
    stackSize: 50,
    sellPrice: 76,
    desc: "Tienený energetický článok pre budúce pokročilé zdroje energie."
  },
};

export const SMELTER_RECIPES = {
  iron_ore: { input: "iron_ore", output: "iron_ingot", time: 2.0 },
  nickel_ore: { input: "nickel_ore", output: "nickel_ingot", time: 2.0 },
  malachite: { input: "malachite", output: "malachite_ingot", time: 2.0 },
  prism_shard: { input: "prism_shard", output: "prism_lens", time: 2.0 },
  sulfur_crystal: { input: "sulfur_crystal", output: "sulfur_compound", time: 2.0 },
  geothermal_core: { input: "geothermal_core", output: "geothermal_cell", time: 2.0 },
  copper_ore: { input: "copper_ore", output: "copper_ingot", time: 2.0 },
  silicon_ore: { input: "silicon_ore", output: "silicon_wafer", time: 2.0 },
  titanium: { input: "titanium", output: "titanium_ingot", time: 2.0 },
  crystal: { input: "crystal", output: "crystal_core", time: 2.0 },
  uranium: { input: "uranium", output: "uranium_pellet", time: 2.0 }
};

export const REFINERY_RECIPES = {
  oil: { input: "oil", output: "fuel", time: 4.0 }
};

export const ASSEMBLER_RECIPES = {
  wire_coil: {
    id: "wire_coil",
    name: "Drôt (2× Cu ingot)",
    inputs: { copper_ingot: 2 },
    output: "wire_coil",
    outputQty: 2,
    time: 4.0
  },
  iron_plate: {
    id: "iron_plate",
    name: "Plát (2× Fe ingot)",
    inputs: { iron_ingot: 2 },
    output: "iron_plate",
    outputQty: 2,
    time: 4.0
  },
  power_coil: {
    id: "power_coil",
    name: "Cievka (2× Drôt + 1× Si blok)",
    inputs: { wire_coil: 2, silicon_wafer: 1 },
    output: "power_coil",
    outputQty: 1,
    time: 4.0
  },
  titanium_frame: {
    id: "titanium_frame",
    name: "Titánový rám (2× Ti ingot + 1× plát)",
    inputs: { titanium_ingot: 2, iron_plate: 1 },
    output: "titanium_frame",
    outputQty: 2,
    time: 4.0
  },
  crystal_capacitor: {
    id: "crystal_capacitor",
    name: "Kryštálový kondenzátor (jadro + drôt)",
    inputs: { crystal_core: 1, wire_coil: 1 },
    output: "crystal_capacitor",
    outputQty: 2,
    time: 4.0
  },
  polymer: {
    id: "polymer",
    name: "Priemyselný polymér (palivo + kremík)",
    inputs: { fuel: 1, silicon_wafer: 1 },
    output: "polymer",
    outputQty: 2,
    time: 5.0
  },
  composite_panel: {
    id: "composite_panel",
    name: "Kompozitný panel (polymér + titánový rám)",
    inputs: { polymer: 2, titanium_frame: 1 },
    output: "composite_panel",
    outputQty: 1,
    time: 5.0
  },
  aethel_alloy: {
    id: "aethel_alloy",
    name: "Aethelová zliatina (nikel + malachit + síra)",
    inputs: { nickel_ingot: 1, malachite_ingot: 1, sulfur_compound: 1 },
    output: "aethel_alloy", outputQty: 1, time: 6.0
  },
  prism_array: {
    id: "prism_array",
    name: "Prizmatické pole (šošovka + geotermálny článok)",
    inputs: { prism_lens: 1, geothermal_cell: 1, wire_coil: 1 },
    output: "prism_array", outputQty: 1, time: 6.0
  },
  thermal_composite: {
    id: "thermal_composite",
    name: "Termálny kompozit (zliatina + prizmatické pole)",
    inputs: { aethel_alloy: 1, prism_array: 1, titanium_frame: 1 },
    output: "thermal_composite", outputQty: 1, time: 8.0
  },
  uranium_cell: {
    id: "uranium_cell",
    name: "Uránový článok (pellet + titán)",
    inputs: { uranium_pellet: 1, titanium_ingot: 1 },
    output: "uranium_cell",
    outputQty: 2,
    time: 4.0
  }
};

export const STARTER_CONFIG = {
  credits: 150,
  carryMax: 12,
  backpackTierStep: 16,
  manualMiningSec: 4.0,
  furnaceRepair: {
    iron_ore: 4,
    coal: 2
  }
};

export const MANUAL_CRAFT_RECIPES = {
  iron_plate: {
    id: "iron_plate",
    name: "Konštrukčný plát (ručne)",
    inputs: { iron_ingot: 2 },
    output: "iron_plate",
    outputQty: 2
  },
  wire_coil: {
    id: "wire_coil",
    name: "Medený drôt (ručne)",
    inputs: { copper_ingot: 2 },
    output: "wire_coil",
    outputQty: 2
  }
};

export const LAUNCH_PHASES = [
  {
    phase: 1,
    title: "Fáza 1: Základný trup",
    requirements: { iron_ingot: 12, copper_ingot: 8 },
    rewardCredits: 250
  },
  {
    phase: 2,
    title: "Fáza 2: Rozvody a konštrukcia",
    requirements: { iron_plate: 10, wire_coil: 10 },
    rewardCredits: 400
  },
  {
    phase: 3,
    title: "Fáza 3: Energetické jadro",
    requirements: { power_coil: 8, silicon_wafer: 8 },
    rewardCredits: 600
  },
  {
    phase: 4,
    title: "Fáza 4: Príprava štartu",
    requirements: { iron_plate: 16, wire_coil: 14, power_coil: 10 },
    rewardCredits: 1200
  }
];
