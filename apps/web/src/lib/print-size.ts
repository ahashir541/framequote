// Frame sizes and picture quality for the studio. Sizes are kept in inches.

export type Unit = "in" | "cm";

export const MIN_IN = 4;
export const MAX_IN = 60;
const CM_PER_IN = 2.54;

const round = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits;

/** The number shown to the customer, in the unit they picked. */
export const toUnit = (inches: number, unit: Unit) => round(unit === "cm" ? inches * CM_PER_IN : inches, 2);

/** What the customer typed, back to inches. */
export const fromUnit = (value: number, unit: Unit) => (unit === "cm" ? value / CM_PER_IN : value);

/** For example "16 × 20 in" or "40.6 × 50.8 cm". */
export const sizeLabel = (widthIn: number, heightIn: number, unit: Unit) =>
  `${round(toUnit(widthIn, unit), 1)} × ${round(toUnit(heightIn, unit), 1)} ${unit}`;

export const isValidSize = (inches: number) => inches >= MIN_IN && inches <= MAX_IN;

export type PictureQuality = {
  level: "good" | "warning" | "blocked";
  dpi: number;
  /** The biggest size this picture can be printed at. Only set when it is blocked and can still be used. */
  largest?: { widthIn: number; heightIn: number };
};

/**
 * Is an uploaded picture sharp enough for this size? DPI means pixels per inch on paper:
 * 150 or more is sharp, 100 to 149 is a bit soft, and below 100 looks blurry, so we don't print it.
 */
export function checkPicture(picture: { width: number; height: number }, widthIn: number, heightIn: number): PictureQuality {
  // The picture fills the whole frame, so the side with fewer pixels per inch decides.
  const dpi = Math.floor(Math.min(picture.width / widthIn, picture.height / heightIn));
  if (dpi >= 150) return { level: "good", dpi };
  if (dpi >= 100) return { level: "warning", dpi };

  // Same shape as the picture, at 100 pixels per inch.
  const scale = Math.min(1 / 100, MAX_IN / picture.width, MAX_IN / picture.height);
  const largest = { widthIn: Math.floor(picture.width * scale), heightIn: Math.floor(picture.height * scale) };
  const usable = isValidSize(largest.widthIn) && isValidSize(largest.heightIn);
  return { level: "blocked", dpi, largest: usable ? largest : undefined };
}
