import { expect, test, type Page } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import { pickExportFormat } from "./export-menu";

async function solidPng(page: Page, color: string, cropped = false) {
  const data = await page.evaluate(
    ({ fill, cropped }) => {
      const canvas = document.createElement("canvas");
      canvas.width = cropped ? 768 : 256;
      canvas.height = 256;
      const context = canvas.getContext("2d")!;
      context.fillStyle = cropped ? "#0000ff" : fill;
      context.fillRect(0, 0, canvas.width, 256);
      if (cropped) {
        context.fillStyle = fill;
        context.fillRect(256, 0, 256, 256);
      }
      return canvas.toDataURL("image/png").split(",")[1];
    },
    { fill: color, cropped },
  );
  return Buffer.from(data, "base64");
}

// jsPDF embeds the rasterized pages as DCT/JPEG image streams. Inspect those
// actual PDF bytes, not a separate PNG export or the download's file size.
function pdfPageImages(bytes: Buffer) {
  const text = bytes.toString("latin1");
  const images: string[] = [];
  const objects = /\d+ 0 obj\s*<<[\s\S]*?>>\s*stream\r?\n/g;
  for (const match of text.matchAll(objects)) {
    if (
      !/\/Subtype\s*\/Image\b/.test(match[0]) ||
      !/\/Filter\s*\/DCTDecode\b/.test(match[0])
    )
      continue;
    const length = Number(match[0].match(/\/Length\s+(\d+)/)?.[1]);
    if (!length) throw new Error("PDF image stream has no direct length.");
    const start = match.index! + match[0].length;
    images.push(bytes.subarray(start, start + length).toString("base64"));
  }
  return images;
}

async function pdfPixelCounts(page: Page, pages: string[]) {
  return page.evaluate(async (images) => {
    const counts = { red: 0, green: 0, blue: 0, greenShapeRatio: 0 };
    let greenBounds: {
      left: number;
      top: number;
      right: number;
      bottom: number;
    } | null = null;
    for (const data of images) {
      const image = new Image();
      image.src = `data:image/jpeg;base64,${data}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d", { willReadFrequently: true })!;
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(
        0,
        0,
        canvas.width,
        canvas.height,
      ).data;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] > 210 && pixels[i + 1] < 45 && pixels[i + 2] < 45)
          counts.red++;
        if (pixels[i] < 45 && pixels[i + 1] > 210 && pixels[i + 2] < 45) {
          counts.green++;
          const x = (i / 4) % canvas.width,
            y = Math.floor(i / 4 / canvas.width);
          greenBounds = greenBounds
            ? {
                left: Math.min(greenBounds.left, x),
                top: Math.min(greenBounds.top, y),
                right: Math.max(greenBounds.right, x),
                bottom: Math.max(greenBounds.bottom, y),
              }
            : { left: x, top: y, right: x, bottom: y };
        }
        if (pixels[i] < 45 && pixels[i + 1] < 45 && pixels[i + 2] > 210)
          counts.blue++;
      }
    }
    if (greenBounds)
      counts.greenShapeRatio =
        counts.green /
        ((greenBounds.right - greenBounds.left + 1) *
          (greenBounds.bottom - greenBounds.top + 1));
    return counts;
  }, pages);
}

for (const blockForeignObject of [false, true]) {
  test(`PDF contains pending-upload pixels${blockForeignObject ? " without SVG foreignObject painting" : ""}`, async ({
    page,
  }, testInfo) => {
    await page.route("https://static.cloudflareinsights.com/**", (route) =>
      route.fulfill({ contentType: "text/javascript", body: "" }),
    );
    await page.addInitScript(() => {
      localStorage.setItem("social-media-creator-locale", "de");
      localStorage.setItem(
        "social-media-creator-export-consent",
        JSON.stringify({ version: 1, acceptedAt: "2026-06-12T00:00:00.000Z" }),
      );
      const original = window.fetch;
      window.fetch = async (...args) => {
        if (typeof args[0] === "string" && args[0].startsWith("blob:"))
          await new Promise((resolve) => setTimeout(resolve, 120));
        return original(...args);
      };
    });
    if (blockForeignObject)
      await page.addInitScript(() => {
        const original = CanvasRenderingContext2D.prototype.drawImage;
        CanvasRenderingContext2D.prototype.drawImage = function (
          this: CanvasRenderingContext2D,
          ...args: Parameters<typeof original>
        ) {
          const image = args[0];
          // Model the upstream iOS failure at its SVG-to-canvas boundary. Native
          // image/canvas draws still work, as do the ordinary SVG interface icons.
          if (
            image instanceof HTMLImageElement &&
            image.src.startsWith("data:image/svg+xml") &&
            decodeURIComponent(image.src).includes("foreignObject")
          )
            return;
          return original.apply(this, args);
        } as typeof original;
      });
    await page.goto("/");
    await page
      .locator("#profile-image")
      .setInputFiles({
        name: "green.png",
        mimeType: "image/png",
        buffer: await solidPng(page, "#00ff00"),
      });
    await page.evaluate(() => {
      const original = Blob.prototype.arrayBuffer;
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      Object.assign(window, { releasePdfUpload: release });
      Blob.prototype.arrayBuffer = async function () {
        await gate;
        return original.call(this);
      };
    });
    await page
      .locator("#post-image")
      .setInputFiles({
        name: "red.png",
        mimeType: "image/png",
        buffer: await solidPng(page, "#ff0000", true),
      });
    await expect(page.locator("#post-image")).toBeDisabled();
    if (blockForeignObject) {
      await page.evaluate(() =>
        (
          window as typeof window & { releasePdfUpload: () => void }
        ).releasePdfUpload(),
      );
      await expect(page.locator(".photo-post__media img")).toBeVisible();
    }
    await pickExportFormat(page, "PDF");
    if (!blockForeignObject) {
      await expect(page.getByRole("dialog")).not.toBeVisible();
      await page.evaluate(() =>
        (
          window as typeof window & { releasePdfUpload: () => void }
        ).releasePdfUpload(),
      );
    }
    const download = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Export fortsetzen", exact: true })
      .click();
    const file = await download;
    const artifact = testInfo.outputPath("uploaded-images.pdf");
    await file.saveAs(artifact);
    const pages = pdfPageImages(await readFile(artifact));
    expect(pages.length).toBeGreaterThan(0);
    await writeFile(
      testInfo.outputPath("pdf-page-1.jpg"),
      Buffer.from(pages[0], "base64"),
    );
    const counts = await pdfPixelCounts(page, pages);
    expect(counts.red, JSON.stringify(counts)).toBeGreaterThan(10_000);
    expect(counts.green, JSON.stringify(counts)).toBeGreaterThan(100);
    expect(
      counts.greenShapeRatio,
      "round profile images must not become square",
    ).toBeLessThan(0.9);
    expect(
      counts.blue,
      "object-fit: cover must crop the blue side strips",
    ).toBeLessThan(100);
  });
}

for (const [moduleName, input] of [
  ["Messenger-Chat", "#messenger-profile-image-left"],
  ["Mikroblog", "#microblog-profile-image"],
]) {
  test(`${moduleName} PDF includes uploaded profile pixels`, async ({
    page,
  }, testInfo) => {
    await page.route("https://static.cloudflareinsights.com/**", (route) =>
      route.fulfill({ contentType: "text/javascript", body: "" }),
    );
    await page.addInitScript(() => {
      localStorage.setItem("social-media-creator-locale", "de");
      localStorage.setItem(
        "social-media-creator-export-consent",
        JSON.stringify({ version: 1, acceptedAt: "2026-06-12T00:00:00.000Z" }),
      );
    });
    await page.goto("/");
    await page.getByRole("tab", { name: moduleName }).click();
    await page
      .locator(input)
      .setInputFiles({
        name: "green.png",
        mimeType: "image/png",
        buffer: await solidPng(page, "#00ff00"),
      });
    await pickExportFormat(page, "PDF");
    const download = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Export fortsetzen", exact: true })
      .click();
    const artifact = testInfo.outputPath("uploaded-profile.pdf");
    await (await download).saveAs(artifact);
    const pages = pdfPageImages(await readFile(artifact));
    expect(pages.length).toBeGreaterThan(0);
    await writeFile(
      testInfo.outputPath("pdf-page-1.jpg"),
      Buffer.from(pages[0], "base64"),
    );
    const counts = await pdfPixelCounts(page, pages);
    expect(counts.green, JSON.stringify(counts)).toBeGreaterThan(100);
  });
}
