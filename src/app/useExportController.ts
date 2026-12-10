import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { isStandaloneMode } from "../shared/lib/downloads";
import { hasExportConsent, storeExportConsent } from "../shared/lib/exportConsent";
import { captureExportSnapshot } from "../shared/lib/exportSnapshot";
import { hasPendingImageUploads, waitForImageUploads } from "../shared/lib/imageUploadWork";
import type { ExportFormat } from "../shared/lib/exportImage";
import type { Locale, ModuleType } from "../domain/types";
import type { TranslationKey } from "../i18n/de";

export interface ExportControllerConfig {
  previewRef: RefObject<HTMLElement | null>;
  activeModule: ModuleType;
  locale: Locale;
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
  const [exportCompleted, setExportCompleted] = useState(false);
  const [pendingExport, setPendingExport] = useState<ExportFormat | null>(null);
  const [exportConsentRequired, setExportConsentRequired] = useState(false);
  const inFlightExport = useRef<Promise<void>>(Promise.resolve());
  const exportTrigger = useRef<HTMLElement | null>(null);
  const exportFocusRef = useRef<HTMLDivElement>(null);
  const preparingExport = useRef(false);
  const currentModule = useRef(activeModule);
  useLayoutEffect(() => { currentModule.current = activeModule; }, [activeModule]);

  useLayoutEffect(() => {
    if (pendingExport || !exportTrigger.current) return;

    const fallback = exportFocusRef.current;
    if (exporting) {
      fallback?.focus({ preventScroll: true });
      return;
    }

    const trigger = exportTrigger.current;
    exportTrigger.current = null;
    const activeElement = document.activeElement;
    if (activeElement !== document.body && activeElement !== fallback) return;

    trigger.focus({ preventScroll: true });
    if (document.activeElement !== trigger) {
      fallback?.focus({ preventScroll: true });
    }
  }, [exporting, pendingExport]);

  async function requestExport(format: ExportFormat, trigger?: HTMLButtonElement) {
    if (exporting || pendingExport || preparingExport.current) return;
    exportTrigger.current =
      trigger ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    exportTrigger.current?.focus({ preventScroll: true });
    if (hasPendingImageUploads()) {
      preparingExport.current = true;
      setExporting(format);
      await waitForImageUploads();
      preparingExport.current = false;
      setExporting(null);
      // Changing modules while the file is decoded cancels this request. A
      // later confirmation must never capture another module under this name.
      if (currentModule.current !== activeModule) return;
    }
    setExportConsentRequired(!hasExportConsent());
    setPendingExport(format);
  }

  function confirmExport() {
    if (!pendingExport) return;
    if (exportConsentRequired) storeExportConsent();

    setPendingExport(null);
    inFlightExport.current = performExport(pendingExport);
  }

  function cancelExport() {
    setPendingExport(null);
  }

  async function performExport(format: ExportFormat) {
    const element = previewRef.current;
    if (!element || exporting) return;

    setExportError(null);
    setExportCompleted(false);
    setExporting(format);
    try {
      const snapshot = captureExportSnapshot(element, { requireImages: format === "pdf" });
      const { exportElementAsImage, exportElementAsPdf } = await import(
        "../shared/lib/exportImage"
      );
      const fileName =
        activeModule === "photoPost"
          ? "social-media-creator-foto-post"
          : activeModule === "messenger"
            ? "social-media-creator-messenger-chat"
            : "social-media-creator-mikroblog";

      if (format === "pdf") {
        await exportElementAsPdf(snapshot, fileName, activeModule, locale);
      } else {
        await exportElementAsImage(snapshot, format, fileName, activeModule);
      }
      setExportCompleted(true);
    } catch (error) {
      console.error("[Export] Export failed", {
        format,
        module: activeModule,
        standalone: isStandaloneMode(),
        swController: !!navigator.serviceWorker?.controller,
        error,
      });
      setExportError(t(format === "pdf" ? "app.pdfExportError" : "app.imageExportError"));
    } finally {
      setExporting(null);
    }
  }

  return {
    exporting,
    exportError,
    setExportError,
    exportCompleted,
    exportFocusRef,
    pendingExport,
    exportConsentRequired,
    requestExport,
    confirmExport,
    cancelExport,
    waitForExport: () => inFlightExport.current,
  };
}
