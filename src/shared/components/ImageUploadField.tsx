import { ImagePlus, Trash2 } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ChangeEvent } from "react";
import { flushSync } from "react-dom";
import type { ImageState } from "../../domain/types";
import { useTranslation } from "../../i18n";
import { prepareImageForUpload } from "../lib/imageFiles";
import { trackImageUpload } from "../lib/imageUploadWork";

type ImageUploadFieldProps = {
  id: string;
  label: string;
  ownerId?: string;
  // Screen-reader-only addition that tells repeated fields apart,
  // e.g. "Comment 2" for each comment's profile image.
  context?: string;
  image: ImageState | null;
  onChange: (image: ImageState | null) => void;
  onError: (message: string | null) => void;
};

// The error handler scopes requests to one app instance across editor remounts.
const latestUploads = new WeakMap<ImageUploadFieldProps["onError"], Map<string, symbol>>();

export function ImageUploadField({
  id,
  label,
  ownerId,
  context,
  image,
  onChange,
  onError,
}: ImageUploadFieldProps) {
  const fullLabel = context ? `${label} – ${context}` : label;
  const { t } = useTranslation();
  const [processing, setProcessing] = useState(false);
  const mounted = useRef(false);
  const pendingRequest = useRef<symbol | null>(null);
  const target = JSON.stringify([id, ownerId]);

  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || pendingRequest.current) return;

    let uploads = latestUploads.get(onError);
    if (!uploads) {
      uploads = new Map();
      latestUploads.set(onError, uploads);
    }
    const request = Symbol();
    pendingRequest.current = request;
    uploads.set(target, request);
    setProcessing(true);
    onError(null);
    trackImageUpload(processSelectedFile(file, uploads, request));
  }

  async function processSelectedFile(
    file: File,
    uploads: Map<string, symbol>,
    request: symbol,
  ) {
    try {
      const result = await prepareImageForUpload(file).catch(() => ({
        error: "image.decodeFailed" as const,
      }));
      if (uploads.get(target) !== request) {
        if ("image" in result) URL.revokeObjectURL(result.image.url);
        return;
      }
      if ("error" in result) {
        if (mounted.current) onError(t(result.error));
        return;
      }
      // Reload may save the project as soon as the tracked promise settles.
      flushSync(() => onChange(result.image));
    } finally {
      if (uploads.get(target) === request) uploads.delete(target);
      pendingRequest.current = null;
      if (mounted.current) setProcessing(false);
    }
  }

  return (
    <div className="image-upload">
      <span className="field-label" id={`${id}-label`}>
        {label}
        {context && <span className="visually-hidden"> – {context}</span>}
      </span>
      <div className="image-upload__actions">
        <label
          aria-disabled={processing}
          className="button button--secondary"
          htmlFor={id}
          id={`${id}-action`}
        >
          <ImagePlus aria-hidden="true" size={18} />
          {processing
            ? t("image.processing")
            : image
              ? t("image.replace")
              : t("image.choose")}
        </label>
        <input
          aria-labelledby={`${id}-label ${id}-action`}
          accept=".jpg,.jpeg,.png,.webp,.avif,.gif,.heic,image/jpeg,image/png,image/webp,image/avif,image/gif,image/heic"
          className="visually-hidden"
          disabled={processing}
          id={id}
          onChange={handleFileChange}
          type="file"
        />
        {image && (
          <button
            aria-label={t("image.remove", { label: fullLabel })}
            className="icon-button"
            disabled={processing}
            onClick={() => {
              latestUploads.get(onError)?.delete(target);
              onChange(null);
            }}
            type="button"
          >
            <Trash2 aria-hidden="true" size={18} />
          </button>
        )}
      </div>
      <span className="field-hint">
        {image?.fileName ?? t("image.hint")}
      </span>
    </div>
  );
}
