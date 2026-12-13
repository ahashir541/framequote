// Vercel starts the API from this file. On your own computer and in Docker, server.ts starts it.
// "npm run build:vercel" bundles it into index.cjs, which is the file Vercel runs.
import type { Express } from "express";
import { createApp } from "./app.js";

const app: Express = createApp();

export default app;
