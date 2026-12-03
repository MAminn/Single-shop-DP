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

/** Vowel-free form, so "Sherouk" can still *suggest* "Shorouk". */
function looseKey(key: string): string {
  return key.replace(/[aeiouy]/g, "");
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

  const loose = looseKey(needle);
  if (loose.length < 3) return [];
  return keyed
    .filter(({ keys }) => keys.some((k) => looseKey(k).includes(loose)))
    .map((d) => d.option);
}
