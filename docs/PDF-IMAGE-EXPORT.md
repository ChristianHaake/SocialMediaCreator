# PDF image export

The PDF exporter renders the frozen preview through html2canvas's native canvas
renderer (`foreignObjectRendering: false`). It does not send the complete page
through an SVG `foreignObject`. The upstream html-to-image issue
[#361](https://github.com/bubkoo/html-to-image/issues/361) documents intermittent
missing raster images on iOS/Safari. PNG/JPG keep the existing html-to-image path.

Before the export confirmation opens, pending file uploads finish decoding and
commit their image state. A module change during that wait cancels the request.
After confirmation, the snapshot retains the chosen content and reads its blob
URLs immediately, preserving the existing module-switch/lazy-import behavior.

PDF preparation waits for image decoding, rather than treating `load` alone as
decoded pixels. A failed image read/decode aborts PDF creation and shows the
existing localized error; it no longer silently produces a PDF without that
image. Only the detached export snapshot is modified.

html2canvas does not implement `object-fit`. Visible snapshot images are first
painted into native canvases with the original content dimensions, cover crop,
object position and rounded clipping. Computed layout/borders are retained.
This preserves media crop and circular avatars without relying on raster images
inside SVG. DOM overlays, captions and the simulation labels remain in the page
renderer. The final PDF remains a raster PDF with the existing pagination,
metadata and per-page simulation footer; it is not a tagged accessible PDF.
Canvas text/shadow rasterization can differ from PNG/JPG rendering.

## Verification

`tests/e2e/pdf-images.spec.ts` reads the JPEG streams actually embedded in the
PDF. It decodes those bytes and checks uploaded red media and green profile
pixels, the absence of blue side strips after cover cropping, and round avatar
geometry. It covers Photo Post, Messenger and Microblog. Downloads and extracted
page JPEGs are retained under the test's output directory for inspection.

Two controlled regressions are covered: a file whose byte read is still pending
when PDF is requested, and a simulated failure to paint SVG foreignObject image
captures. Running these cases against the previous controller/export renderer
failed respectively at premature confirmation and at zero uploaded-image pixels.
Ordinary cold exports already passed in the installed desktop WebKit; that is
not a reproduction of every physical iPad failure.

Source checks use Node 22. Tests also cover failed-image rejection, upload waiting,
module-change cancellation and the existing export snapshot behavior. The browser
checks run in Chromium and Playwright WebKit. Existing PNG/JPG, archive-image,
carousel-PNG and PDF/offline checks remain in the export regression run; the
existing WebKit service-worker offline-emulation skip is unchanged.

## Physical device acceptance

A real iPad/Safari test is still required: upload a photo from Files and Photos,
start PDF export immediately after selecting the file, then open the downloaded
PDF and check the photo, profile picture, crop, captions and simulation label.
Repeat portrait/landscape, carousel images and an installed PWA if used. Record
model, iPadOS/Safari version and result. Playwright WebKit and the deterministic
foreignObject fault injection do not constitute this device acceptance.

References: [html2canvas options](https://html2canvas.hertzen.com/configuration),
[supported CSS](https://html2canvas.hertzen.com/features/),
[image.decode()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode).
