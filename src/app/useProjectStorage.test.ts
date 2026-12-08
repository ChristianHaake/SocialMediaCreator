import { act, renderHook } from "@testing-library/react";
import { useState, type ChangeEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getDefaultMessenger,
  getDefaultMicroblog,
  getDefaultPhotoPost,
} from "../domain/types";
import type { ProjectArchiveResult } from "../shared/lib/projectArchives";
import { useProjectStorage, type ProjectStorageConfig } from "./useProjectStorage";

const archive = vi.hoisted(() => ({
  finish: (() => undefined) as (result: unknown) => void,
  finishDownload: (() => undefined) as (result: Blob) => void,
  download: vi.fn(),
}));

vi.mock("../shared/lib/projectArchives", () => ({
  readProjectArchive: vi.fn(
    () =>
      new Promise<ProjectArchiveResult>((resolve) => {
        archive.finish = resolve as (result: unknown) => void;
      }),
  ),
  disposeProjectImages: vi.fn(),
  createProjectArchive: vi.fn(() => new Promise<Blob>((resolve) => {
    archive.finishDownload = resolve;
  })),
  downloadProjectArchive: archive.download,
}));

function configWith(changed: boolean): ProjectStorageConfig {
  return {
    locale: "de",
    setLocale: vi.fn(),
    t: (key) => key,
    activeModule: "photoPost",
    setActiveModule: vi.fn(),
    setMobileView: vi.fn(),
    setImageError: vi.fn(),
    isModuleChanged: () => changed,
    photoPost: getDefaultPhotoPost("de"),
    messenger: getDefaultMessenger("de"),
    microblog: getDefaultMicroblog("de"),
    setPhotoPost: vi.fn(),
    setMessenger: vi.fn(),
    setMicroblog: vi.fn(),
    initialPhotoPost: { current: getDefaultPhotoPost("de") },
    initialMessenger: { current: getDefaultMessenger("de") },
    initialMicroblog: { current: getDefaultMicroblog("de") },
    photoImages: {},
    messengerImages: {},
    microblogImages: {},
    replaceModuleImages: vi.fn(),
    clearModuleImages: vi.fn(),
    cancelPendingSessionRestore: vi.fn(),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useProjectStorage", () => {
  it("does not cancel restoration for an invalid file", async () => {
    const config = configWith(false);
    const { result } = renderHook(() => useProjectStorage(config));
    await act(async () => result.current.handleProjectUpload({
      target: { files: [new File(["broken"], "invalid.json")], value: "" },
    } as unknown as ChangeEvent<HTMLInputElement>));
    expect(config.cancelPendingSessionRestore).not.toHaveBeenCalled();
    expect(config.setPhotoPost).not.toHaveBeenCalled();
    expect(result.current.configStatus?.type).toBe("error");
  });

  it("asks before overwriting edits made while a project was still loading", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const config = configWith(false);
    const { result, rerender } = renderHook(
      ({ changed }) => useProjectStorage({ ...config, isModuleChanged: () => changed }),
      { initialProps: { changed: false } },
    );
    const event = {
      target: { files: [new File(["zip"], "project.smc")], value: "" },
    } as unknown as ChangeEvent<HTMLInputElement>;

    let loading: Promise<void> = Promise.resolve();
    act(() => {
      loading = result.current.handleProjectUpload(event);
    });
    await act(async () => undefined);
    // The user edits while the archive is still being read.
    rerender({ changed: true });
    await act(async () => {
      archive.finish({
        config: { module: "photoPost", data: getDefaultPhotoPost("de"), locale: "de" },
        images: { photoPost: {}, messenger: {}, microblog: {} },
      });
      await loading;
    });

    expect(confirm).toHaveBeenCalledOnce();
    expect(config.cancelPendingSessionRestore).not.toHaveBeenCalled();
    expect(config.setPhotoPost).not.toHaveBeenCalled();
  });

  it("invalidates only the accepted module after validation", async () => {
    const config = configWith(false);
    const { result } = renderHook(() => useProjectStorage(config));
    let loading!: Promise<void>;
    act(() => { loading = result.current.handleProjectUpload({
      target: { files: [new File(["zip"], "project.smc")], value: "" },
    } as unknown as ChangeEvent<HTMLInputElement>); });
    await act(async () => undefined);
    expect(config.cancelPendingSessionRestore).not.toHaveBeenCalled();
    await act(async () => {
      archive.finish({ config: { module: "messenger", data: getDefaultMessenger("de"), locale: "de" },
        images: { photoPost: {}, messenger: {}, microblog: {} } });
      await loading;
    });
    expect(config.cancelPendingSessionRestore).toHaveBeenCalledWith("messenger");
  });

  it("waits for the imported state and images to commit before a reload can save", async () => {
    const config = configWith(false);
    const imported = getDefaultMessenger("en");
    const images = { photoPost: {}, messenger: {}, microblog: {} };
    const { result } = renderHook(() => {
      const [messenger, setMessenger] = useState(config.messenger);
      const [restoredImages, replaceModuleImages] = useState<typeof images | null>(null);
      const storage = useProjectStorage({
        ...config, messenger, setMessenger,
        replaceModuleImages: (_module, next) => replaceModuleImages(next),
      });
      return { storage, messenger, restoredImages };
    });

    const reloading = vi.fn(() => {
      expect(result.current.messenger).toBe(imported);
      expect(result.current.restoredImages).toBe(images);
    });
    let wait!: Promise<void>;
    act(() => {
      void result.current.storage.handleProjectUpload({
        target: { files: [new File(["zip"], "project.smc")], value: "" },
      } as unknown as ChangeEvent<HTMLInputElement>);
      wait = result.current.storage.waitForProjectOperation().then(reloading);
    });
    await act(async () => {});
    expect(reloading).not.toHaveBeenCalled();

    await act(async () => {
      archive.finish({ config: { module: "messenger", data: imported, locale: "en" }, images });
      await wait;
    });
    expect(reloading).toHaveBeenCalledOnce();
  });

  it("waits for a download and rejects another operation in the same event", async () => {
    const { result } = renderHook(() => useProjectStorage(configWith(false)));
    const imported = new File(["invalid"], "invalid.json");
    const reloading = vi.fn();
    let wait!: Promise<void>;
    act(() => {
      void result.current.handleProjectDownload();
      void result.current.handleProjectUpload({
        target: { files: [imported], value: "" },
      } as unknown as ChangeEvent<HTMLInputElement>);
      wait = result.current.waitForProjectOperation().then(reloading);
    });
    await act(async () => {});
    expect(result.current.projectOperation).toBe("saving");
    expect(reloading).not.toHaveBeenCalled();
    expect(archive.download).not.toHaveBeenCalled();

    const blob = new Blob(["project"]);
    await act(async () => {
      archive.finishDownload(blob);
      await wait;
    });
    expect(archive.download).toHaveBeenCalledExactlyOnceWith(blob, "photoPost");
    expect(reloading).toHaveBeenCalledOnce();
    expect(result.current.configStatus?.type).toBe("success");
  });
});
