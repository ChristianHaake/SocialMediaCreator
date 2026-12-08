import { expect, test } from "@playwright/test";

const mark = (s: string) => console.log("DIAG", s);

async function reloadMs(page: import("@playwright/test").Page) {
  const start = Date.now();
  let error = "";
  try {
    await page.reload({ timeout: 20_000 });
  } catch (e) {
    error = String(e).split("\n")[0];
  }
  return String(Date.now() - start) + " error: " + error;
}

test("A granted lock with never-ending callback", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  await page.evaluate(() => {
    const locks = navigator.locks;
    if (!locks) return;
    void locks.request("diag-a", { mode: "exclusive" }, async () => {
      await new Promise<void>(() => {});
    });
  });
  await page.waitForTimeout(500);
  mark("A granted-hold reload: " + (await reloadMs(page)));
});

test("B pending lock request (name already held by another tab)", async ({ page, context }) => {
  test.setTimeout(90_000);
  const owner = await context.newPage();
  await owner.goto("/");
  await owner.evaluate(() => {
    const locks = navigator.locks;
    if (!locks) return;
    void locks.request("diag-b", { mode: "exclusive" }, async () => {
      await new Promise<void>(() => {});
    });
  });
  await page.goto("/");
  await page.evaluate(() => {
    const locks = navigator.locks;
    if (!locks) return;
    void locks.request("diag-b", { mode: "exclusive" }, async () => {
      await new Promise<void>(() => {});
    });
  });
  await page.waitForTimeout(500);
  mark("B pending-request reload: " + (await reloadMs(page)));
  await owner.close();
});

test("C pending request, owner closed right before reload", async ({ page, context }) => {
  test.setTimeout(90_000);
  const owner = await context.newPage();
  await owner.goto("/");
  await owner.evaluate(() => {
    const locks = navigator.locks;
    if (!locks) return;
    void locks.request("diag-c", { mode: "exclusive" }, async () => {
      await new Promise<void>(() => {});
    });
  });
  await page.goto("/");
  await page.evaluate(() => {
    const locks = navigator.locks;
    if (!locks) return;
    void locks.request("diag-c", { mode: "exclusive" }, async () => {
      await new Promise<void>(() => {});
    });
  });
  await page.waitForTimeout(500);
  await owner.close();
  await page.waitForTimeout(300);
  mark("C pending-then-granted reload: " + (await reloadMs(page)));
});

test("D pending request aborted on pagehide", async ({ page, context }) => {
  test.setTimeout(90_000);
  const owner = await context.newPage();
  await owner.goto("/");
  await owner.evaluate(() => {
    const locks = navigator.locks;
    if (!locks) return;
    void locks.request("diag-d", { mode: "exclusive" }, async () => {
      await new Promise<void>(() => {});
    });
  });
  await page.goto("/");
  await page.evaluate(() => {
    const locks = navigator.locks;
    if (!locks) return;
    const controller = new AbortController();
    void locks.request("diag-d", { mode: "exclusive", signal: controller.signal }, async () => {
      await new Promise<void>(() => {});
    });
    window.addEventListener("pagehide", () => controller.abort());
  });
  await page.waitForTimeout(500);
  await owner.close();
  await page.waitForTimeout(300);
  mark("D abort-on-pagehide reload: " + (await reloadMs(page)));
});

test("E pending request released on pagehide via promise resolve", async ({ page, context }) => {
  test.setTimeout(90_000);
  const owner = await context.newPage();
  await owner.goto("/");
  await owner.evaluate(() => {
    const locks = navigator.locks;
    if (!locks) return;
    void locks.request("diag-e", { mode: "exclusive" }, async () => {
      await new Promise<void>(() => {});
    });
  });
  await page.goto("/");
  await page.evaluate(() => {
    const locks = navigator.locks;
    if (!locks) return;
    let resolveHold: () => void = () => {};
    const hold = new Promise<void>((resolve) => { resolveHold = resolve; });
    void locks.request("diag-e", { mode: "exclusive" }, async () => {
      await hold;
    });
    window.addEventListener("pagehide", () => resolveHold());
  });
  await page.waitForTimeout(500);
  await owner.close();
  await page.waitForTimeout(300);
  mark("E release-on-pagehide reload: " + (await reloadMs(page)));
});

test("F app page: does the app itself block reload", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  mark("F app reload: " + (await reloadMs(page)));
});
