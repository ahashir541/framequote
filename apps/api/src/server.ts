import "dotenv/config";
import { createApp } from "./app.js";

// API_PORT wins so the API never takes the web app's PORT when both run together.
const port = Number(process.env.API_PORT ?? process.env.PORT ?? 4000);

createApp().listen(port, () => {
  console.log(`FrameQuote API listening on http://localhost:${port}`);
});
