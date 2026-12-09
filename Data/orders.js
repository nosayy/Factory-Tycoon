// Zákazky sa dajú opakovať. Odmena je vyššia ako obyčajný predaj (asi o 20 %).
import { ITEMS } from "./items.js";

const order = (id, name, needs) => ({
  id,
  name,
  needs,
  reward: Math.round(Object.entries(needs).reduce((sum, [k, q]) => sum + ITEMS[k].sellPrice * q, 0) * 1.2)
});

export const ORDERS = [
  order("iron_start", "Stavebný materiál", { iron_ingot: 10 }),
  order("wires", "Elektrické vedenie", { wire_coil: 20 }),
  order("plates", "Konštrukčné pláty", { iron_plate: 20 }),
  order("coils", "Energetické jadro", { power_coil: 8 }),
  order("composites", "Kompozitné panely", { composite_panel: 4 })
];
