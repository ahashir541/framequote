import "dotenv/config";
import { createApp } from "./app.js";

// Fail at start-up with a clear message instead of a 500 on the first quote.
for (const name of ["QUOTE_TOKEN_SECRET", "ADMIN_KEY"]) {
  if (!process.env[name]) {
    console.error(`Missing ${name}. Copy apps/api/.env.example to apps/api/.env and set it.`);
    process.exit(1);
  }
}

// API_PORT wins so the API never takes the web app's PORT when both run together.
const port = Number(process.env.API_PORT ?? process.env.PORT ?? 4000);

createApp().listen(port, () => {
  console.log(`FrameQuote API listening on http://localhost:${port}`);
});
