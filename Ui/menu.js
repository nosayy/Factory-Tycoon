export function setupMainMenu(state, onReset) {
  const menuEl = document.getElementById("main-menu");
  const menuCardEl = document.getElementById("menu-card");
  const btnOpen = document.getElementById("btn-menu-toggle");
  const btnClose = document.getElementById("btn-menu-close");
  const btnReset = document.getElementById("btn-menu-reset");
  const resetConfirmBox = document.getElementById("menu-reset-confirm");
  const btnResetConfirm = document.getElementById("btn-menu-reset-confirm");
  const btnResetCancel = document.getElementById("btn-menu-reset-cancel");

  const btnCoopHost = document.getElementById("btn-coop-host");
  const btnCoopCopy = document.getElementById("btn-coop-copy");
  const btnCoopDisconnect = document.getElementById("btn-coop-disconnect");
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
    if (btnCoopDisconnect) {
      if (mgr && mgr.role !== "none") {
        btnCoopDisconnect.classList.remove("hidden");
      } else {
        btnCoopDisconnect.classList.add("hidden");
      }
    }
  }

  function hideResetConfirm() {
    resetConfirmBox?.classList.add("hidden");
  }

  function openMenu() {
    if (!menuEl) return;
    hideResetConfirm();
    menuEl.classList.remove("hidden");
    menuEl.style.display = "flex";
    refreshMenuUi();
  }

  function closeMenu() {
    if (!menuEl) return;
    hideResetConfirm();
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
      if (mgr._busy) return;
      btnCoopHost.disabled = true;
      state.coopStatus = "Vytváram miestnosť...";
      refreshMenuUi();
      try {
        if (typeof mgr.hostRoom === "function") await mgr.hostRoom();
        else if (typeof mgr.createRoom === "function") await mgr.createRoom();
        else if (typeof mgr.initHost === "function") await mgr.initHost();
      } finally {
        btnCoopHost.disabled = false;
        refreshMenuUi();
      }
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

  if (btnCoopDisconnect) {
    btnCoopDisconnect.addEventListener("click", () => {
      const mgr = window.coopManager;
      if (mgr && typeof mgr.disconnect === "function") {
        mgr.disconnect();
        refreshMenuUi();
      }
    });
  }

  if (btnCoopJoin) {
    btnCoopJoin.addEventListener("click", async () => {
      const mgr = window.coopManager;
      const code = (coopJoinInput?.value || "").trim().toUpperCase();
      if (!code) {
        state.coopStatus = "Zadaj kód miestnosti";
        state.statusMessage = "Zadaj kód miestnosti";
        refreshMenuUi();
        return;
      }
      if (!mgr) {
        state.statusMessage = "Co-op manažér nie je dostupný";
        refreshMenuUi();
        return;
      }
      if (mgr._busy) return;
      if (coopJoinInput) coopJoinInput.value = code;
      btnCoopJoin.disabled = true;
      state.coopStatus = "Pripájam sa...";
      refreshMenuUi();
      try {
        if (typeof mgr.joinRoom === "function") await mgr.joinRoom(code);
        else if (typeof mgr.connectTo === "function") await mgr.connectTo(code);
        else if (typeof mgr.join === "function") await mgr.join(code);
      } finally {
        btnCoopJoin.disabled = false;
        refreshMenuUi();
      }
    });
  }

  if (btnReset) {
    btnReset.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!resetConfirmBox) {
        if (typeof onReset === "function") onReset();
        closeMenu();
        return;
      }
      const isHidden = resetConfirmBox.classList.contains("hidden");
      if (isHidden) {
        resetConfirmBox.classList.remove("hidden");
        if (menuCardEl) {
          menuCardEl.scrollTop = menuCardEl.scrollHeight;
        }
      } else {
        hideResetConfirm();
      }
    });
  }

  if (btnResetCancel) {
    btnResetCancel.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideResetConfirm();
    });
  }

  if (btnResetConfirm) {
    btnResetConfirm.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideResetConfirm();
      if (typeof onReset === "function") onReset();
      closeMenu();
    });
  }

  return { openMenu, closeMenu, refreshMenuUi, isMenuOpen };
}
