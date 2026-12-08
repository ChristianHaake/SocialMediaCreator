import { expect, test, type Page } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";


test.beforeEach(async ({ context }) => {
  await context.route("https://static.cloudflareinsights.com/**", route => route.fulfill({ contentType: "application/javascript", body: "" }));
});

// A byte-backed session record is what some WebKit versions force the app to
// write when IndexedDB rejects Blob values. A rollback must not lose it.
async function storedBytes(page: Page) {
  return page.evaluate(
    () =>
      new Promise<number[] | null>((resolve, reject) => {
        const request = indexedDB.open("smc-session", 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = async () => {
          const db = request.result;
          const entry = db
            .transaction("snapshots", "readonly")
            .objectStore("snapshots")
            .get("photoPost");
          entry.onerror = () => {
            db.close();
            reject(entry.error);
          };
          entry.onsuccess = async () => {
            const record = entry.result;
            const bytes = record?.bytes ?? (await record?.blob?.arrayBuffer());
            db.close();
            resolve(bytes ? Array.from(new Uint8Array(bytes)) : null);
          };
        };
      }),
  );
}

function captionOf(bytes: number[] | null) {
  if (!bytes) return "";
  const manifest = JSON.parse(
    strFromU8(unzipSync(new Uint8Array(bytes))["project.json"]),
  );
  return manifest.config.data.posts[0].caption;
}

// Rewrite the stored record so it carries bytes instead of a blob, like a
// WebKit browser that refuses Blob values in IndexedDB.
async function convertToByteBacked(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("smc-session", 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = async () => {
          const db = request.result;
          const read = db
            .transaction("snapshots", "readonly")
            .objectStore("snapshots")
            .get("photoPost");
          read.onerror = () => {
            db.close();
            reject(read.error);
          };
          read.onsuccess = async () => {
            const record = read.result;
            const bytes = record?.bytes ?? (await record?.blob?.arrayBuffer());
            if (!bytes) {
              db.close();
              reject(new Error("no stored snapshot"));
              return;
            }
            const transaction = db.transaction("snapshots", "readwrite");
            transaction.objectStore("snapshots").put(
              { bytes, savedAt: Date.now() },
              "photoPost",
            );
            transaction.oncomplete = () => {
              db.close();
              resolve();
            };
            transaction.onerror = () => {
              db.close();
              reject(transaction.error);
            };
          };
        };
      }),
  );
}

test("restores a byte-backed session and saves the next edit", async ({
  page,
  context,
}) => {
  await context.addInitScript(() =>
    localStorage.setItem("social-media-creator-locale", "de"),
  );
  await page.goto("/");

  // The app writes its own autosave, then the record is stored byte-only.
  await page.getByLabel("Beschreibung").fill("Gesicherter Entwurf");
  await expect
    .poll(async () => captionOf(await storedBytes(page)))
    .toBe("Gesicherter Entwurf");
  await convertToByteBacked(page);

  await page.close();
  const reopened = await context.newPage();
  await reopened.goto("/");
  await expect(reopened.getByLabel("Beschreibung")).toHaveValue(
    "Gesicherter Entwurf",
  );

  await reopened.getByLabel("Beschreibung").fill("Nach Rollback bearbeitet");
  await expect
    .poll(async () => captionOf(await storedBytes(reopened)))
    .toBe("Nach Rollback bearbeitet");
});
