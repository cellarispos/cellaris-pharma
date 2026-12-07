/** Ranks medicines for the billing search box: brand prefix beats salt match beats anywhere. */
export interface Searchable {
  readonly brand: string;
  readonly salt: string;
  readonly strength: string;
}

export function normalise(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

const SCORE = { brandExact: 100, brandPrefix: 80, saltPrefix: 60, brandContains: 40, saltContains: 30, none: 0 } as const;

export function matchScore(item: Searchable, query: string): number {
  const q = normalise(query);
  if (!q) return SCORE.none;
  const brand = normalise(`${item.brand} ${item.strength}`);
  const salt = normalise(item.salt);
  if (normalise(item.brand) === q) return SCORE.brandExact;
  if (brand.startsWith(q)) return SCORE.brandPrefix;
  if (salt.startsWith(q) || salt.split(" ").some((w) => w.startsWith(q))) return SCORE.saltPrefix;
  if (brand.includes(q)) return SCORE.brandContains;
  if (salt.includes(q)) return SCORE.saltContains;
  return SCORE.none;
}

export function searchMedicines<T extends Searchable>(items: readonly T[], query: string, limit = 20): T[] {
  return items
    .map((item) => ({ item, score: matchScore(item, query) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.item.brand.localeCompare(b.item.brand))
    .slice(0, limit)
    .map((r) => r.item);
}
