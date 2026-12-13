import { createHmac, timingSafeEqual } from "node:crypto";

const TTL_MS = 30 * 60 * 1000;

function secret(): string {
  const s = process.env.QUOTE_TOKEN_SECRET;
  if (!s) throw new Error("QUOTE_TOKEN_SECRET is not set");
  return s;
}

function sign(body: string): string {
  return createHmac("sha256", secret()).update(body).digest("base64url");
}

/** Signs a quote so checkout can trust it without recalculating. Valid 30 minutes. */
export function createQuoteToken(data: object, now = Date.now()): { token: string; expiresAt: string } {
  const exp = now + TTL_MS;
  const body = Buffer.from(JSON.stringify({ ...data, exp })).toString("base64url");
  return { token: `${body}.${sign(body)}`, expiresAt: new Date(exp).toISOString() };
}

/** Returns the quote data, or null if the token is forged or expired. */
export function verifyQuoteToken(token: string, now = Date.now()): Record<string, unknown> | null {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const data = JSON.parse(Buffer.from(body, "base64url").toString());
  return data.exp > now ? data : null;
}
