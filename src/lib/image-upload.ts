/**
 * Image & document upload utility for SealMate.
 *
 * - If NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
 *   are configured (100% free Cloudinary 25 GB/mo tier), uploads compressed images
 *   to Cloudinary and returns fast WebP-optimized CDN URLs (`f_auto,q_auto`).
 * - Otherwise gracefully falls back to lightweight compressed JPEG/WebP data URLs
 *   so uploads work out of the box with zero paid cloud storage.
 */

const CLOUDINARY_CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
const CLOUDINARY_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? "";

export function isCloudMediaConfigured(): boolean {
  return Boolean(CLOUDINARY_CLOUD && CLOUDINARY_PRESET);
}

function optimizeCloudinaryUrl(url: string): string {
  if (!url.includes("/image/upload/")) return url;
  return url.replace("/image/upload/", "/image/upload/f_auto,q_auto/");
}

async function uploadDataUrlToCloudinary(dataUrl: string): Promise<string | null> {
  if (!isCloudMediaConfigured()) return null;
  try {
    const formData = new FormData();
    formData.append("file", dataUrl);
    formData.append("upload_preset", CLOUDINARY_PRESET);
    formData.append("folder", "sealmate");

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD)}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { secure_url?: string };
    return json.secure_url ? optimizeCloudinaryUrl(json.secure_url) : null;
  } catch {
    return null;
  }
}

/**
 * Compresses a user-selected image File and uploads to Cloudinary CDN when
 * configured (or returns a lightweight compressed data URL fallback).
 */
export function compressImageFile(
  file: File,
  maxDimension = 720,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please select an image file (JPG, PNG, or WebP)."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = async () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        const localDataUrl = ctx
          ? (ctx.drawImage(img, 0, 0, width, height),
            canvas.toDataURL("image/jpeg", quality))
          : String(reader.result);

        // Prefer fast CDN URL if Cloudinary free tier is configured
        const cloudUrl = await uploadDataUrlToCloudinary(localDataUrl);
        resolve(cloudUrl ?? localDataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Reads a CIDA certificate / business registration document (image or PDF up to 2MB)
 * for contractor verification review.
 */
export async function readVerificationDocument(
  file: File
): Promise<{ url: string; name: string }> {
  if (file.type.startsWith("image/")) {
    const url = await compressImageFile(file, 960, 0.8);
    return { url, name: file.name };
  }
  if (file.type === "application/pdf") {
    if (file.size > 2 * 1024 * 1024) {
      throw new Error("PDF must be under 2 MB.");
    }
    const url = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed to read PDF file."));
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
    return { url, name: file.name };
  }
  throw new Error("Please upload a JPG, PNG, WebP, or PDF document.");
}
