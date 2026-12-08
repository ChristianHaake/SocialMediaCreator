import { expect, test } from "@playwright/test";

// Diagnostic: replicate the multi-tab audit-data spec step by step in Firefox.
const mark = (s: string) => console.log("DIAG", s);

test("step by step multi tab", async ({ page, context }) => {
  test.setTimeout(120_000);
  await context.route("https://static.cloudflareinsights.com/**", route =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await context.addInitScript(() => localStorage.setItem("social-media-creator-locale", "de"));

  mark("goto first page");
  await page.goto("/");
  mark("locks api available: " + String(await page.evaluate(() => Boolean(navigator.locks))));

  mark("fill description");
  await page.getByLabel("Beschreibung", { exact: true }).fill("Entwurf für morgen");

  mark("open second page");
  const second = await context.newPage();
  await second.goto("/");
  mark("second page status: " + (await second.getByRole("status").textContent()));

  mark("open privacy page");
  const privacy = await context.newPage();
  await privacy.goto("/de/datenschutz");
  mark("privacy loaded");
  await privacy.close();
  mark("privacy closed");

  await page.close();
  mark("first page closed");

  const start = Date.now();
  let error = "";
  try {
    await second.reload({ timeout: 30_000 });
  } catch (e) {
    error = String(e).split("\n")[0];
  }
  mark("second.reload ms: " + String(Date.now() - start) + " error: " + error);
  expect(true).toBe(true);
});

test("multi tab without privacy page", async ({ page, context }) => {
  test.setTimeout(120_000);
  await context.route("https://static.cloudflareinsights.com/**", route =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await context.addInitScript(() => localStorage.setItem("social-media-creator-locale", "de"));

  await page.goto("/");
  await page.getByLabel("Beschreibung", { exact: true }).fill("Entwurf für morgen");
  const second = await context.newPage();
  await second.goto("/");
  mark("second status: " + (await second.getByRole("status").textContent()));
  await page.close();
  const start = Date.now();
  let error = "";
  try {
    await second.reload({ timeout: 30_000 });
  } catch (e) {
    error = String(e).split("\n")[0];
  }
  mark("reload without privacy ms: " + String(Date.now() - start) + " error: " + error);
  expect(true).toBe(true);
});

test("reload of second page that holds the editor lock", async ({ page, context }) => {
  test.setTimeout(120_000);
  await context.route("https://static.cloudflareinsights.com/**", route =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await context.addInitScript(() => localStorage.setItem("social-media-creator-locale", "de"));

  await page.goto("/");
  const second = await context.newPage();
  await second.goto("/");
  mark("first status: " + (await page.getByRole("status").textContent()));
  mark("second status: " + (await second.getByRole("status").textContent()));
  const start = Date.now();
  let error = "";
  try {
    await second.reload({ timeout: 30_000 });
  } catch (e) {
    error = String(e).split("\n")[0];
  }
  mark("reload of lock holder ms: " + String(Date.now() - start) + " error: " + error);
  expect(true).toBe(true);
});
