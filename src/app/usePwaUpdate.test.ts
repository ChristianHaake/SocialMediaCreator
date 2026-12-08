import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePwaUpdate } from "./usePwaUpdate";

type RegisterOptions = {
  onNeedRefresh?: () => void;
  onNeedReload?: () => void;
  onRegisteredSW?: (
    swUrl: string,
    registration: Pick<ServiceWorkerRegistration, "update"> | undefined,
  ) => void;
};

function createServiceWorker(controller: ServiceWorker | null = {} as ServiceWorker) {
  const listeners = new Map<string, EventListener>();
  const serviceWorker = {
    controller,
    addEventListener: vi.fn((type: string, listener: EventListener) => {
      listeners.set(type, listener);
    }),
    getRegistrations: vi.fn(() => Promise.resolve([])),
    removeEventListener: vi.fn((type: string) => {
      listeners.delete(type);
    }),
  } as unknown as ServiceWorkerContainer;
  return { listeners, serviceWorker };
}

describe("usePwaUpdate", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("shows the update action on a waiting worker and activates it only on request", async () => {
    const { serviceWorker } = createServiceWorker();
    const updateServiceWorker = vi.fn();
    let callbacks: RegisterOptions = {};
    const register = vi.fn((options: RegisterOptions) => {
      callbacks = options;
      return updateServiceWorker;
    });

    const { result } = renderHook(() =>
      usePwaUpdate({ register: register as never, serviceWorker }),
    );

    act(() => callbacks.onNeedRefresh?.());
    expect(result.current.updateAvailable).toBe(true);
    expect(updateServiceWorker).not.toHaveBeenCalled();

    await act(async () => result.current.refreshApp());
    expect(updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it("reloads only once after the requested update takes control", () => {
    const { serviceWorker } = createServiceWorker();
    let callbacks: RegisterOptions = {};
    const reload = vi.fn();

    renderHook(() =>
      usePwaUpdate({
        register: vi.fn((options: RegisterOptions) => {
          callbacks = options;
          return vi.fn();
        }) as never,
        reload,
        serviceWorker,
      }),
    );

    act(() => callbacks.onNeedReload?.());
    act(() => callbacks.onNeedReload?.());
    expect(reload).toHaveBeenCalledOnce();
  });

  it("checks for updates on registration and when an existing page becomes visible", () => {
    const { serviceWorker } = createServiceWorker();
    let callbacks: RegisterOptions = {};
    const update = vi.fn(() => Promise.resolve());
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    const { unmount } = renderHook(() =>
      usePwaUpdate({
        register: vi.fn((options: RegisterOptions) => {
          callbacks = options;
          return vi.fn();
        }) as never,
        serviceWorker,
      }),
    );

    act(() => callbacks.onRegisteredSW?.("/sw.js", { update }));
    expect(update).toHaveBeenCalledOnce();

    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(update).toHaveBeenCalledTimes(2);

    unmount();
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(update).toHaveBeenCalledTimes(2);
  });

  it("reloads only once when an existing service worker takes control", () => {
    const { listeners, serviceWorker } = createServiceWorker();
    const reload = vi.fn();

    renderHook(() =>
      usePwaUpdate({
        register: vi.fn(() => vi.fn()) as never,
        reload,
        serviceWorker,
      }),
    );

    act(() => listeners.get("controllerchange")?.(new Event("controllerchange")));
    act(() => listeners.get("controllerchange")?.(new Event("controllerchange")));

    expect(reload).toHaveBeenCalledOnce();
  });

  it("does not reload when the first service worker claims the page", () => {
    const { listeners, serviceWorker } = createServiceWorker(null);
    const reload = vi.fn();

    renderHook(() =>
      usePwaUpdate({
        register: vi.fn(() => vi.fn()) as never,
        reload,
        serviceWorker,
      }),
    );

    act(() => listeners.get("controllerchange")?.(new Event("controllerchange")));

    expect(reload).not.toHaveBeenCalled();
  });

  it("waits for pending work before reloading for a new version", async () => {
    const { listeners, serviceWorker } = createServiceWorker();
    const reload = vi.fn();
    let finishWork: () => void = () => undefined;
    const beforeReload = vi.fn(
      () => new Promise<void>((resolve) => (finishWork = resolve)),
    );
    const register = vi.fn(() => vi.fn()) as never;

    renderHook(() =>
      usePwaUpdate({
        register,
        reload,
        serviceWorker,
        beforeReload,
      }),
    );

    await act(async () => listeners.get("controllerchange")?.(new Event("controllerchange")));
    expect(beforeReload).toHaveBeenCalledOnce();
    expect(reload).not.toHaveBeenCalled();

    await act(async () => finishWork());
    expect(reload).toHaveBeenCalledOnce();
  });

  it("keeps the editor open when pending work fails", async () => {
    const { listeners, serviceWorker } = createServiceWorker();
    const reload = vi.fn();

    const { result } = renderHook(() =>
      usePwaUpdate({
        register: vi.fn(() => vi.fn()) as never,
        reload,
        serviceWorker,
        beforeReload: () => Promise.reject(new Error("save failed")),
      }),
    );

    await act(async () =>
      listeners.get("controllerchange")?.(new Event("controllerchange")),
    );
    expect(reload).not.toHaveBeenCalled();
    expect(result.current.reloadBlocked).toBe(true);
  });

  it("does not unregister or reload when saving before a reset fails", async () => {
    const { serviceWorker } = createServiceWorker();
    const reload = vi.fn();
    const { result } = renderHook(() => usePwaUpdate({
      register: vi.fn(() => vi.fn()) as never, serviceWorker, reload,
      beforeReload: async () => { throw new Error("Storage full"); },
    }));
    await act(async () => result.current.resetAppVersion());
    expect(serviceWorker.getRegistrations).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
    expect(result.current.reloadBlocked).toBe(true);
  });

  it("stops a timed-out update and allows retry after work can be saved", async () => {
    vi.useFakeTimers();
    const { listeners, serviceWorker } = createServiceWorker();
    const reload = vi.fn();
    const beforeReload = vi.fn().mockReturnValueOnce(new Promise(() => {})).mockResolvedValue(undefined);
    const register = vi.fn(() => vi.fn()) as never;
    const { result } = renderHook(() => usePwaUpdate({
      register, serviceWorker, reload, beforeReload,
    }));
    act(() => listeners.get("controllerchange")?.(new Event("controllerchange")));
    await act(async () => vi.advanceTimersByTimeAsync(10_000));
    expect(reload).not.toHaveBeenCalled();
    expect(result.current.reloadBlocked).toBe(true);
    await act(async () => listeners.get("controllerchange")?.(new Event("controllerchange")));
    expect(reload).toHaveBeenCalledOnce();
  });

  it("retries the guarded reload after the new worker is already active", async () => {
    const { listeners, serviceWorker } = createServiceWorker();
    const reload = vi.fn();
    const updateWorker = vi.fn();
    const register = vi.fn(() => updateWorker) as never;
    const beforeReload = vi.fn().mockRejectedValueOnce(new Error("Storage full")).mockResolvedValue(undefined);
    const { result } = renderHook(() => usePwaUpdate({ register, serviceWorker, reload, beforeReload }));
    await act(async () => listeners.get("controllerchange")?.(new Event("controllerchange")));
    expect(result.current.reloadBlocked).toBe(true);
    expect(result.current.preparingReload).toBe(false);
    await act(async () => result.current.refreshApp());
    expect(reload).toHaveBeenCalledOnce();
    expect(updateWorker).not.toHaveBeenCalled();
  });

  it("releases the editor when activation finds no waiting worker", async () => {
    const { serviceWorker } = createServiceWorker();
    const register = vi.fn(() => vi.fn().mockResolvedValue(undefined)) as never;
    const beforeReload = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => usePwaUpdate({ register, serviceWorker, beforeReload }));
    await act(async () => result.current.refreshApp());
    expect(beforeReload).toHaveBeenCalledOnce();
    expect(result.current.preparingReload).toBe(false);
  });
});
