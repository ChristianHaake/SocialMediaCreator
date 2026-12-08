import { useLayoutEffect, useRef, useState } from "react";
import type {
  ImageState,
  MessengerImages,
  MessengerState,
  MicroblogImages,
  MicroblogState,
  ModuleType,
  PhotoPostImages,
  PhotoPostState,
  PostComment,
} from "../domain/types";
import type { ProjectImageMaps } from "../shared/lib/projectArchives";

// Own-property read so ids like "__proto__" never resolve to Object.prototype.
function own<T>(map: Record<string, T>, key: string): T | undefined {
  return Object.hasOwn(map, key) ? map[key] : undefined;
}

function revokeImage(image: ImageState | null | undefined) {
  if (image) URL.revokeObjectURL(image.url);
}

function revokePhotoImages(images: PhotoPostImages) {
  Object.values(images).forEach(({ profileImage, media, commentImages }) => {
    revokeImage(profileImage);
    Object.values(media).forEach(revokeImage);
    Object.values(commentImages).forEach(revokeImage);
  });
}

function revokeMicroblogImages(images: MicroblogImages) {
  Object.values(images).forEach(({ profileImage, commentImages }) => {
    revokeImage(profileImage);
    Object.values(commentImages).forEach(revokeImage);
  });
}

function revokeMessengerImages(images: MessengerImages) {
  Object.values(images).forEach(revokeImage);
}

type ImageTargets = {
  photoPost: PhotoPostState;
  messenger: MessengerState;
  microblog: MicroblogState;
};

function hasCommentImageTarget(comments: PostComment[], itemId: string) {
  return comments.some((comment) =>
    comment.id === itemId || comment.replies.some((reply) => reply.id === itemId),
  );
}

export function useProjectImages(targets: ImageTargets) {
  const [photoImages, setPhotoImages] = useState<PhotoPostImages>({});
  const [messengerImages, setMessengerImages] = useState<MessengerImages>({});
  const [microblogImages, setMicroblogImages] = useState<MicroblogImages>({});
  const [imageGeneration, setImageGeneration] = useState<Record<ModuleType, number>>({
    photoPost: 0,
    messenger: 0,
    microblog: 0,
  });
  const imageGenerationRef = useRef(imageGeneration);
  const currentTargets = useRef(targets);
  // Deletion callbacks can run before React commits the updated post.
  const removalsBeforeCommit = useRef(new Set<string>());
  const mounted = useRef(false);

  useLayoutEffect(() => {
    currentTargets.current = targets;
    removalsBeforeCommit.current.clear();
  }, [targets]);
  const photoImagesRef = useRef(photoImages);
  const messengerImagesRef = useRef(messengerImages);
  const microblogImagesRef = useRef(microblogImages);

  photoImagesRef.current = photoImages;
  messengerImagesRef.current = messengerImages;
  microblogImagesRef.current = microblogImages;

  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      revokePhotoImages(photoImagesRef.current);
      revokeMessengerImages(messengerImagesRef.current);
      revokeMicroblogImages(microblogImagesRef.current);
    };
  }, []);

  function invalidateModuleUploads(module: ModuleType) {
    const current = imageGenerationRef.current;
    const next = { ...current, [module]: current[module] + 1 };
    imageGenerationRef.current = next;
    setImageGeneration(next);
  }

  function discardStaleUpload(
    module: ModuleType,
    image: ImageState | null,
    targetExists: boolean,
  ) {
    if (
      mounted.current &&
      targetExists &&
      imageGeneration[module] === imageGenerationRef.current[module]
    ) return false;
    revokeImage(image);
    return true;
  }

  function removalKey(module: ModuleType, postId: string, itemId?: string) {
    return JSON.stringify([module, postId, itemId]);
  }

  function postImageRemoved(module: ModuleType, postId: string, itemId?: string) {
    const removals = removalsBeforeCommit.current;
    return removals.has(removalKey(module, postId)) ||
      (itemId !== undefined && removals.has(removalKey(module, postId, itemId)));
  }

  function clearModuleImages(module: ModuleType) {
    invalidateModuleUploads(module);
    if (module === "photoPost") {
      revokePhotoImages(photoImagesRef.current);
      setPhotoImages({});
    } else if (module === "messenger") {
      revokeMessengerImages(messengerImagesRef.current);
      setMessengerImages({});
    } else {
      revokeMicroblogImages(microblogImagesRef.current);
      setMicroblogImages({});
    }
  }

  function replaceModuleImages(module: ModuleType, images: ProjectImageMaps) {
    invalidateModuleUploads(module);
    if (module === "photoPost") {
      revokePhotoImages(photoImagesRef.current);
      setPhotoImages(images.photoPost);
    } else if (module === "messenger") {
      revokeMessengerImages(messengerImagesRef.current);
      setMessengerImages(images.messenger);
    } else {
      revokeMicroblogImages(microblogImagesRef.current);
      setMicroblogImages(images.microblog);
    }
  }

  function setPhotoImage(postId: string, image: ImageState | null) {
    const post = currentTargets.current.photoPost.posts.find((item) => item.id === postId);
    const targetExists = !!post && !postImageRemoved("photoPost", postId);
    if (discardStaleUpload("photoPost", image, targetExists)) return;
    setPhotoImages((current) => {
      const previous = own(current, postId)?.profileImage;
      if (previous?.url !== image?.url) revokeImage(previous);
      const currentPostImages = own(current, postId) ?? {
        profileImage: null,
        media: {},
        commentImages: {},
      };
      const nextPostImages = { ...currentPostImages, profileImage: image };
      const next = { ...current, [postId]: nextPostImages };
      if (
        !nextPostImages.profileImage &&
        Object.keys(nextPostImages.media).length === 0 &&
        Object.keys(nextPostImages.commentImages).length === 0
      ) {
        delete next[postId];
      }
      return next;
    });
  }

  function removePhotoPostImages(postId: string) {
    removalsBeforeCommit.current.add(removalKey("photoPost", postId));
    setPhotoImages((current) => {
      const postImages = own(current, postId);
      if (!postImages) return current;
      revokeImage(postImages.profileImage);
      Object.values(postImages.media).forEach(revokeImage);
      Object.values(postImages.commentImages).forEach(revokeImage);
      const next = { ...current };
      delete next[postId];
      return next;
    });
  }

  function setPhotoMapImage(
    postId: string,
    collection: "media" | "commentImages",
    itemId: string,
    image: ImageState | null,
  ) {
    const post = currentTargets.current.photoPost.posts.find((item) => item.id === postId);
    const targetExists =
      !!post &&
      !postImageRemoved("photoPost", postId, itemId) &&
      (collection === "media"
        ? post.media.some((item) => item.id === itemId)
        : hasCommentImageTarget(post.comments, itemId));
    if (discardStaleUpload("photoPost", image, targetExists)) return;
    setPhotoImages((current) => {
      const postImages = own(current, postId) ?? {
        profileImage: null,
        media: {},
        commentImages: {},
      };
      const previous = postImages[collection][itemId];
      if (previous?.url !== image?.url) revokeImage(previous);
      const items = { ...postImages[collection] };
      if (image) items[itemId] = image;
      else delete items[itemId];
      const nextPostImages = { ...postImages, [collection]: items };
      const next = { ...current, [postId]: nextPostImages };
      if (
        !nextPostImages.profileImage &&
        Object.keys(nextPostImages.media).length === 0 &&
        Object.keys(nextPostImages.commentImages).length === 0
      ) {
        delete next[postId];
      }
      return next;
    });
  }

  function removePhotoImages(postId: string, ids: string[]) {
    ids.forEach((id) => removalsBeforeCommit.current.add(removalKey("photoPost", postId, id)));
    setPhotoImages((current) => {
      const postImages = own(current, postId);
      if (!postImages) return current;
      const media = { ...postImages.media };
      const commentImages = { ...postImages.commentImages };
      ids.forEach((id) => {
        revokeImage(media[id]);
        revokeImage(commentImages[id]);
        delete media[id];
        delete commentImages[id];
      });
      const nextPostImages = { ...postImages, media, commentImages };
      const next = { ...current, [postId]: nextPostImages };
      if (
        !nextPostImages.profileImage &&
        Object.keys(media).length === 0 &&
        Object.keys(commentImages).length === 0
      ) {
        delete next[postId];
      }
      return next;
    });
  }

  function setMessengerImage(profileId: string, image: ImageState | null) {
    const targetExists = currentTargets.current.messenger.profiles.some(
      (profile) => profile.id === profileId,
    );
    if (discardStaleUpload("messenger", image, targetExists)) return;
    setMessengerImages((current) => {
      const previous = own(current, profileId);
      if (previous?.url !== image?.url) revokeImage(previous);
      const next = { ...current };
      if (image) next[profileId] = image;
      else delete next[profileId];
      return next;
    });
  }

  function setMicroblogProfileImage(
    postId: string,
    image: ImageState | null,
  ) {
    const post = currentTargets.current.microblog.posts.find((item) => item.id === postId);
    const targetExists = !!post && !postImageRemoved("microblog", postId);
    if (discardStaleUpload("microblog", image, targetExists)) return;
    setMicroblogImages((current) => {
      const currentPostImages = own(current, postId) ?? {
        profileImage: null,
        commentImages: {},
      };
      const previous = currentPostImages.profileImage;
      if (previous?.url !== image?.url) revokeImage(previous);
      const nextPostImages = { ...currentPostImages, profileImage: image };
      const next = { ...current, [postId]: nextPostImages };
      if (!image && Object.keys(nextPostImages.commentImages).length === 0) {
        delete next[postId];
      }
      return next;
    });
  }

  function setMicroblogCommentImage(
    postId: string,
    itemId: string,
    image: ImageState | null,
  ) {
    const post = currentTargets.current.microblog.posts.find((item) => item.id === postId);
    const targetExists =
      !!post &&
      !postImageRemoved("microblog", postId, itemId) &&
      hasCommentImageTarget(post.comments, itemId);
    if (discardStaleUpload("microblog", image, targetExists)) return;
    setMicroblogImages((current) => {
      const postImages = own(current, postId) ?? {
        profileImage: null,
        commentImages: {},
      };
      const previous = postImages.commentImages[itemId];
      if (previous?.url !== image?.url) revokeImage(previous);
      const commentImages = { ...postImages.commentImages };
      if (image) commentImages[itemId] = image;
      else delete commentImages[itemId];
      const nextPostImages = { ...postImages, commentImages };
      const next = { ...current, [postId]: nextPostImages };
      if (
        !nextPostImages.profileImage &&
        Object.keys(commentImages).length === 0
      ) {
        delete next[postId];
      }
      return next;
    });
  }

  function removeMicroblogImages(postId: string, ids: string[]) {
    ids.forEach((id) => removalsBeforeCommit.current.add(removalKey("microblog", postId, id)));
    setMicroblogImages((current) => {
      const postImages = own(current, postId);
      if (!postImages) return current;
      const commentImages = { ...postImages.commentImages };
      ids.forEach((id) => {
        revokeImage(commentImages[id]);
        delete commentImages[id];
      });
      const nextPostImages = { ...postImages, commentImages };
      const next = { ...current, [postId]: nextPostImages };
      if (
        !nextPostImages.profileImage &&
        Object.keys(commentImages).length === 0
      ) {
        delete next[postId];
      }
      return next;
    });
  }

  function removeMicroblogPostImage(postId: string) {
    removalsBeforeCommit.current.add(removalKey("microblog", postId));
    setMicroblogImages((current) => {
      const postImages = own(current, postId);
      if (postImages) {
        revokeImage(postImages.profileImage);
        Object.values(postImages.commentImages).forEach(revokeImage);
      }
      const next = { ...current };
      delete next[postId];
      return next;
    });
  }

  return {
    photoImages,
    messengerImages,
    microblogImages,
    imageGeneration,
    clearModuleImages,
    replaceModuleImages,
    setPhotoImage,
    setPhotoMapImage,
    removePhotoImages,
    removePhotoPostImages,
    setMessengerImage,
    setMicroblogProfileImage,
    setMicroblogCommentImage,
    removeMicroblogImages,
    removeMicroblogPostImage,
  };
}
