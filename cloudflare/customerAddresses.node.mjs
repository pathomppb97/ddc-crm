import assert from "node:assert/strict";
import { test } from "node:test";
import { fixture } from "./workerdFixture.mjs";
import {
  planCustomerAddresses,
  syncCustomerAddresses,
} from "./customerAddresses.ts";

const master = (account) => ({
  d365_master: {
    environment: "production",
    company: "ddc",
    customer_account: account,
  },
});
const companies = [
  { id: 21, name: "Farm", city: "Old town", custom_fields: master("C1") },
  { id: 22, name: "Typed", address: "Hand typed", custom_fields: master("C2") },
  { id: 23, name: "Not linked" },
];
const address = (account, location, more = {}) => ({
  CustomerLegalEntityId: "ddc",
  CustomerAccountNumber: account,
  AddressLocationId: location,
  AddressDescription: "Site " + location,
  AddressStreet: "1 Road",
  AddressCity: "Town",
  AddressState: "North East",
  AddressCountyId: "จังหวัดขอนแก่น",
  AddressZipCode: "40000",
  AddressCountryRegionId: "THA",
  IsRoleDelivery: "No",
  ...more,
});
const d365 = {
  rows: [
    address("C1", "L1"),
    address("C1", "L2", { IsRoleDelivery: "Yes" }),
    address("C2", "L3"),
  ],
  primary: new Map([
    ["C1", "L1"],
    ["C2", "L3"],
  ]),
};
const run = (previous, data = d365) =>
  planCustomerAddresses(
    previous.companies,
    previous.addresses,
    previous.seen,
    data,
  );
const first = () => run({ companies, addresses: [], seen: [] });

test("imports every address and fills only an empty customer block", () => {
  const plan = first();
  assert.deepEqual(
    plan.addresses.map((a) => [a.company_id, a.address_type, a.is_primary]),
    [
      [21, "other", true],
      [21, "shipping", false],
      [22, "other", true],
    ],
  );
  assert.equal(plan.companies[0].address, "1 Road");
  assert.equal(plan.companies[0].city, "Old town");
  assert.equal(plan.companies[0].state_abbr, "ขอนแก่น");
  assert.equal(plan.companies[1].address, "Hand typed");
  assert.equal(plan.companies[2], companies[2]);
  assert.equal(companies[0].address, undefined);
  const again = run(plan);
  assert.deepEqual(
    [again.added.length, again.updated.length, again.filled.length],
    [0, 0, 0],
  );
});

test("follows D365 changes but keeps hand edits and deletions", () => {
  const plan = first();
  const moved = {
    ...d365,
    rows: d365.rows.map((r) => ({ ...r, AddressStreet: "2 Road" })),
  };
  const next = run(
    {
      ...plan,
      addresses: [
        plan.addresses[0],
        { ...plan.addresses[1], address_type: "plant" },
      ],
    },
    moved,
  );
  assert.deepEqual(
    next.addresses.map((a) => [a.address, a.address_type]),
    [
      ["2 Road", "other"],
      ["1 Road", "plant"],
    ],
  );
  assert.equal(next.added.length, 0);
  assert.equal(next.updated.length, 1);
});

test("writes both collections once and leaves them alone when nothing changed", async (t) => {
  const { db } = await fixture(t);
  await db
    .prepare("UPDATE crm_collections SET body=? WHERE name='companies'")
    .bind(JSON.stringify(companies))
    .run();
  t.mock.method(globalThis, "fetch", async (url) => {
    const value = url.pathname.endsWith("CustomerPostalAddresses")
      ? d365.rows
      : [
          { dataAreaId: "ddc", CustomerAccount: "C1", AddressLocationId: "L1" },
          { dataAreaId: "ddc", CustomerAccount: "C2", AddressLocationId: "L3" },
        ];
    return Response.json({ value });
  });
  const sync = () =>
    syncCustomerAddresses(db, "fixture", new AbortController().signal);
  const revision = () =>
    db
      .prepare("SELECT revision FROM crm_collections WHERE name='companies'")
      .first("revision");
  assert.deepEqual(await sync(), {
    accounts: 2,
    added: 3,
    updated: 0,
    filled: 1,
  });
  const written = await revision();
  const stored = await db
    .prepare("SELECT body FROM crm_collections WHERE name='company_addresses'")
    .first("body");
  assert.equal(JSON.parse(stored).length, 3);
  assert.equal((await sync()).added, 0);
  assert.equal(await revision(), written);
});
