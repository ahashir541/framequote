import type { RequestHandler } from "express";

/** Lets a request through only with the shared admin key (Supabase Auth replaces this later). */
export const adminOnly: RequestHandler = (req, res, next) => {
  // No ADMIN_KEY set means admin is switched off, never a built-in default.
  const key = process.env.ADMIN_KEY;
  if (!key) return res.status(503).json({ error: "Admin is not configured" });
  if (req.get("x-admin-key") !== key) return res.status(401).json({ error: "Admin key required" });
  next();
};
