export function setupMainMenu(state, onReset) {
  const menuEl = document.getElementById("main-menu");
  const btnOpen = document.getElementById("btn-menu-toggle");
  const btnClose = document.getElementById("btn-menu-close");
  const btnReset = document.getElementById("btn-menu-reset");

  const btnCoopHost = document.getElementById("btn-coop-host");
  const btnCoopCopy = document.getElementById("btn-coop-copy");
  const btnCoopJoin = document.getElementById("btn-coop-join");
  const coopJoinInput = document.getElementById("coop-join-input");
  const coopMyIdEl = document.getElementById("coop-my-id");
  const coopStatusLine = document.getElementById("coop-status-line");

  function isMenuOpen() {
    if (!menuEl) return false;
    return !menuEl.classList.contains("hidden");
  }

  function refreshMenuUi() {
    const mgr = window.coopManager;
    if (coopStatusLine) {
      coopStatusLine.textContent = `Stav: ${state.coopStatus || "Singleplayer"}`;
    }
    if (coopMyIdEl) {
      const myId = mgr?.myId || mgr?.peerId || mgr?.id || "—";
      coopMyIdEl.textContent = `Môj kód: ${myId}`;
    }
  }

  function openMenu() {
    if (!menuEl) return;
    menuEl.classList.remove("hidden");
    menuEl.style.display = "flex";
    refreshMenuUi();
  }

  function closeMenu() {
    if (!menuEl) return;
    menuEl.classList.add("hidden");
    menuEl.style.display = "none";
  }

  if (menuEl) {
    closeMenu();
  }

  if (btnOpen) {
    btnOpen.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (isMenuOpen()) closeMenu();
      else openMenu();
    });
  }

  if (btnClose) {
    btnClose.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeMenu();
    });
  }

  if (menuEl) {
    menuEl.addEventListener("click", (e) => {
      if (e.target === menuEl) {
        closeMenu();
      }
    });
  }

  if (btnCoopHost) {
    btnCoopHost.addEventListener("click", async () => {
      const mgr = window.coopManager;
      if (!mgr) {
        state.statusMessage = "Co-op manažér nie je dostupný";
        refreshMenuUi();
        return;
      }
      if (typeof mgr.hostRoom === "function") await mgr.hostRoom();
      else if (typeof mgr.createRoom === "function") await mgr.createRoom();
      else if (typeof mgr.initHost === "function") await mgr.initHost();
      refreshMenuUi();
      setTimeout(refreshMenuUi, 800);
    });
  }

  if (btnCoopCopy) {
    btnCoopCopy.addEventListener("click", async () => {
      const mgr = window.coopManager;
      const myId = mgr?.myId || mgr?.peerId || mgr?.id || "";
      if (!myId) {
        state.statusMessage = "Najprv vytvor miestnosť";
        refreshMenuUi();
        return;
      }
      try {
        await navigator.clipboard.writeText(myId);
        state.statusMessage = "Kód miestnosti skopírovaný";
      } catch (_) {
        state.statusMessage = `Kód: ${myId}`;
      }
      refreshMenuUi();
    });
  }

  if (btnCoopJoin) {
    btnCoopJoin.addEventListener("click", async () => {
      const mgr = window.coopManager;
      const code = (coopJoinInput?.value || "").trim();
      if (!code) {
        state.statusMessage = "Zadaj kód miestnosti";
        refreshMenuUi();
        return;
      }
      if (!mgr) {
        state.statusMessage = "Co-op manažér nie je dostupný";
        refreshMenuUi();
        return;
      }
      if (typeof mgr.joinRoom === "function") await mgr.joinRoom(code);
      else if (typeof mgr.connectTo === "function") await mgr.connectTo(code);
      else if (typeof mgr.join === "function") await mgr.join(code);
      refreshMenuUi();
      setTimeout(refreshMenuUi, 800);
    });
  }

  if (btnReset) {
    btnReset.addEventListener("click", () => {
      if (window.confirm("Naozaj chceš spustiť NOVÚ HRU? Celý doterajší postup bude vymazaný.")) {
        if (typeof onReset === "function") onReset();
        closeMenu();
      }
    });
  }

  return { openMenu, closeMenu, refreshMenuUi, isMenuOpen };
}
