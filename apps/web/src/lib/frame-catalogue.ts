import type { FrameColour, FrameMaterial, StudioMoulding } from "@framequote/types";

export type CatalogueFilter = { text: string; colour?: FrameColour; material?: FrameMaterial };

/** The picture of a sample: the strip of real wood, or else the admin's photo of the frame. */
export const samplePicture = (sample: StudioMoulding) => sample.stripUrl ?? sample.photoUrl;

/** The samples that match what the customer typed and picked. Samples with a real picture come first. */
export function findSamples(samples: StudioMoulding[], { text, colour, material }: CatalogueFilter): StudioMoulding[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return samples
    .filter((s) => (!colour || s.colour === colour) && (!material || s.material === material))
    .filter((s) => {
      const about = [s.name, s.code, s.description, s.finish, s.colour, s.material].join(" ").toLowerCase();
      return words.every((word) => about.includes(word));
    })
    .sort((a, b) => Number(!samplePicture(a)) - Number(!samplePicture(b)));
}
