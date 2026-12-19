import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { fixture } from "./workerdFixture.mjs";

const path = "/api/crm/fulfillment/forecast-actual";
const origin = "https://crm.example.test";

/** Seeds forecasts and SO requests straight into D1 (no D365 calls). */
async function seed(db) {
  const accounts = [
    [51, "demo.sales", "sales_rep"],
    [52, "demo.manager", "sales_manager"],
  ];
  const tokens = {};
  for (const [id, username, role] of accounts) {
    tokens[username] = randomBytes(32).toString("hex");
    await db
      .prepare(
        "INSERT INTO crm_accounts(id,username,role_key,salt,hash,created_at,updated_at) VALUES (?,?,?,'','',0,0)",
      )
      .bind(id, username, role)
      .run();
    await db
      .prepare(
        "INSERT INTO crm_sessions(token,account_id,expires) VALUES(?,?,?)",
      )
      .bind(
        createHash("sha256").update(tokens[username]).digest("hex"),
        id,
        Math.floor(Date.now() / 1000) + 3600,
      )
      .run();
  }
  const f = {};
  const forecast = async (name, owner, ownerName, item, qty, company) => {
    f[name] = randomUUID();
    await db
      .prepare(
        "INSERT INTO crm_forecasts(id,owner_id,revision,body,updated_by,updated_at) VALUES(?,?,1,?,?,?)",
      )
      .bind(
        f[name],
        owner,
        JSON.stringify({
          season: "2026/27",
          companyId: company,
          customer: company === "21" ? "Cust A" : "Cust B",
          item,
          description: "Blade " + item,
          unit: "EA",
          qty,
          invoice: "",
          delivery: "",
        }),
        ownerName,
        "2026-11-01T00:00:00.000Z",
      )
      .run();
  };
  await forecast("F1", 1, "seller", "A", 10, "21");
  await forecast("F2", 1, "seller", "B", 5, "21");
  await forecast("F3", 2, "other", "A", 4, "22");
  // A manager edited F4 last: the seller label must still be its owner.
  await forecast("F4", 1, "manager", "C", 6, "21");
  await forecast("F5", 1, "seller", "D", 3, "21");
  await forecast("F6", 1, "seller", "E", 7, "21");
  await forecast("FD", 51, "demo.sales", "A", 100, "21");
  const line = (name, forecastQty, qty, reason) => ({
    forecastId: f[name],
    revision: 1,
    item: { F1: "A", F2: "B", F3: "A", F4: "C", F5: "D", FD: "A" }[name],
    unit: "EA",
    forecast: forecastQty,
    qty,
    ...(reason && { reason }),
  });
  const insert = async (head, status, created, by, body) =>
    db
      .prepare(
        "INSERT INTO crm_so_requests(id,forecast_id,owner_id,requested_by,created_at,body,status) VALUES(?,?,8,?,?,?,?)",
      )
      .bind(randomUUID(), f[head], by, created, JSON.stringify(body), status)
      .run();
  const req = (receiptDate, lines) => ({
    environment: "test",
    receiptDate,
    lines,
  });
  await insert(
    "F1",
    "issued",
    "2026-12-01T01:00:00Z",
    "salesAdmin",
    req("2026-12-20", [
      line("F1", 10, 8),
      line("F2", 5, 0, "Customer cancelled"),
    ]),
  );
  await insert(
    "F3",
    "pending",
    "2026-12-02T01:00:00Z",
    "salesAdmin",
    req("2027-01-05", [line("F3", 4, 4)]),
  );
  // F4 was returned, then confirmed again: only the newer request counts.
  await insert(
    "F4",
    "rejected",
    "2026-12-03T01:00:00Z",
    "salesAdmin",
    req("2026-12-22", [line("F4", 6, 2)]),
  );
  await insert(
    "F4",
    "verify",
    "2026-12-04T01:00:00Z",
    "salesAdmin",
    req("2026-12-25", [line("F4", 6, 6)]),
  );
  await insert(
    "F5",
    "rejected",
    "2026-12-05T01:00:00Z",
    "salesAdmin",
    req("2026-12-28", [line("F5", 3, 1)]),
  );
  // Legacy single-line request without a lines array.
  await insert("F6", "issued", "2026-11-20T01:00:00Z", "salesAdmin", {
    item: "E",
    unit: "EA",
    qty: 7,
    receiptDate: "2026-11-30",
    companyId: "21",
  });
  // A corrupt stored body must not break the report for everyone.
  await db
    .prepare(
      "INSERT INTO crm_so_requests(id,forecast_id,owner_id,requested_by,created_at,body,status) VALUES(?,?,8,'salesAdmin','2026-12-07T01:00:00Z','{not json','issued')",
    )
    .bind(randomUUID(), f.F6)
    .run();
  await insert(
    "FD",
    "pending",
    "2026-12-06T01:00:00Z",
    "demo.salesadmin",
    req("2026-12-30", [line("FD", 100, 50)]),
  );
  return tokens;
}

test("forecast vs actual report: scope, dedupe, groups, filters and demo isolation", async (t) => {
  const { db, request, runtime } = await fixture(t);
  const tokens = await seed(db);
  const get = (name, query = "", code = 200) =>
    request(name, "GET", path + query, null, code);

  await get(null, "", 401);
  await get("restricted", "", 403);
  await get("manager", "?group=bogus", 400);
  await get("manager", "?from=19-12-2026", 400);

  const team = await get("manager");
  assert.equal(team.scope, "all");
  assert.equal(team.source, "crm_so_requests");
  assert.ok(Date.parse(team.generatedAt) > 0);
  assert.deepEqual(team.totals, {
    requests: 5,
    lines: 6,
    forecast: 32,
    actual: 25,
    hitRate: 0.7813,
    zeroCount: 1,
    issued: 3,
    pending: 2,
    returned: 1,
  });
  assert.equal(team.demoIncluded, false);
  assert.deepEqual(team.environments, { test: 6, production: 0 });
  assert.deepEqual(
    team.zeroActual.map((z) => [z.item, z.reason, z.status]),
    [["B", "Customer cancelled", "issued"]],
  );
  const byItem = Object.fromEntries(
    team.groups.map((g) => [g.key, [g.forecast, g.actual, g.hitRate]]),
  );
  assert.deepEqual(byItem, {
    A: [14, 12, 0.8571],
    B: [5, 0, 0],
    C: [6, 6, 1],
    D: [0, 0, null],
    E: [7, 7, 1],
  });
  assert.equal(team.groups.find((g) => g.key === "A").detail, "Blade A");

  const sellers = await get("salesAdmin", "?group=seller");
  assert.equal(sellers.scope, "all");
  assert.deepEqual(
    sellers.groups.map((g) => [g.label, g.forecast, g.actual, g.lines]),
    [
      ["seller", 28, 21, 5],
      ["other", 4, 4, 1],
    ],
  );
  const months = await get("admin", "?group=month");
  assert.deepEqual(
    months.groups.map((g) => [g.key, g.lines]),
    [
      ["2027-01", 1],
      ["2026-12", 4],
      ["2026-11", 1],
    ],
  );
  const customers = await get("manager", "?group=customer&company=22");
  assert.deepEqual(
    customers.groups.map((g) => [g.key, g.label, g.forecast]),
    [["22", "Cust B", 4]],
  );
  const window = await get("manager", "?from=2026-12-21&to=2026-12-31");
  assert.equal(window.totals.lines, 2, "the replaced F4 request is ignored");
  assert.equal(window.totals.returned, 1);

  const own = await get("seller", "?group=customer");
  assert.equal(own.scope, "own");
  assert.equal(own.totals.lines, 5);
  assert.deepEqual(
    own.groups.map((g) => g.key),
    ["21"],
  );
  const otherOwn = await get("other");
  assert.deepEqual(
    otherOwn.groups.map((g) => g.key),
    ["A"],
  );
  assert.equal((await get("engineer")).totals.lines, 0);
  assert.equal((await get("viewer")).totals.lines, 0);

  const demo = await runtime.dispatchFetch(origin + path, {
    headers: {
      Origin: origin,
      Cookie: "__Host-ddc_crm_session=" + tokens["demo.manager"],
    },
  });
  assert.equal(demo.status, 200);
  const demoReport = await demo.json();
  assert.equal(demoReport.totals.lines, 7);
  assert.equal(demoReport.demoIncluded, true);

  const write = await request(
    "manager",
    "POST",
    path,
    { group: "item" },
    [403, 405],
  );
  assert.ok([403, 405].includes(write));
});
