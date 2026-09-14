"use client";

/**
 * Shrink an image in the browser before it is uploaded.
 *
 * Uploads travel through a server action, and Next caps a server action's
 * request body (1MB by default; see next.config.ts). A phone photo or a wide
 * banner is several times that, so it was rejected before the action ever ran
 * and the page fell over. Raising the cap alone would not be enough: Vercel
 * refuses a request body over 4.5MB to a serverless function, whatever the
 * framework is configured to allow.
 *
 * So the file is made small here instead. A 4MB camera photo lands at a couple
 * of hundred KB, which uploads faster and never approaches either limit.
 */

/**
 * What the upload transport will actually carry, matching
 * `serverActions.bodySizeLimit` in next.config.ts. Kept a little under Vercel's
 * own 4.5MB ceiling for a serverless request body, which no framework setting
 * can raise.
 */
export const UPLOAD_BODY_LIMIT_BYTES = 4 * 1024 * 1024;

/** Files under this are already small enough; leave them exactly as they are. */
const PASS_THROUGH_BYTES = 700 * 1024;
/** Longest edge after shrinking. Comfortably past any card or hero we render. */
const MAX_EDGE = 2048;
const JPEG_QUALITY = 0.82;

export async function shrinkImage(file: File): Promise<File> {
  // Small enough already: keep the original bytes, so a small PNG logo keeps
  // its transparency rather than being flattened onto black.
  if (file.size <= PASS_THROUGH_BYTES) return file;
  if (!file.type.startsWith("image/")) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    // JPEG has no alpha, so anything transparent would come out black.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
    );
    if (!blob || blob.size >= file.size) return file;

    const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    // Any browser that cannot do this uploads the original and gets the
    // server's own error if it is too large.
    return file;
  }
}

/** Human size for an error message, e.g. "4.2 MB". */
export function humanSize(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.round(bytes / 1024)} KB`;
}

/** The picture's natural size, so a caller can decide on its shape first. */
export async function readImageSize(file: File): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close?.();
  return size;
}
