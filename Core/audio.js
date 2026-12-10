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
    campaign_complete: [523, 659, 784, 1047, 1318]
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
