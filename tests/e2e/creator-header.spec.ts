import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("https://static.cloudflareinsights.com/**", route => route.fulfill({ contentType: "application/javascript", body: "" }));
  await page.addInitScript(() => {
    localStorage.setItem("social-media-creator-locale", "de");
  });
});

const locales = [
  { code: "de", label: "Sprache", name: "Deutsch" },
  { code: "en", label: "Language", name: "English" },
  { code: "fr", label: "Langue", name: "Français" },
  { code: "es", label: "Idioma", name: "Español" },
  { code: "nl", label: "Taal", name: "Nederlands" },
];

test("header offers a labeled native language menu with full names", async ({
  page,
}) => {
  await page.goto("/");
  const menu = page.locator("[data-creator-language]");
  await expect(menu).toHaveCount(1);
  const select = menu.getByRole("combobox");
  await expect(select).toBeVisible();

  for (const locale of locales) {
    const option = select.locator("option", { hasText: locale.name });
    await expect(option).toHaveCount(1);
    await expect(option).toHaveAttribute("lang", locale.code);
  }

  const box = await select.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  expect(box!.width).toBeGreaterThanOrEqual(44);
  await expect(menu).toHaveText(/Sprache|Language|Langue|Idioma|Taal/);
});

test("the language menu switches the interface and keeps the editor state", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Beschreibung", { exact: true }).fill("Bleibt erhalten");
  const select = page.locator("[data-creator-language]").getByRole("combobox");
  await select.selectOption("en");
  await expect(page.getByLabel("Caption", { exact: true })).toHaveValue(
    "Bleibt erhalten",
  );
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
    const teacher = header.getByRole("button", { name: "Für Lehrkräfte" });
    const [logoBounds, languageBounds, teacherBounds, triggerBounds] = await Promise.all(
      [logo, language, teacher, trigger].map(async (element) => (await element.boundingBox())!),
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
    for (const box of [logoBounds, languageBounds, teacherBounds]) {
      expect(Math.abs(box.y + box.height / 2 - rowCenter)).toBeLessThanOrEqual(3);
    }
    expect(logoBounds.x + logoBounds.width).toBeLessThanOrEqual(languageBounds.x);
    expect(languageBounds.x + languageBounds.width).toBeLessThanOrEqual(teacherBounds.x);
    expect(teacherBounds.x + teacherBounds.width).toBeLessThanOrEqual(triggerBounds.x);

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(navigation.getByRole("link")).toHaveCount(8);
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
