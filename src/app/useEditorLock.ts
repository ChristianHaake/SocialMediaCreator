import { useEffect, useState } from "react";

type EditorLockState = "waiting" | "ready" | "unavailable";

const editorLockName = "social-media-creator-editor";

export function useEditorLock(): EditorLockState {
  const [state, setState] = useState<EditorLockState>("waiting");

  useEffect(() => {
    const request = new AbortController();
    const { signal } = request;
    let release = () => {};
    const hold = new Promise<void>((resolve) => {
      release = resolve;
    });

    void Promise.resolve().then(async () => {
      if (signal.aborted) return;
      const locks = navigator.locks;
      if (!locks) {
        setState("unavailable");
        return;
      }

      await locks.request(editorLockName, { mode: "exclusive", signal }, async (lock) => {
        if (signal.aborted) return;
        if (!lock) {
          setState("unavailable");
          return;
        }
        setState("ready");
        await hold;
      });
    }).catch(() => {
      if (!signal.aborted) setState("unavailable");
    });

    return () => {
      request.abort();
      release();
    };
  }, []);

  return state;
}
