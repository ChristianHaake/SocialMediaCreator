import { useEffect, useState } from "react";

type EditorLockState = "waiting" | "ready" | "unavailable";

const channelName = "social-media-creator-editor";
const heartbeatMs = 500;
const peerTimeoutMs = 1_500;
const graceMs = 400;

type PresenceSignal =
  | { type: "here"; id: string; startedAt: number }
  | { type: "bye"; id: string };

function randomId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `tab-${Math.random().toString(36).slice(2)}-${Date.now()}`;
}

// The tab handover is coordinated over a BroadcastChannel instead of the Web
// Locks API: in Firefox the navigation of a document that holds a granted Web
// Lock never finishes, so reloading the editor would hang there. The tab that
// was opened first keeps the editor role; every other tab waits for it.
export function useEditorLock(): EditorLockState {
  const [state, setState] = useState<EditorLockState>("waiting");

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") {
      setState("unavailable");
      return;
    }

    const id = randomId();
    const startedAt = Date.now();
    const channel = new BroadcastChannel(channelName);
    const peers = new Map<string, { startedAt: number; seenAt: number }>();

    const announce = () => {
      channel.postMessage({ type: "here", id, startedAt } satisfies PresenceSignal);
    };

    const isOlder = (otherStartedAt: number, otherId: string) =>
      otherStartedAt < startedAt || (otherStartedAt === startedAt && otherId < id);

    const refresh = () => {
      const now = Date.now();
      for (const [peerId, peer] of peers) {
        if (now - peer.seenAt > peerTimeoutMs) peers.delete(peerId);
      }
      let editorPresent = false;
      for (const [peerId, peer] of peers) {
        if (isOlder(peer.startedAt, peerId)) {
          editorPresent = true;
          break;
        }
      }
      const next: EditorLockState = editorPresent ? "waiting" : "ready";
      setState((current) => (current === next ? current : next));
    };

    channel.onmessage = (event: MessageEvent<PresenceSignal>) => {
      const message = event.data;
      if (!message || message.id === id) return;
      if (message.type === "bye") {
        peers.delete(message.id);
        refresh();
        return;
      }
      const known = peers.has(message.id);
      peers.set(message.id, { startedAt: message.startedAt, seenAt: Date.now() });
      // Answer once per peer so a late tab learns about the running one.
      if (!known) announce();
      refresh();
    };

    announce();
    // Short grace period so an already running tab is heard before this tab
    // claims the editor role.
    const grace = setTimeout(refresh, graceMs);
    const heartbeat = setInterval(() => {
      announce();
      refresh();
    }, heartbeatMs);
    const leave = () => {
      channel.postMessage({ type: "bye", id } satisfies PresenceSignal);
    };
    window.addEventListener("pagehide", leave);

    return () => {
      clearTimeout(grace);
      clearInterval(heartbeat);
      window.removeEventListener("pagehide", leave);
      leave();
      channel.close();
    };
  }, []);

  return state;
}
