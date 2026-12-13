import type { OrderStage } from "@framequote/types";

export const FLOW: OrderStage[] = ["confirmed", "printing", "assembly", "qc_packing", "shipped", "delivered"];

export const STAGE_LABELS: Record<OrderStage, string> = {
  confirmed: "Order confirmed",
  printing: "Printing",
  assembly: "Frame assembly",
  qc_packing: "Quality check and packing",
  shipped: "Shipped",
  delivered: "Delivered",
  on_hold: "On hold",
  cancelled: "Cancelled",
};

/**
 * Is moving from one stage to another allowed?
 * - forward one step at a time
 * - on_hold from any open stage, and back from on_hold to the stage it paused
 * - cancelled from any stage before shipped
 */
export function canMove(from: OrderStage, to: OrderStage, pausedAt?: OrderStage | null): boolean {
  if (from === "delivered" || from === "cancelled") return false;
  if (from === "on_hold") return to === pausedAt || to === "cancelled";
  if (to === "on_hold") return true;
  if (to === "cancelled") return FLOW.indexOf(from) < FLOW.indexOf("shipped");
  return FLOW.indexOf(to) === FLOW.indexOf(from) + 1;
}
