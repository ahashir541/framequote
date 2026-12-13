// Small helpers that turn stored numbers into text for the page.

const pkr = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });

/** 245000 paisa -> "Rs 2,450" */
export function formatPKR(paisa: number): string {
  return `Rs ${pkr.format(Math.round(paisa / 100))}`;
}

/** 38 mm -> "1.5 in" */
export function mmToInchesLabel(mm: number): string {
  return `${(mm / 25.4).toFixed(1)} in`;
}

/** "wood" -> "Wood", for showing stored values like a material or style. */
export function capitalise(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}
