import { expect, test } from "@playwright/test";

// Diagnostic: does a held Web Lock block page.reload() in Firefox?
// Uses a blank document so the app's own editor lock does not interfere.
const blank = "data:text/html,<title>diag</title><body>diag</body>";

async function holdLock(page: import("@playwright/test").Page, name: string) {
  return page.evaluate(async (lockName) => {
    const locks = navigator.locks;
    if (!locks) return "no-locks-api";
    let resolveHold: () => void = () => {};
    const hold = new Promise<void>((resolve) => { resolveHold = resolve; });
    void locks.request(lockName, { mode: "exclusive" }, async () => {
      await hold;
    });
    (window as unknown as { __release: () => void }).__release = resolveHold;
    await new Promise((r) => setTimeout(r, 300));
    return "holding";
  }, name);
}

test("plain reload without any lock", async ({ page }) => {
  test.setTimeout(45_000);
  await page.goto(blank);
  const start = Date.now();
  await page.reload({ timeout: 15_000 });
  console.log("DIAG plain reload ms:", Date.now() - start);
  expect(true).toBe(true);
});

test("reload while a web lock is held", async ({ page }) => {
  test.setTimeout(45_000);
  await page.goto(blank);
  const state = await holdLock(page, "diag-held");
  console.log("DIAG lock state:", state);
  const start = Date.now();
  let error = "";
  try {
    await page.reload({ timeout: 15_000 });
  } catch (e) {
    error = String(e).split("\n")[0];
  }
  console.log("DIAG reload-with-held-lock ms:", Date.now() - start, "error:", error);
});

test("reload after releasing the web lock", async ({ page }) => {
  test.setTimeout(45_000);
  await page.goto(blank);
  await holdLock(page, "diag-released");
  await page.evaluate(() => {
    (window as unknown as { __release?: () => void }).__release?.();
  });
  const start = Date.now();
  let error = "";
  try {
    await page.reload({ timeout: 15_000 });
  } catch (e) {
    error = String(e).split("\n")[0];
  }
  console.log("DIAG reload-after-release ms:", Date.now() - start, "error:", error);
});

test("app page reload (real scenario)", async ({ page }) => {
  test.setTimeout(45_000);
  await page.goto("/");
  const start = Date.now();
  let error = "";
  try {
    await page.reload({ timeout: 15_000 });
  } catch (e) {
    error = String(e).split("\n")[0];
  }
  console.log("DIAG app reload ms:", Date.now() - start, "error:", error);
});
