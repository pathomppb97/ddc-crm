import { beforeAll, describe, expect, it } from "vitest";
import source from "../../src/ddc/data/customerList.json";
import { createTestDb, expectRejected, type TestDb } from "./helpers/testDb";

let t: TestDb;
let manager: Awaited<ReturnType<TestDb["createUser"]>>;
let noRole: Awaited<ReturnType<TestDb["createUser"]>>;
const evidenceTables = [
  "customer_source_rows",
  "customer_fleets",
  "customer_requirements",
  "customer_samples",
  "customer_purchase_history",
] as const;

beforeAll(async () => {
  t = await createTestDb();
  await t.createUser("system_admin");
  manager = await t.createUser("sales_manager");
  noRole = await t.createUser(null);
  for (const company of source.tables.companies)
    await t.db.query(
      "insert into public.companies (id, name) values ($1, $2)",
      [company.id, company.name],
    );
  for (const table of evidenceTables) {
    for (const row of source.tables[table]) {
      const columns = Object.keys(row);
      await t.db.query(
        `insert into public.${table} (${columns.join(",")}) values (${columns.map((_, i) => `$${i + 1}`).join(",")})`,
        Object.values(row),
      );
    }
  }
});

describe("Customer List database relationships", () => {
  it("accepts every imported evidence record without foreign key errors", async () => {
    for (const table of evidenceTables) {
      const { rows } = await t.db.query<{ n: number }>(
        `select count(*) as n from public.${table}`,
      );
      expect(Number(rows[0].n)).toBe(source.tables[table].length);
    }
  });

  it("rejects a source row from another company", async () => {
    expect(
      await expectRejected(
        t.db.query(
          "update public.customer_fleets set company_id = 2 where id = 1",
        ),
      ),
    ).toContain("foreign key");
  });

  it("restricts evidence reads using customer permissions", async () => {
    for (const table of evidenceTables) {
      const visible = await t.asUser(manager.userId, (tx) =>
        tx.query(`select id from public.${table}`),
      );
      expect(visible.rows).toHaveLength(source.tables[table].length);
      const hidden = await t.asUser(noRole.userId, (tx) =>
        tx.query(`select id from public.${table}`),
      );
      expect(hidden.rows).toHaveLength(0);
    }
  });

  it("does not allow authenticated clients to alter imported evidence", async () => {
    const message = await expectRejected(
      t.asUser(manager.userId, (tx) =>
        tx.query(
          "update public.customer_fleets set quantities_raw = '999' where id = 1",
        ),
      ),
    );
    expect(message).toContain("permission denied");
  });
});
