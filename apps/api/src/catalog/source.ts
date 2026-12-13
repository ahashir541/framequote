import { glazingRows, hardwareRows, matRows, productRows } from "./seed-data.js";
import type { GlazingRow, HardwareRow, MatRow, PictureRow, ProductRow } from "./seed-data.js";

/*
  Where the catalog routes get their data from.
  The routes only talk to this small interface, so when H2's Supabase tables
  are ready we write a Supabase version of it and nothing else changes.
  Tests can also pass their own fake source.
*/
export type CatalogSource = {
  listProducts(): Promise<ProductRow[]>;
  listMats(): Promise<MatRow[]>;
  listGlazing(): Promise<GlazingRow[]>;
  listHardware(): Promise<HardwareRow[]>;
  /** Pictures added by the admin. The website has its own paintings too. */
  listPictures?(): Promise<PictureRow[]>;
};

/** Temporary source that reads the stub seed data in memory (until H2, #4). */
export const seedCatalogSource: CatalogSource = {
  listProducts: async () => productRows,
  listMats: async () => matRows,
  listGlazing: async () => glazingRows,
  listHardware: async () => hardwareRows,
};
