import { Router, type RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { isPassword } from "./shops/password.js";
import type { Shop } from "./shops/store.js";

// One message for both, so nobody learns which of the two was right.
const WRONG_LOGIN = { error: "Wrong email or password" };
const clean = (email = "") => email.trim().toLowerCase();

/** Stops people from trying many passwords. Only wrong logins count. */
const wrongLoginLimit = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (_req, res) => res.statusCode !== 401,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many wrong attempts. Please try again in 15 minutes." },
  });

/**
 * Lets a request through only with the main shop's email and password.
 * Both are settings of the server (ADMIN_EMAIL and ADMIN_KEY), so they are never in the website's code.
 */
export function mainAdmin(): RequestHandler {
  const check: RequestHandler = (req, res, next) => {
    const { ADMIN_EMAIL, ADMIN_KEY } = process.env;
    // No ADMIN_KEY set means admin is switched off, never a built-in default.
    if (!ADMIN_KEY) return res.status(503).json({ error: "Admin is not configured" });

    // Without ADMIN_EMAIL only the password is checked.
    const emailIsRight = !ADMIN_EMAIL || clean(req.get("x-admin-email")) === clean(ADMIN_EMAIL);
    if (!emailIsRight || req.get("x-admin-key") !== ADMIN_KEY) return res.status(401).json(WRONG_LOGIN);
    next();
  };
  return Router().use(wrongLoginLimit(), check);
}

/** Lets a request through only with the email and password of this shop's owner. */
export function ownerOnly({ ownerEmail, passwordHash }: Shop): RequestHandler {
  const check: RequestHandler = async (req, res, next) => {
    const emailIsRight = Boolean(ownerEmail) && clean(req.get("x-admin-email")) === ownerEmail;
    const right = emailIsRight && passwordHash && (await isPassword(req.get("x-admin-key") ?? "", passwordHash));
    if (!right) return res.status(401).json(WRONG_LOGIN);
    next();
  };
  return Router().use(wrongLoginLimit(), check);
}
