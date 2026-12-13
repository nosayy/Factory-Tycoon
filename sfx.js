// Lightweight game-facing sound API. All tones are synthesized by Core/audio.js;
// no external audio assets are downloaded or bundled.
import { playUiSound, playGameCue } from "./Core/audio.js";

export function playClick() { return playUiSound(); }
export function playBuild() { return playGameCue("construction"); }
export function playCoin() { return playGameCue("coin"); }
export function playUpgrade() { return playGameCue("upgrade"); }
export function playError() { return playGameCue("error"); }
