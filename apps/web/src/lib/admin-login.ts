import { currentShop } from "./shop";

/** Sent with every admin request. The server checks both each time. */
export type AdminHeaders = { "x-admin-email": string; "x-admin-key": string };

// sessionStorage is emptied when the tab is closed, so the login is not left on the computer.
// Each shop has its own login.
const keyFor = (shop = currentShop()) => (shop ? `fq-admin-login-${shop}` : "fq-admin-login");

export const saveLogin = (login: AdminHeaders, shop?: string) => sessionStorage.setItem(keyFor(shop), JSON.stringify(login));
export const forgetLogin = () => sessionStorage.removeItem(keyFor());

export function savedLogin(): AdminHeaders | undefined {
  const saved = sessionStorage.getItem(keyFor());
  return saved ? JSON.parse(saved) : undefined;
}
