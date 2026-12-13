/** Sent with every admin request. The server checks both each time. */
export type AdminHeaders = { "x-admin-email": string; "x-admin-key": string };

// sessionStorage is emptied when the tab is closed, so the login is not left on the computer.
const KEY = "fq-admin-login";

export const saveLogin = (login: AdminHeaders) => sessionStorage.setItem(KEY, JSON.stringify(login));
export const forgetLogin = () => sessionStorage.removeItem(KEY);

export function savedLogin(): AdminHeaders | undefined {
  const saved = sessionStorage.getItem(KEY);
  return saved ? JSON.parse(saved) : undefined;
}
