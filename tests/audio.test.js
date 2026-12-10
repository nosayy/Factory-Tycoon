import test from "node:test";
import assert from "node:assert/strict";

class FakeParam {
  value = 0;
  setValueAtTime(value) { this.value = value; }
  setTargetAtTime(value) { this.value = value; }
  linearRampToValueAtTime(value) { this.value = value; }
  exponentialRampToValueAtTime(value) { this.value = value; }
}

class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  Q = new FakeParam();
  type = "sine";
  connect() {}
  start() {}
  stop() {}
}

class FakeAudioContext {
  state = "suspended";
  currentTime = 10;
  sampleRate = 8000;
  destination = new FakeNode();
  resume() { this.state = "running"; return Promise.resolve(); }
  createGain() { return new FakeNode(); }
  createOscillator() { return new FakeNode(); }
  createBiquadFilter() { return new FakeNode(); }
  createBufferSource() { return new FakeNode(); }
  createBuffer(_channels, length) {
    const samples = new Float32Array(length);
    return { getChannelData: () => samples };
  }
}

const stored = new Map();
globalThis.localStorage = {
  getItem: (key) => stored.get(key) ?? null,
  setItem: (key, value) => stored.set(key, String(value))
};
globalThis.window = { AudioContext: FakeAudioContext };
globalThis.document = { addEventListener() {} };

const audio = await import("../Core/audio.js?audio-test");

test("audio unlocks after a user gesture and reports browser support", async () => {
  assert.equal(await audio.unlockAudio(), true);
  const settings = audio.getAudioSettings();
  assert.equal(settings.supported, true);
  assert.equal(settings.unlocked, true);
});

test("master volume and mute settings are clamped and persisted", () => {
  assert.equal(audio.setMasterVolume(1.5), 1);
  assert.equal(audio.setMasterVolume(-0.5), 0);
  assert.equal(audio.setMasterVolume(0.4), 0.4);
  assert.equal(audio.setMuted(true), true);
  assert.equal(audio.getAudioSettings().muted, true);
  assert.equal(audio.setMuted(false), false);
  assert.equal(audio.getAudioSettings().volume, 0.4);
  assert.ok(stored.has("factory_tycoon_audio_v1"));
});

test("ambient soundscape initializes once and can be faded out", () => {
  assert.equal(audio.updateAmbientAudio({ biome: "copper_dunes", weather: "wind", daylight: 0.4 }), true);
  assert.equal(audio.updateAmbientAudio({ biome: "volcanic_rift", weather: "storm", daylight: 0.2 }), true);
  assert.equal(audio.stopAmbientAudio(), true);
});

test("sound cues reject unknown patterns and play supported cues after unlock", () => {
  assert.equal(audio.playGameCue("not-a-cue"), false);
  assert.equal(audio.playGameCue("discovery"), true);
  assert.equal(audio.playMachineCue("processing_machine"), true);
  assert.equal(audio.playEnvironmentCue("storm"), true);
  assert.equal(audio.playUiSound(), true);
});
