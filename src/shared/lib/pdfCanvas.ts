import html2canvas from "html2canvas";

/** Freeze image pixels before html2canvas clones the DOM. Its canvas renderer
 * avoids WebKit's intermittent raster-image loss inside SVG foreignObject.
 * Baking object-fit here is necessary: html2canvas does not implement it. */
function freezeVisibleImages(element: HTMLElement, scale: number) {
  for (const image of element.querySelectorAll<HTMLImageElement>("img[src]")) {
    const box = image.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    if (!image.complete || !image.naturalWidth || !image.naturalHeight) {
      throw new Error("PDF image is not ready to render.");
    }
    const style = getComputedStyle(image);
    const width =
      box.width -
      parseFloat(style.borderLeftWidth) -
      parseFloat(style.borderRightWidth) -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight);
    const height =
      box.height -
      parseFloat(style.borderTopWidth) -
      parseFloat(style.borderBottomWidth) -
      parseFloat(style.paddingTop) -
      parseFloat(style.paddingBottom);
    if (width <= 0 || height <= 0) continue;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil(width * scale));
    canvas.height = Math.max(1, Math.ceil(height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("PDF image canvas is unavailable.");
    const fit = style.objectFit;
    const ratio =
      fit === "cover"
        ? Math.max(width / image.naturalWidth, height / image.naturalHeight)
        : Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const fittedRatio =
      fit === "none" ? 1 : fit === "scale-down" ? Math.min(1, ratio) : ratio;
    const drawWidth = fit === "fill" ? width : image.naturalWidth * fittedRatio;
    const drawHeight =
      fit === "fill" ? height : image.naturalHeight * fittedRatio;
    // All app image slots use centered object-fit: cover; preserve ordinary
    // percentage object-position values as well, rather than stretching media.
    const position = style.objectPosition.split(" ");
    const offset = (value: string | undefined, free: number) =>
      value?.endsWith("%")
        ? (free * parseFloat(value)) / 100
        : value?.endsWith("px")
          ? parseFloat(value)
          : free / 2;
    context.scale(canvas.width / width, canvas.height / height);
    // html2canvas paints canvas pixels without applying the replaced element's
    // border-radius. Bake that clip too, so circular avatars stay circular.
    const radius = (value: string) =>
      Math.min(
        width / 2,
        height / 2,
        Math.max(
          0,
          parseFloat(value) * (value.includes("%") ? width / 100 : 1) -
            parseFloat(style.borderLeftWidth),
        ),
      );
    const [tl, tr, br, bl] = [
      style.borderTopLeftRadius,
      style.borderTopRightRadius,
      style.borderBottomRightRadius,
      style.borderBottomLeftRadius,
    ].map(radius);
    context.beginPath();
    context.moveTo(tl, 0);
    context.lineTo(width - tr, 0);
    context.arcTo(width, 0, width, tr, tr);
    context.lineTo(width, height - br);
    context.arcTo(width, height, width - br, height, br);
    context.lineTo(bl, height);
    context.arcTo(0, height, 0, height - bl, bl);
    context.lineTo(0, tl);
    context.arcTo(0, 0, tl, 0, tl);
    context.closePath();
    context.clip();
    context.drawImage(
      image,
      offset(position[0], width - drawWidth),
      offset(position[1], height - drawHeight),
      drawWidth,
      drawHeight,
    );
    // Preserve computed layout and borders even when an app selector targets
    // img specifically. Only the detached export snapshot is changed.
    for (let index = 0; index < style.length; index += 1) {
      const property = style.item(index);
      canvas.style.setProperty(property, style.getPropertyValue(property));
    }
    canvas.style.objectFit = "fill";
    image.replaceWith(canvas);
  }
}

export function renderPdfCanvas(
  element: HTMLElement,
  options: { backgroundColor: string; pixelRatio: number },
) {
  // Keep the per-edge limit html-to-image applied, in addition to the shared
  // 16-megapixel budget. html2canvas does not scale oversized canvases itself.
  const scale = Math.min(
    options.pixelRatio,
    16_384 / Math.max(1, element.offsetWidth),
    16_384 / Math.max(1, element.offsetHeight),
  );
  freezeVisibleImages(element, scale);
  return html2canvas(element, {
    backgroundColor: options.backgroundColor,
    scale,
    foreignObjectRendering: false,
    logging: false,
    // The export frame is fixed at the document origin, independent of the
    // user's current editor scroll position (including iOS visual scrolling).
    scrollX: 0,
    scrollY: 0,
  });
}
