import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import express, { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { MAIN_SHOP } from "../shops/store.js";

/*
  THE CUSTOMER'S OWN PICTURE
  1. The browser asks for a place to upload: POST /pictures gives an id and an address.
  2. The browser sends the file straight to that address, so a big picture keeps its full quality.
  3. The order only holds the id. We check that the file really arrived.
  4. The shop gets a link to download it that works for 10 minutes. Nobody else can open it.
*/

/** For example 3f0c....jpg. Always made by us, so it can never point outside the shop's folder. */
export const PictureId = z.string().regex(/^[0-9a-f-]{36}\.(jpg|png)$/);

const MAX_FILE = "50mb";
const DOWNLOAD_SECONDS = 10 * 60;

export interface PictureStore {
  /** Where the browser may send the file. Without an address, our own API takes it. */
  uploadUrl(id: string): Promise<string | undefined>;
  /** Only for a store that keeps the files itself. */
  save?(id: string, file: Buffer): void;
  exists(id: string): Promise<boolean>;
  downloadUrl(id: string, fileName: string): Promise<string>;
}

/** Keeps pictures in memory, for tests and for running without Supabase. */
export class MemoryPictureStore implements PictureStore {
  private files = new Map<string, Buffer>();

  async uploadUrl() {
    return undefined;
  }

  save(id: string, file: Buffer) {
    this.files.set(id, file);
  }

  async exists(id: string) {
    return this.files.has(id);
  }

  async downloadUrl(id: string) {
    const type = id.endsWith(".png") ? "image/png" : "image/jpeg";
    return `data:${type};base64,${this.files.get(id)?.toString("base64") ?? ""}`;
  }
}

/** Keeps one shop's pictures in its own folder of a private Supabase bucket. */
export class SupabasePictureStore implements PictureStore {
  private bucket;

  constructor(
    url: string,
    serviceRoleKey: string,
    private shop = MAIN_SHOP,
  ) {
    this.bucket = createClient(url, serviceRoleKey, { auth: { persistSession: false } }).storage.from("order-pictures");
  }

  private path = (id: string) => `${this.shop}/${id}`;

  async uploadUrl(id: string) {
    const { data, error } = await this.bucket.createSignedUploadUrl(this.path(id));
    if (error) throw error;
    return data.signedUrl;
  }

  async exists(id: string) {
    return (await this.bucket.exists(this.path(id))).data;
  }

  async downloadUrl(id: string, fileName: string) {
    const { data, error } = await this.bucket.createSignedUrl(this.path(id), DOWNLOAD_SECONDS, { download: fileName });
    if (error) throw error;
    return data.signedUrl;
  }
}

export function picturesRouter(store: PictureStore) {
  const router = Router();

  // Stops one person from filling our storage.
  const limiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many pictures. Please try again in one hour." },
  });

  router.post("/pictures", limiter, async (req, res) => {
    const body = z.strictObject({ type: z.enum(["image/jpeg", "image/png"]) }).safeParse(req.body);
    if (!body.success) return res.status(400).json({ error: "The picture must be a JPEG or PNG file" });

    const id = `${randomUUID()}.${body.data.type === "image/png" ? "png" : "jpg"}`;
    const ourOwn = `${req.protocol}://${req.get("host")}${req.baseUrl}/pictures/${id}`;
    res.status(201).json({ id, uploadUrl: (await store.uploadUrl(id)) ?? ourOwn });
  });

  if (store.save) {
    router.put("/pictures/:id", express.raw({ type: ["image/jpeg", "image/png"], limit: MAX_FILE }), (req, res) => {
      const id = PictureId.safeParse(req.params.id);
      if (!id.success || !Buffer.isBuffer(req.body)) return res.status(400).json({ error: "The picture must be a JPEG or PNG file" });
      store.save!(id.data, req.body);
      res.json({ id: id.data });
    });
  }

  return router;
}
