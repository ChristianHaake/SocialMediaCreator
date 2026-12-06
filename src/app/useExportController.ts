import { useRef, useState, type RefObject } from "react";
import { isStandaloneMode } from "../shared/lib/downloads";
import { hasExportConsent, storeExportConsent } from "../shared/lib/exportConsent";
import type { ExportFormat, ImageExportFormat } from "../shared/lib/exportImage";
import type { ModuleType } from "../domain/types";
import type { TranslationKey } from "../i18n/de";

export interface ExportControllerConfig {
  previewRef: RefObject<HTMLElement | null>;
  activeModule: ModuleType;
  locale: import("../domain/types").Locale;
  t: (key: TranslationKey) => string;
}

export function useExportController({
  previewRef,
  activeModule,
  locale,
  t,
}: ExportControllerConfig) {
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [pendingExport, setPendingExport] = useState<ExportFormat | null>(null);
  const [exportConsentRequired, setExportConsentRequired] = useState(false);
  const inFlightExport = useRef<Promise<void>>(Promise.resolve());

  function requestExport(format: ExportFormat) {
    if (exporting) return;
    setExportConsentRequired(!hasExportConsent());
    setPendingExport(format);
  }

  function confirmExport() {
    if (!pendingExport) return;
    if (exportConsentRequired) storeExportConsent();

    const format = pendingExport;
    setPendingExport(null);
    inFlightExport.current =
      format === "pdf" ? performPdfExport() : performImageExport(format);
  }

  function cancelExport() {
    setPendingExport(null);
  }

  async function performImageExport(format: ImageExportFormat) {
    // Capture the element now: the user may switch module while the export
    // chunk loads, and the old module's name and marker must match its DOM.
    const element = previewRef.current;
    if (!element || exporting) return;

    setExportError(null);
    setExporting(format);
    try {
      const { exportElementAsImage } = await import("../shared/lib/exportImage");
      await exportElementAsImage(
        element,
        format,
        activeModule === "photoPost"
          ? "social-media-creator-foto-post"
          : activeModule === "messenger"
            ? "social-media-creator-messenger-chat"
            : "social-media-creator-mikroblog",
        activeModule,
      );
    } catch (error) {
      console.error("[Export] Image export failed", {
        format,
        module: activeModule,
        standalone: isStandaloneMode(),
        swController: !!navigator.serviceWorker?.controller,
        error,
      });
      setExportError(t("app.imageExportError"));
    } finally {
      setExporting(null);
    }
  }

  async function performPdfExport() {
    // Capture the element now: the user may switch module while the export
    // chunk loads, and the old module's name and marker must match its DOM.
    const element = previewRef.current;
    if (!element || exporting) return;
    setExportError(null);
    setExporting("pdf");
    try {
      const { exportElementAsPdf } = await import("../shared/lib/exportImage");
      await exportElementAsPdf(
        element,
        activeModule === "photoPost"
          ? "social-media-creator-foto-post"
          : activeModule === "messenger"
            ? "social-media-creator-messenger-chat"
            : "social-media-creator-mikroblog",
        activeModule,
        locale,
      );
    } catch (error) {
      console.error("[Export] PDF export failed", {
        module: activeModule,
        standalone: isStandaloneMode(),
        swController: !!navigator.serviceWorker?.controller,
        error,
      });
      setExportError(t("app.pdfExportError"));
    } finally {
      setExporting(null);
    }
  }

  return {
    exporting,
    exportError,
    setExportError,
    pendingExport,
    exportConsentRequired,
    requestExport,
    confirmExport,
    cancelExport,
    waitForExport: () => inFlightExport.current,
  };
}
