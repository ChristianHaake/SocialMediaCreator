import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.route("https://static.cloudflareinsights.com/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
});

test.describe("static pages", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });

  test("opens localized navigation and footer at 320 pixels without JavaScript", async ({ page }) => {
    await page.goto("/");
    const languages = page.getByRole("navigation", { name: "Sprache" });
    const flags = languages.getByRole("link");
    await expect(flags).toHaveText(["🇩🇪", "🇬🇧", "🇫🇷", "🇪🇸", "🇳🇱"]);
    for (const [index, name] of ["Deutsch", "English", "Français", "Español", "Nederlands"].entries()) {
      await expect(flags.nth(index)).toHaveAccessibleName(name);
    }
    expect(await languages.getByRole("link").evaluateAll(links => links.every(link =>
      Number.parseFloat(getComputedStyle(link).fontSize) >= 14))).toBe(true);
    const flagBounds = await flags.evaluateAll((links) => links.map((link) => {
      const { top, right, bottom, left } = link.getBoundingClientRect();
      return { top, right, bottom, left };
    }));
    for (const { top, right, bottom, left } of flagBounds) {
      expect(top).toBeCloseTo(flagBounds[0].top, 0);
      expect(right - left).toBeGreaterThanOrEqual(44);
      expect(bottom - top).toBeGreaterThanOrEqual(44);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(320);
    }
    await languages.getByRole("link", { name: "Français" }).click();
    // Remote navigation exposes the HTML before its stylesheet has loaded.
    await page.waitForLoadState("load");
    await expect(page).toHaveURL(/\/fr\/enseignants$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const menu = page.getByRole("navigation", { name: "Informations et aide" });
    const footer = page.getByRole("contentinfo");
    await expect(menu).toBeHidden();
    await page.locator(".app-menu > summary").click();
    for (const [label, href] of [
      ["Contact", "/kontakt"],
      ["Informations pour les enseignants", "/fr/enseignants"],
      ["Soutenir", "/unterstuetzung"],
      ["Conditions d’utilisation", "/fr/conditions"],
      ["Confidentialité", "/fr/confidentialite"],
      ["Mentions légales", "/fr/mentions-legales"],
    ]) {
      const link = menu.getByRole("link", { name: label, exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", href);
    }
    await page.locator(".app-menu > summary").click();
    await expect(footer.getByRole("link", { name: "haak3", exact: true })).toHaveAttribute("href", "https://haak3.de/");
    for (const [label, href] of [
      ["Soutenir", "/unterstuetzung"],
      ["Autres applications", "https://haak3.de/apps-fur-die-schule/"],
      ["SocialMediaCreator : code source sur GitHub", "https://github.com/ChristianHaake/SocialMediaCreator"],
    ]) {
      const link = footer.getByRole("link", { name: label, exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", href);
      const bounds = await link.boundingBox();
      expect(bounds?.width, label).toBeGreaterThanOrEqual(44);
      expect(bounds?.height, label).toBeGreaterThanOrEqual(44);
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
    }
    await page.locator(".app-menu > summary").click();
    await menu.getByRole("link", { name: "Mentions légales" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Mentions légales" })).toBeVisible();
    await page.getByRole("navigation", { name: "Langue" }).getByRole("link", { name: "Nederlands" }).click();
    await expect(page).toHaveURL(/\/nl\/colofon$/);
    await expect(page.getByRole("heading", { level: 1, name: "Colofon" })).toBeVisible();
  });
});

test("the interactive homepage keeps the product heading", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-creator-language]").getByRole("combobox").selectOption("de");
  await expect(page.getByRole("heading", { level: 1, name: "Fiktive Social-Media-Beiträge für den Unterricht erstellen" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Foto-Posts bearbeiten" })).toBeVisible();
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
  const context = page.context();
  const directPage = await context.newPage();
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
