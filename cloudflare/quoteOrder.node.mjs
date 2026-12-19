import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { fixture } from "./workerdFixture.mjs";
test("validated acceptance, locked source lines, idempotence and racing split allocations", async (t) => {
  const { db, request } = await fixture(t);
  await db
    .prepare("INSERT INTO crm_meta(key,value) VALUES('revision','2')")
    .run();
  for (const [name, rows] of Object.entries({
    products: [{ id: 1, part_number: "DDC-1" }],
    quotations: [
      {
        id: 2,
        company_id: 21,
        quotation_no: "QT",
        revision: 1,
        status: "accepted",
      },
      {
        id: 1,
        company_id: 21,
        quotation_no: "QT",
        revision: 0,
        status: "superseded",
      },
    ],
    quotation_items: [
      { id: 3, quotation_id: 2, quantity: 10, uom: "pcs", product_id: 1 },
    ],
  }))
    await db
      .prepare(
        "INSERT INTO crm_collections(name,body,updated_at) VALUES(?,?,0)",
      )
      .bind(name, JSON.stringify(rows))
      .run();
  const path = "/api/crm/fulfillment";
  const line = {
    id: "3",
    partNumber: "DDC-1",
    orderedQty: 4,
    unit: "pcs",
    allocatedQty: null,
    onHandQty: null,
    stockAsOf: null,
  };
  const data = {
    orderNo: "Q-1",
    companyId: "21",
    orderDate: "2026-01-01",
    promisedDate: null,
    stage: "open",
    notes: "",
    prNumber: "",
    lines: [line],
    shipments: [],
    quotation: { id: "2", revision: 1, number: "QT", reason: "split" },
  };
  const post = (body, code, id = randomUUID()) =>
    request("seller", "POST", path, { id, data: body }, code);
  await post(
    { ...data, quotation: { ...data.quotation, id: "1", revision: 0 } },
    400,
  );
  await post({ ...data, companyId: "22" }, 400);
  await post({ ...data, quotation: { ...data.quotation, reason: "" } }, 400);
  for (const bad of [
    { unit: "kg" },
    { partNumber: "DDC-2" },
    { id: "unknown" },
    { orderedQty: 11 },
  ])
    await post({ ...data, lines: [{ ...line, ...bad }] }, 400);
  const id = randomUUID();
  await post(data, 201, id);
  await post(data, 409, id);
  await request(
    "seller",
    "PUT",
    path + "/" + id,
    {
      expectedRevision: 1,
      data: { ...data, lines: [{ ...line, orderedQty: 3 }] },
    },
    400,
  );
  const statuses = await Promise.all(
    ["Q-2", "Q-3"].map((orderNo) =>
      post(
        { ...data, orderNo, lines: [{ ...line, orderedQty: 6 }] },
        [201, 400, 409],
      ),
    ),
  );
  assert.equal(statuses.filter((s) => s === 201).length, 1);
  await post({ ...data, orderNo: "Q-4" }, 400);
  const all = await request("seller", "GET", path, null, 200);
  assert.equal(all.records.length, 2);
  assert.equal(
    all.records.reduce((s, r) => s + r.data.lines[0].orderedQty, 0),
    10,
  );
});
