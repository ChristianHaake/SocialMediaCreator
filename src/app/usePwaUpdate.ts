import { useEffect, useRef, useState } from "react";
import { registerSW } from "virtual:pwa-register";

// Upper bound for pending saves/exports before a new version reloads the page.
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
  const refreshing = useRef(false);
  const hadController = useRef(false);
  const updateServiceWorker = useRef<ReturnType<typeof registerSW> | null>(null);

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
      refreshing.current = true;
      const pendingWork = beforeReloadRef.current?.();
      if (!pendingWork) {
        reloadPage();
        return;
      }
      void Promise.race([
        pendingWork.catch(() => undefined),
        new Promise((resolve) =>
          window.setTimeout(resolve, BEFORE_RELOAD_TIMEOUT_MS),
        ),
      ]).then(reloadPage);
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

  function refreshApp() {
    updateServiceWorker.current?.(true);
  }

  async function resetAppVersion() {
    if ("serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => registration.unregister()));
    }
    window.location.reload();
  }

  return {
    refreshApp,
    resetAppVersion,
    updateAvailable,
  };
}
