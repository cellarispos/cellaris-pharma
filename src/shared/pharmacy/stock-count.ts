export interface CountLine {
  readonly system: number;
  readonly counted: number | null;
}

export type CountState = "pending" | "match" | "short" | "extra";

export function countState(line: CountLine): CountState {
  if (line.counted === null) return "pending";
  if (line.counted === line.system) return "match";
  return line.counted < line.system ? "short" : "extra";
}

/** Signed base units to post: counted − system (0 while not counted). */
export function countDifference(line: CountLine): number {
  return line.counted === null ? 0 : line.counted - line.system;
}
