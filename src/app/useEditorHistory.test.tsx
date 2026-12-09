import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useEditorHistory, type EditorSnapshot } from "./useEditorHistory";
import {
  getDefaultMessenger,
  getDefaultMicroblog,
  getDefaultPhotoPost,
} from "../domain/types";

function snapshot(caption: string): EditorSnapshot {
  const photoPost = getDefaultPhotoPost("de");
  return {
    photoPost: {
      ...photoPost,
      posts: photoPost.posts.map((post, index) =>
        index === 0 ? { ...post, caption } : post,
      ),
    },
    messenger: getDefaultMessenger("de"),
    microblog: getDefaultMicroblog("de"),
  };
}

function setup() {
  let state = snapshot("Start");
  const restored: EditorSnapshot[] = [];
  const view = renderHook(() =>
    useEditorHistory({
      snapshot: state,
      onRestore: (next) => {
        restored.push(next);
        state = next;
      },
    }),
  );
  function apply(next: EditorSnapshot) {
    state = next;
    view.result.current.commit(next);
  }
  return { view, restored, apply };
}

describe("useEditorHistory", () => {
  it("starts without undo and redo steps", () => {
    const { view } = setup();
    expect(view.result.current.canUndo).toBe(false);
    expect(view.result.current.canRedo).toBe(false);
  });

  it("undoes and redoes a committed change", () => {
    const { view, restored, apply } = setup();
    act(() => {
      apply(snapshot("Geändert"));
    });
    expect(view.result.current.canUndo).toBe(true);
    act(() => {
      view.result.current.undo();
    });
    expect(restored.at(-1)?.photoPost.posts[0].caption).toBe("Start");
    expect(view.result.current.canRedo).toBe(true);
    act(() => {
      view.result.current.redo();
    });
    expect(restored.at(-1)?.photoPost.posts[0].caption).toBe("Geändert");
  });

  it("ignores changes that only move the selection", () => {
    const { view, apply } = setup();
    const moved = snapshot("Start");
    moved.photoPost.activePostId = "photo-post-2";
    act(() => {
      apply(moved);
    });
    expect(view.result.current.canUndo).toBe(false);
  });

  it("groups rapid changes into one step and drops the redo stack", () => {
    const { view, apply } = setup();
    act(() => {
      apply(snapshot("A"));
    });
    act(() => {
      apply(snapshot("B"));
    });
    act(() => {
      view.result.current.undo();
    });
    expect(view.result.current.canRedo).toBe(true);
    act(() => {
      apply(snapshot("C"));
    });
    expect(view.result.current.canRedo).toBe(false);
  });
});
