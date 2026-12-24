import { apiFetch } from "./client-api";

/** Sends the customer's picture, in full quality, to the shop's private storage. Returns the id that goes in the order. */
export async function uploadPicture(file: File): Promise<string> {
  const { id, uploadUrl } = await apiFetch<{ id: string; uploadUrl: string }>("/pictures", { method: "POST", json: { type: file.type } });
  const res = await fetch(uploadUrl, { method: "PUT", headers: { "content-type": file.type }, body: file });
  if (!res.ok) throw new Error("Your picture could not be sent. Please try again.");
  return id;
}
