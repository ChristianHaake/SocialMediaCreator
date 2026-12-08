import { expect, test } from "@playwright/test";

const mark = (s: string) => console.log("DIAG", s);

async function reloadMs(page: import("@playwright/test").Page) {
  const start = Date.now();
  let error = "";
  try {
    await page.reload({ timeout: 12_000 });
  } catch (e) {
    error = String(e).split("\n")[0];
  }
  return String(Date.now() - start) + " error: " + error;
}

async function hold(page: import("@playwright/test").Page, name: string, mode: "pagehide" | "beforeunload" | "both" | "none" | "visibility") {
  await page.evaluate(async ({ lockName, releaseMode }) => {
    const locks = navigator.locks;
    if (!locks) return;
    let resolveHold: () => void = () => {};
    const hold = new Promise<void>((resolve) => { resolveHold = resolve; });
    void locks.request(lockName, { mode: "exclusive" }, async () => {
      await hold;
    });
    const release = () => resolveHold();
    if (releaseMode === "pagehide" || releaseMode === "both") window.addEventListener("pagehide", release);
    if (releaseMode === "beforeunload" || releaseMode === "both") window.addEventListener("beforeunload", release);
    if (releaseMode === "visibility") document.addEventListener("visibilitychange", release);
  }, { lockName: name, releaseMode: mode });
  await page.waitForTimeout(400);
}

test("J control: no lock at all", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/");
  mark("J no-lock reload: " + (await reloadMs(page)));
});

test("K hold released on pagehide", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/");
  await hold(page, "diag-k", "pagehide");
  mark("K pagehide release reload: " + (await reloadMs(page)));
});

test("L hold released on beforeunload", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/");
  await hold(page, "diag-l", "beforeunload");
  mark("L beforeunload release reload: " + (await reloadMs(page)));
});

test("M hold released on visibilitychange", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/");
  await hold(page, "diag-m", "visibility");
  mark("M visibility release reload: " + (await reloadMs(page)));
});

test("N lock granted and released immediately", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/");
  await page.evaluate(async () => {
    const locks = navigator.locks;
    if (!locks) return;
    await locks.request("diag-n", { mode: "exclusive" }, async () => {});
  });
  mark("N immediate release reload: " + (await reloadMs(page)));
});

test("O app page reload with pagehide release", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/");
  mark("O app reload: " + (await reloadMs(page)));
});

test("P app: second tab waits, first closed, second reloads", async ({ page, context }) => {
  test.setTimeout(90_000);
  await context.route("https://static.cloudflareinsights.com/**", route =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await context.addInitScript(() => localStorage.setItem("social-media-creator-locale", "de"));
  await page.goto("/");
  await page.getByLabel("Beschreibung", { exact: true }).fill("Entwurf für morgen");
  const second = await context.newPage();
  await second.goto("/");
  mark("P second status: " + (await second.getByRole("status").textContent()));
  await page.close();
  mark("P second reload: " + (await reloadMs(second)));
});
