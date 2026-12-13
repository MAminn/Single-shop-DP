/**
 * Pages that run without the site footer: a single product page and the
 * checkout. Everything else (home, shop, the product list, cart, info
 * pages, order confirmation) keeps it.
 */
export function hidesFooter(pathname: string): boolean {
  const path = pathname.split("?")[0]!.replace(/\/+$/, "") || "/";
  if (path === "/checkout" || path.startsWith("/checkout/")) return true;
  // /featured/products/<id> is a product page; /featured/products is the list.
  return /^\/featured\/products\/[^/]+$/.test(path);
}
