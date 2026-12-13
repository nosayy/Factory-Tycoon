import { test, expect } from "@playwright/test";

async function startFreshGame(page) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__GAME_DEBUG__?.snapshot?.()?.tick > 5 && window.coopManager));
  await page.locator('[data-menu-go="new"]').click();
  await page.locator('#new-save-slots [data-save-slot="1"]').click();
  await expect(page.locator("#main-menu")).toBeHidden();
  const guideClose = page.locator("#btn-guide-close");
  if (await guideClose.isVisible().catch(() => false)) await guideClose.click();
  await page.waitForFunction(() => window.__GAME_DEBUG__?.snapshot?.()?.state?.pausedByUi === false);
  // Exercise the production HTTP relay path, not a fake connection or mocked Peer.
  await page.evaluate(() => { window.Peer = undefined; });
}

test("real two-player co-op: relay join, movement replication and host-authoritative order action", async ({ browser }) => {
  test.setTimeout(45_000);
  const hostContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const clientContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const host = await hostContext.newPage();
  const client = await clientContext.newPage();
  const errors = [];
  for (const page of [host, client]) {
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
  }

  try {
    await Promise.all([startFreshGame(host), startFreshGame(client)]);

    const roomId = await host.evaluate(() => window.coopManager.hostRoom());
    expect(roomId).toMatch(/^AE4-[A-Z0-9]{5}$/);
    await host.waitForFunction(() => {
      const n = window.__GAME_DEBUG__?.snapshot?.()?.network;
      return n?.role === "host" && n.roomId && n.transport === "relay";
    });

    const joined = await client.evaluate((room) => window.coopManager.joinRoom(room), roomId);
    expect(joined).toBe(true);
    await Promise.all([
      host.waitForFunction(() => {
        const n = window.__GAME_DEBUG__?.snapshot?.()?.network;
        return n?.connected === true && n.peerCount === 1;
      }),
      client.waitForFunction(() => {
        const n = window.__GAME_DEBUG__?.snapshot?.()?.network;
        return n?.role === "client" && n.connected === true && n.peerCount === 1;
      })
    ]);

    const hostBeforeMove = await host.evaluate(() => window.__GAME_DEBUG__.snapshot().entitiesSummary.remotePlayer.targetX);
    await client.keyboard.down("d");
    await host.waitForFunction((x) => {
      const remote = window.__GAME_DEBUG__?.snapshot?.()?.entitiesSummary?.remotePlayer;
      return remote && remote.targetX > x + 0.05;
    }, hostBeforeMove, { timeout: 10_000 });
    await client.keyboard.up("d");

    await client.locator("#btn-management-open").click();
    await client.locator('#management-drawer [data-mgmt-tab="orders"]').click();
    const acceptOrder = client.locator("#management-drawer [data-order-accept]").first();
    await expect(acceptOrder).toBeVisible();
    const orderId = await acceptOrder.getAttribute("data-order-accept");
    expect(orderId).toBeTruthy();
    await acceptOrder.click();

    await host.waitForFunction((id) => window.__GAME_DEBUG__?.snapshot?.()?.state?.activeOrderId === id, orderId, { timeout: 10_000 });
    await client.waitForFunction((id) => window.__GAME_DEBUG__?.snapshot?.()?.state?.activeOrderId === id, orderId, { timeout: 10_000 });

    const [hostSnapshot, clientSnapshot] = await Promise.all([
      host.evaluate(() => window.__GAME_DEBUG__.snapshot()),
      client.evaluate(() => window.__GAME_DEBUG__.snapshot())
    ]);
    expect(hostSnapshot.network).toMatchObject({
      role: "host", roomId, connected: true, peerCount: 1, transport: "relay"
    });
    expect(clientSnapshot.network).toMatchObject({
      role: "client", roomId, connected: true, peerCount: 1, transport: "relay"
    });
    expect(hostSnapshot.network.lastPacketTick).toBeGreaterThan(0);
    expect(clientSnapshot.network.lastPacketTick).toBeGreaterThan(0);
    expect(hostSnapshot.state.activeOrderId).toBe(orderId);
    expect(clientSnapshot.state.activeOrderId).toBe(orderId);
    expect(hostSnapshot.errors).toEqual([]);
    expect(clientSnapshot.errors).toEqual([]);
    expect(errors).toEqual([]);
  } finally {
    await Promise.all([
      host.evaluate(() => window.coopManager?.disconnect?.()).catch(() => {}),
      client.evaluate(() => window.coopManager?.disconnect?.()).catch(() => {})
    ]);
    await Promise.all([hostContext.close(), clientContext.close()]);
  }
});
