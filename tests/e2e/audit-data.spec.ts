import { expect, test } from "@playwright/test";

// Firefox braucht für die Multi-Tab-Prüfung (drei Tabs plus IndexedDB-Abfragen)
// mehr Zeit als das Standardlimit; die Wartezeit ist im Protokoll der CI belegt.
test.setTimeout(90_000);

test.beforeEach(async ({ context }) => {
  await context.route("https://static.cloudflareinsights.com/**", route =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await context.addInitScript(() => localStorage.setItem("social-media-creator-locale", "de"));
});

test("another tab cannot overwrite or delete the session and restores old data after handoff", async ({ page, context }) => {
  await page.goto("/");
  await page.getByLabel("Beschreibung", { exact: true }).fill("Entwurf für morgen");
  await expect.poll(() => page.evaluate(async () => {
    const request = indexedDB.open("smc-session", 1);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<boolean>((resolve, reject) => {
        const tx = db.transaction("snapshots", "readwrite");
        const store = tx.objectStore("snapshots");
        const read = store.get("photoPost");
        let found = false;
        read.onsuccess = () => {
          if (!read.result) return;
          found = true;
          store.put({ ...read.result, savedAt: Date.now() - 48 * 60 * 60 * 1000 }, "photoPost");
        };
        tx.oncomplete = () => resolve(found);
        tx.onerror = tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  })).toBe(true);

  const second = await context.newPage();
  await second.goto("/");
  await expect(second.getByRole("status")).toContainText("anderen Registerkarte");
  await expect(second.getByLabel("Beschreibung", { exact: true })).toHaveCount(0);
  await expect(second.getByRole("button", { name: "Daten löschen", exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Beschreibung", { exact: true })).toHaveValue("Entwurf für morgen");
  const privacy = await context.newPage();
  await privacy.goto("/de/datenschutz");
  await expect(privacy.getByRole("heading", { level: 1, name: "Datenschutz", exact: true })).toBeVisible();
  await expect(page.getByLabel("Beschreibung", { exact: true })).toHaveValue("Entwurf für morgen");
  await privacy.close();
  await page.close();
  await expect(second.getByLabel("Beschreibung", { exact: true })).toHaveValue("Entwurf für morgen");
  const caption = second.getByLabel("Beschreibung", { exact: true });
  const savedAt = () => second.evaluate(async () => {
    const request = indexedDB.open("smc-session", 1);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<number>((resolve, reject) => {
        const read = db.transaction("snapshots").objectStore("snapshots").get("photoPost");
        read.onsuccess = () => resolve(read.result?.savedAt ?? 0);
        read.onerror = () => reject(read.error);
      });
    } finally { db.close(); }
  });

  const previousSave = await savedAt();
  await caption.fill("Sicher weiterbearbeitet");
  await expect.poll(savedAt).toBeGreaterThan(previousSave);
  await second.locator("html").evaluate((html) => {
    html.setAttribute("data-before-editor-reload", "");
    // Schedule a browser reload after evaluation returns to avoid Firefox's reload response error.
    window.setTimeout(() => window.location.reload(), 0);
  });
  await expect(second.locator("html:not([data-before-editor-reload])")).toHaveCount(1);
  await expect(caption).toHaveValue("Sicher weiterbearbeitet");

  const restoredSave = await savedAt();
  await caption.fill("Nach dem Neuladen gespeichert");
  await expect.poll(savedAt).toBeGreaterThan(restoredSave);
});

test("messenger draft survives a format switch and reset requires confirmation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Messenger-Chat", exact: true }).click();
  const text = page.getByLabel("Nachrichtentext", { exact: true });
  await text.fill("Nicht hinzugefügter Text");
  await page.getByRole("tab", { name: "Mikroblog", exact: true }).click();
  await page.getByRole("tab", { name: "Messenger-Chat", exact: true }).click();
  await expect(text).toHaveValue("Nicht hinzugefügter Text");
  await expect(page.getByText("Der Entwurf bleibt beim Formatwechsel erhalten.", { exact: false })).toBeVisible();
  page.once("dialog", dialog => dialog.dismiss());
  await page.getByRole("button", { name: "Zurücksetzen", exact: true }).click();
  await expect(text).toHaveValue("Nicht hinzugefügter Text");
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Zurücksetzen", exact: true }).click();
  await expect(text).toHaveValue("");
});
