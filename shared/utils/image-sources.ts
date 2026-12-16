/** Smaller copies of uploaded images (served by server/image-resize.ts). */

export const RESIZE_WIDTHS: readonly number[] = [480, 720];

/** Upload originals are stored at about this width. */
const ORIGINAL_WIDTH = 1000;

/** How wide the product page's main picture is on screen. */
export const PRODUCT_MAIN_SIZES = "(min-width: 1024px) 560px, min(78vw, 340px)";

/** How wide a product card picture is on screen. */
export const PRODUCT_CARD_SIZES =
  "(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw";

/** srcset for an uploaded raster image; undefined for anything else. */
export function uploadSrcSet(url: string | null | undefined): string | undefined {
  const match = url?.match(/^\/uploads\/([A-Za-z0-9_\-/]+\.(?:webp|jpe?g|png))$/);
  if (!match) return undefined;
  const smaller = RESIZE_WIDTHS.map((w) => `/img/${w}/${match[1]} ${w}w`);
  return [...smaller, `${url} ${ORIGINAL_WIDTH}w`].join(", ");
}
