"use client";

import { useState } from "react";
import { checkPicture, sizeLabel, type Unit } from "@/lib/print-size";

export type UploadedPicture = {
  url: string;
  width: number;
  height: number;
  file: File;
  uploadId?: string; // set once the shop has the file
};

const MAX_MB = 50;

/** Opens the file as an image, so we know how many pixels it has. */
function readPicture(file: File): Promise<UploadedPicture> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ url, width: img.naturalWidth, height: img.naturalHeight, file });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("not a picture"));
    };
    img.src = url;
  });
}

type Props = {
  picture?: UploadedPicture; // only set while the uploaded picture is in the frame
  widthIn: number;
  heightIn: number;
  unit: Unit;
  onPicture: (picture: UploadedPicture) => void;
  onUseSize: (widthIn: number, heightIn: number) => void;
};

/** Upload button, plus a message about how sharp the picture will look at the chosen size. */
export function PictureUpload({ picture, widthIn, heightIn, unit, onPicture, onUseSize }: Props) {
  const [error, setError] = useState<string>();

  async function pick(file: File) {
    setError(undefined);
    if (!["image/jpeg", "image/png"].includes(file.type)) return setError("Please choose a JPEG or PNG picture.");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Please choose a picture smaller than ${MAX_MB} MB.`);
    try {
      onPicture(await readPicture(file));
    } catch {
      setError("We could not open this picture. Please try another one.");
    }
  }

  // One message at a time: a problem with a new file hides the message about the old one.
  const quality = picture && !error ? checkPicture(picture, widthIn, heightIn) : undefined;
  const largest = quality?.largest;

  return (
    <div className="text-sm">
      <label>
        <span className="font-medium">Or upload your own picture: </span>
        <input type="file" accept="image/jpeg,image/png" onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])} />
      </label>
      <p className="mt-1 text-muted">When you add it to your cart, we send it privately to the shop, so they can print it.</p>
      <div role="status" className="mt-2">
        {error && <p className="text-danger">{error}</p>}
        {quality?.level === "good" && <p className="text-success">Your picture will look sharp at this size ({quality.dpi} DPI).</p>}
        {quality?.level === "warning" && (
          <p>Your picture will look a little soft at this size ({quality.dpi} DPI). A smaller frame will look sharper.</p>
        )}
        {quality?.level === "blocked" && (
          <p className="text-danger">
            This picture will look blurry at this size ({quality.dpi} DPI).{" "}
            {largest ? (
              <>
                The largest size it can fill is {sizeLabel(largest.widthIn, largest.heightIn, unit)}.{" "}
                <button type="button" className="font-medium underline" onClick={() => onUseSize(largest.widthIn, largest.heightIn)}>
                  Use this size
                </button>
              </>
            ) : (
              "Please choose a bigger picture."
            )}
          </p>
        )}
      </div>
    </div>
  );
}
