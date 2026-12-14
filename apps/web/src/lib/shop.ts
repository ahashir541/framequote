/** What customers may know about a shop. */
export type Shop = { slug: string; name: string; tagline: string; city: string; whatsapp: string | null; active: boolean };

/*
  The main shop is at /frames, /studio and so on.
  Every other shop has the same pages under /s/<slug>: /s/ali-frames/studio.
*/

/** The shop in an address, or undefined for the main shop. */
export const shopInPath = (path: string) => path.match(/^\/s\/([a-z0-9-]+)/)?.[1];

/** The shop of the page that is open in the browser. */
export const currentShop = () => (typeof window === "undefined" ? undefined : shopInPath(window.location.pathname));

/** The address of a page inside a shop. */
export const shopPage = (slug: string | undefined, href: string) => (slug ? `/s/${slug}${href === "/" ? "" : href}` : href);

/** The API address of a shop's data. */
export const shopApi = (slug: string | undefined, path: string) => (slug ? `/shops/${slug}${path}` : path);
