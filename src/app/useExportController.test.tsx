import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, expect, it, vi } from "vitest";
import type { ModuleType } from "../domain/types";
import { getTranslation, LocaleProvider, useTranslation } from "../i18n";
import { storeExportConsent } from "../shared/lib/exportConsent";
import type { ExportSnapshot } from "../shared/lib/exportSnapshot";
import { trackImageUpload } from "../shared/lib/imageUploadWork";
import { ExportNoticeDialog } from "./components/ExportNoticeDialog";
import { useExportController } from "./useExportController";

const { finishImport, importGate, exportElementAsImage } = vi.hoisted(() => {
  let finishImport!: () => void;
  const importGate = new Promise<void>((resolve) => {
    finishImport = resolve;
  });
  return { finishImport, importGate, exportElementAsImage: vi.fn() };
});

vi.mock("../shared/lib/exportImage", async () => {
  await importGate;
  return { exportElementAsImage, exportElementAsPdf: vi.fn() };
});

function ExportHarness({ activeModule }: { activeModule: ModuleType }) {
  const previewRef = useRef<HTMLDivElement>(null);
  const { t, locale } = useTranslation();
  const controller = useExportController({ activeModule, locale, previewRef, t });

  return (
    <>
      <div ref={previewRef}>
        {activeModule}
        {activeModule === "photoPost" && <img alt="" src="blob:old-photo" />}
      </div>
      <button type="button">Other action</button>
      <div aria-label="Export actions" ref={controller.exportFocusRef} tabIndex={-1}>
        <button
          disabled={controller.exporting !== null}
          onClick={(event) => controller.requestExport("png", event.currentTarget)}
          type="button"
        >
          PNG
        </button>
      </div>
      <div role="status">{controller.exportCompleted ? "Export complete" : ""}</div>
      <ExportNoticeDialog
        format={controller.pendingExport}
        onCancel={controller.cancelExport}
        onConfirm={controller.confirmExport}
        open={controller.pendingExport !== null}
        requiresConsent={controller.exportConsentRequired}
      />
    </>
  );
}

function harness(activeModule: ModuleType) {
  return (
    <LocaleProvider>
      <ExportHarness activeModule={activeModule} />
    </LocaleProvider>
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

it("exports the original content, image and dimensions after a module switch during import", async () => {
  storeExportConsent();
  localStorage.setItem("social-media-creator-locale", "de");
  const fetchImage = vi.fn(async () => ({
    ok: true,
    blob: async () => new Blob(["old photo"], { type: "image/png" }),
  }));
  vi.stubGlobal("fetch", fetchImage);
  const { rerender } = render(harness("photoPost"));
  const preview = screen.getByText("photoPost");
  Object.defineProperty(preview, "offsetWidth", { configurable: true, value: 520 });
  exportElementAsImage.mockImplementationOnce(async (snapshot: ExportSnapshot) => {
    await snapshot.imagesReady;
    expect(snapshot.content).toHaveTextContent("photoPost");
    expect(snapshot.contentWidth).toBe(520);
    expect(snapshot.content.querySelector("img")).toHaveAttribute(
      "src",
      "data:image/png;base64,b2xkIHBob3Rv",
    );
  });

  const trigger = screen.getByRole("button", { name: "PNG" });
  screen.getByRole("button", { name: "Other action" }).focus();
  fireEvent.click(trigger);
  const dialog = screen.getByRole("dialog");
  expect(dialog).toContainElement(document.activeElement as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: getTranslation("de", "export.continue") }));

  expect(fetchImage).toHaveBeenCalledWith("blob:old-photo");
  expect(trigger).toBeDisabled();
  expect(screen.getByLabelText("Export actions")).toHaveFocus();
  rerender(harness("messenger"));
  expect(screen.getByText("messenger")).toBe(preview);
  expect(exportElementAsImage).not.toHaveBeenCalled();

  await act(async () => finishImport());
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Export complete"));
  expect(exportElementAsImage).toHaveBeenCalledWith(
    expect.anything(),
    "png",
    "social-media-creator-foto-post",
    "photoPost",
  );
  expect(trigger).toHaveFocus();
});

it("restores pointer focus after the dialog is cancelled", () => {
  render(harness("photoPost"));
  const trigger = screen.getByRole("button", { name: "PNG" });
  screen.getByRole("button", { name: "Other action" }).focus();
  fireEvent.click(trigger);
  const dialog = screen.getByRole("dialog");
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(dialog).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});

it("waits for an in-progress upload before offering export confirmation", async () => {
  let finish!: () => void;
  trackImageUpload(new Promise<void>((resolve) => { finish = resolve; }));
  render(harness("photoPost"));
  const trigger = screen.getByRole("button", { name: "PNG" });
  fireEvent.click(trigger);
  expect(trigger).toBeDisabled();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await act(async () => finish());
  expect(screen.getByRole("dialog")).toBeVisible();
});

it("cancels the pending export request if the module changes while uploading", async () => {
  let finish!: () => void;
  trackImageUpload(new Promise<void>((resolve) => { finish = resolve; }));
  const { rerender } = render(harness("photoPost"));
  fireEvent.click(screen.getByRole("button", { name: "PNG" }));
  rerender(harness("messenger"));
  await act(async () => finish());
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "PNG" })).toBeEnabled();
});
