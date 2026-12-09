import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useEditorLock } from "./useEditorLock";

const originalChannel = globalThis.BroadcastChannel;

class FakeChannel {
  static channels = new Set<FakeChannel>();
  onmessage: ((event: MessageEvent) => void) | null = null;
  constructor(public name: string) {
    FakeChannel.channels.add(this);
  }
  postMessage(data: unknown) {
    for (const channel of FakeChannel.channels) {
      if (channel === this || channel.name !== this.name) continue;
      queueMicrotask(() => channel.onmessage?.({ data } as MessageEvent));
    }
  }
  close() {
    FakeChannel.channels.delete(this);
  }
}

function installChannels() {
  FakeChannel.channels = new Set<FakeChannel>();
  globalThis.BroadcastChannel = FakeChannel as unknown as typeof BroadcastChannel;
}

afterEach(() => {
  cleanup();
  FakeChannel.channels = new Set<FakeChannel>();
  globalThis.BroadcastChannel = originalChannel;
});

describe("useEditorLock", () => {
  it("marks the only tab as ready", async () => {
    installChannels();
    const { result } = renderHook(useEditorLock);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
    });
    expect(result.current).toBe("ready");
  });

  it("makes a second tab wait for the older one", async () => {
    installChannels();
    const first = renderHook(useEditorLock);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
    });
    expect(first.result.current).toBe("ready");

    const second = renderHook(useEditorLock);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
    });
    expect(second.result.current).toBe("waiting");
    expect(first.result.current).toBe("ready");
  });

  it("releases the waiting tab when the editor leaves", async () => {
    installChannels();
    const first = renderHook(useEditorLock);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
    });
    const second = renderHook(useEditorLock);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
    });
    expect(second.result.current).toBe("waiting");

    first.unmount();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
    });
    expect(second.result.current).toBe("ready");
  });

  it("fails closed when the browser has no broadcast channel", async () => {
    globalThis.BroadcastChannel = undefined as unknown as typeof BroadcastChannel;
    const { result } = renderHook(useEditorLock);
    await act(async () => {});
    expect(result.current).toBe("unavailable");
  });
});
