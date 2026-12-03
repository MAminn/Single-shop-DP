/**
 * Text normalisation for Bosta place names, shared by the server matcher and
 * the checkout comboboxes. Bosta's own data is inconsistent ("ElMaadi" vs
 * "Ein Shams", ه vs ة), so compare keys, never raw strings.
 */
export function areaKey(value: string | null | undefined): string {
  return (value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ًͯ-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .split(/[^\p{L}\p{N}]+/u)
    .map((word) => {
      if (word === "el" || word === "al") return "";
      return word.replace(/^(el|al|ال)(?=.{3,})/, "");
    })
    .join("");
}

/** True when some part of `text` is at most one typo away from `needle`. */
function nearlyContains(text: string, needle: string): boolean {
  // Edit distance where a match may start anywhere in `text`.
  let row = Array.from({ length: needle.length + 1 }, (_, i) => i);
  for (const char of text) {
    const next = [0];
    for (let i = 1; i <= needle.length; i++) {
      const cost = needle[i - 1] === char ? 0 : 1;
      next[i] = Math.min(row[i - 1]! + cost, row[i]! + 1, next[i - 1]! + 1);
    }
    row = next;
    if (row[needle.length]! <= 1) return true;
  }
  return false;
}

/**
 * Search-box filtering. Only ever used to list suggestions the customer then
 * picks from — never to decide an address on their behalf.
 */
export function filterAreaOptions<T extends { keywords: string[] }>(
  options: T[],
  query: string,
): T[] {
  const needle = areaKey(query);
  if (!needle) return options;

  const keyed = options.map((option) => ({
    option,
    keys: option.keywords.map(areaKey),
  }));
  const direct = keyed.filter(({ keys }) => keys.some((k) => k.includes(needle)));
  if (direct.length > 0) {
    // keywords[0] is the option's own name; later ones are aliases/its zone.
    const rank = ({ keys }: { keys: string[] }) =>
      keys[0] === needle ? 0 : keys[0]?.startsWith(needle) ? 1 : 2;
    return direct.sort((a, b) => rank(a) - rank(b)).map((d) => d.option);
  }

  // Typo suggestions ("Sherouk" for "Shorouk"); short words would match anything.
  if (needle.length < 5) return [];
  return keyed
    .filter(({ keys }) => keys.some((k) => nearlyContains(k, needle)))
    .map((d) => d.option);
}
