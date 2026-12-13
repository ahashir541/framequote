import { z } from "zod";

/** A Pakistani mobile number. Spaces and dashes are removed, so 0300-1234567 becomes 03001234567. */
export const Phone = z
  .string()
  .transform((p) => p.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^03\d{9}$/, "Use the format 03XX-XXXXXXX"));
