import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const hash = promisify(scrypt) as (password: string, salt: string, length: number) => Promise<Buffer>;

/** We never save a password, only this hash of it. The random salt makes equal passwords look different. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await hash(password, salt, 32)).toString("hex")}`;
}

export async function isPassword(password: string, saved: string): Promise<boolean> {
  const [salt, hex] = saved.split(":");
  const expected = Buffer.from(hex, "hex");
  return timingSafeEqual(await hash(password, salt, expected.length), expected);
}
