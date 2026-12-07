export const PLANETS = {
  "aethel-4": {
    id: "aethel-4",
    name: "AETHEL-4",
    difficulty: 1,
    targetPlayMinutes: 105, // ~1–2 hodiny
    mapSize: 60,
    groundPrimary: "#33251e",
    groundSecondary: "#2d201a",
    lockedGround: "#161b23",
    zones: [
      { id: "start", name: "Pristávacia zóna", x1: 20, y1: 20, x2: 39, y2: 39, cost: 0, unlocked: true, padX: null, padY: null },
      { id: "north-ore", name: "Severné ložisko", x1: 20, y1: 7, x2: 39, y2: 19, cost: 180, unlocked: false, padX: 30, padY: 19 },
      { id: "east-field", name: "Východná pláň", x1: 40, y1: 20, x2: 52, y2: 39, cost: 300, unlocked: false, padX: 40, padY: 30 }
    ],
    deposits: [
      { x: 24, y: 27, item: "iron_ore", remaining: 9999 },
      { x: 25, y: 27, item: "iron_ore", remaining: 9999 },
      { x: 24, y: 28, item: "iron_ore", remaining: 9999 },
      { x: 28, y: 13, item: "iron_ore", remaining: 9999 },
      { x: 29, y: 13, item: "iron_ore", remaining: 9999 }
    ]
  },
  "kalt-7": {
    id: "kalt-7",
    name: "KALT-7",
    difficulty: 2,
    targetPlayMinutes: 60, // pritvrdená ďalšia planéta (~60 min)
    mapSize: 72,
    groundPrimary: "#23303d",
    groundSecondary: "#1d2833",
    lockedGround: "#10161d",
    zones: [
      { id: "kalt-start", name: "Kryo-základňa", x1: 24, y1: 24, x2: 47, y2: 47, cost: 0, unlocked: true, padX: null, padY: null }
    ],
    deposits: [
      { x: 28, y: 30, item: "iron_ore", remaining: 9999 }
    ]
  }
};
