import { expect, test } from "@playwright/test";

// Manual acceptance checks from issue #59 that can be automated:
// viewport widths, 200 % zoom, keyboard operation, visible focus, screenreader
// names, reduced motion, print output and text contrast.
const VIEWPORTS = [
  { width: 320, height: 720 },
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

test.beforeEach(async ({ page }) => {
  await page.route("https://static.cloudflareinsights.com/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  await page.addInitScript(() =>
    localStorage.setItem("social-media-creator-locale", "de"),
  );
});

test("no horizontal overflow at 320, 360, 390, 768 and 1440 pixels", async ({
  page,
}) => {
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.locator(".app")).toBeVisible();
    const metrics = await page.evaluate(() => ({
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(
      metrics.scrollWidth,
      `horizontal overflow at ${viewport.width}px`,
    ).toBeLessThanOrEqual(metrics.innerWidth + 1);
  }
});

test("every action bar control keeps a 44 pixel touch target", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  // On narrow screens the action bar lives in the preview panel.
  await page.getByRole("button", { name: "Vorschau", exact: true }).click();
  const targets = await page
    .locator(".action-bar button")
    .evaluateAll((buttons) =>
      buttons.map((button) => {
        const rect = button.getBoundingClientRect();
        return {
          label: button.textContent?.trim() ?? "",
          width: rect.width,
          height: rect.height,
        };
      }),
    );
  expect(targets.length).toBeGreaterThan(0);
  for (const target of targets) {
    expect(target.height, `${target.label} height`).toBeGreaterThanOrEqual(44);
    expect(target.width, `${target.label} width`).toBeGreaterThanOrEqual(44);
  }
});

test("200 percent zoom keeps the action bar free of horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
  });
  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1);
  await expect(page.getByRole("button", { name: "Exportieren" })).toBeVisible();
});

test("icon-only controls expose an accessible name", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Laden" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Speichern" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Daten löschen" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Exportieren" })).toBeVisible();
  const labels = await page
    .locator(".action-bar .button--icon-only")
    .evaluateAll((buttons) =>
      buttons.map((button) => ({
        text: button.textContent?.trim() ?? "",
        title: button.getAttribute("title") ?? "",
      })),
    );
  for (const label of labels) {
    expect(label.text.length).toBeGreaterThan(0);
    expect(label.title.length).toBeGreaterThan(0);
  }
});

test("the export menu is operable with the keyboard", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Exportieren" });
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /PNG/ })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: /JPG/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("the action bar is reachable by keyboard and shows a visible focus", async ({
  page,
}) => {
  await page.goto("/");
  // Der Editor erscheint erst, wenn der Tab-Schutz die vorhandenen Tabs geprueft
  // hat. Ohne diese Wartezeit ist die Aktionsleiste noch nicht im Dokument.
  await expect(page.getByRole("button", { name: "Exportieren" })).toBeVisible();
  let reached = false;
  for (let step = 0; step < 60 && !reached; step += 1) {
    await page.keyboard.press("Tab");
    reached = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      return Boolean(
        active && active.textContent?.trim() === "Exportieren",
      );
    });
  }
  expect(reached, "export button reachable with Tab").toBe(true);
  const focus = await page.evaluate(() => {
    const active = document.activeElement as HTMLElement;
    const style = getComputedStyle(active);
    return {
      outlineStyle: style.outlineStyle,
      outlineWidth: Number.parseFloat(style.outlineWidth),
      boxShadow: style.boxShadow,
    };
  });
  const visibleOutline =
    focus.outlineStyle !== "none" && focus.outlineWidth > 0;
  const visibleShadow = focus.boxShadow !== "none";
  expect(visibleOutline || visibleShadow).toBe(true);
});

test("reduced motion shortens every transition", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  // Der Editor erscheint erst, wenn der Tab-Schutz die vorhandenen Tabs geprueft
  // hat. Ohne diese Wartezeit gibt es noch keine Aktionsschaltflaechen.
  await expect(page.getByRole("button", { name: "Exportieren" })).toBeVisible();
  const durations = await page
    .locator(".button")
    .evaluateAll((buttons) =>
      buttons.map((button) => {
        const style = getComputedStyle(button);
        return {
          transition: Number.parseFloat(style.transitionDuration),
          animation: Number.parseFloat(style.animationDuration),
        };
      }),
    );
  expect(durations.length).toBeGreaterThan(0);
  for (const duration of durations) {
    expect(duration.transition).toBeLessThanOrEqual(0.01);
    expect(duration.animation).toBeLessThanOrEqual(0.01);
  }
});

test("the print view shows the preview without the app chrome", async ({
  page,
}) => {
  await page.goto("/");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".app-header")).toBeHidden();
  await expect(page.locator(".action-bar")).toBeHidden();
  await expect(page.locator(".editor-panel")).toBeHidden();
  await expect(page.locator(".preview-panel")).toBeVisible();
  await expect(page.locator(".export-wrapper")).toBeVisible();
});

function contrastReport() {
  const parse = (value: string) => {
    const numbers = value.match(/[\d.]+/g);
    if (!numbers) return null;
    return numbers.slice(0, 4).map(Number);
  };
  const luminance = (rgb: number[]) =>
    rgb
      .map((channel) => channel / 255)
      .map((channel) =>
        channel <= 0.03928
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4,
      )
      .reduce(
        (sum, channel, index) =>
          sum + channel * [0.2126, 0.7152, 0.0722][index],
        0,
      );
  const backgroundOf = (element: Element) => {
    let current: Element | null = element;
    while (current) {
      const color = parse(getComputedStyle(current).backgroundColor);
      if (color && (color[3] === undefined || color[3] > 0.9)) {
        return color.slice(0, 3);
      }
      current = current.parentElement;
    }
    return [255, 255, 255];
  };
  const ratio = (foreground: number[], background: number[]) => {
    const a = luminance(foreground);
    const b = luminance(background);
    const light = Math.max(a, b);
    const dark = Math.min(a, b);
    return (light + 0.05) / (dark + 0.05);
  };
  const selector =
    "p, a, button, label, h1, h2, h3, li, .field-hint, .field-label, .status, .action-group > span, .post-selector__meta, .privacy-badge";
  // Probe with a known bad ratio: the checker must report it, otherwise the
  // check would pass without measuring anything.
  const probe = document.createElement("p");
  probe.textContent = "Kontrastprobe";
  probe.style.color = "#777777";
  probe.style.backgroundColor = "#888888";
  document.body.appendChild(probe);
  const results: Array<{ label: string; ratio: number }> = [];
  let checked = 0;
  document.querySelectorAll(selector).forEach((element) => {
    const html = element as HTMLElement;
    if (html.offsetParent === null) return;
    const text = html.textContent?.trim() ?? "";
    if (!text) return;
    const style = getComputedStyle(html);
    const foreground = parse(style.color);
    if (!foreground) return;
    checked += 1;
    const background = backgroundOf(element);
    const size = Number.parseFloat(style.fontSize);
    const bold = Number.parseInt(style.fontWeight, 10) >= 700;
    const large = size >= 24 || (bold && size >= 18.66);
    const value = ratio(foreground, background);
    const minimum = large ? 3 : 4.5;
    if (value < minimum) {
      results.push({
        label: `${text.slice(0, 40)} (${style.color} auf ${style.backgroundColor})`,
        ratio: Number(value.toFixed(2)),
      });
    }
  });
  probe.remove();
  const probeFailure = results.find((entry) =>
    entry.label.startsWith("Kontrastprobe"),
  );
  return {
    checked,
    probeRatio: probeFailure?.ratio ?? null,
    failures: results.filter((entry) => !entry.label.startsWith("Kontrastprobe")),
  };
}

test("text contrast meets WCAG AA in every module", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("tablist")).toBeVisible();
  const tabs = page.getByRole("tab");
  const moduleCount = await tabs.count();
  expect(moduleCount).toBeGreaterThan(1);
  for (let index = 0; index < moduleCount; index += 1) {
    await tabs.nth(index).click();
    const report = await page.evaluate(contrastReport);
    expect(
      report.checked,
      `zu wenige Elemente geprüft (Modul ${index})`,
    ).toBeGreaterThan(20);
    expect(
      report.probeRatio,
      `Kontrastprüfung misst nichts (Modul ${index})`,
    ).not.toBeNull();
    expect(
      report.probeRatio ?? 0,
      `Kontrastprüfung erkennt den schlechten Wert nicht (Modul ${index})`,
    ).toBeLessThan(4.5);
    expect(report.failures, `Kontrastfehler in Modul ${index}`).toEqual([]);
  }
});

test("the editor can be undone and redone", async ({ page }) => {
  await page.goto("/");
  const caption = page.getByLabel("Beschreibung", { exact: true });
  await expect(page.getByRole("button", { name: "Rückgängig" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Wiederholen" })).toBeDisabled();

  const original = await caption.inputValue();
  await caption.fill("Rückgängig geprüfter Beitrag");
  await page.getByRole("button", { name: "Rückgängig" }).click();
  await expect(caption).toHaveValue(original);
  await expect(page.getByRole("button", { name: "Wiederholen" })).toBeEnabled();
  await page.getByRole("button", { name: "Wiederholen" }).click();
  await expect(caption).toHaveValue("Rückgängig geprüfter Beitrag");
});

test("the messenger draft survives an edit of the chat data", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Messenger-Chat" }).click();
  await page
    .locator("details.editor-disclosure")
    .first()
    .waitFor({ state: "attached", timeout: 15_000 });
  const section = page
    .locator("details.editor-disclosure")
    .filter({ has: page.getByRole("heading", { name: "Chat-Profile", exact: true }) });
  if ((await section.count()) > 0 && (await section.getAttribute("open")) === null) {
    await section.locator("summary.section-heading").click();
  }
  const card = page
    .locator("details.message-editor-card--profile-disclosure")
    .first();
  if ((await card.getAttribute("open")) === null) {
    await card.locator("summary").click();
  }
  const draft = page.getByLabel("Nachrichtentext").first();
  await draft.fill("Entwurfstext");
  await card.getByLabel("Name", { exact: true }).fill("Profilname");
  await expect(draft).toHaveValue("Entwurfstext");
});

test("undo restores the content after a reset", async ({ page }) => {
  await page.goto("/");
  const caption = page.getByLabel("Beschreibung", { exact: true });
  await caption.fill("Vor dem Zurücksetzen");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Zurücksetzen" }).click();
  await expect(caption).not.toHaveValue("Vor dem Zurücksetzen");
  await page.getByRole("button", { name: "Rückgängig" }).click();
  await expect(caption).toHaveValue("Vor dem Zurücksetzen");
});

test("a 200 percent zoom viewport keeps the layout intact", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto("/");
  await page.getByRole("button", { name: "Vorschau", exact: true }).click();
  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1);
  await expect(page.getByRole("button", { name: "Exportieren" })).toBeVisible();
});

test("the export menu is not clipped by the preview panel", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 420 });
  await page.goto("/");
  await page.getByRole("button", { name: "Exportieren" }).click();
  const menu = page.locator(".export-menu__panel");
  await expect(menu).toBeVisible();
  const menuBox = await menu.boundingBox();
  const panelBox = await page.locator(".preview-panel").boundingBox();
  expect(menuBox).not.toBeNull();
  expect(panelBox).not.toBeNull();
  expect(menuBox!.y).toBeGreaterThanOrEqual(panelBox!.y - 1);
  expect(menuBox!.y + menuBox!.height).toBeLessThanOrEqual(
    panelBox!.y + panelBox!.height + 1,
  );
  const covered = await menu.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const top = document.elementFromPoint(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
    );
    return !(top && element.contains(top));
  });
  expect(covered).toBe(false);
});

test("cancelling the export dialog returns the focus to the export button", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Exportieren" }).click();
  await page.getByRole("menuitem", { name: /PNG/ }).click();
  const dialog = page.getByRole("dialog", { name: "Hinweis vor dem Export" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Abbrechen" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Exportieren" })).toBeFocused();
});
