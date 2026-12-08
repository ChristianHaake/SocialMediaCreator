function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Image could not be converted to a data URL."));
      }
    };
    reader.onerror = () => reject(new Error("Image could not be read."));
    reader.readAsDataURL(blob);
  });
}

async function inlineImageSource(source: string) {
  const response = await fetch(source);
  if (!response.ok) {
    throw new Error(`Image request failed with status ${response.status}.`);
  }
  return blobToDataUrl(await response.blob());
}

function getExportContentWidth(source: HTMLElement) {
  const content =
    source.querySelector<HTMLElement>(
      ".photo-feed, .messenger-preview, .microblog-feed",
    ) ?? source;
  const measured = content.getBoundingClientRect().width || content.offsetWidth;
  return Math.max(280, Math.ceil(measured || 430));
}

export interface ExportSnapshot {
  content: HTMLElement;
  contentWidth: number;
  imagesReady: Promise<void>;
}

export function captureExportSnapshot(source: HTMLElement): ExportSnapshot {
  const contentWidth = getExportContentWidth(source);
  const content = source.cloneNode(true) as HTMLElement;
  const sourceImages = source.querySelectorAll("img");
  const images = Array.from(content.querySelectorAll("img"));

  // Start reading blob URLs while the live preview still owns them. Gallery
  // changes or module switches can revoke those URLs during the lazy import.
  const imagesReady = Promise.all(
    images.map(async (image, index) => {
      const original = sourceImages[index];
      const url = original.currentSrc || original.src;
      image.removeAttribute("srcset");
      if (!url) return;
      try {
        image.src = url.startsWith("data:") ? url : await inlineImageSource(url);
      } catch (error) {
        image.removeAttribute("src");
        console.warn("[Export] Skipped an image that failed to load", error);
      }
    }),
  ).then(() => undefined);

  return { content, contentWidth, imagesReady };
}
