/** Browser cache rules for built files, uploads and server-rendered pages. */

/** For files whose name changes whenever their content does. */
export const IMMUTABLE = "public, max-age=31536000, immutable";

/** For files in /assets that keep their name when replaced. */
export const ONE_DAY = "public, max-age=86400";

/** Cache header for a file served from dist/client, or null to leave it alone. */
export function builtFileCacheControl(filePath: string): string | null {
  // Vite puts a content hash in every name under these folders.
  return /[\\/]assets[\\/](entries|chunks|static)[\\/]/.test(filePath)
    ? IMMUTABLE
    : null;
}

/**
 * Vike sends pages with "no-store", which also disables the browser's instant
 * back/forward. Anonymous visitors get "private, no-cache" (always re-checked,
 * never kept by a shared cache). Signed-in pages keep "no-store" so nothing
 * account-related can be re-shown after logging out.
 */
export function pageCacheControl(options: {
  contentType: string | undefined;
  statusCode: number;
  signedIn: boolean;
}): string | null {
  const isHtml = options.contentType?.startsWith("text/html") ?? false;
  if (!isHtml || options.statusCode !== 200 || options.signedIn) return null;
  return "private, no-cache";
}
