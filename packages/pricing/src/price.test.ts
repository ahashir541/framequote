import { describe, expect, it } from "vitest";
import { type Buyer, type Materials, type PriceRules, PricingError, discountFor, inchesToMm, labourFor, price } from "./index";

const rules: PriceRules = {
  wasteFactor: 0.1,
  minPricePaisa: 100000,
  labourBands: [
    { maxUi: 40, paisa: 30000 },
    { maxUi: 60, paisa: 50000 },
    { maxUi: 80, paisa: 80000 },
    { maxUi: 1000, paisa: 120000 },
  ],
};
const tiers: Buyer["tiers"] = [
  { kind: "retail", tier: null, minQty: 5, discountPct: 5 },
  { kind: "retail", tier: null, minQty: 10, discountPct: 8 },
  { kind: "wholesale", tier: 1, minQty: 10, discountPct: 15 },
  { kind: "wholesale", tier: 2, minQty: 25, discountPct: 22 },
  { kind: "wholesale", tier: 3, minQty: 50, discountPct: 30 },
];
const customer: Buyer = { role: "customer", tiers };
const wholesale = (tier: number): Buyer => ({ role: "wholesale", wholesaleTier: tier, tiers });

const moulding = { faceWidthMm: 38, pricePerFtPaisa: 18000 };
const full: Materials = {
  moulding,
  mat: { pricePerSqftPaisa: 6000 },
  glazing: { pricePerSqftPaisa: 8000 },
  hardware: { feePaisa: 15000 },
};
const cfg = (o: Partial<Parameters<typeof price>[0]> = {}) => ({
  widthMm: inchesToMm(30),
  heightMm: inchesToMm(42),
  matBorderMm: inchesToMm(2),
  matLayers: 1,
  qty: 2,
  ...o,
});

describe("price: 30 x 42 in with border and glass, qty 2", () => {
  const b = price(cfg(), full, rules, customer);

  it("prices the moulding with 10% waste", () => {
    // opening 34 x 46 in => 863.6 x 1168.4 mm
    const len = 2 * (863.6 + 1168.4 + 4 * 38) * 1.1;
    expect(b.mouldingPaisa).toBe(Math.round((len / 304.8) * 18000));
  });
  it("prices one mat layer by area", () => {
    expect(b.matPaisa).toBe(Math.round(((863.6 * 1168.4) / 92903) * 6000));
  });
  it("prices glazing by area", () => {
    expect(b.glazingPaisa).toBe(Math.round(((863.6 * 1168.4) / 92903) * 8000));
  });
  it("uses the top labour band for 80 united inches", () => {
    expect(b.labourPaisa).toBe(80000);
  });
  it("adds the hardware fee", () => {
    expect(b.hardwarePaisa).toBe(15000);
  });
  it("sums the subtotal", () => {
    expect(b.subtotalPaisa).toBe(b.mouldingPaisa + b.matPaisa + b.glazingPaisa + b.labourPaisa + b.hardwarePaisa);
  });
  it("gives no discount for qty 2", () => {
    expect(b.discountPct).toBe(0);
    expect(b.unitPricePaisa).toBe(b.subtotalPaisa);
  });
  it("multiplies the unit price by quantity", () => {
    expect(b.qty).toBe(2);
    expect(b.totalPaisa).toBe(b.unitPricePaisa * 2);
  });
  it("returns whole paisa everywhere", () => {
    for (const v of Object.values(b)) expect(Number.isInteger(v)).toBe(true);
  });
});

describe("price: options", () => {
  it("ignores the border when there is no mat", () => {
    const a = price(cfg({ matLayers: 0 }), full, rules, customer);
    const b = price(cfg({ matLayers: 0, matBorderMm: 0 }), full, rules, customer);
    expect(a).toEqual(b);
    expect(a.matPaisa).toBe(0);
  });
  it("charges double for two mat layers", () => {
    const one = price(cfg({ matLayers: 1 }), full, rules, customer);
    const two = price(cfg({ matLayers: 2 }), full, rules, customer);
    expect(two.matPaisa).toBe(Math.round(((863.6 * 1168.4) / 92903) * 6000 * 2));
    expect(two.matPaisa).toBeGreaterThan(one.matPaisa);
  });
  it("charges nothing for glazing when none is chosen", () => {
    expect(price(cfg(), { ...full, glazing: undefined }, rules, customer).glazingPaisa).toBe(0);
  });
  it("charges nothing for hardware when none is chosen", () => {
    expect(price(cfg(), { ...full, hardware: undefined }, rules, customer).hardwarePaisa).toBe(0);
  });
  it("a wider border costs more", () => {
    const a = price(cfg({ matBorderMm: inchesToMm(1) }), full, rules, customer);
    const b = price(cfg({ matBorderMm: inchesToMm(4) }), full, rules, customer);
    expect(b.subtotalPaisa).toBeGreaterThan(a.subtotalPaisa);
  });
  it("a wider moulding face costs more", () => {
    const a = price(cfg(), full, rules, customer);
    const b = price(cfg(), { ...full, moulding: { ...moulding, faceWidthMm: 60 } }, rules, customer);
    expect(b.mouldingPaisa).toBeGreaterThan(a.mouldingPaisa);
  });
  it("uses the waste factor from the rules", () => {
    const a = price(cfg(), full, rules, customer);
    const b = price(cfg(), full, { ...rules, wasteFactor: 0 }, customer);
    expect(b.mouldingPaisa).toBeLessThan(a.mouldingPaisa);
  });
});

describe("price: minimum price", () => {
  const tiny = cfg({ widthMm: 100, heightMm: 100, matLayers: 0, qty: 1 });
  const cheap: Materials = { moulding: { faceWidthMm: 10, pricePerFtPaisa: 1000 } };
  it("raises a tiny frame to the minimum", () => {
    const b = price(tiny, cheap, rules, customer);
    expect(b.subtotalPaisa).toBeLessThan(100000);
    expect(b.unitPricePaisa).toBe(100000);
  });
  it("applies discount after the minimum", () => {
    const b = price({ ...tiny, qty: 5 }, cheap, rules, customer);
    expect(b.unitPricePaisa).toBe(95000);
  });
});

describe("price: validation", () => {
  it.each([
    ["zero width", { widthMm: 0 }],
    ["negative width", { widthMm: -10 }],
    ["zero height", { heightMm: 0 }],
    ["negative height", { heightMm: -1 }],
    ["NaN width", { widthMm: Number.NaN }],
    ["negative border", { matBorderMm: -5 }],
    ["3 mat layers", { matLayers: 3 }],
    ["fractional mat layers", { matLayers: 1.5 }],
    ["zero qty", { qty: 0 }],
    ["fractional qty", { qty: 1.5 }],
  ])("rejects %s", (_n, o) => {
    expect(() => price(cfg(o), full, rules, customer)).toThrow(PricingError);
  });
  it("rejects a mat without mat material", () => {
    expect(() => price(cfg(), { ...full, mat: undefined }, rules, customer)).toThrow("Mat material is missing");
  });
  it("rejects a frame larger than every labour band", () => {
    expect(() => price(cfg({ widthMm: 20000, heightMm: 20000 }), full, rules, customer)).toThrow("too large");
  });
});

describe("labourFor", () => {
  it("picks the first band that fits", () => expect(labourFor(30, rules.labourBands)).toBe(30000));
  it("includes the band edge", () => expect(labourFor(40, rules.labourBands)).toBe(30000));
  it("moves to the next band above the edge", () => expect(labourFor(40.1, rules.labourBands)).toBe(50000));
  it("works with unsorted bands", () => expect(labourFor(50, [...rules.labourBands].reverse())).toBe(50000));
});

describe("discountFor", () => {
  it("retail: none below 5", () => expect(discountFor(customer, 4)).toBe(0));
  it("retail: 5% at 5", () => expect(discountFor(customer, 5)).toBe(5));
  it("retail: 8% at 10", () => expect(discountFor(customer, 10)).toBe(8));
  it("customer never gets wholesale tiers", () => expect(discountFor(customer, 100)).toBe(8));
  it("wholesale below MOQ gets retail price", () => {
    expect(discountFor(wholesale(1), 3)).toBe(0);
    expect(discountFor(wholesale(1), 6)).toBe(5);
  });
  it("wholesale tier 1 at MOQ", () => expect(discountFor(wholesale(1), 10)).toBe(15));
  it("wholesale tier 2 below its MOQ gets retail", () => expect(discountFor(wholesale(2), 10)).toBe(8));
  it("wholesale tier 2 at MOQ", () => expect(discountFor(wholesale(2), 25)).toBe(22));
  it("wholesale tier 3 at MOQ", () => expect(discountFor(wholesale(3), 50)).toBe(30));
  it("wholesale price applied in breakdown", () => {
    const b = price(cfg({ qty: 10 }), full, rules, wholesale(1));
    expect(b.discountPct).toBe(15);
    expect(b.unitPricePaisa).toBe(Math.round(b.subtotalPaisa * 0.85));
  });
});
