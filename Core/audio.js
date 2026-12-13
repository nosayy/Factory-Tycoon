const STORAGE_KEY = "factory_tycoon_audio_v1";

let context = null;
let masterGain = null;
let masterVolume = 0.65;
let muted = false;
let unlocked = false;

function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") {
      masterVolume = Math.max(0, Math.min(1, Number(saved.volume ?? 0.65)));
      muted = Boolean(saved.muted);
    }
  } catch (_) { /* Private browsing or malformed settings: use defaults. */ }
}

function saveSettings() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ volume: masterVolume, muted })); }
  catch (_) { /* Audio remains usable for this session without storage. */ }
}

function ensureContext() {
  if (context) return context;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  try {
    context = new AudioContextClass();
    masterGain = context.createGain();
    masterGain.gain.value = muted ? 0 : masterVolume;
    masterGain.connect(context.destination);
  } catch (_) { context = null; masterGain = null; }
  return context;
}

export async function unlockAudio() {
  const audio = ensureContext();
  if (!audio) return false;
  try {
    if (audio.state === "suspended") await audio.resume();
    unlocked = audio.state === "running";
    return unlocked;
  } catch (_) { return false; }
}

export function setMasterVolume(value) {
  masterVolume = Math.max(0, Math.min(1, Number(value) || 0));
  if (masterGain && !muted) masterGain.gain.setTargetAtTime(masterVolume, context.currentTime, 0.03);
  saveSettings();
  return masterVolume;
}

export function setMuted(value) {
  muted = Boolean(value);
  if (masterGain) masterGain.gain.setTargetAtTime(muted ? 0 : masterVolume, context.currentTime, 0.03);
  saveSettings();
  return muted;
}

export function getAudioSettings() {
  return { volume: masterVolume, muted, supported: Boolean(window.AudioContext || window.webkitAudioContext), unlocked };
}

export function playUiSound() {
  const audio = ensureContext();
  if (!audio || !unlocked || muted || masterVolume <= 0) return false;
  try {
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    const now = audio.currentTime;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(660, now);
    oscillator.frequency.exponentialRampToValueAtTime(880, now + 0.045);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.linearRampToValueAtTime(0.12, now + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    oscillator.connect(envelope);
    envelope.connect(masterGain);
    oscillator.start(now);
    oscillator.stop(now + 0.1);
    return true;
  } catch (_) { return false; }
}

readSettings();
if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", () => { void unlockAudio(); }, { passive: true });
  document.addEventListener("keydown", () => { void unlockAudio(); });
  document.addEventListener("click", (event) => {
    if (event.target?.closest?.("button")) playUiSound();
  }, true);
}

export function playGameCue(kind) {
  const audio = ensureContext();
  if (!audio || !unlocked || muted || masterVolume <= 0) return false;
  const patterns = {
    mining: [520, 390],
    discovery: [520, 700, 940],
    construction: [440, 620],
    research: [660, 880, 1100],
    campaign_complete: [523, 659, 784, 1047, 1318],
    coin: [880, 1175, 1568],
    upgrade: [440, 554, 659, 880],
    error: [260, 190]
  };
  const notes = patterns[kind];
  if (!notes) return false;
  try {
    const now = audio.currentTime;
    notes.forEach((frequency, index) => {
      const start = now + index * 0.075;
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      oscillator.type = kind === "mining" ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.linearRampToValueAtTime(0.075, start + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
      oscillator.connect(envelope);
      envelope.connect(masterGain);
      oscillator.start(start);
      oscillator.stop(start + 0.13);
    });
    return true;
  } catch (_) { return false; }
}


let lastMachineCueAt = -Infinity;
export function playMachineCue(kind) {
  const audio = ensureContext();
  if (!audio || !unlocked || muted || masterVolume <= 0) return false;
  const patterns = {
    mining_machine: [150, 225, 175],
    processing_machine: [260, 330, 245],
    conveyor: [125, 165]
  };
  const notes = patterns[kind];
  if (!notes || audio.currentTime - lastMachineCueAt < 0.28) return false;
  try {
    const now = audio.currentTime;
    notes.forEach((frequency, index) => {
      const start = now + index * 0.055;
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      oscillator.type = kind === "mining_machine" ? "triangle" : kind === "conveyor" ? "sine" : "sawtooth";
      oscillator.frequency.setValueAtTime(frequency, start);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.linearRampToValueAtTime(kind === "conveyor" ? 0.018 : 0.035, start + 0.018);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.105);
      oscillator.connect(envelope);
      envelope.connect(masterGain);
      oscillator.start(start);
      oscillator.stop(start + 0.115);
    });
    lastMachineCueAt = now;
    return true;
  } catch (_) { return false; }
}


let lastEnvironmentCueAt = -Infinity;
export function playEnvironmentCue(kind) {
  const audio = ensureContext();
  if (!audio || !unlocked || muted || masterVolume <= 0) return false;
  const patterns = {
    wind: [190, 145],
    rain: [310, 245, 285],
    storm: [95, 125, 82]
  };
  const notes = patterns[kind];
  if (!notes || audio.currentTime - lastEnvironmentCueAt < 2.5) return false;
  try {
    const now = audio.currentTime;
    notes.forEach((frequency, index) => {
      const start = now + index * 0.09;
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      oscillator.type = kind === "storm" ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.linearRampToValueAtTime(0.012, start + 0.025);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
      oscillator.connect(envelope);
      envelope.connect(masterGain);
      oscillator.start(start);
      oscillator.stop(start + 0.23);
    });
    lastEnvironmentCueAt = now;
    return true;
  } catch (_) { return false; }
}


let ambientNodes = null;
let ambientTarget = { biome: "rustlands", weather: "clear", daylight: 1, active: false };

function createAmbientNodes(audio) {
  const master = audio.createGain();
  master.gain.value = 0;
  master.connect(masterGain);

  const noiseBuffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const channel = noiseBuffer.getChannelData(0);
  // Mäkký šum bez externých audio súborov; jediný buffer sa recykluje počas celej hry.
  let previous = 0;
  for (let i = 0; i < channel.length; i += 1) {
    const white = Math.random() * 2 - 1;
    previous = previous * 0.94 + white * 0.06;
    channel[i] = previous * 0.55;
  }
  const noise = audio.createBufferSource();
  noise.buffer = noiseBuffer;
  noise.loop = true;
  const filter = audio.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 520;
  filter.Q.value = 0.45;
  const noiseGain = audio.createGain();
  noiseGain.gain.value = 0.12;
  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(master);
  noise.start();

  const pad = audio.createGain();
  pad.gain.value = 0.055;
  pad.connect(master);
  const oscillators = [0, 1, 2].map((index) => {
    const oscillator = audio.createOscillator();
    const voice = audio.createGain();
    oscillator.type = index === 1 ? "triangle" : "sine";
    voice.gain.value = index === 0 ? 0.42 : 0.2;
    oscillator.connect(voice);
    voice.connect(pad);
    oscillator.start();
    return oscillator;
  });
  return { master, filter, noiseGain, oscillators, pad };
}

/**
 * Jemná procedurálna ambientná vrstva reagujúca na bióm, počasie a denný cyklus.
 * Volá sa z hernej slučky; všetky uzly sa vytvoria iba raz po odomknutí audia.
 */
export function updateAmbientAudio({ biome = "rustlands", weather = "clear", daylight = 1, active = true } = {}) {
  const audio = ensureContext();
  if (!audio || !unlocked || muted || masterVolume <= 0) return false;
  try {
    if (!ambientNodes) ambientNodes = createAmbientNodes(audio);
    ambientTarget = { biome, weather, daylight: Math.max(0.12, Math.min(1, Number(daylight) || 0.12)), active: Boolean(active) };
    const now = audio.currentTime;
    const target = ambientTarget;
    const biomes = {
      rustlands: { tone: 110, filter: 520, level: 0.72 },
      copper_dunes: { tone: 98, filter: 760, level: 0.78 },
      silicon_highlands: { tone: 164.81, filter: 1250, level: 0.62 },
      carbon_basin: { tone: 130.81, filter: 390, level: 0.82 },
      volcanic_rift: { tone: 82.41, filter: 880, level: 0.76 }
    };
    const profile = biomes[target.biome] || biomes.rustlands;
    const weatherLevel = target.weather === "storm" ? 1.35 : target.weather === "rain" ? 1.12 : target.weather === "wind" ? 1.05 : 0.72;
    const activeLevel = target.active ? 1 : 0;
    const masterLevel = 0.16 * profile.level * weatherLevel * (0.72 + target.daylight * 0.28) * activeLevel;
    ambientNodes.master.gain.setTargetAtTime(masterLevel, now, 0.8);
    ambientNodes.filter.frequency.setTargetAtTime(profile.filter * (target.weather === "storm" ? 0.72 : target.weather === "wind" ? 1.35 : 1), now, 1.2);
    ambientNodes.noiseGain.gain.setTargetAtTime(target.weather === "clear" ? 0.055 : target.weather === "storm" ? 0.22 : 0.14, now, 0.9);
    const base = profile.tone * (target.daylight < 0.3 ? 0.75 : 1);
    const chord = [1, 1.25, 1.5];
    ambientNodes.oscillators.forEach((oscillator, index) => {
      oscillator.frequency.setTargetAtTime(base * chord[index], now, 1.8 + index * 0.35);
    });
    ambientNodes.pad.gain.setTargetAtTime(target.weather === "storm" ? 0.035 : 0.055, now, 1.4);
    return true;
  } catch (_) {
    return false;
  }
}

export function stopAmbientAudio() {
  if (!ambientNodes || !context) return false;
  ambientNodes.master.gain.setTargetAtTime(0, context.currentTime, 0.35);
  return true;
}
