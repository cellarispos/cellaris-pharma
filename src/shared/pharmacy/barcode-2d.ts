import { endOfMonth, type IsoDate } from "../core/time";

/**
 * Parses the GS1 DataMatrix printed on DRAP-registered packs:
 *   (01) GTIN-14 · (17) expiry YYMMDD · (10) batch · (21) serial
 * Accepts the raw scanner string (FNC1 sent as ASCII 29, optional "]d2" prefix) or the human-readable
 * "(01)…(17)…(10)…" form. Unknown fixed-length AIs are skipped; an unknown variable AI stops parsing.
 */
export interface Gs1Pack {
  readonly gtin: string;
  readonly expiry?: IsoDate;
  readonly batch?: string;
  readonly serial?: string;
}

const GROUP_SEPARATOR = "\u001d";
const FIXED_LENGTH: Readonly<Record<string, number>> = { "01": 14, "11": 6, "13": 6, "15": 6, "17": 6 };
const VARIABLE = new Set(["10", "21", "240", "30"]);
const MAX_VARIABLE = 20;

function expiryFromYymmdd(value: string): IsoDate | undefined {
  if (!/^\d{6}$/.test(value)) return undefined;
  const year = 2000 + Number(value.slice(0, 2));
  const month = Number(value.slice(2, 4));
  const day = Number(value.slice(4, 6));
  if (month < 1 || month > 12) return undefined;
  if (day === 0) return endOfMonth(year, month);
  return `${year}-${value.slice(2, 4)}-${value.slice(4, 6)}`;
}

function fromHumanReadable(text: string): Map<string, string> {
  const fields = new Map<string, string>();
  for (const match of text.matchAll(/\((\d{2,4})\)([^(]*)/g)) fields.set(match[1], match[2].trim());
  return fields;
}

function readAi(rest: string): string | undefined {
  const two = rest.slice(0, 2);
  if (FIXED_LENGTH[two] !== undefined || VARIABLE.has(two)) return two;
  const three = rest.slice(0, 3);
  return VARIABLE.has(three) ? three : undefined;
}

function fromRaw(text: string): Map<string, string> {
  const fields = new Map<string, string>();
  let rest = text.replace(/^\]d2/, "");
  if (rest.startsWith(GROUP_SEPARATOR)) rest = rest.slice(1);
  while (rest.length > 0) {
    const ai = readAi(rest);
    if (!ai) break;
    rest = rest.slice(ai.length);
    const fixed = FIXED_LENGTH[ai];
    if (fixed !== undefined) {
      fields.set(ai, rest.slice(0, fixed));
      rest = rest.slice(fixed);
    } else {
      const end = rest.indexOf(GROUP_SEPARATOR);
      const value = end === -1 ? rest : rest.slice(0, end);
      fields.set(ai, value.slice(0, MAX_VARIABLE));
      rest = end === -1 ? "" : rest.slice(end + 1);
    }
  }
  return fields;
}

export function parseGs1(scanned: string): Gs1Pack | null {
  const text = scanned.trim();
  const fields = text.startsWith("(") ? fromHumanReadable(text) : fromRaw(text);
  const gtin = fields.get("01");
  if (!gtin || !/^\d{14}$/.test(gtin)) return null;
  const expiryRaw = fields.get("17");
  return {
    gtin,
    expiry: expiryRaw ? expiryFromYymmdd(expiryRaw) : undefined,
    batch: fields.get("10") || undefined,
    serial: fields.get("21") || undefined
  };
}
