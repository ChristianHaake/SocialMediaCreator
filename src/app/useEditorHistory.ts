import { useRef, useState } from "react";
import type { MessengerState, MicroblogState, PhotoPostState } from "../domain/types";

export type EditorSnapshot = {
  photoPost: PhotoPostState;
  messenger: MessengerState;
  microblog: MicroblogState;
};

type UseEditorHistoryOptions = {
  snapshot: EditorSnapshot;
  onRestore: (snapshot: EditorSnapshot) => void;
  /** Changes within this window belong to one undo step. */
  coalesceMs?: number;
  limit?: number;
};

// Selection changes (active post, active media) are navigation, not content,
// so they must not create undo steps.
function contentSignature(value: unknown): string {
  return JSON.stringify(value, (key, entry) =>
    key === "activePostId" || key === "activeMediaId" ? undefined : entry,
  );
}

// Adding or removing a post or a message is a discrete step even when it
// happens right after typing.
function structureSignature(snapshot: EditorSnapshot): string {
  return JSON.stringify({
    photoPost: snapshot.photoPost.posts.map((post) => post.id),
    messenger: snapshot.messenger.messages.map((message) => message.id),
    microblog: snapshot.microblog.posts.map((post) => post.id),
  });
}

export function useEditorHistory({
  snapshot,
  onRestore,
  coalesceMs = 800,
  limit = 60,
}: UseEditorHistoryOptions) {
  const past = useRef<EditorSnapshot[]>([]);
  const future = useRef<EditorSnapshot[]>([]);
  const current = useRef(snapshot);
  const currentSignature = useRef(contentSignature(snapshot));
  const lastCommit = useRef(0);
  const [version, setVersion] = useState(0);
  current.current = snapshot;

  function commit(next: EditorSnapshot, options?: { force?: boolean }) {
    const nextSignature = contentSignature(next);
    if (nextSignature === currentSignature.current) return;
    const now = Date.now();
    const structureChanged =
      structureSignature(next) !== structureSignature(current.current);
    if (
      options?.force ||
      structureChanged ||
      now - lastCommit.current >= coalesceMs
    ) {
      past.current = [...past.current.slice(-(limit - 1)), current.current];
    }
    future.current = [];
    lastCommit.current = now;
    current.current = next;
    currentSignature.current = nextSignature;
    setVersion((value) => value + 1);
  }

  function undo() {
    const previous = past.current[past.current.length - 1];
    if (!previous) return;
    past.current = past.current.slice(0, -1);
    future.current = [current.current, ...future.current].slice(0, limit);
    current.current = previous;
    currentSignature.current = contentSignature(previous);
    lastCommit.current = 0;
    onRestore(previous);
    setVersion((value) => value + 1);
  }

  function redo() {
    const next = future.current[0];
    if (!next) return;
    future.current = future.current.slice(1);
    past.current = [...past.current, current.current].slice(-limit);
    current.current = next;
    currentSignature.current = contentSignature(next);
    lastCommit.current = 0;
    onRestore(next);
    setVersion((value) => value + 1);
  }

  return {
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
    commit,
    undo,
    redo,
    version,
  };
}
