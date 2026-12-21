import { readBilling, type BillingToken } from "./billing.ts";
import { isFieldSales } from "./salesScope.ts";
import {
  dashboardScope,
  loadDashboardReadGrants,
  restrictedDashboardResources,
  type DashboardAccount,
} from "./dashboardAccess.ts";
import { jsonResponse } from "./http.ts";
import {
  salesEvidenceAsOf,
  salesEvidenceRows,
  summarizeSalesEvidence,
  salesEvidenceCatalog,
  salesEvidenceCoverage,
  type SalesEvidenceRow,
} from "../src/ddc/domain/salesEvidence.ts";
import { masterKind } from "../src/ddc/domain/orderProductGroup.ts";
import { buildFamilyLookup } from "../src/ddc/domain/productFamily.ts";
import type {
  DashboardLineItem,
  DashboardLineOrder,
} from "../src/ddc/domain/dashboardEvidenceTypes.ts";

type Scope = "own" | "all";
function intersect(...scopes: (Scope | undefined)[]): Scope | undefined {
  if (scopes.some((scope) => !scope)) return undefined;
  return scopes.includes("own") ? "own" : "all";
}

// Apply the business close only to reviewed SO lines, never to live jobs.
const closedLines = new Set([
  "SSO2611578|2026-10-31|1DD17626|1043|9",
  "SSO2614611|2026-11-28|1DD05012|1044|120",
  "SSO2614612|2026-11-28|1DD17630|1016|20",
  "SSO2614612|2026-11-28|1DD17617|1016|120",
  "SSO2615610|2026-11-24|1DD17625|1045|4",
  "SSO2615610|2026-11-24|1DD17629|1045|10",
  "SSO2618558|2026-11-25|1DD17008|1011|10",
  "SSO2618558|2026-11-25|1DD17009|1011|10",
  "SSO2616847|2026-11-24|1DD05023|1002|1000",
]);
function isClosed(row: SalesEvidenceRow) {
  return (
    row.kind === "open_order" &&
    salesEvidenceAsOf === "2026-11-26" &&
    closedLines.has(
      [row.orderNo, row.date, row.partNumber, row.companyId, row.openQty].join(
        "|",
      ),
    )
  );
}
const normalizedKey = (value: string) =>
  value.normalize("NFKC").trim().toUpperCase();

async function readLineOrders(
  db: D1Database,
  accountId: number,
  customers: ReadonlyMap<string, { name: string; owner: number | null }>,
  allOrderOwners: boolean,
  allCustomers: boolean,
): Promise<DashboardLineOrder[]> {
  // Read only the current revision and project chart fields before leaving D1.
  const { results } = await db
    .prepare(
      `SELECT o.id, json_extract(o.body,'$.orderNo') AS orderNo,
         CAST(json_extract(o.body,'$.companyId') AS TEXT) AS companyId,
         json_extract(o.body,'$.orderDate') AS orderDate,
         json_extract(o.body,'$.stage') AS stage,
         (SELECT json_group_array(json_object(
           'day',json_extract(s.value,'$.shippedDate'),
           'lineId',json_extract(s.value,'$.lineId'),
           'qty',json_extract(s.value,'$.quantity')
         )) FROM json_each(o.body,'$.shipments') s
         WHERE json_extract(s.value,'$.quantity')>0 AND json_extract(s.value,'$.shippedDate') IS NOT NULL) AS dispatchJson,
         (SELECT json_group_array(json_object(
           'id',json_extract(l.value,'$.id'),
           'partNumber',json_extract(l.value,'$.partNumber'),
           'unit',json_extract(l.value,'$.unit'),
           'orderedQty',json_extract(l.value,'$.orderedQty')
         )) FROM json_each(o.body,'$.lines') l) AS items
       FROM crm_fulfillment_orders o
       WHERE o.order_no_key GLOB 'LINE-?*' AND (?=1 OR o.owner_id=?)
       ORDER BY orderDate, o.order_no_key`,
    )
    .bind(allOrderOwners ? 1 : 0, accountId)
    .all<
      Omit<DashboardLineOrder, "lines" | "customerName"> & {
        items: string;
        dispatchJson: string;
      }
    >();
  return results.flatMap(({ items, dispatchJson, ...order }) => {
    const customer = customers.get(order.companyId);
    if (
      !customer ||
      (!allCustomers && Number(customer.owner) !== 1_000_000 + accountId)
    )
      return [];
    const dispatches: DashboardLineOrder["dispatches"] =
      JSON.parse(dispatchJson);
    const lines: Omit<DashboardLineItem, "productFamilyId">[] =
      JSON.parse(items);
    return [
      {
        ...order,
        ...(dispatches?.length ? { dispatches } : {}),
        customerName: customer.name,
        lines: lines.map((line) => ({ ...line, productFamilyId: null })),
      },
    ];
  });
}

export async function handleDashboardHistory(
  request: Request,
  db: D1Database,
  account: DashboardAccount | null,
  authorizeBilling?: BillingToken,
) {
  if (!account) return jsonResponse(401, { error: "Sign in required" });
  if (request.method !== "GET")
    return jsonResponse(405, { error: "GET required" }, { Allow: "GET" });
  const [grants, restricted] = await Promise.all([
    loadDashboardReadGrants(db, account),
    restrictedDashboardResources(db, account),
  ]);
  const read = (resource: string) =>
    restricted.has(resource) ? undefined : dashboardScope(grants, resource);
  const reportScope = read("reports");
  const customers =
    isFieldSales(account.role_key) && read("customers")
      ? "own"
      : read("customers");
  const orderScope = read("sales_orders");
  const orders = intersect(reportScope, customers, orderScope);
  // Field sales can read billing for their own customers without a general ERP grant.
  const fieldBilling =
    isFieldSales(account.role_key) &&
    !restricted.has("erp_documents") &&
    orderScope
      ? "own"
      : undefined;
  const invoices = intersect(
    reportScope,
    customers,
    read("erp_documents") ?? fieldBilling,
  );
  if (!orders && !invoices)
    return jsonResponse(403, { error: "Source report access required" });
  const canCreate =
    !!orders &&
    (account.role_key === "super_admin" ||
      !!(await db
        .prepare(
          `SELECT 1 FROM crm_collections c,json_each(c.body) j WHERE c.name='role_permissions'
      AND json_extract(j.value,'$.role_key')=? AND json_extract(j.value,'$.resource')='sales_orders'
      AND json_extract(j.value,'$.action')='create' AND json_extract(j.value,'$.scope') IN ('all','own') LIMIT 1`,
        )
        .bind(account.role_key)
        .first()));
  const { results } = await db
    .prepare(
      `SELECT CAST(json_extract(j.value,'$.id') AS TEXT) AS id,
            json_extract(j.value,'$.name') AS name,
            json_extract(j.value,'$.sales_id') AS owner,
            json_extract(j.value,'$.customer_code') AS code,
            json_extract(j.value,'$.custom_fields.erp_customer_code') AS erpCode,
            CASE WHEN json_extract(j.value,'$.custom_fields.d365_master.company')='ddc'
             AND json_extract(j.value,'$.custom_fields.d365_master.environment')='production'
            THEN json_extract(j.value,'$.custom_fields.d365_master.customer_account') END AS account
       FROM crm_collections c, json_each(c.body) j WHERE c.name='companies'`,
    )
    .all<{
      id: string;
      name: string;
      owner: number | null;
      code: string | null;
      erpCode: string | null;
      account: string | null;
    }>();
  const master = new Map(results.map((row) => [row.id, row]));
  const sameText = (a: string | null, b: string) =>
    !!a &&
    a.normalize("NFKC").trim().toLowerCase() ===
      b.normalize("NFKC").trim().toLowerCase();
  const match = (row: SalesEvidenceRow) => {
    const company = master.get(String(row.companyId));
    return company &&
      (sameText(company.code, row.customerCode) ||
        sameText(company.erpCode, row.customerCode) ||
        sameText(company.name, row.customerName))
      ? company
      : undefined;
  };
  const authorized = salesEvidenceRows.filter((row) => {
    if (row.kind !== "open_order") return false;
    const scope = orders;
    return (
      scope === "all" ||
      (scope === "own" && Number(match(row)?.owner) === 1_000_000 + account.id)
    );
  });
  const billing = invoices
    ? await readBilling(
        results,
        invoices === "own" ? 1_000_000 + account.id : null,
        authorizeBilling,
        request.signal,
      )
    : null;
  const visible = [
    ...authorized.filter((row) => !isClosed(row)),
    ...(billing?.rows ?? []),
  ];
  const visibleOrders = new Set(
    visible.filter((row) => row.kind === "open_order").map((r) => r.orderNo),
  );
  const tracked = visibleOrders.size
    ? (
        await db
          .prepare(
            `SELECT id, order_no_key AS orderKey, json_extract(body,'$.companyId') AS companyId
       FROM crm_fulfillment_orders WHERE order_no_key IN (SELECT value FROM json_each(?)) AND (?=1 OR owner_id=?)`,
          )
          .bind(
            JSON.stringify([...visibleOrders].map(normalizedKey)),
            orderScope === "all" ? 1 : 0,
            account.id,
          )
          .all<{ id: string; orderKey: string; companyId: string }>()
      ).results
    : [];
  const byOrder = new Map(tracked.map((r) => [r.orderKey, r]));
  // Fulfillment uses account IDs, while customer ownership uses CRM sales IDs.
  const lineOrders = orders
    ? await readLineOrders(
        db,
        account.id,
        master,
        reportScope === "all" && orderScope === "all",
        reportScope === "all" && customers === "all",
      )
    : null;
  const familyByProduct = new Map<string, { part: string; family: string }>();
  const familyByPart = new Map<string, string | null>();
  const productScope = read("products");
  if (productScope && (visible.length || lineOrders?.length)) {
    const onlyVisible = JSON.stringify([
      ...new Set(visible.map((row) => String(row.productId))),
    ]);
    const ownerFilter = productScope === "all" ? 1 : 0;
    const owner = 1_000_000 + account.id;
    const [catalog, nodes] = await db.batch<Record<string, unknown>>([
      db
        .prepare(
          `SELECT CAST(json_extract(j.value,'$.id') AS TEXT) AS id,
          json_extract(j.value,'$.part_number') AS part, json_extract(j.value,'$.name') AS name, json_extract(j.value,'$.node_id') AS node
        FROM crm_collections c,json_each(c.body) j WHERE c.name='products'
        AND (?=1 OR CAST(json_extract(j.value,'$.id') AS TEXT) IN (SELECT value FROM json_each(?)))
        AND (?=1 OR json_extract(j.value,'$.sales_id')=?)`,
        )
        .bind(
          lineOrders?.length || billing?.rows.length ? 1 : 0,
          onlyVisible,
          ownerFilter,
          owner,
        ),
      db
        .prepare(
          `SELECT json_extract(j.value,'$.id') AS id,json_extract(j.value,'$.level') AS level,json_extract(j.value,'$.code') AS code,
          json_extract(j.value,'$.parent_id') AS parent_id
        FROM crm_collections c,json_each(c.body) j WHERE c.name='product_hierarchy_nodes'
        AND (?=1 OR json_extract(j.value,'$.sales_id')=?)`,
        )
        .bind(ownerFilter, owner),
    ]);
    const codes = new Map(
      nodes.results.map((node) => [String(node.id), node.code]),
    );
    const kinds = new Map<string, ReturnType<typeof masterKind>>();
    const familyOf = buildFamilyLookup(nodes.results);
    for (const product of catalog.results) {
      const family = familyOf(product.node);
      if (typeof product.part !== "string" || !product.part.trim()) continue;
      const key = normalizedKey(product.part);
      // Free text and duplicate catalog codes cannot identify a family reliably.
      const kind = masterKind(codes.get(String(family)), product.name);
      if (kinds.has(key)) kinds.set(key, "unknown");
      else kinds.set(key, kind);
      familyByPart.set(
        key,
        family === null || familyByPart.has(key) ? null : String(family),
      );
      if (family !== null) {
        familyByProduct.set(String(product.id), {
          part: product.part,
          family: String(family),
        });
      }
    }
    for (const order of lineOrders ?? []) {
      for (const line of order.lines) {
        const kind = kinds.get(normalizedKey(line.partNumber));
        if (kind && kind !== "unknown") line.masterKind = kind;
        line.productFamilyId =
          familyByPart.get(normalizedKey(line.partNumber)) ?? null;
      }
    }
  }
  return jsonResponse(200, {
    asOf: salesEvidenceAsOf,
    billing: billing?.billing,
    lineOrders,
    coverage: {
      invoices: billing?.coverage ?? null,
      orders: orders ? salesEvidenceCoverage.orders : null,
    },
    access: { orders: orders ?? null, invoices: invoices ?? null, canCreate },
    closedOrders: authorized
      .filter(isClosed)
      .map(
        ({
          orderNo,
          date,
          customerName,
          partNumber,
          openQty,
          unit,
          sourceRow,
          id,
        }) => ({
          orderNo,
          date,
          customerName,
          partNumber,
          openQty,
          unit,
          sourceRow,
          id,
        }),
      ),
    summary: summarizeSalesEvidence(visible),
    catalog:
      orders === "all" &&
      invoices === "all" &&
      [
        "super_admin",
        "system_admin",
        "management",
        "executive_viewer",
      ].includes(account.role_key)
        ? salesEvidenceCatalog
        : null,
    rows: visible.map((row) => {
      if (row.sourceId === "D365")
        return {
          ...row,
          linkedCompanyId: row.companyId,
          productFamilyId:
            familyByPart.get(normalizedKey(row.partNumber)) ?? null,
          trackingId: null,
        };
      const company = match(row);
      const job = byOrder.get(normalizedKey(row.orderNo));
      const product = familyByProduct.get(String(row.productId));
      return {
        ...row,
        linkedCompanyId: company?.id ?? null,
        productFamilyId:
          product && sameText(product.part, row.partNumber)
            ? product.family
            : null,
        trackingId: company && job?.companyId === company.id ? job.id : null,
      };
    }),
  });
}
