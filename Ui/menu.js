import { getSaveSlotInfo } from "../Core/state.js";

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
        return `<article class="save-slot ${info.occupied ? "is-occupied" : "is-empty"}">
          <div class="save-slot__number">0${slot}</div>
          <div class="save-slot__info"><b>ULOŽENÁ POZÍCIA ${slot}</b><strong>${title}</strong><small>${detail}</small></div>
          <button type="button" data-save-slot="${slot}" data-slot-new="${isNew ? "1" : "0}" ${!isNew && !info.occupied ? "disabled" : ""}>${action}<span>›</span></button>
        </article>`;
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

  // Some mobile browsers in embedded/web-app contexts fail to synthesize a
  // click after a touch on an overlay. Convert a clean touch pointer tap into
  // one programmatic click so the existing button handlers remain the single
  // source of menu actions.
  const menuTouchStarts = new Map();
  menuEl?.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch") return;
    const button = event.target?.closest?.("button");
    if (!button || button.disabled) return;
    menuTouchStarts.set(event.pointerId, { button, x: event.clientX, y: event.clientY });
  }, true);
  menuEl?.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "touch") return;
    const start = menuTouchStarts.get(event.pointerId);
    menuTouchStarts.delete(event.pointerId);
    if (!start || start.button.disabled) return;
    const button = event.target?.closest?.("button");
    const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
    if (button !== start.button || moved > 14) return;
    // Cancel the browser's synthetic click and dispatch exactly one click
    // through the existing handlers (including dynamically rendered save slots).
    event.preventDefault();
    start.button.click();
  }, true);
  menuEl?.addEventListener("pointercancel", (event) => {
    menuTouchStarts.delete(event.pointerId);
  }, true);
  menuEl?.addEventListener("click", (event) => { if (event.target === menuEl) closeMenu(); });
  menuEl?.addEventListener("keydown", (event) => { if (event.key === "Escape") closeMenu(); });
  const syncTimer = window.setInterval(() => { if (isMenuOpen()) refreshMenuUi(); }, 500);
  // The main menu is the entry screen on every page load.
  // Keeping it open also pauses the simulation until the player chooses a slot.
  if (menuEl) openMenu();
  return { openMenu, closeMenu, refreshMenuUi, isMenuOpen, destroy: () => window.clearInterval(syncTimer) };
}
