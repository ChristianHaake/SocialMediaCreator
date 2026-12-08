import { expect, test, firefox } from "@playwright/test";
import type { BrowserContext, Page } from "@playwright/test";

const mark = (s: string) => console.log("DIAG", s);

async function reloadMs(page: Page) {
  const start = Date.now();
  let ok = true;
  try {
    await page.reload({ timeout: 12_000 });
  } catch {
    ok = false;
  }
  return String(Date.now() - start) + (ok ? " ok" : " TIMEOUT");
}

async function withFreshBrowser(run: (page: Page, context: BrowserContext) => Promise<void>) {
  const browser = await firefox.launch();
  try {
    const context = await browser.newContext({ baseURL: "http://127.0.0.1:4173" });
    const page = await context.newPage();
    await run(page, context);
  } finally {
    await browser.close();
  }
}

test("1 app reload, lock released on pagehide (current code)", async () => {
  test.setTimeout(90_000);
  await withFreshBrowser(async (page) => {
    await page.goto("/");
    mark("1 app reload: " + (await reloadMs(page)));
    mark("1 app reload again: " + (await reloadMs(page)));
  });
});

test("2 app reload, locks api removed", async () => {
  test.setTimeout(90_000);
  await withFreshBrowser(async (page) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "locks", { configurable: true, get: () => undefined });
    });
    await page.goto("/");
    mark("2 app reload without locks: " + (await reloadMs(page)));
    mark("2 app reload again: " + (await reloadMs(page)));
  });
});

test("3 manual granted lock, released on pagehide", async () => {
  test.setTimeout(90_000);
  await withFreshBrowser(async (page) => {
    await page.goto("/");
    await page.evaluate(async () => {
      const locks = navigator.locks;
      if (!locks) return;
      let resolveHold: () => void = () => {};
      const hold = new Promise<void>((resolve) => { resolveHold = resolve; });
      void locks.request("diag-3", { mode: "exclusive" }, async () => { await hold; });
      window.addEventListener("pagehide", () => resolveHold());
    });
    await page.waitForTimeout(400);
    mark("3 manual lock with pagehide release: " + (await reloadMs(page)));
  });
});

test("4 manual granted lock, never released", async () => {
  test.setTimeout(90_000);
  await withFreshBrowser(async (page) => {
    await page.goto("/");
    await page.evaluate(async () => {
      const locks = navigator.locks;
      if (!locks) return;
      void locks.request("diag-4", { mode: "exclusive" }, async () => { await new Promise<void>(() => {}); });
    });
    await page.waitForTimeout(400);
    mark("4 manual lock never released: " + (await reloadMs(page)));
  });
});

test("5 two tabs, second waits for the lock, second reloads", async () => {
  test.setTimeout(120_000);
  await withFreshBrowser(async (page, context) => {
    await page.goto("/");
    await page.getByLabel("Beschreibung", { exact: true }).fill("Entwurf für morgen");
    const second = await context.newPage();
    await second.goto("/");
    mark("5 second status: " + (await second.getByRole("status").textContent()));
    await page.close();
    mark("5 second reload: " + (await reloadMs(second)));
  });
});
