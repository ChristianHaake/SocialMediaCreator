import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("https://static.cloudflareinsights.com/**", route => route.fulfill({ contentType: "application/javascript", body: "" }));
  await page.addInitScript(() => {
    localStorage.setItem("social-media-creator-locale", "de");
  });
});

const locales = [
  { code: "de", label: "Sprache", name: "Deutsch", flag: "🇩🇪", caption: "Beschreibung" },
  { code: "en", label: "Language", name: "English", flag: "🇬🇧", caption: "Caption" },
  { code: "fr", label: "Langue", name: "Français", flag: "🇫🇷", caption: "Légende" },
  { code: "es", label: "Idioma", name: "Español", flag: "🇪🇸", caption: "Texto de la publicación" },
  { code: "nl", label: "Taal", name: "Nederlands", flag: "🇳🇱", caption: "Bijschrift" },
];

test("the native language picker displays flags with accessible language names", async ({
  page, browserName,
}) => {
  await page.goto("/");
  const menu = page.locator("[data-creator-language]");
  await expect(menu).toHaveCount(1);
  const select = menu.getByRole("combobox", { name: "Sprache" });
  await expect(select).toBeVisible();
  await expect(select.locator("option")).toHaveCount(locales.length);

  for (const locale of locales) {
    const option = select.locator(`option[value="${locale.code}"]`);
    await expect(option).toHaveText(locale.flag);
    await expect(option).toHaveAccessibleName(locale.name);
    await expect(option).toHaveAttribute("lang", locale.code);
  }

  const box = (await select.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.width).toBeGreaterThanOrEqual(44);

  await page.getByRole("banner").getByRole("link", { name: "SocialMediaCreator" }).focus();
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(select).toBeFocused();
});

test("choosing flags switches all five languages and keeps the editor draft", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Beschreibung", { exact: true }).fill("Bleibt erhalten");
  const select = page.locator("[data-creator-language]").getByRole("combobox");
  for (const locale of [...locales.slice(1), locales[0]]) {
    await select.selectOption({ label: locale.flag });
    await expect(select).toHaveValue(locale.code);
    await expect(select).toHaveAccessibleName(locale.label);
    await expect(page.locator("html")).toHaveAttribute("lang", locale.code);
    await expect(page.getByLabel(locale.caption, { exact: true })).toHaveValue("Bleibt erhalten");
  }

  await select.selectOption({ label: "🇫🇷" });
  await page.locator(".app-menu > summary").click();
  const menu = page.getByRole("navigation", { name: "Informations et aide" });
  await menu.getByRole("link", { name: "Aide", exact: true }).click();
  await expect(page).toHaveURL(/\/fr\/aide$/);
  await page.locator(".back-link").click();
  await expect(page.getByLabel("Légende", { exact: true })).toHaveValue("Bleibt erhalten");
});

test("the identity link returns to the app start", async ({ page }) => {
  await page.goto("/de/hilfe");
  await page.locator("[data-creator-identity] a").click();
  await expect(page).toHaveURL(/\/$/);
});

for (const width of [320, 1280]) {
  test(`header menu fits and dismisses at ${width}px`, async ({ page, browserName }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const trigger = page.locator(".app-menu > summary");
    const navigation = page.getByRole("navigation", { name: "Informationen und Hilfe" });
    const help = navigation.getByRole("link", { name: "Hilfe", exact: true });

    await expect(trigger).toHaveAccessibleName("Menü");
    await expect(navigation).toBeHidden();
    const header = page.getByRole("banner");
    const logo = header.getByRole("img", { name: "SocialMediaCreator" });
    const language = header.getByRole("combobox", { name: "Sprache" });
    await expect(header.locator(".header-meta__controls > button")).toHaveCount(0);
    const [logoBounds, languageBounds, triggerBounds] = await Promise.all(
      [logo, language, trigger].map(async (element) => (await element.boundingBox())!),
    );
    expect(triggerBounds.width).toBeCloseTo(44, 0);
    expect(triggerBounds.height).toBeCloseTo(44, 0);
    if (width === 320) {
      expect(logoBounds.width).toBeCloseTo(44, 0);
      expect(logoBounds.height).toBeCloseTo(44, 0);
    } else {
      expect(logoBounds.width).toBeGreaterThanOrEqual(144);
    }
    const rowCenter = triggerBounds.y + triggerBounds.height / 2;
    for (const box of [logoBounds, languageBounds]) {
      expect(Math.abs(box.y + box.height / 2 - rowCenter)).toBeLessThanOrEqual(3);
    }
    expect(logoBounds.x + logoBounds.width).toBeLessThanOrEqual(languageBounds.x);
    expect(languageBounds.x + languageBounds.width).toBeLessThanOrEqual(triggerBounds.x);

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(navigation.getByRole("link")).toHaveCount(8);
    const teacher = navigation.getByRole("button", { name: "Hinweise für Lehrkräfte", exact: true });
    await expect(teacher).toBeVisible();
    expect((await teacher.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const bounds = (await navigation.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
    await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
    await expect(help).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(navigation).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(navigation).toBeVisible();
    await page.mouse.click(1, 1);
    await expect(navigation).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
  });
}
