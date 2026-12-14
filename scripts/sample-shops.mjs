// Opens 3 sample shops with their own frames, prices and orders, for trying out and for demos.
// Run:  node scripts/sample-shops.mjs <API address> <file for the logins>
// The passwords are random. They are written only to the file you name: never commit that file.
import { randomBytes } from "node:crypto";
import { appendFileSync } from "node:fs";

const [api = "http://localhost:4000", loginsFile] = process.argv.slice(2);
if (!loginsFile) {
  console.error("Say where to save the logins: node scripts/sample-shops.mjs <API address> <file>");
  process.exit(1);
}

const frame = (name, rupees, hex, faceWidthMm, depthMm, material, colour, style, finish, description) => ({
  kind: "frame", name, pricePaisa: rupees * 100, hex, faceWidthMm, depthMm, material, colour, style, finish, description,
});

const SHOPS = [
  {
    name: "Lahore Heritage Frames",
    tagline: "Carved and gold-leaf frames for weddings and calligraphy. (Sample shop)",
    city: "Lahore",
    hide: ["mld-black-matte", "mld-walnut-classic"],
    prices: { "mld-golden-crystal": 420, "mat-ivory": 220, "glz-anti-glare": 520 },
    labourTimes: 1.5,
    items: [
      frame("Shahi Gold", 650, "#b8892b", 70, 32, "wood", "gold", "ornate", "Hand-laid gold leaf", "A wide carved frame for big wedding portraits."),
      frame("Mughal Arch", 580, "#8c5a1e", 60, 30, "wood", "gold", "ornate", "Antique gold wash", "Carved corners with a dark antique wash."),
      frame("Anarkali Rose", 490, "#7b3f2f", 48, 26, "wood", "walnut", "classic", "Rosewood polish", "Deep red rosewood with a soft shine."),
      frame("Noor White Gold", 530, "#efe6cf", 45, 24, "wood", "white", "ornate", "Ivory with gold lip", "Ivory wood with a thin gold line inside."),
      { kind: "mat", name: "Maroon velvet", pricePaisa: 38000, hex: "#5c1a22" },
    ],
    orders: [["Ayesha Khan", "shahi-gold", 24, 36, 1, 5], ["Bilal Ahmed", "mughal-arch", 16, 20, 2, 3], ["Fatima Noor", "noor-white-gold", 12, 16, 6, 1], ["Usman Tariq", "anarkali-rose", 18, 24, 1, 0]],
  },
  {
    name: "Karachi Modern Framing",
    tagline: "Slim metal and clean lines for posters, offices and galleries. (Sample shop)",
    city: "Karachi",
    hide: ["mld-golden-crystal", "mld-walnut-classic"],
    prices: { "mld-black-matte": 190, "mat-white": 150, "glz-clear": 210 },
    labourTimes: 0.8,
    items: [
      frame("Clifton Slim Black", 210, "#1d1d1f", 10, 20, "aluminium", "black", "modern", "Matte black anodised", "A thin metal line around your poster."),
      frame("Seaview Silver", 230, "#aeb4ba", 12, 22, "aluminium", "silver", "modern", "Brushed silver", "Cool brushed metal for photos and certificates."),
      frame("Harbour Steel", 260, "#5e6b78", 15, 25, "aluminium", "silver", "modern", "Blue-grey steel", "A blue-grey frame for sea and city pictures."),
      frame("Studio White", 180, "#f4f4f2", 18, 30, "polystyrene", "white", "modern", "Smooth white", "Deep white box frame for prints."),
      frame("Brass Line", 290, "#b5985a", 10, 20, "aluminium", "gold", "modern", "Brushed brass", "A quiet gold line, not shiny."),
      { kind: "mat", name: "Cool grey", pricePaisa: 17000, hex: "#c9ced3" },
    ],
    orders: [["Hina Malik", "clifton-slim-black", 12, 16, 12, 5], ["Zain Raza", "studio-white", 16, 20, 3, 4], ["Maryam Siddiqui", "brass-line", 8, 10, 5, 2], ["Hamza Sheikh", "seaview-silver", 12, 12, 10, 1], ["Sana Iqbal", "harbour-steel", 20, 30, 1, 0]],
  },
  {
    name: "Quetta Wood Craft",
    tagline: "Solid walnut, almond and juniper wood, cut and polished by hand. (Sample shop)",
    city: "Quetta",
    hide: ["mld-golden-crystal", "mld-black-matte"],
    prices: { "mld-walnut-classic": 270, "mat-sage": 190, "hw-wall-hook": 100 },
    labourTimes: 1.2,
    items: [
      frame("Ziarat Juniper", 360, "#b07a46", 36, 24, "wood", "natural", "classic", "Clear oil", "Light juniper wood with a visible grain."),
      frame("Wild Almond", 330, "#c79a68", 32, 22, "wood", "natural", "classic", "Satin lacquer", "Warm almond wood for family photos."),
      frame("Bolan Dark Walnut", 410, "#4a2e1f", 42, 26, "wood", "walnut", "classic", "Dark walnut oil", "Heavy dark walnut for a strong look."),
      frame("Hanna Lake Driftwood", 300, "#8b8378", 40, 24, "wood", "natural", "classic", "Weathered grey", "Grey weathered wood, different in every piece."),
      { kind: "mat", name: "Sand", pricePaisa: 19000, hex: "#dcc9a6" },
    ],
    orders: [["Omar Farooq", "ziarat-juniper", 16, 20, 1, 5], ["Nida Baloch", "bolan-dark-walnut", 20, 30, 2, 2], ["Kamran Shah", "wild-almond", 8, 10, 4, 0]],
  },
];

const STAGES = ["confirmed", "printing", "assembly", "qc_packing", "shipped", "delivered"];

async function call(method, path, body, headers) {
  const res = await fetch(`${api}/api/v1${path}`, {
    method,
    headers: { "content-type": "application/json", ...headers },
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${data.error}`);
  return data;
}

for (const [index, shop] of SHOPS.entries()) {
  const { name, tagline, city } = shop;
  const password = randomBytes(9).toString("base64url");
  const email = `owner@${name.toLowerCase().replace(/ /g, "-")}.example`;
  const { slug } = await call("POST", "/shops", { name, tagline, city, whatsapp: `0300-000010${index + 1}`, email, password });
  appendFileSync(loginsFile, `${name}\n  Shop:     /s/${slug}\n  Admin:    /s/${slug}/admin\n  Email:    ${email}\n  Password: ${password}\n\n`);

  const login = { "x-admin-email": email, "x-admin-key": password };
  const inShop = (method, path, body) => call(method, `/shops/${slug}${path}`, body, login);
  for (const item of shop.items) await inShop("POST", "/admin/items", item);
  for (const [sku, rupees] of Object.entries(shop.prices)) await inShop("PATCH", `/admin/items/${sku}`, { pricePaisa: rupees * 100 });
  for (const sku of shop.hide) await inShop("PATCH", `/admin/items/${sku}`, { active: false });

  const charges = await inShop("GET", "/admin/charges");
  const labour = charges.labour.map((band) => ({ ...band, paisa: Math.round((band.paisa * shop.labourTimes) / 1000) * 1000 }));
  await inShop("PUT", "/admin/charges", { ...charges, labour });

  for (const [i, [customer, sku, widthIn, heightIn, qty, steps]] of shop.orders.entries()) {
    const label = `${shop.items.find((item) => item.name.toLowerCase().replace(/ /g, "-") === sku).name}, ${widthIn} × ${heightIn} in`;
    const { code } = await inShop("POST", "/orders", {
      // Invented people and numbers, marked so nobody takes them for real customers.
      customer: { name: `${customer} (Sample)`, phone: `0300-0000${index + 2}0${i + 1}`, address: `House ${i + 4}, Sample Street`, city },
      payment: i % 2 ? "bank_transfer" : "cod",
      items: [{ label, mouldingSku: `mld-${sku}`, glazingSku: "glz-clear", hardwareSku: "hw-wall-hook", widthMm: Math.round(widthIn * 25.4), heightMm: Math.round(heightIn * 25.4), qty }],
    });
    for (const to of STAGES.slice(1, steps + 1)) await inShop("PATCH", `/admin/orders/${code}/status`, { to });
  }
  console.log(`${name}: /s/${slug}, ${shop.items.length} new items, ${shop.orders.length} orders`);
}
