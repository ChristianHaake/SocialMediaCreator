import { expect, test } from "@playwright/test";
import { pickExportFormat } from "./export-menu";

test.beforeEach(async ({ page }) => {
  await page.route("https://static.cloudflareinsights.com/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  await page.addInitScript(() => {
    localStorage.setItem("social-media-creator-locale", "de");
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
});

for (const viewport of [{ width: 320, height: 720 }, { width: 390, height: 844 }]) {
  test(`mobile toolbar saves, loads, exports and clears at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const caption = page.getByLabel("Beschreibung", { exact: true });
    await caption.fill("Mobil bearbeiteter Beitrag");
    await page.getByRole("button", { name: "Vorschau", exact: true }).click();
    await expect(page.locator(".photo-post")).toContainText("Mobil bearbeiteter Beitrag");

    const toolbar = page.locator(".action-bar");
    // Scroll the page as a reader would. Scrolling a clipped ancestor in code
    // could expose controls that natural scrolling cannot reach.
    const hitTargets = await toolbar.evaluate((element) => {
      window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top - 16);
      return Array.from(element.querySelectorAll("button"), (button) => {
        const { x, y, width, height } = button.getBoundingClientRect();
        return button.contains(document.elementFromPoint(x + width / 2, y + height / 2))
          ? button.textContent?.trim()
          : null;
      });
    });
    expect(hitTargets).toEqual([
      "Laden",
      "Speichern",
      "Daten löschen",
      "Rückgängig",
      "Wiederholen",
      "Exportieren",
    ]);
    const action = (name: string) => toolbar.getByRole("button", { name, exact: true });
    const [backup] = await Promise.all([
      page.waitForEvent("download"),
      action("Speichern").click(),
    ]);
    expect(backup.suggestedFilename()).toMatch(/\.smc$/);
    const backupPath = await backup.path();

    await page.getByRole("button", { name: "Bearbeiten", exact: true }).click();
    await caption.fill("Änderung nach dem Speichern");
    await page.getByRole("button", { name: "Vorschau", exact: true }).click();
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      action("Laden").click(),
    ]);
    page.once("dialog", (dialog) => dialog.accept());
    await chooser.setFiles(backupPath);
    await expect(page.getByText("Projekt geladen.", { exact: true })).toBeVisible();
    await expect(caption).toHaveValue("Mobil bearbeiteter Beitrag");
    await page.getByRole("button", { name: "Vorschau", exact: true }).click();

    for (const format of ["JPG", "PNG", "PDF"]) {
      await pickExportFormat(page, format);
      const notice = page.getByRole("dialog", { name: "Hinweis vor dem Export" });
      await expect(notice).toBeVisible();
      if (format === "JPG") {
        await notice.getByRole("checkbox", { name: /Nutzungsbedingungen gelesen/ }).check();
      }
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        notice.getByRole("button", { name: "Export fortsetzen", exact: true }).click(),
      ]);
      expect(download.suggestedFilename()).toMatch(new RegExp(`\\.${format.toLowerCase()}$`));
      expect(await download.failure()).toBeNull();
    }

    page.once("dialog", (dialog) => dialog.accept());
    await action("Daten löschen").click();
    await expect(page.getByText("Lokale Daten gelöscht.", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Bearbeiten", exact: true }).click();
    await expect(caption).not.toHaveValue("Mobil bearbeiteter Beitrag");
  });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  test(`post selection and sticky context at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const posts = page.locator(".post-selector-list");
    const selectName = /^Beitrag von .+ auswählen$/;
    const selected = posts.getByRole("button", { name: selectName, pressed: true });
    const unselected = posts.getByRole("button", { name: selectName, pressed: false });
    const label = "Eigenständiger Beitrag für die Kontextprüfung";
    await page.getByLabel("Beschreibung", { exact: true }).fill(label);
    await page.getByRole("button", { name: "Neuen Beitrag hinzufügen" }).click();
    await expect(selected.getByText("Aktiv", { exact: true })).toBeVisible();
    await expect(unselected).toHaveAttribute("aria-pressed", "false");
    await expect(unselected.getByText("Aktiv", { exact: true })).toHaveCount(0);
    await unselected.click();
    await expect(selected).toContainText(label);
    await expect(page.getByLabel("Beschreibung", { exact: true })).toHaveValue(label);

    const header = page.locator(".active-post-editor__header");
    const context = header.locator(".active-post-editor__context");
    const identity = await context.innerText();
    expect(identity).toMatch(/·/);
    for (const section of ["Beitragsbild", "Kommentare und Antworten"]) {
      const summary = page.locator(".active-post-editor summary").filter({
        has: page.getByRole("heading", { name: section, exact: true }),
      });
      await summary.click();
      await summary.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await expect.poll(async () => (await header.boundingBox())?.y).toBeCloseTo(0, 0);
      await expect(context).toHaveText(identity, { useInnerText: true });
      expect(await header.evaluate((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
      })).toBe(true);
    }
  });
}
