import type { RequestHandler } from "express";

/**
 * Lets a request through only with the admin's email and password.
 * Both are settings of the server (ADMIN_EMAIL and ADMIN_KEY), so they are never in the website's code.
 */
export const adminOnly: RequestHandler = (req, res, next) => {
  const { ADMIN_EMAIL, ADMIN_KEY } = process.env;
  // No ADMIN_KEY set means admin is switched off, never a built-in default.
  if (!ADMIN_KEY) return res.status(503).json({ error: "Admin is not configured" });

  // Without ADMIN_EMAIL only the password is checked.
  const emailIsRight = !ADMIN_EMAIL || req.get("x-admin-email")?.trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase();
  // One message for both, so nobody learns which of the two was right.
  if (!emailIsRight || req.get("x-admin-key") !== ADMIN_KEY) return res.status(401).json({ error: "Wrong email or password" });
  next();
};
