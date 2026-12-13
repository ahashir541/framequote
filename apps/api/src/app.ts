import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { createCatalogRouter } from "./catalog/routes.js";
import { seedCatalogSource, type CatalogSource } from "./catalog/source.js";

type AppOptions = {
  /** Where catalog data comes from. Tests pass a fake; by default the stub seed data. */
  catalogSource?: CatalogSource;
};

// Builds the Express app without starting it, so tests can call it directly.
export function createApp({ catalogSource = seedCatalogSource }: AppOptions = {}) {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:3000" }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/v1/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/v1", createCatalogRouter(catalogSource));

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Any error thrown in a route ends here: log it, and never send details to the browser.
  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    // express.json() sets these types when the request itself is wrong, so it is not a server error.
    if (error.type === "entity.parse.failed") {
      res.status(400).json({ error: "Request body is not valid JSON" });
      return;
    }
    if (error.type === "entity.too.large") {
      res.status(413).json({ error: "Request body is too large" });
      return;
    }

    console.error(error);
    res.status(500).json({ error: "Something went wrong" });
  };
  app.use(onError);

  return app;
}
