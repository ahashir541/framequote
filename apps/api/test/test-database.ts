import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { CallFunction } from "../src/orders/supabase-store.js";

/*
  A real Postgres database that runs inside the tests (no server or account needed).
  It is built from our own migration files and seed.sql, so the tests check the real SQL.
*/

const supabaseFolder = new URL("../../../supabase/", import.meta.url);

// The few things a Supabase project already has before our migrations run.
const SUPABASE_BASICS = `
  create role anon;
  create role authenticated;
  create role service_role bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as 'select null::uuid';
  grant usage on schema public, auth to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

export async function createTestDatabase(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE_BASICS);
  const migrations = new URL("migrations/", supabaseFolder);
  for (const file of readdirSync(migrations).sort()) {
    await db.exec(readFileSync(new URL(file, migrations), "utf8"));
  }
  await db.exec(readFileSync(new URL("seed.sql", supabaseFolder), "utf8"));
  return db;
}

/** Calls a database function as one role, the way Supabase does: name => value, objects sent as JSON. */
export function callAs(db: PGlite, role: "service_role" | "anon"): CallFunction {
  return (name, args) =>
    db.transaction(async (tx) => {
      await tx.exec(`set local role ${role}`);
      const params = Object.keys(args).map((key, index) => `${key} => $${index + 1}`);
      const { rows } = await tx.query<{ result: unknown }>(`select ${name}(${params.join(", ")}) as result`, Object.values(args));
      return rows[0].result;
    });
}
