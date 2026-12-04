import { expect, test } from "@playwright/test";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { defaultPhotoPost } from "../../src/domain/types";

test("restores a byte-backed Stage session and saves the next edit", async ({ page, context }) => {
  await context.addInitScript(() => localStorage.setItem("social-media-creator-locale", "de"));
  await page.goto("/");
  const project = structuredClone(defaultPhotoPost);
  project.posts[0].caption = "Gesicherter Stage-Entwurf";
  const archive = zipSync({
    "project.json": strToU8(JSON.stringify({
      format: "social-media-creator-project",
      version: 1,
      config: {
        format: "social-media-creator-config",
        version: 6,
        locale: "en",
        module: "photoPost",
        data: project,
      },
      media: [],
    })),
  });
  await page.evaluate((data) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("smc-session", 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction("snapshots", "readwrite");
      transaction.objectStore("snapshots").put({
        bytes: new Uint8Array(data).buffer,
        savedAt: Date.now(),
      }, "photoPost");
      transaction.oncomplete = () => { db.close(); resolve(); };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
    };
  }), Array.from(archive));

  const reopened = await context.newPage();
  await reopened.goto("/");
  await expect(reopened.getByLabel("Beschreibung")).toHaveValue("Gesicherter Stage-Entwurf");
  await reopened.getByLabel("Beschreibung").fill("Nach Rollback bearbeitet");
  await expect.poll(async () => {
    const data = await reopened.evaluate(() => new Promise<number[] | null>((resolve, reject) => {
      const request = indexedDB.open("smc-session", 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const entry = db.transaction("snapshots", "readonly").objectStore("snapshots").get("photoPost");
        entry.onerror = () => { db.close(); reject(entry.error); };
        entry.onsuccess = async () => {
          const record = entry.result;
          const bytes = record?.bytes ?? await record?.blob?.arrayBuffer();
          db.close();
          resolve(bytes ? Array.from(new Uint8Array(bytes)) : null);
        };
      };
    }));
    if (!data) return "";
    const manifest = JSON.parse(strFromU8(unzipSync(new Uint8Array(data))["project.json"]));
    return manifest.config.data.posts[0].caption;
  }).toBe("Nach Rollback bearbeitet");
});
