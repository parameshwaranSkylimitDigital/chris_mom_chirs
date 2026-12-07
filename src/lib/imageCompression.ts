import type { Id } from "../../convex/_generated/dataModel";

/**
 * Compress an image file client-side to stay well within Convex's 1 GB free-tier
 * storage and egress limits (max 1080px on longest edge, JPEG quality 0.78).
 */
export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 1080;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize canvas for image compression");
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Image compression failed"));
      },
      "image/jpeg",
      0.78
    );
  });
}

export async function uploadCompressedImage(
  file: File,
  getUploadUrl: () => Promise<string>
): Promise<Id<"_storage">> {
  const compressed = await compressImage(file);
  const uploadUrl = await getUploadUrl();
  const res = await fetch(uploadUrl, {
    method: "POST",
    headers: { "Content-Type": compressed.type || "image/jpeg" },
    body: compressed,
  });
  if (!res.ok) {
    throw new Error("Failed to upload image to storage");
  }
  const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
  return storageId;
}
