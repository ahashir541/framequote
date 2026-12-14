/** The average colour of a picture, for example "#a0643c". Reads only a tiny copy, so it is fast. */
export function averageColour(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // Photos added by the admin come from another address. Without this the browser does not let us read them.
    if (url.startsWith("http")) img.crossOrigin = "anonymous";
    img.onerror = () => reject(new Error("This picture could not be opened."));
    img.onload = () => {
      const side = 32;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = side;
      const context = canvas.getContext("2d")!;
      context.drawImage(img, 0, 0, side, side);
      const { data } = context.getImageData(0, 0, side, side);
      const sum = [0, 0, 0];
      for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += data[i + c];
      resolve(`#${sum.map((total) => Math.round(total / (side * side)).toString(16).padStart(2, "0")).join("")}`);
    };
    img.src = url;
  });
}
