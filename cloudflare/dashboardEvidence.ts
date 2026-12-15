import { bangkokToday } from "../src/ddc/domain/fulfillment.ts";
import { VISIT_ACTIVITY_CODES } from "../src/ddc/domain/kpis.ts";
import { buildFamilyLookup } from "../src/ddc/domain/productFamily.ts";
import {
  type DashboardEvidenceResponse,
  type DashboardEvidenceSource,
  type DashboardProductDemand,
  type DashboardPartEvidence,
} from "../src/ddc/domain/dashboardEvidenceTypes.ts";
import {
  dashboardScope,
  loadDashboardReadGrants,
  restrictedDashboardResources,
  type DashboardAccount,
} from "./dashboardAccess.ts";
import { jsonResponse } from "./http.ts";

// Only these attributes enter evidence calculations. Images, notes, prices,
// contact details and original workbook cells stay outside this projection.
const register = {
  companies: ["customers", "customer_group_id"],
  contacts: ["contacts", "company_id"],
  activities: [
    "activities",
    "company_id activity_type_id activity_type_code start_at status",
  ],
  activity_products: [
    "activities",
    "activity_id product_id custom_part_name quantity uom",
  ],
  action_items: ["activities", "company_id status due_date completed_at"],
  customer_requirements: ["customers", "company_id product_family"],
  customer_purchase_history: ["customers", "company_id quantity_raw"],
  customer_fleets: ["customers", "company_id"],
  customer_samples: ["customers", "company_id"],
  customer_source_rows: ["customers", "company_id"],
  customer_part_usage: ["customers", "company_id"],
  customer_capacity_profiles: ["customers", "company_id"],
  products: ["products", "part_number name node_id"],
  product_hierarchy_nodes: ["products", "level name name_en code parent_id"],
  product_specifications: ["products", "product_id value"],
  product_revisions: ["products", "product_id"],
  machine_models: ["machine_applications", ""],
  product_machine_applications: [
    "machine_applications",
    "product_id machine_model_id",
  ],
  manufacturers: ["products", ""],
  leads: ["leads", ""],
  deals: ["opportunities", ""],
  rfqs: ["rfqs", ""],
  rfq_items: ["rfqs", "rfq_id"],
  quotations: ["quotations", ""],
  quotation_items: ["quotations", "quotation_id"],
  dev_projects: ["dev_projects", ""],
  service_cases: ["service_cases", ""],
  dealer_networks: ["aftermarket", ""],
  tasks: ["tasks", ""],
  document_references: [
    "document_references",
    "entity_type entity_id external_url",
  ],
  master_options: ["master_data", "category code"],
} as const;
type SourceKey = keyof typeof register;
type Row = Record<string, string | number | null>;
type ScopedRows = {
  rows: Row[];
  ids: Set<string>;
  source: DashboardEvidenceSource;
  restricted: boolean;
};
type Inventory = Map<SourceKey, ScopedRows>;
const sourceText = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;
const sourceId = (value: unknown): string | null =>
  value == null || String(value).trim() === "" ? null : String(value);
function recordedQuantity(value: unknown): number | null {
  if (typeof value === "string" && /^\d+(?:\.\d+)?$/.test(value.trim()))
    value = Number(value);
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null;
}
const parentTypes: Partial<Record<SourceKey, [SourceKey, string]>> = {
  activity_products: ["activities", "activity_id"],
  customer_requirements: ["companies", "company_id"],
  customer_purchase_history: ["companies", "company_id"],
  customer_fleets: ["companies", "company_id"],
  customer_samples: ["companies", "company_id"],
  customer_source_rows: ["companies", "company_id"],
  customer_part_usage: ["companies", "company_id"],
  customer_capacity_profiles: ["companies", "company_id"],
  product_specifications: ["products", "product_id"],
  product_revisions: ["products", "product_id"],
  rfq_items: ["rfqs", "rfq_id"],
  quotation_items: ["quotations", "quotation_id"],
  product_machine_applications: ["machine_models", "machine_model_id"],
};
const docParents: SourceKey[] = [
  "companies",
  "products",
  "machine_models",
  "leads",
  "activities",
  "deals",
  "rfqs",
  "quotations",
  "dev_projects",
  "service_cases",
];

function asTime(input: unknown): string | null {
  if (input === null || input === undefined || input === "") return null;
  const numeric =
    typeof input === "number" ||
    (typeof input === "string" && /^\d+$/.test(input));
  const n = numeric ? Number(input) : NaN;
  const ms = numeric ? (n < 1e11 ? n * 1000 : n) : Date.parse(String(input));
  const converted = new Date(ms);
  return (numeric && n <= 0) || !Number.isFinite(converted.getTime())
    ? null
    : converted.toISOString();
}

function validDay(input: unknown) {
  if (typeof input !== "string" || !/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(input))
    return false;
  const date = input.slice(0, 10);
  return asTime(date)?.slice(0, 10) === date && asTime(input) !== null;
}

function queryCollection(db: D1Database, key: SourceKey) {
  const fields = [
    "id",
    "sales_id",
    "updated_at",
    ...register[key][1].split(" ").filter(Boolean),
  ];
  const projection = fields
    .map((f) => `'${f}',json_extract(r.value,'$.${f}')`)
    .join(",");
  return db
    .prepare(
      `SELECT updated_at, (SELECT json_group_array(json_object(${projection}))
    FROM json_each(c.body) r) AS rows FROM crm_collections c WHERE name=?`,
    )
    .bind(key);
}

async function collect(db: D1Database, account: DashboardAccount) {
  const [grants, restricted] = await Promise.all([
    loadDashboardReadGrants(db, account),
    restrictedDashboardResources(db, account),
  ]);
  const scope = (key: SourceKey) => dashboardScope(grants, register[key][0]);
  const allowed = [...(Object.keys(register) as SourceKey[])].filter(
    (key) =>
      key !== "master_options" && key !== "document_references" && !!scope(key),
  );
  const docs = docParents.some((key) => scope(key));
  const keys = [...allowed];
  if (docs) keys.push("document_references");
  if (scope("activities") || scope("companies")) keys.push("master_options");
  const response = keys.length
    ? await db.batch<{ updated_at: number | string; rows: string }>(
        keys.map((key) => queryCollection(db, key)),
      )
    : [];
  const inventory: Inventory = new Map();
  for (const [index, key] of keys.entries()) {
    const raw = response[index].results[0];
    const all: Row[] = raw ? JSON.parse(raw.rows) : [];
    const docScope = account.role_key === "super_admin" ? "all" : "linked";
    const permission =
      key === "document_references" ? docScope : (scope(key) ?? "all");
    const parent = parentTypes[key];
    const visible = all.filter((row) => {
      if (key === "master_options") return true;
      if (key === "document_references") {
        if (account.role_key === "super_admin") return true;
        const p = row.entity_type as SourceKey;
        return (
          docParents.includes(p) &&
          inventory.get(p)?.ids.has(String(row.entity_id))
        );
      }
      if (permission === "all") return true;
      if (parent)
        return inventory.get(parent[0])?.ids.has(String(row[parent[1]]));
      return Number(row.sales_id) === 1_000_000 + account.id;
    });
    // A collection's timestamp includes updates outside an own-scoped user's view.
    const latest =
      permission === "all"
        ? asTime(raw?.updated_at)
        : (visible
            .map((r) => asTime(r.updated_at))
            .filter((d): d is string => d !== null)
            .sort()
            .at(-1) ?? null);
    inventory.set(key, {
      rows: visible,
      ids: new Set(visible.map((r) => String(r.id))),
      restricted: restricted.has(register[key][0]),
      source: {
        key,
        count: raw ? visible.length : null,
        scope: permission,
        updatedAt: latest,
      },
    });
  }
  return {
    inventory,
    orderScope: dashboardScope(grants, "sales_orders"),
    ordersRestricted: restricted.has("sales_orders"),
  };
}

function crmMetrics(inventory: Inventory, result: DashboardEvidenceResponse) {
  const usable = (key: SourceKey) => {
    const obj = inventory.get(key);
    return obj && obj.source.count !== null && !obj.restricted
      ? obj
      : undefined;
  };
  const rows = (key: SourceKey) => usable(key)?.rows;
  function add(
    key: string,
    source: SourceKey,
    numerator: number | null,
    denominator: number | null,
    review?: Row[],
  ) {
    if (inventory.has(source))
      result.metrics.push({
        key,
        source,
        value: numerator,
        denominator,
        ...(review?.length
          ? {
              reviewIds: review
                .filter((r) => r.id != null)
                .slice(0, 10)
                .map((r) => String(r.id)),
            }
          : {}),
      });
  }
  function linked(
    key: string,
    source: SourceKey,
    parent: SourceKey,
    field: string,
  ) {
    if (!inventory.has(parent)) return;
    const items = rows(source),
      ids = usable(parent)?.ids;
    add(
      key,
      source,
      items && ids
        ? items.filter((r) => ids.has(String(r[field]))).length
        : null,
      items?.length ?? null,
      source === "product_specifications" && items && ids
        ? items.filter((r) => !ids.has(String(r[field])))
        : undefined,
    );
  }
  function covered(
    key: string,
    source: SourceKey,
    child: SourceKey,
    field: string,
    filter?: (r: Row) => boolean,
  ) {
    if (!inventory.has(child)) return;
    const parents = rows(source),
      items = rows(child);
    const seen = items
      ? new Set(
          items.filter(filter ?? (() => true)).map((r) => String(r[field])),
        )
      : null;
    add(
      key,
      source,
      parents && seen
        ? parents.filter((r) => seen.has(String(r.id))).length
        : null,
      parents?.length ?? null,
    );
  }
  linked(
    "requirementsLinked",
    "customer_requirements",
    "companies",
    "company_id",
  );
  linked(
    "historyLinked",
    "customer_purchase_history",
    "companies",
    "company_id",
  );
  linked("actionsLinked", "action_items", "companies", "company_id");
  linked(
    "specificationsLinked",
    "product_specifications",
    "products",
    "product_id",
  );
  covered("customersWithContacts", "companies", "contacts", "company_id");
  covered(
    "productsWithSpecs",
    "products",
    "product_specifications",
    "product_id",
    (r) => !!String(r.value ?? "").trim(),
  );
  const machines = usable("machine_models");
  if (machines)
    covered(
      "productsWithApplications",
      "products",
      "product_machine_applications",
      "product_id",
      (row) => machines.ids.has(String(row.machine_model_id)),
    );
  else if (inventory.has("product_machine_applications")) {
    add(
      "productsWithApplications",
      "products",
      null,
      rows("products")?.length ?? null,
    );
  }
  covered(
    "productsWithRevisions",
    "products",
    "product_revisions",
    "product_id",
  );
  const nonempty = (r: Row, k: string) => String(r[k] ?? "").trim() !== "";
  const history = rows("customer_purchase_history");
  add(
    "historyQuantityRecorded",
    "customer_purchase_history",
    history?.filter((r) => nonempty(r, "quantity_raw")).length ?? null,
    history?.length ?? null,
  );
  const options = rows("master_options");
  const groups =
    options &&
    new Set(
      options
        .filter((r) => r.category === "customer_group")
        .map((r) => String(r.id)),
    );
  const companies = rows("companies");
  add(
    "companiesWithOwner",
    "companies",
    companies?.filter((company) => nonempty(company, "sales_id")).length ??
      null,
    companies?.length ?? null,
    companies?.filter((company) => !nonempty(company, "sales_id")),
  );
  add(
    "companiesGrouped",
    "companies",
    groups && companies
      ? companies.filter((r) => groups.has(String(r.customer_group_id))).length
      : null,
    companies?.length ?? null,
  );
  const types =
    options &&
    new Set(
      options
        .filter(
          (r) =>
            r.category === "activity_type" &&
            VISIT_ACTIVITY_CODES.includes(String(r.code)),
        )
        .map((r) => String(r.id)),
    );
  const visits = types
    ? rows("activities")?.filter(
        (r) =>
          types.has(String(r.activity_type_id)) ||
          VISIT_ACTIVITY_CODES.includes(String(r.activity_type_code)),
      )
    : undefined;
  add(
    "visitsDated",
    "activities",
    visits?.filter((r) => validDay(r.start_at)).length ?? null,
    visits?.length ?? null,
  );
  if (inventory.has("activities")) {
    const seen =
      visits &&
      new Set(
        visits
          .filter((r) => r.status === "completed" && validDay(r.start_at))
          .map((r) => String(r.company_id)),
      );
    add(
      "customersWithVisits",
      "companies",
      seen && companies
        ? companies.filter((r) => seen.has(String(r.id))).length
        : null,
      companies?.length ?? null,
    );
  }
  const actions = rows("action_items"),
    open = actions?.filter(
      (r) =>
        ["open", "in_progress"].includes(String(r.status)) && !r.completed_at,
    );
  add(
    "actionsDated",
    "action_items",
    actions?.filter((r) => validDay(r.due_date)).length ?? null,
    actions?.length ?? null,
  );
  const scheduled = open?.filter((r) => validDay(r.due_date));
  add(
    "actionsOverdue",
    "action_items",
    scheduled?.filter(
      (r) => String(r.due_date).slice(0, 10) < result.businessDate,
    ).length ?? null,
    scheduled?.length ?? null,
  );
  const docs = rows("document_references"),
    linkedDocs = docs?.filter((r) => nonempty(r, "external_url"));
  const unresolved = docs?.filter((r) => {
    const parent = r.entity_type as SourceKey;
    return !(
      docParents.includes(parent) &&
      usable(parent)?.ids.has(String(r.entity_id))
    );
  });
  const canResolve = !docs?.some((r) => {
    const parent = r.entity_type as SourceKey;
    return docParents.includes(parent) && !usable(parent);
  });
  add(
    "documentsLinkedToRecords",
    "document_references",
    canResolve && docs && unresolved ? docs.length - unresolved.length : null,
    docs?.length ?? null,
    canResolve ? unresolved : undefined,
  );
  add(
    "documentsWithLinks",
    "document_references",
    linkedDocs?.length ?? null,
    docs?.length ?? null,
  );
  add(
    "distinctDocumentLinks",
    "document_references",
    linkedDocs
      ? new Set(linkedDocs.map((r) => String(r.external_url).trim())).size
      : null,
    linkedDocs?.length ?? null,
  );
}

function productDemand(inventory: Inventory): DashboardProductDemand {
  const usable = (key: SourceKey) => {
    const entry = inventory.get(key);
    return entry && entry.source.count !== null && !entry.restricted
      ? entry
      : undefined;
  };
  const byId = (rows: Row[] | undefined) =>
    new Map(rows?.map((r) => [String(r.id), r]));
  const companies = usable("companies"),
    requirements = usable("customer_requirements");
  const activities = usable("activities"),
    lines = usable("activity_products"),
    products = usable("products");
  const options = usable("master_options"),
    taxonomy = usable("product_hierarchy_nodes");
  const companyById = byId(companies?.rows),
    catalog = byId(products?.rows);
  const familyForNode = buildFamilyLookup(taxonomy?.rows ?? []);
  const lookupKey = (text: string) =>
    text
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\s_-]+/g, "")
      .replace(/blades$/, "blade");
  const familyNames = new Map<string, string | null>();
  for (const node of taxonomy?.rows ?? []) {
    if (node.level !== "family") continue;
    for (const label of [node.name, node.name_en, node.code].map(sourceText)) {
      if (!label) continue;
      const key = lookupKey(label),
        id = String(node.id);
      familyNames.set(
        key,
        !familyNames.has(key) || familyNames.get(key) === id ? id : null,
      );
    }
  }
  const survey =
    companies && requirements
      ? requirements.rows.flatMap((r) => {
          const company = companyById.get(String(r.company_id));
          if (!company || sourceId(r.id) === null) return [];
          const family = sourceText(r.product_family);
          return [
            {
              id: String(r.id),
              companyId: String(company.id),
              ownerId: sourceId(company.sales_id),
              family,
              familyId: family
                ? (familyNames.get(lookupKey(family)) ?? null)
                : null,
            },
          ];
        })
      : null;

  const visitTypeIds = new Set(
    options?.rows
      .filter(
        (o) =>
          o.category === "activity_type" &&
          VISIT_ACTIVITY_CODES.includes(String(o.code)),
      )
      .map((o) => String(o.id)),
  );
  const activityById = byId(activities?.rows);
  const visits =
    companies && activities && lines && options
      ? lines.rows.flatMap((r): DashboardPartEvidence[] => {
          const a = activityById.get(String(r.activity_id));
          if (
            !a ||
            a.status !== "completed" ||
            (!visitTypeIds.has(String(a.activity_type_id)) &&
              !VISIT_ACTIVITY_CODES.includes(String(a.activity_type_code))) ||
            !companyById.has(String(a.company_id)) ||
            sourceId(r.id) === null
          )
            return [];
          const productId = sourceId(r.product_id),
            item = productId ? catalog.get(productId) : undefined;
          const customName = sourceText(r.custom_part_name);
          const match: DashboardPartEvidence["match"] = item
            ? "catalog"
            : productId
              ? products?.source.scope === "all"
                ? "unmatched"
                : "unavailable"
              : customName
                ? "custom"
                : "unspecified";
          const started = sourceText(a.start_at);
          let date: string | null = null;
          if (started && validDay(started)) {
            if (started.length === 10) date = started;
            else if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(started))
              date = bangkokToday(new Date(started));
            else date = started.slice(0, 10);
          }
          return [
            {
              id: String(r.id),
              activityId: String(a.id),
              companyId: String(a.company_id),
              date,
              ownerId: sourceId(a.sales_id),
              partNumber: sourceText(item?.part_number),
              label: match === "custom" ? customName : sourceText(item?.name),
              match,
              quantity: recordedQuantity(r.quantity),
              uom: sourceText(r.uom),
              familyId: sourceId(familyForNode(item?.node_id)),
            },
          ];
        })
      : null;
  const latest = (dates: (string | null | undefined)[]) =>
    dates
      .filter((v): v is string => !!v)
      .sort()
      .at(-1) ?? null;
  return {
    requirements: survey,
    visitParts: visits,
    requirementsUpdatedAt: survey
      ? (requirements?.source.updatedAt ?? null)
      : null,
    visitPartsUpdatedAt: visits
      ? latest([activities?.source.updatedAt, lines?.source.updatedAt])
      : null,
  };
}

export async function handleDashboardEvidence(
  request: Request,
  db: D1Database,
  account: DashboardAccount | null,
) {
  if (!account) return jsonResponse(401, { error: "Sign in to CRM." });
  if (request.method !== "GET")
    return jsonResponse(405, { error: "Method not allowed." });
  const { inventory, orderScope, ordersRestricted } = await collect(
    db,
    account,
  );
  const now = new Date(),
    result: DashboardEvidenceResponse = {
      generatedAt: now.toISOString(),
      businessDate: bangkokToday(now),
      sources: [],
      metrics: [],
    };
  for (const [key, entry] of inventory)
    if (
      ![
        "master_options",
        "activity_products",
        "product_hierarchy_nodes",
      ].includes(key)
    )
      result.sources.push(entry.source);
  if (!result.sources.length && !orderScope)
    return jsonResponse(403, { error: "No readable dashboard sources." });
  crmMetrics(inventory, result);
  result.productDemand = productDemand(inventory);
  if (orderScope)
    await orderMetrics(db, account, orderScope, ordersRestricted, result);
  return jsonResponse(200, result);
}

async function orderMetrics(
  db: D1Database,
  account: DashboardAccount,
  scope: "all" | "own",
  restricted: boolean,
  result: DashboardEvidenceResponse,
) {
  const exists = await db
    .prepare(
      "SELECT 1 FROM sqlite_master WHERE type='table' AND name='crm_fulfillment_orders'",
    )
    .first();
  const summary = exists
    ? await db
        .prepare(
          `
    WITH orders AS (
      SELECT id,body,updated_at,json_extract(body,'$.prStatus') AS pr,
        json_extract(body,'$.stage') AS stage,json_extract(body,'$.promisedDate') AS promise,
        json_extract(body,'$.etaDate') AS eta,json_extract(body,'$.orderDate') AS order_day
      FROM crm_fulfillment_orders WHERE (?=1 OR owner_id=?)
    ), lots AS (
      SELECT o.id,json_extract(s.value,'$.lineId') AS line_id,
        SUM(ROUND(json_extract(s.value,'$.quantity')*1000)) AS shipped,
        SUM(CASE WHEN json_extract(s.value,'$.receivedDate') IS NOT NULL THEN ROUND(json_extract(s.value,'$.quantity')*1000) ELSE 0 END) AS received,
        MAX(json_extract(s.value,'$.receivedDate')) AS last_receipt
      FROM orders o,json_each(o.body,'$.shipments') s GROUP BY o.id,line_id
    ), lines AS (
      SELECT o.id, ROUND(json_extract(l.value,'$.orderedQty')*1000) AS ordered,
        ROUND(json_extract(l.value,'$.allocatedQty')*1000) AS allocated,
        json_extract(l.value,'$.onHandQty') IS NOT NULL AND json_extract(l.value,'$.stockAsOf') IS NOT NULL AS observed,
        COALESCE(s.shipped,0) AS shipped, COALESCE(s.received,0) AS received, s.last_receipt
      FROM orders o JOIN json_each(o.body,'$.lines') l
      LEFT JOIN lots s ON s.id=o.id AND s.line_id=json_extract(l.value,'$.id')
    ), per_order AS (
      SELECT id, COUNT(*) AS line_count, SUM(observed) AS observed, COUNT(allocated) AS allocation_count,
        SUM(allocated IS NOT NULL OR shipped=ordered) AS known_shortage,
        SUM(CASE WHEN allocated<ordered AND shipped<ordered THEN 1 ELSE 0 END) AS short_count,
        MAX(shipped>0) AS dispatched, MAX(shipped>received) AS in_transit,
        MIN(received=ordered) AS delivered, MAX(last_receipt) AS last_receipt
      FROM lines GROUP BY id
    )
    SELECT COUNT(*) AS n, MAX(o.updated_at) AS updatedAt,
      COALESCE(SUM(line_count),0) AS lineCount, COALESCE(SUM(observed),0) AS stockObserved,
      COALESCE(SUM(allocation_count),0) AS allocationKnown, COALESCE(SUM(known_shortage),0) AS knownShortage,
      COALESCE(SUM(short_count),0) AS stockShortLines,
      COUNT(CASE WHEN pr IS NOT NULL AND pr<>'unassessed' THEN 1 END) AS prAssessed,
      COUNT(CASE WHEN pr IN ('draft','submitted','approved','rejected','ordered','received') THEN 1 END) AS withPR,
      COUNT(CASE WHEN pr='submitted' THEN 1 END) AS prSubmitted,
      COUNT(CASE WHEN pr IN ('approved','ordered','received') THEN 1 END) AS prApproved,
      COUNT(CASE WHEN pr='rejected' THEN 1 END) AS prRejected,
      COUNT(CASE WHEN pr='ordered' THEN 1 END) AS prOrdered,
      COUNT(CASE WHEN pr='received' THEN 1 END) AS prReceived,
      COUNT(eta) AS etaKnown,COUNT(promise) AS ordersPromised,
      COUNT(CASE WHEN dispatched=1 THEN 1 END) AS dispatched,
      COUNT(CASE WHEN in_transit=1 THEN 1 END) AS ordersInTransit,
      COUNT(CASE WHEN delivered=1 THEN 1 END) AS delivered,
      COUNT(CASE WHEN delivered=1 THEN julianday(last_receipt)-julianday(order_day) END) AS leadTimeKnown,
      AVG(CASE WHEN delivered=1 THEN julianday(last_receipt)-julianday(order_day) END) AS averageLeadDays,
      COUNT(CASE WHEN delivered=0 THEN 1 END) AS openOrders,
      COUNT(CASE WHEN delivered=0 AND stage='on_hold' THEN 1 END) AS ordersOnHold,
      COUNT(CASE WHEN delivered=0 AND promise IS NOT NULL THEN 1 END) AS scheduledOpen,
      COUNT(CASE WHEN delivered=0 AND promise<? THEN 1 END) AS ordersOverdue
    FROM orders o LEFT JOIN per_order s ON s.id=o.id
  `,
        )
        .bind(scope === "all" ? 1 : 0, account.id, result.businessDate)
        .first<Record<string, number | string | null>>()
    : null;
  const n = (k: string) =>
    typeof summary?.[k] === "number" ? (summary[k] as number) : null;
  result.sources.push({
    key: "fulfillment",
    count: n("n"),
    updatedAt: asTime(summary?.updatedAt),
    scope,
  });
  const bases = {
    stockObserved: "lineCount",
    allocationKnown: "lineCount",
    stockShortLines: "knownShortage",
    prAssessed: "n",
    prSubmitted: "withPR",
    prApproved: "withPR",
    prRejected: "withPR",
    prOrdered: "withPR",
    prReceived: "withPR",
    etaKnown: "n",
    ordersPromised: "n",
    dispatched: "n",
    delivered: "n",
    leadTimeKnown: "n",
    averageLeadDays: "leadTimeKnown",
    openOrders: "n",
    ordersOnHold: "openOrders",
    ordersInTransit: "n",
    ordersOverdue: "scheduledOpen",
  };
  for (const [key, base] of Object.entries(bases)) {
    result.metrics.push({
      key,
      source: "fulfillment",
      value: restricted ? null : n(key),
      denominator: restricted ? null : n(base),
    });
  }
}
