import { useRef, useState, type ChangeEvent, type MutableRefObject } from "react";
import { flushSync } from "react-dom";
import type { ModuleType, PhotoPostState, MessengerState, MicroblogState, PhotoPostImages, MessengerImages, MicroblogImages } from "../domain/types";
import { ConfigFileError, readConfigFile } from "../shared/lib/configFiles";
import type { ProjectArchiveResult, ProjectImageMaps } from "../shared/lib/projectArchives";
import { getTranslation } from "../i18n";
import type { TranslationKey } from "../i18n/de";

export type ConfigStatus = {
  type: "success" | "error";
  message: string;
};

export type ProjectOperation = "saving" | "loading" | null;

export interface ProjectStorageConfig {
  locale: import("../domain/types").Locale;
  setLocale: (locale: import("../domain/types").Locale) => void;
  t: (key: TranslationKey) => string;
  activeModule: ModuleType;
  setActiveModule: (module: ModuleType) => void;
  setMobileView: (view: "editor" | "preview") => void;
  setImageError: (error: string | null) => void;
  isModuleChanged: (module: ModuleType) => boolean;
  
  photoPost: PhotoPostState;
  messenger: MessengerState;
  microblog: MicroblogState;
  setPhotoPost: (data: PhotoPostState) => void;
  setMessenger: (data: MessengerState) => void;
  setMicroblog: (data: MicroblogState) => void;
  initialPhotoPost: MutableRefObject<PhotoPostState>;
  initialMessenger: MutableRefObject<MessengerState>;
  initialMicroblog: MutableRefObject<MicroblogState>;
  
  photoImages: PhotoPostImages;
  messengerImages: MessengerImages;
  microblogImages: MicroblogImages;
  replaceModuleImages: (module: ModuleType, images: ProjectImageMaps) => void;
  clearModuleImages: (module: ModuleType) => void;
  cancelPendingSessionRestore: (module: ModuleType) => void;
}

function getProjectErrorCode(error: unknown): TranslationKey | null {
  if (
    error instanceof Error &&
    "code" in error &&
    typeof error.code === "string" &&
    error.code.startsWith("project.")
  ) {
    return error.code as TranslationKey;
  }
  return null;
}

export function useProjectStorage(config: ProjectStorageConfig) {
  const [projectOperation, setProjectOperation] = useState<ProjectOperation>(null);
  const [configStatus, setConfigStatus] = useState<ConfigStatus | null>(null);
  const activeOperation = useRef<Promise<void> | null>(null);
  // Reading an archive can take seconds; decisions after it must see the
  // editor state as it is then, not as it was when the file was picked.
  const latestConfig = useRef(config);
  latestConfig.current = config;

  function runProjectOperation(operation: Exclude<ProjectOperation, null>, run: () => Promise<void>) {
    if (activeOperation.current) return Promise.resolve();
    const pending = Promise.resolve().then(run).finally(() => {
      activeOperation.current = null;
      setProjectOperation(null);
    });
    activeOperation.current = pending;
    setConfigStatus(null);
    setProjectOperation(operation);
    return pending;
  }

  function waitForProjectOperation() {
    return activeOperation.current ?? Promise.resolve();
  }

  function handleProjectDownload() {
    return runProjectOperation("saving", downloadProject);
  }

  async function downloadProject() {
    const { activeModule, photoPost, messenger, microblog, photoImages, messengerImages, microblogImages, locale, t } = config;
    
    const data =
      activeModule === "photoPost"
        ? photoPost
        : activeModule === "messenger"
          ? messenger
          : microblog;
    const images =
      activeModule === "photoPost"
        ? photoImages
        : activeModule === "messenger"
          ? messengerImages
          : microblogImages;
          
    try {
      const { createProjectArchive, downloadProjectArchive } = await import(
        "../shared/lib/projectArchives"
      );
      const archive = await createProjectArchive(
        activeModule,
        data,
        locale,
        images,
      );
      downloadProjectArchive(archive, activeModule);
      setConfigStatus({
        type: "success",
        message: t("app.saved"),
      });
    } catch (error) {
      const projectErrorCode = getProjectErrorCode(error);
      setConfigStatus({
        type: "error",
        message: projectErrorCode
          ? t(projectErrorCode as TranslationKey)
          : t("project.saveFailed"),
      });
    }
  }

  function handleProjectUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return Promise.resolve();
    return runProjectOperation("loading", () => uploadProject(file));
  }

  async function uploadProject(file: File) {
    try {
      const legacyJson =
        file.name.toLowerCase().endsWith(".json") ||
        file.type === "application/json";
      let archiveResult: ProjectArchiveResult | null = null;
      let disposeImportedImages:
        | ((images: ProjectArchiveResult["images"]) => void)
        | null = null;
      
      if (!legacyJson) {
        const archiveTools = await import("../shared/lib/projectArchives");
        archiveResult = await archiveTools.readProjectArchive(file);
        disposeImportedImages = archiveTools.disposeProjectImages;
      }
      
      const importedConfig = archiveResult?.config ?? (await readConfigFile(file));
      
      if (
        latestConfig.current.isModuleChanged(importedConfig.module) &&
        !window.confirm(config.t("app.loadConfirm"))
      ) {
        if (archiveResult) disposeImportedImages?.(archiveResult.images);
        return;
      }

      // Reload may save the imported project as soon as the operation settles.
      flushSync(() => {
        const current = latestConfig.current;
        current.cancelPendingSessionRestore(importedConfig.module);
        if (importedConfig.module === "photoPost") {
          current.initialPhotoPost.current = importedConfig.data;
          current.setPhotoPost(importedConfig.data);
        } else if (importedConfig.module === "messenger") {
          current.initialMessenger.current = importedConfig.data;
          current.setMessenger(importedConfig.data);
        } else {
          current.initialMicroblog.current = importedConfig.data;
          current.setMicroblog(importedConfig.data);
        }

        current.setLocale(importedConfig.locale);
        if (archiveResult) {
          current.replaceModuleImages(importedConfig.module, archiveResult.images);
        } else {
          current.clearModuleImages(importedConfig.module);
        }
        current.setActiveModule(importedConfig.module);
        current.setMobileView("editor");
        current.setImageError(null);
      });
      
      setConfigStatus({
        type: "success",
        message: getTranslation(importedConfig.locale, "app.loaded"),
      });
    } catch (error) {
      const projectErrorCode = getProjectErrorCode(error);
      setConfigStatus({
        type: "error",
        message:
          error instanceof ConfigFileError
            ? config.t(error.code as TranslationKey)
            : projectErrorCode
              ? config.t(projectErrorCode as TranslationKey)
            : config.t("config.loadFailed"),
      });
    }
  }

  return {
    projectOperation,
    configStatus,
    setConfigStatus,
    handleProjectDownload,
    handleProjectUpload,
    waitForProjectOperation,
  };
}
