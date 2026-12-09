import { act, cleanup, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useEditorLock } from "./useEditorLock";

const originalLocks = Object.getOwnPropertyDescriptor(navigator, "locks");

function installLocks(locks: unknown) {
  Object.defineProperty(navigator, "locks", { configurable: true, value: locks });
}

function queueLocks() {
  let tail = Promise.resolve();
  const grant = vi.fn();
  const request = vi.fn((name: string, { mode, signal }: LockOptions, callback: LockGrantedCallback) => {
    const acquired = tail.then(async () => {
      signal?.throwIfAborted();
      grant(name);
      await callback({ name, mode: mode ?? "exclusive" });
    });
    tail = acquired.catch(() => {});
    return acquired;
  });
  installLocks({ request });
  return { grant, request };
}

afterEach(() => {
  cleanup();
  if (originalLocks) Object.defineProperty(navigator, "locks", originalLocks);
  else Reflect.deleteProperty(navigator, "locks");
});

describe("useEditorLock", () => {
  it("holds the editor exclusively and hands ownership to a waiting tab", async () => {
    const locks = queueLocks();
    const owner = renderHook(useEditorLock, { wrapper: StrictMode });
    const waiter = renderHook(useEditorLock);
    await act(async () => {});

    expect(locks.request).toHaveBeenCalledTimes(2);
    expect(locks.request).toHaveBeenCalledWith(
      "social-media-creator-editor",
      expect.objectContaining({ mode: "exclusive" }),
      expect.any(Function),
    );
    expect(owner.result.current).toBe("ready");
    expect(waiter.result.current).toBe("waiting");

    window.dispatchEvent(new Event("pagehide"));
    await act(async () => {});
    expect(waiter.result.current).toBe("waiting");

    await act(async () => owner.unmount());
    expect(waiter.result.current).toBe("ready");
    expect(locks.grant).toHaveBeenCalledTimes(2);
  });

  it("aborts pending acquisition when a waiting tab unmounts", async () => {
    const locks = queueLocks();
    const owner = renderHook(useEditorLock);
    const cancelled = renderHook(useEditorLock);
    const waiter = renderHook(useEditorLock);
    await act(async () => {});
    expect(cancelled.result.current).toBe("waiting");

    cancelled.unmount();
    expect(locks.request.mock.calls[1][1].signal?.aborted).toBe(true);
    await act(async () => owner.unmount());
    expect(waiter.result.current).toBe("ready");
    expect(locks.grant).toHaveBeenCalledTimes(2);
  });

  it("fails closed when the browser lacks the lock API", async () => {
    installLocks(undefined);
    const { result } = renderHook(useEditorLock);
    await act(async () => {});
    expect(result.current).toBe("unavailable");
  });

  it("fails closed when the browser rejects the request", async () => {
    installLocks({
      request: vi.fn().mockRejectedValue(new DOMException("Lock denied", "SecurityError")),
    });
    const { result } = renderHook(useEditorLock);
    await act(async () => {});
    expect(result.current).toBe("unavailable");
  });
});
