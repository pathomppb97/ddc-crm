import { test } from "node:test";
import assert from "node:assert/strict";
import {
  subjectFor,
  evaluatePatch,
  employeeDirectory,
  visibleRows,
} from "./workspacePolicy.ts";

const rep = subjectFor({ id: 21, role_key: "sales_rep" });
const other = subjectFor({ id: 31, role_key: "sales_rep" });
const manager = subjectFor({ id: 22, role_key: "sales_manager" });
const admin = subjectFor({ id: 25, role_key: "super_admin" });
const finance = subjectFor({ id: 26, role_key: "finance" });
const reader = subjectFor({ id: 27, role_key: "read_only" });
const edit = (
  actor,
  resource,
  old,
  next,
  parents = new Map(),
  original = parents,
) => evaluatePatch(actor, resource, old, next, parents, original);

test("The directory uses actual accounts and hides other employee contact fields", () => {
  const rows = employeeDirectory(
    [
      { id: 21, username: "rep", role_key: "sales_rep", disabled: 0 },
      { id: 22, username: "manager", role_key: "sales_manager", disabled: 1 },
    ],
    [
      { id: 1, first_name: "Placeholder" },
      { id: manager.salesId, email: "unavailable" },
    ],
    rep,
  );
  assert.equal(rows.length, 2);
  assert.equal(rows[0].first_name, "rep");
  assert.equal(rows[1].disabled, true);
  assert.equal(rows[1].email, undefined);
  assert.deepEqual(visibleRows(reader, "audit_log", [{ id: 1 }]), []);
  assert.deepEqual(visibleRows(admin, "role_permissions", [{ id: 1 }]), []);
  for (const table of ["sales", "audit_log", "role_permissions"])
    assert.equal(edit(admin, table, [], [{ id: 1 }]), null);
});

test("Own-scope checks both old and new owner and rejects duplicate IDs", () => {
  const row = { id: 1, sales_id: rep.salesId };
  const changed = { ...row, status: "done" };
  assert.ok(edit(rep, "activities", [row], [changed]));
  assert.equal(
    edit(other, "activities", [row], [{ ...changed, sales_id: other.salesId }]),
    null,
  );
  assert.equal(
    edit(rep, "activities", [row], [{ ...changed, sales_id: other.salesId }]),
    null,
  );
  assert.equal(edit(manager, "activities", [row], [changed, changed]), null);
  assert.equal(edit(reader, "activities", [row], []), null);
  assert.equal(edit(reader, "activities", [], [changed]), null);
  const parents = new Map([["activities", [row]]]);
  assert.equal(
    edit(other, "activity_products", [], [{ id: 2, activity_id: 1 }], parents),
    null,
  );
  assert.ok(
    edit(rep, "activity_products", [], [{ id: 2, activity_id: 1 }], parents),
  );
  assert.equal(
    edit(rep, "activity_products", [], [{ id: 2, activity_id: 8 }], parents),
    null,
  );
});

test("Notifications retain hidden recipients and restrict read acknowledgements", () => {
  const mine = { id: 1, recipient_sales_id: rep.salesId, read_at: null };
  const hidden = { id: 2, recipient_sales_id: other.salesId };
  const all = [mine, hidden];
  assert.deepEqual(visibleRows(rep, "notifications", all), [mine]);
  const changed = edit(rep, "notifications", all, [
    { ...mine, read_at: "2026-12-15" },
  ]);
  assert.ok(changed.rows.includes(hidden));
  assert.equal(
    edit(rep, "notifications", all, [{ ...mine, title: "Other" }]),
    null,
  );
});
test("Sales submits a priced quote with required approvals, while an independent approver can decide", () => {
  const original = {
    id: 1,
    sales_id: rep.salesId,
    currency: "THB",
    total_amount: 60,
    status: "draft",
  };
  const line = { id: 2, quotation_id: 1, quantity: 3, unit_price: 20 };
  const draft = new Map([
    ["quotations", [original]],
    ["quotation_items", [line]],
    ["quotation_approvals", []],
  ]);
  const waiting = {
    ...original,
    status: "pending_approval",
    submitted_by: rep.salesId,
  };
  const approval = {
    id: 3,
    quotation_id: 1,
    required_role_key: null,
    rule_id: null,
    status: "pending",
  };
  const submitted = new Map([
    ...draft,
    ["quotations", [waiting]],
    ["quotation_approvals", [approval]],
  ]);
  assert.ok(edit(rep, "quotations", [original], [waiting], submitted, draft));
  assert.ok(edit(rep, "quotation_approvals", [], [approval], submitted, draft));
  assert.equal(
    edit(
      rep,
      "quotations",
      [original],
      [{ ...waiting, total_amount: 75 }],
      submitted,
      draft,
    ),
    null,
  );
  assert.equal(
    edit(rep, "quotations", [original], [waiting], draft, draft),
    null,
  );
  assert.equal(
    edit(
      rep,
      "quotations",
      [],
      [{ ...waiting, status: "approved" }],
      submitted,
      draft,
    ),
    null,
  );
  const decided = {
    ...waiting,
    status: "approved",
    approved_at: "2026-12-15T03:00:00Z",
  };
  for (const actor of [manager, finance, admin]) {
    const decision = {
      ...approval,
      decided_by: actor.salesId,
      status: "approved",
    };
    const result = new Map([
      ...submitted,
      ["quotations", [decided]],
      ["quotation_approvals", [decision]],
    ]);
    assert.ok(
      edit(
        actor,
        "quotation_approvals",
        [approval],
        [decision],
        result,
        submitted,
      ),
    );
    assert.ok(
      edit(actor, "quotations", [waiting], [decided], result, submitted),
    );
    assert.equal(
      edit(
        actor,
        "quotations",
        [waiting],
        [{ ...decided, total_amount: 2 }],
        result,
        submitted,
      ),
      null,
    );
    assert.equal(
      edit(
        actor,
        "quotation_approvals",
        [approval],
        [decision],
        result,
        new Map([
          ...submitted,
          ["quotations", [{ ...waiting, submitted_by: actor.salesId }]],
        ]),
      ),
      null,
    );
  }
  assert.equal(
    edit(
      manager,
      "quotation_items",
      [line],
      [{ ...line, quantity: 2 }],
      submitted,
    ),
    null,
  );
  assert.equal(
    edit(rep, "quotation_items", [], [{ ...line, quantity: 0 }], draft),
    null,
  );
});

test("Master data and settings are writable by super_admin only", () => {
  const dataAdmin = subjectFor({ id: 28, role_key: "data_admin" });
  const engineer = subjectFor({ id: 29, role_key: "sales_engineer" });
  const row = { id: 1, name: "Brand" };
  for (const table of [
    "brands",
    "manufacturers",
    "business_models",
    "territories",
    "master_options",
    "machine_models",
    "product_hierarchy_nodes",
  ]) {
    for (const actor of [rep, manager, dataAdmin, engineer])
      assert.ok(!edit(actor, table, [], [row]), `${table} create`);
    assert.ok(edit(admin, table, [], [row]), `${table} admin`);
    assert.deepEqual(visibleRows(rep, table, [row]), [row]);
  }
});
