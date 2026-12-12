import test from "node:test";
import assert from "node:assert/strict";
import { drawDroneAvatarSprite, getDroneTaskAnimationProfile } from "../Render/drone-renderer.js";

function createCanvasSpy() {
  const calls = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key === "measureText") return () => ({ width: 18 });
      if (key in target) return target[key];
      return (...args) => calls.push(String(key));
    },
    set(target, key, value) { target[key] = value; return true; }
  });
  return { ctx, calls };
}

test("drone sprite renders rotors, shell and readable status labels", () => {
  const { ctx, calls } = createCanvasSpy();
  assert.doesNotThrow(() => drawDroneAvatarSprite(ctx, 2, 3, 16, 2.5, "Cargo-01", "delivery", 0.4, "PREVÁŽA", {
    loaded: true, color: "#fbbf24", itemId: "iron_ore"
  }, { bobScale: 1, rotorSpeed: 20, shadowOpacity: 0.3, shadowScale: 1, altitude: 0, phase: 0.4 }));
  assert.ok(calls.includes("roundRect"));
  assert.ok(calls.includes("stroke"));
  assert.ok(calls.includes("fillText"));
});

test("repair, supply and logistics drones have distinct shell markings", () => {
  const render = (mode, cargo) => {
    const { ctx, calls } = createCanvasSpy();
    drawDroneAvatarSprite(ctx, 2, 3, 32, 1.8, "UNIT-01", mode, 0.2, "V PREVÁDZKE", cargo, {
      bobScale: 1, rotorSpeed: 20, shadowOpacity: 0.3, shadowScale: 1, altitude: 0, phase: 0.2
    });
    return calls;
  };
  const repair = render("repair", { loaded: false, color: "#67e8f9", itemId: null });
  const supply = render("supply", { loaded: true, color: "#86efac", itemId: "ration" });
  const logistics = render("logistics", { loaded: true, color: "#fbbf24", itemId: "iron_ore" });
  assert.ok(supply.filter(call => call === "fillRect").length > logistics.filter(call => call === "fillRect").length);
  assert.ok(logistics.filter(call => call === "strokeRect").length > repair.filter(call => call === "strokeRect").length);
  assert.ok(repair.includes("arc"));
});

test("each drone profession has its own deterministic moving tool or signal", () => {
  const repair = getDroneTaskAnimationProfile("repair", 2, 0.4);
  const supply = getDroneTaskAnimationProfile("supply", 2, 0.4);
  const logistics = getDroneTaskAnimationProfile("logistics", 2, 0.4);
  assert.equal(repair.task, "repair");
  assert.equal(supply.task, "supply");
  assert.equal(logistics.task, "logistics");
  assert.notEqual(repair.toolAngle, supply.cargoSwing);
  assert.notEqual(supply.cargoSwing, logistics.cargoSwing);
  assert.equal(getDroneTaskAnimationProfile("repair", 2, 0.4).toolReach, repair.toolReach);
});
