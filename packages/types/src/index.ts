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
