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
  document.addEventListener("pointerdown", () => { void unlockAudio(); }, { once: true, passive: true });
  document.addEventListener("keydown", () => { void unlockAudio(); }, { once: true });
  document.addEventListener("click", (event) => {
    if (event.target?.closest?.("button")) playUiSound();
  }, true);
}
