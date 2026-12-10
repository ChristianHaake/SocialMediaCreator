const pendingUploads = new Set<Promise<void>>();

export function hasPendingImageUploads() {
  return pendingUploads.size > 0;
}

export function trackImageUpload(upload: Promise<void>) {
  pendingUploads.add(upload);
  const remove = () => pendingUploads.delete(upload);
  void upload.then(remove, remove);
}

export async function waitForImageUploads() {
  while (pendingUploads.size > 0) {
    await Promise.allSettled(pendingUploads);
  }
}
