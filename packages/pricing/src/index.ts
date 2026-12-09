// Shared pricing engine. The full formula is built in task H3 (#6).

/** Converts a length in millimetres to inches. */
export function mmToInches(mm: number): number {
  return mm / 25.4;
}

/** Converts a length in inches to millimetres. */
export function inchesToMm(inches: number): number {
  return inches * 25.4;
}
