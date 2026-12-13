import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createTestDatabase } from "./test-database.js";

const USER = "11111111-1111-1111-1111-111111111111";
let db: PGlite;

beforeAll(async () => {
  db = await createTestDatabase();
  // Pretend this user is signed in. The trigger makes their profile row.
  await db.exec(`
    create or replace function auth.uid() returns uuid language sql stable as 'select ''${USER}''::uuid';
    insert into auth.users (id) values ('${USER}');
  `);
}, 60_000);
afterAll(() => db.close());

const asCustomer = (sql: string) =>
  db.transaction(async (tx) => {
    await tx.exec("set local role authenticated");
    return tx.query(sql);
  });

it("does not let a customer make themselves an admin", async () => {
  await expect(asCustomer("update profiles set role = 'admin'")).rejects.toThrow(/permission denied/);
});

it("still lets a customer change their own name, phone and language", async () => {
  const { affectedRows } = await asCustomer("update profiles set full_name = 'Ayesha', phone = '03001234567', language = 'ur'");
  expect(affectedRows).toBe(1);
});
