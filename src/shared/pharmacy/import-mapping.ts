/** Guesses which app field an Excel column header means, for medicine imports from old software. */
export const IMPORT_FIELDS = ["brand", "strength", "salt", "company", "packing", "mrp", "cost", "batch", "expiry", "quantity", "rack", "skip"] as const;
export type ImportField = (typeof IMPORT_FIELDS)[number];

const HINTS: ReadonlyArray<readonly [ImportField, RegExp]> = [
  ["salt", /salt|generic|formula|composition/],
  ["brand", /brand|item|product|medicine|name|description/],
  ["strength", /strength|potency|dose|mg/],
  ["company", /company|manufacturer|mfg|make/],
  ["packing", /pack|packing|pkg/],
  ["mrp", /mrp|retail|sale price|trade price|t\.?p|price/],
  ["cost", /cost|purchase|net rate|rate/],
  ["batch", /batch|lot/],
  ["expiry", /exp/],
  ["quantity", /qty|quantity|stock|balance/],
  ["rack", /rack|shelf|location/]
];

export function guessField(header: string): ImportField {
  const h = header.toLowerCase().trim();
  for (const [field, pattern] of HINTS) if (pattern.test(h)) return field;
  return "skip";
}

/** Maps every header; a field already taken by an earlier column falls back to "skip". */
export function guessMapping(headers: readonly string[]): ImportField[] {
  const used = new Set<ImportField>();
  return headers.map((h) => {
    const f = guessField(h);
    if (f === "skip" || used.has(f)) return "skip";
    used.add(f);
    return f;
  });
}
