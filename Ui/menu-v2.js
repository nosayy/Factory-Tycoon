import { getSaveSlotInfo } from "../Core/state.js";
import { getAudioSettings, setMasterVolume, setMuted } from "../Core/audio.js";
import { getGraphicsSettings, setGraphicsSettings } from "../Core/graphics-settings.js";

export function setupMainMenu(state, onReset, onLoadSlot) {
  const menuEl = document.getElementById("main-menu");
  const menuCardEl = document.getElementById("menu-card");
  const btnOpen = document.getElementById("btn-menu-toggle");
  const statusLine = document.getElementById("coop-status-line");
  const codeEl = document.getElementById("coop-my-id");
  const confirmEl = document.getElementById("menu-reset-confirm");
  const confirmYes = document.getElementById("btn-menu-reset-confirm");
  const confirmNo = document.getElementById("btn-menu-reset-cancel");
  let pendingSlot = null;

  const pages = [...(menuEl?.querySelectorAll("[data-menu-page]") || [])];
  function showPage(page) {
    pages.forEach((el) => el.classList.toggle("hidden", el.dataset.menuPage !== page));
    confirmEl?.classList.add("hidden");
    renderSlots();
    refreshMenuUi();
    if (menuCardEl) menuCardEl.scrollTop = 0;
  }
  function isMenuOpen() { return Boolean(menuEl && !menuEl.classList.contains("hidden")); }
  function openMenu() {
    if (!menuEl) return;
    menuEl.classList.remove("hidden");
    menuEl.style.display = "flex";
    showPage("home");
  }
  function closeMenu() {
    if (!menuEl) return;
    confirmEl?.classList.add("hidden");
    menuEl.classList.add("hidden");
    menuEl.style.display = "none";
  }

  function renderSlots() {
    const renderInto = (id, isNew) => {
      const host = document.getElementById(id);
      if (!host) return;
      host.innerHTML = Array.from({ length: 5 }, (_, i) => {
        const slot = i + 1;
        const info = getSaveSlotInfo(slot);
        const title = info.occupied ? "ULOŽENÁ KOLÓNIA" : "PRÁZDNY SLOT";
        const detail = info.occupied
          ? `${info.planetName} · ${info.credits.toLocaleString("sk-SK")} CR · ${info.buildings} STROJOV`
          : "Zatiaľ bez uloženého postupu";
        const action = isNew ? (info.occupied ? "PREPÍSAŤ SLOT" : "VYTVORIŤ HRU") : "POKRAČOVAŤ";
        const slotClass = info.occupied ? "is-occupied" : "is-empty";
        const slotNewValue = isNew ? "1" : "0";
        const disabledAttr = !isNew && !info.occupied ? "disabled" : "";
        return '<article class="save-slot ' + slotClass + '">' +
          '<div class="save-slot__number">0' + slot + '</div>' +
          '<div class="save-slot__info"><b>ULOŽENÁ POZÍCIA ' + slot + '</b><strong>' + title + '</strong><small>' + detail + '</small></div>' +
          '<button type="button" data-save-slot="' + slot + '" data-slot-new="' + slotNewValue + '" ' + disabledAttr + '>' + action + '<span>›</span></button>' +
          '</article>';
      }).join("");
      host.querySelectorAll("[data-save-slot]").forEach((button) => {
        button.addEventListener("click", () => {
          const slot = Number(button.dataset.saveSlot);
          const isNewSlot = button.dataset.slotNew === "1";
          const info = getSaveSlotInfo(slot);
          if (isNewSlot) {
            pendingSlot = slot;
            if (info.occupied) confirmEl?.classList.remove("hidden");
            else startNewGame(slot);
          } else if (info.occupied && typeof onLoadSlot === "function") {
            if (onLoadSlot(slot)) closeMenu();
            else state.statusMessage = "Uloženú pozíciu sa nepodarilo načítať.";
          }
        });
      });
    };
    renderInto("new-save-slots", true);
    renderInto("continue-save-slots", false);
  }

  function startNewGame(slot) {
    if (typeof onReset === "function") onReset(slot);
    pendingSlot = null;
    closeMenu();
  }

  function refreshMenuUi() {
    const mgr = window.coopManager;
    if (statusLine) statusLine.textContent = `Stav: ${state.coopStatus || "Singleplayer"}`;
    if (codeEl) codeEl.textContent = mgr?.myId || mgr?.peerId || mgr?.id || "ČAKÁ NA MIESTNOSŤ";
    document.getElementById("btn-coop-disconnect")?.classList.toggle("hidden", !mgr || mgr.role === "none");
  }

  document.querySelectorAll("[data-menu-go]").forEach((button) => button.addEventListener("click", () => showPage(button.dataset.menuGo)));
  document.querySelectorAll("[data-menu-back]").forEach((button) => button.addEventListener("click", () => showPage("home")));
  btnOpen?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (isMenuOpen()) closeMenu(); else openMenu();
  });

  confirmNo?.addEventListener("click", () => { pendingSlot = null; confirmEl?.classList.add("hidden"); });
  confirmYes?.addEventListener("click", () => { if (pendingSlot != null) startNewGame(pendingSlot); });

  document.getElementById("btn-coop-host")?.addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const mgr = window.coopManager;
    if (!mgr || mgr._busy) return;
    button.disabled = true;
    state.coopStatus = "Vytváram miestnosť...";
    refreshMenuUi();
    try { await mgr.hostRoom(); }
    finally { button.disabled = false; refreshMenuUi(); }
  });

  document.getElementById("btn-coop-copy")?.addEventListener("click", async () => {
    const code = window.coopManager?.myId || "";
    if (!code) { state.statusMessage = "Najprv vytvor miestnosť."; return; }
    try { await navigator.clipboard.writeText(code); state.statusMessage = "Kód miestnosti skopírovaný."; }
    catch (_) { state.statusMessage = `Kód miestnosti: ${code}`; }
  });

  document.getElementById("btn-coop-join")?.addEventListener("click", async (event) => {
    const input = document.getElementById("coop-join-input");
    const code = (input?.value || "").trim().toUpperCase();
    const mgr = window.coopManager;
    const button = event.currentTarget;
    if (!code || !mgr || mgr._busy) {
      state.statusMessage = code ? "Multiplayer nie je dostupný." : "Zadaj kód miestnosti.";
      return;
    }
    button.disabled = true;
    state.coopStatus = "Pripájam sa...";
    refreshMenuUi();
    try { await mgr.joinRoom(code); }
    finally { button.disabled = false; refreshMenuUi(); }
  });

  document.getElementById("btn-coop-disconnect")?.addEventListener("click", () => {
    window.coopManager?.disconnect?.();
    refreshMenuUi();
  });

  const graphicsQuality = document.getElementById("graphics-quality");
  const graphicsAtmosphere = document.getElementById("graphics-atmosphere");
  const initialGraphics = getGraphicsSettings();
  if (graphicsQuality) graphicsQuality.value = initialGraphics.quality;
  if (graphicsAtmosphere) graphicsAtmosphere.checked = initialGraphics.atmosphere;
  graphicsQuality?.addEventListener("change", () => {
    setGraphicsSettings({ quality: graphicsQuality.value });
    window.dispatchEvent(new Event("factory-graphics-settings-changed"));
  });
  graphicsAtmosphere?.addEventListener("change", () => {
    setGraphicsSettings({ atmosphere: graphicsAtmosphere.checked });
  });

  const audioVolume = document.getElementById("audio-volume");
  const audioVolumeValue = document.getElementById("audio-volume-value");
  const audioMuted = document.getElementById("audio-muted");
  const initialAudio = getAudioSettings();
  if (audioVolume) audioVolume.value = String(Math.round(initialAudio.volume * 100));
  if (audioVolumeValue) audioVolumeValue.textContent = Math.round(initialAudio.volume * 100) + " %";
  if (audioMuted) audioMuted.checked = initialAudio.muted;
  audioVolume?.addEventListener("input", () => {
    const volume = setMasterVolume(Number(audioVolume.value) / 100);
    if (audioVolumeValue) audioVolumeValue.textContent = Math.round(volume * 100) + " %";
  });
  audioMuted?.addEventListener("change", () => setMuted(audioMuted.checked));

  document.getElementById("btn-menu-fullscreen")?.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (_) { state.statusMessage = "Celá obrazovka nie je v tomto prostredí dostupná."; }
  });

  document.getElementById("btn-menu-exit")?.addEventListener("click", () => {
    window.close();
    state.statusMessage = "Prehliadač nedovolil automatické zatvorenie karty. Hru môžeš zavrieť ručne.";
  });

  // Touch fallback for browsers/webviews that do not generate a reliable
  // click event for buttons inside a fixed, scrollable overlay.
  // Use the physical touch coordinates rather than event.target because some
  // embedded browsers retarget touchend to the scrolling container.
  // Legacy touch fallback: only synthesize activation when the browser did not
  // provide Pointer Events. Modern browsers use their native click activation.
  if (!("PointerEvent" in window)) {
    menuEl?.addEventListener("touchend", (event) => {
      const touch = event.changedTouches?.[0];
      if (!touch) return;
      const hit = document.elementFromPoint(touch.clientX, touch.clientY);
      const button = hit?.closest?.("#main-menu button");
      if (!button || button.disabled) return;
      event.preventDefault();
      button.click();
    }, { capture: true, passive: false });
  }
  menuEl?.addEventListener("click", (event) => { if (event.target === menuEl) closeMenu(); });
  menuEl?.addEventListener("keydown", (event) => { if (event.key === "Escape") closeMenu(); });
  const syncTimer = window.setInterval(() => { if (isMenuOpen()) refreshMenuUi(); }, 500);
  // The main menu is the entry screen on every page load.
  // Keeping it open also pauses the simulation until the player chooses a slot.
  if (menuEl) openMenu();
  return { openMenu, closeMenu, refreshMenuUi, isMenuOpen, destroy: () => window.clearInterval(syncTimer) };
}
