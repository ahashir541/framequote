import type { MetadataRoute } from "next";

// Lets customers install FrameQuote on their phone like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FrameQuote",
    short_name: "FrameQuote",
    description: "Custom frames with instant prices and order tracking",
    start_url: "/",
    display: "standalone",
    background_color: "#faf6f0",
    theme_color: "#7a4a2a",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
