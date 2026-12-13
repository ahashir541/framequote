import { z } from "zod";

export type Photo = { type: "image/jpeg" | "image/png" | "image/webp"; bytes: Buffer };

// The first bytes of a file show what it really is, whatever it calls itself.
function realType(bytes: Buffer): Photo["type"] | undefined {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes.subarray(0, 4).toString("latin1") === "RIFF" && bytes.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
}

/** A photo sent as a data URL. The website makes it smaller first. Only real JPEG, PNG and WebP files pass. */
export const PhotoInput = z
  .string()
  .max(800_000, "The photo is too big")
  .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/, "The photo must be a JPG, PNG or WebP file")
  .transform((url, ctx): Photo => {
    const bytes = Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
    const type = realType(bytes);
    if (!type) {
      ctx.addIssue({ code: "custom", message: "The photo must be a JPG, PNG or WebP file" });
      return z.NEVER;
    }
    return { type, bytes };
  });
