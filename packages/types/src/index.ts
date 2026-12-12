// Shared TypeScript types used by both the web app and the API.

export type UserRole = "customer" | "wholesale" | "workshop" | "admin";

export type OrderStage =
  | "confirmed"
  | "printing"
  | "assembly"
  | "qc_packing"
  | "shipped"
  | "delivered"
  | "on_hold"
  | "cancelled";

// Catalog types (frames, sizes, studio materials). The ".js" ending lets both
// the API (Node ESM) and the web app (bundler) find catalog.ts.
export type * from "./catalog.js";
