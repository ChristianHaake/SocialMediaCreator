import { useEffect, useRef, useState } from "react";
import { registerSW } from "virtual:pwa-register";

// Stop an update attempt if saving stalls; never discard work to meet a deadline.
const BEFORE_RELOAD_TIMEOUT_MS = 10_000;

type UsePwaUpdateOptions = {
  beforeReload?: () => Promise<void>;
  register?: typeof registerSW;
  reload?: () => void;
  serviceWorker?: ServiceWorkerContainer;
};

export function usePwaUpdate(options: UsePwaUpdateOptions = {}) {
  const { beforeReload, register = registerSW, reload, serviceWorker } = options;
  const beforeReloadRef = useRef(beforeReload);
  beforeReloadRef.current = beforeReload;
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [reloadBlocked, setReloadBlocked] = useState(false);
  const [preparingReload, setPreparingReload] = useState(false);
  const needsReload = useRef(false);
  const refreshing = useRef(false);
  const hadController = useRef(false);
  const updateServiceWorker = useRef<ReturnType<typeof registerSW> | null>(null);

  async function prepareReload() {
    setReloadBlocked(false);
    setPreparingReload(true);
    let timer: number | undefined;
    try {
      await Promise.race([
        Promise.resolve().then(() => beforeReloadRef.current?.()),
        new Promise<never>((_, reject) => {
          timer = window.setTimeout(() => reject(new Error("Save timed out")), BEFORE_RELOAD_TIMEOUT_MS);
        }),
      ]);
      return true;
    } catch {
      setReloadBlocked(true);
      setPreparingReload(false);
      return false;
    } finally {
      window.clearTimeout(timer);
    }
  }
  const prepareReloadRef = useRef(prepareReload);
  prepareReloadRef.current = prepareReload;

  useEffect(() => {
    const activeServiceWorker =
      serviceWorker ??
      ("serviceWorker" in navigator ? navigator.serviceWorker : undefined);
    if (!activeServiceWorker) return;

    const reloadPage = reload ?? (() => window.location.reload());
    let updateInterval: number | undefined;
    let removeVisibilityListener: (() => void) | undefined;
    let disposed = false;
    hadController.current = !!activeServiceWorker.controller;

    // Wait for pending saves and exports before the new version replaces the
    // page, so no user content is lost during the update.
    const reloadAfterPendingWork = () => {
      if (disposed || refreshing.current) return;
      needsReload.current = true;
      refreshing.current = true;
      if (!beforeReloadRef.current) {
        reloadPage();
        return;
      }
      void prepareReloadRef.current().then((ready) => {
        if (!ready) refreshing.current = false;
        if (disposed) return;
        if (ready) reloadPage();
      });
    };

    const onControllerChange = () => {
      if (!hadController.current) return;
      reloadAfterPendingWork();
    };

    activeServiceWorker.addEventListener("controllerchange", onControllerChange);
    updateServiceWorker.current = register({
      immediate: true,
      onNeedRefresh() {
        if (!disposed) setUpdateAvailable(true);
      },
      onNeedReload() {
        reloadAfterPendingWork();
      },
      onRegisteredSW(_swUrl, registration) {
        if (disposed || !registration) return;
        const checkForUpdate = () => {
          if (navigator.onLine) void registration.update().catch(() => {});
        };
        checkForUpdate();
        const onVisibilityChange = () => {
          if (document.visibilityState === "visible") checkForUpdate();
        };
        document.addEventListener("visibilitychange", onVisibilityChange);
        removeVisibilityListener = () =>
          document.removeEventListener("visibilitychange", onVisibilityChange);
        updateInterval = window.setInterval(
          checkForUpdate,
          60 * 60 * 1000,
        );
      },
    });

    return () => {
      disposed = true;
      activeServiceWorker.removeEventListener("controllerchange", onControllerChange);
      removeVisibilityListener?.();
      if (updateInterval !== undefined) window.clearInterval(updateInterval);
    };
  }, [register, reload, serviceWorker]);

  async function refreshApp() {
    if (beforeReloadRef.current && !(await prepareReload())) return;
    if (needsReload.current) {
      (reload ?? (() => window.location.reload()))();
      return;
    }
    try {
      const activation = updateServiceWorker.current?.(true);
      // Activation may be a no-op if another tab already updated the worker.
      // Its controllerchange event performs a fresh guarded save before reload.
      if (!needsReload.current) setPreparingReload(false);
      await activation;
    } catch {
      setReloadBlocked(true);
      setPreparingReload(false);
    }
  }

  async function resetAppVersion() {
    if (!(await prepareReload())) return;
    try {
      const activeServiceWorker = serviceWorker ?? navigator.serviceWorker;
      if (activeServiceWorker) {
        const registrations = await activeServiceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));
      }
      (reload ?? (() => window.location.reload()))();
    } catch {
      setReloadBlocked(true);
      setPreparingReload(false);
    }
  }

  return {
    refreshApp,
    resetAppVersion,
    updateAvailable,
    reloadBlocked,
    preparingReload,
  };
}
