import { getDaylight } from "../Core/environment.js";
import { getStormLightningProfile } from "./machine-profiles.js";

/** Draws lightweight day/night and weather screen-space effects. */
export function drawWeatherOverlay(ctx, environment, vw, vh) {
// Denný cyklus a počasie sú iba ľahká obrazovková vrstva; nemenia geometriu sveta.
const weatherState = environment || { elapsed: 0, weather: "clear" };
const daylight = getDaylight(weatherState);
const nightAlpha = (1 - daylight) * 0.34;
if (nightAlpha > 0.015) {
  ctx.fillStyle = `rgba(8, 15, 38, ${nightAlpha})`;
  ctx.fillRect(0, 0, vw, vh);
}
if (weatherState.weather === "rain" || weatherState.weather === "storm") {
  const storm = weatherState.weather === "storm";
  ctx.save();
  ctx.strokeStyle = storm ? "rgba(176, 205, 230, 0.34)" : "rgba(190, 220, 245, 0.23)";
  ctx.lineWidth = storm ? 1.6 : 1.1;
  const rainTime = Number(weatherState.elapsed) || 0;
  const drops = Math.min(42, Math.max(16, Math.floor(vw * vh / 26000)));
  for (let i = 0; i < drops; i++) {
    const seed = i * 97.31;
    const x = ((seed * 13 + rainTime * (storm ? 190 : 125)) % (vw + 50)) - 25;
    const y = ((seed * 29 + rainTime * (storm ? 330 : 245)) % (vh + 60)) - 30;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - (storm ? 8 : 4), y + (storm ? 18 : 12));
    ctx.stroke();
  }
  ctx.restore();
  if (storm) {
    const lightning = getStormLightningProfile(rainTime);
    ctx.fillStyle = "rgba(24, 39, 61, 0.09)";
    ctx.fillRect(0, 0, vw, vh);
    if (lightning.flash > 0) {
      ctx.save();
      ctx.globalAlpha = lightning.flash * 0.2;
      ctx.fillStyle = "#d9efff";
      ctx.fillRect(0, 0, vw, vh);
      ctx.globalAlpha = lightning.flash * 0.9;
      ctx.strokeStyle = "#d8f2ff";
      ctx.lineWidth = Math.max(1.5, Math.min(4, vw * 0.003));
      ctx.shadowColor = "#8bdcff";
      ctx.shadowBlur = Math.max(8, vw * 0.035);
      const strikeX = vw * lightning.strikeX;
      const bolt = [
        [0, 0.04], [-0.025, 0.19], [0.018, 0.2], [-0.04, 0.39],
        [0.008, 0.35], [-0.018, 0.58]
      ];
      ctx.beginPath();
      bolt.forEach(([offset, y], index) => {
        const x = strikeX + offset * vw;
        const py = y * vh;
        if (index === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      });
      ctx.stroke();
      ctx.restore();
    }
  }
} else if (weatherState.weather === "wind") {
  ctx.save();
  ctx.strokeStyle = "rgba(238, 199, 143, 0.14)";
  ctx.lineWidth = 1.2;
  const windTime = Number(weatherState.elapsed) || 0;
  for (let i = 0; i < 12; i++) {
    const y = ((i * 83 + windTime * 34) % (vh + 30)) - 15;
    const x = ((i * 149 + windTime * 82) % (vw + 100)) - 50;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 24 + (i % 3) * 10, y - 3);
    ctx.stroke();
  }
  ctx.restore();
}

}
