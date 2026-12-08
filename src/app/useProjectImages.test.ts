import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  getDefaultMessenger,
  getDefaultMicroblog,
  getDefaultPhotoPost,
  type ImageState,
} from "../domain/types";
import { useProjectImages } from "./useProjectImages";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function initialTargets() {
  return {
    photoPost: getDefaultPhotoPost("en"),
    messenger: getDefaultMessenger("en"),
    microblog: getDefaultMicroblog("en"),
  };
}

function image(url: string): ImageState {
  return { blob: new Blob(), fileName: "profile.png", optimized: false, url };
}

it("invalidates old messenger uploads immediately when reset or replaced", () => {
  const targets = initialTargets();
  const { result } = renderHook(() => useProjectImages(targets));
  const revoke = vi.spyOn(URL, "revokeObjectURL");
  const profile = targets.messenger.profiles[0].id;

  const previous = result.current;
  act(() => {
    previous.clearModuleImages("messenger");
    previous.setMessengerImage(profile, image("blob:stale-before-reset"));
  });
  expect(result.current.messengerImages).toEqual({});
  expect(result.current.imageGeneration).toEqual({ photoPost: 0, messenger: 1, microblog: 0 });
  expect(revoke).toHaveBeenCalledWith("blob:stale-before-reset");

  const afterReset = result.current;
  const imported = image("blob:imported");
  act(() => {
    afterReset.replaceModuleImages("messenger", {
      photoPost: {},
      messenger: { [profile]: imported },
      microblog: {},
    });
    afterReset.setMessengerImage(profile, image("blob:stale-before-import"));
  });
  expect(result.current.messengerImages).toEqual({ [profile]: imported });
  expect(result.current.imageGeneration.messenger).toBe(2);
  expect(revoke).toHaveBeenCalledWith("blob:stale-before-import");
});


it("rejects uploads for deleted media even from a callback captured before the deletion", () => {
  const targets = initialTargets();
  const post = targets.photoPost.posts[0];
  const medium = post.media[0];
  const { result, rerender } = renderHook(
    (currentTargets) => useProjectImages(currentTargets),
    { initialProps: targets },
  );
  const previous = result.current;
  const revoke = vi.spyOn(URL, "revokeObjectURL");
  rerender({
    ...targets,
    photoPost: { ...targets.photoPost, posts: [{ ...post, media: [] }] },
  });

  act(() => previous.setPhotoMapImage(post.id, "media", medium.id, image("blob:deleted")));
  expect(result.current.photoImages).toEqual({});
  expect(revoke).toHaveBeenCalledExactlyOnceWith("blob:deleted");
});

it("rejects an upload in the batch that removes its target", () => {
  const targets = initialTargets();
  const post = targets.photoPost.posts[0];
  const medium = post.media[0];
  const { result } = renderHook(() => useProjectImages(targets));
  const revoke = vi.spyOn(URL, "revokeObjectURL");

  act(() => {
    result.current.removePhotoImages(post.id, [medium.id]);
    result.current.setPhotoMapImage(post.id, "media", medium.id, image("blob:deleted"));
  });
  expect(result.current.photoImages).toEqual({});
  expect(revoke).toHaveBeenCalledExactlyOnceWith("blob:deleted");
});

it("accepts an old callback for a target that still exists", () => {
  const targets = initialTargets();
  const profile = targets.messenger.profiles[0].id;
  const { result, rerender } = renderHook(
    (currentTargets) => useProjectImages(currentTargets),
    { initialProps: targets },
  );
  const previous = result.current;
  rerender({ ...targets, photoPost: { ...targets.photoPost, theme: "dark" } });

  const selected = image("blob:available");
  act(() => previous.setMessengerImage(profile, selected));
  expect(result.current.messengerImages).toEqual({ [profile]: selected });
});
