const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const MAX_AVATAR_URL_LENGTH = 200000;

/**
 * Allows only empty strings, HTTPS image URLs, or base64-encoded raster data URIs.
 * Blocks javascript:, data:text/html, and SVG data URIs that can carry scripts.
 */
export function sanitizeSafeImageUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_AVATAR_URL_LENGTH) return "";

  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") {
      return parsed.toString().slice(0, MAX_AVATAR_URL_LENGTH);
    }
  } catch {
    return "";
  }

  return "";
}

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);
