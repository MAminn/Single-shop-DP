/** True for a single-product page (/shop/<slug>), not for the /shop listing. */
export function isProductRoute(url: string | undefined | null): boolean {
  const path = (url ?? "").split(/[?#]/)[0] ?? "";
  return /^\/shop\/[^/]+\/?$/.test(path);
}
