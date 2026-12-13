// Fails CI if a table created in a migration never has RLS enabled.
import { readdirSync, readFileSync } from "node:fs";

const dir = "supabase/migrations";
const sql = readdirSync(dir).map((f) => readFileSync(`${dir}/${f}`, "utf8")).join("\n").toLowerCase();
const tables = [...sql.matchAll(/create table (\w+)/g)].map((m) => m[1]);
const missing = tables.filter((t) => !sql.includes(`alter table ${t} enable row level security`));

if (missing.length) {
  console.error(`RLS not enabled on: ${missing.join(", ")}`);
  process.exit(1);
}
console.log(`RLS enabled on all ${tables.length} tables.`);
