/** Opens a photo the user picked. */
function openPhoto(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This photo could not be opened. Please use a JPG or PNG file."));
    };
    img.src = url;
  });
}

/** Draws on an empty canvas and returns it as a JPEG data URL. */
function makeJpeg(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  // JPEG has no see-through parts: without this they would turn black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  draw(context);
  return canvas.toDataURL("image/jpeg", 0.8);
}

/** Makes a photo smaller in the browser, so it uploads fast. Returns a JPEG as a data URL. */
export async function shrinkPhoto(file: File, maxSide: number): Promise<string> {
  const img = await openPhoto(file);
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  return makeJpeg(width, height, (context) => context.drawImage(img, 0, 0, width, height));
}

/**
 * Prepares a photo of a straight strip of wood for the frame preview.
 * The result is always a lying strip: an upright photo is turned, so its left edge becomes the top.
 * The strip is followed by its mirror image. Repeated along a side of the frame, it then shows no joins.
 */
export async function makeWoodStrip(file: File): Promise<string> {
  const img = await openPhoto(file);
  const upright = img.height > img.width;
  const long = Math.max(img.width, img.height);
  const short = Math.min(img.width, img.height);
  if (long < short * 2) throw new Error("This is not a long strip. Crop the photo so that only the strip of wood is left.");

  const scale = Math.min(1, 1000 / long, 240 / short);
  const length = Math.max(1, Math.round(long * scale));
  const width = Math.max(1, Math.round(short * scale));

  return makeJpeg(length * 2, width, (context) => {
    const drawStrip = () => {
      context.save();
      if (upright) {
        context.translate(length, 0);
        context.rotate(Math.PI / 2);
        context.drawImage(img, 0, 0, width, length);
      } else {
        context.drawImage(img, 0, 0, length, width);
      }
      context.restore();
    };
    drawStrip();
    context.translate(length * 2, 0);
    context.scale(-1, 1);
    drawStrip();
  });
}
