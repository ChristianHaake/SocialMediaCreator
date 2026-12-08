import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import type { ImageState } from "../../domain/types";
import { LocaleProvider } from "../../i18n";
import { prepareImageForUpload } from "../lib/imageFiles";
import { waitForImageUploads } from "../lib/imageUploadWork";
import { ImageUploadField } from "./ImageUploadField";

vi.mock("../lib/imageFiles", () => ({ prepareImageForUpload: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const image: ImageState = {
  blob: new Blob(),
  fileName: "photo.png",
  optimized: false,
  url: "blob:old-upload",
};

function pendingUpload() {
  let finish!: (result: Awaited<ReturnType<typeof prepareImageForUpload>>) => void;
  vi.mocked(prepareImageForUpload).mockReturnValueOnce(new Promise((resolve) => {
    finish = resolve;
  }));
  return finish;
}

function renderField() {
  const onChange = vi.fn();
  const onError = vi.fn();
  function field(generation: number) {
    return (
      <StrictMode>
        <LocaleProvider>
          <ImageUploadField
            id="photo"
            image={null}
            key={generation}
            label="Photo"
            onChange={onChange}
            onError={onError}
          />
        </LocaleProvider>
      </StrictMode>
    );
  }

  const { getByLabelText, rerender } = render(field(0));
  return {
    onChange,
    onError,
    input: () => getByLabelText(/^Photo/),
    remount: () => rerender(field(1)),
  };
}

function selectPhoto(input: HTMLElement) {
  fireEvent.change(input, { target: { files: [new File(["photo"], "photo.png")] } });
}

it("waits for the original target's upload after the field is remounted", async () => {
  const finish = pendingUpload();
  const { input, onChange, remount } = renderField();
  selectPhoto(input());
  expect(input()).toBeDisabled();

  remount();
  let finished = false;
  const waiting = waitForImageUploads().then(() => {
    expect(onChange).toHaveBeenCalledExactlyOnceWith(image);
    finished = true;
  });
  await Promise.resolve();
  expect(finished).toBe(false);
  await act(async () => {
    finish({ image });
    await waiting;
  });
});

it("does not display errors from the old field after remounting", async () => {
  const finish = pendingUpload();
  const { input, onChange, onError, remount } = renderField();
  selectPhoto(input());
  remount();
  await act(async () => finish({ error: "image.decodeFailed" }));
  expect(onChange).not.toHaveBeenCalled();
  expect(onError).toHaveBeenCalledExactlyOnceWith(null);
});

it("discards the older image when the same target starts a new upload", async () => {
  const finish = pendingUpload();
  const revoke = vi.spyOn(URL, "revokeObjectURL");
  const { input, onChange, remount } = renderField();
  selectPhoto(input());
  remount();
  const latest = { ...image, url: "blob:new-upload" };
  vi.mocked(prepareImageForUpload).mockResolvedValueOnce({ image: latest });
  await act(async () => selectPhoto(input()));
  await act(async () => finish({ image }));
  expect(onChange).toHaveBeenCalledExactlyOnceWith(latest);
  expect(revoke).toHaveBeenCalledExactlyOnceWith(image.url);
});
