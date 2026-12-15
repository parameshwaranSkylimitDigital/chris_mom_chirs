import { compressImage } from "./imageCompression";

const CLOUD_NAME =
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "dcpgb06dc";
const UPLOAD_PRESET =
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "chris_mom_chirs";

export const MAX_VIDEO_MB = 50;
export const MAX_VIDEO_BYTES = MAX_VIDEO_MB * 1024 * 1024;

export async function uploadImageToCloudinary(file: File): Promise<string> {
  const compressed = await compressImage(file);
  const form = new FormData();
  form.append("file", compressed, "photo.jpg");
  form.append("upload_preset", UPLOAD_PRESET);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body: form,
    }
  );
  if (!res.ok) {
    throw new Error("Failed to upload image to Cloudinary");
  }
  const data = (await res.json()) as { secure_url?: string };
  if (!data.secure_url) {
    throw new Error("Missing Cloudinary image URL");
  }
  return data.secure_url;
}

export async function uploadVideoToCloudinary(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", UPLOAD_PRESET);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`,
    {
      method: "POST",
      body: form,
    }
  );
  if (!res.ok) {
    throw new Error("Failed to upload video to Cloudinary");
  }
  const data = (await res.json()) as { secure_url?: string };
  if (!data.secure_url) {
    throw new Error("Missing Cloudinary video URL");
  }
  return data.secure_url;
}

export function getCloudinaryVideoThumbnail(videoUrl: string): string | null {
  if (!videoUrl.includes("res.cloudinary.com") || !videoUrl.includes("/video/upload/")) {
    return null;
  }
  return videoUrl
    .replace("/video/upload/", "/video/upload/so_0,w_480,q_auto,f_jpg/")
    .replace(/\.[a-z0-9]+(\?.*)?$/i, ".jpg$1");
}
