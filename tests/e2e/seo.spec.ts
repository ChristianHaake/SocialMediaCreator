import { expect, test } from "@playwright/test";

test("the interactive homepage keeps the product heading", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-creator-language]").getByRole("combobox").selectOption("de");
  await expect(page.getByRole("heading", { level: 1, name: "Fiktive Social-Media-Beiträge für den Unterricht erstellen" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Erstelle deine Foto-Posts." })).toBeVisible();
});

test("localized lesson is readable and links to the editor", async ({ page }) => {
  await page.goto("/de/unterricht/quellenpruefung");
  await expect(page.getByRole("heading", { level: 1, name: "Quellen in sozialen Medien prüfen" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lernziel" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Reflexionsfragen" })).toBeVisible();
  await expect(page.getByRole("link", { name: "SocialMediaCreator öffnen" })).toHaveAttribute("href", "/");
  await expect(page).toHaveTitle("Quellen in sozialen Medien prüfen · SocialMediaCreator");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://smc.haak3.de/de/unterricht/quellenpruefung");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Lernende/);
});

test("locale selection moves to a stable editorial URL", async ({ page }) => {
  await page.goto("/de/lehrkraefte");
  await page.locator("[data-creator-language]").getByRole("combobox").selectOption("en");
  await expect(page).toHaveURL(/\/en\/educators$/);
  await expect(page.getByRole("heading", { level: 1, name: "Information for educators" })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://smc.haak3.de/en/educators");
  const directPage = await page.context().newPage();
  await directPage.goto("/en/educators", { waitUntil: "domcontentloaded" });
  await expect(directPage.getByRole("heading", { level: 1, name: "Information for educators" })).toBeVisible();
  await directPage.close();
});

test("unreviewed legal translations remain noindex after hydration", async ({ page }) => {
  await page.goto("/en/privacy");
  await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex,follow");
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
  await page.locator(".back-link").click();
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://smc.haak3.de/");
});
