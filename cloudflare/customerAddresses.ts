import { odataGet, type Entity } from "./erpOData.ts";
import { validRef } from "./erpBridge.ts";

type Row = Record<string, unknown>;
export interface D365Addresses {
  rows: Entity[];
  /** Customer account to the location id of its primary address. */
  primary: Map<string, string>;
}
export interface AddressPlan {
  companies: Row[];
  addresses: Row[];
  seen: string[];
  added: Row[];
  updated: Row[];
  filled: Row[];
}

const ACCOUNTS_PER_READ = 15;
const PAGE = 250;
const MAX_ROWS = 2500;
const MAX_COLLECTION_BYTES = 900 * 1024;
const IMPORTED = [
  "address_type",
  "label",
  "address",
  "city",
  "province",
  "zipcode",
  "country",
  "is_primary",
] as const;

const text = (value: unknown): string =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();

export function accountOf(company: Row): string | null {
  const master = (company.custom_fields as Row | undefined)?.d365_master as
    Row | undefined;
  const account = text(master?.customer_account);
  return master?.environment === "production" &&
    master?.company === "ddc" &&
    validRef(account)
    ? account
    : null;
}

const snapshot = (record: Row) =>
  JSON.stringify(IMPORTED.map((field) => record[field] ?? null));

function values(row: Entity, isPrimary: boolean) {
  return {
    // D365 does not say shop, factory or workshop, so only delivery is typed.
    address_type: row.IsRoleDelivery === "Yes" ? "shipping" : "other",
    label: text(row.AddressDescription),
    address: text(row.AddressStreet),
    city: text(row.AddressCity),
    // AddressState holds the sales region; the province is the county.
    province: text(row.AddressCountyId).replace(/^จังหวัด\s*/, ""),
    zipcode: text(row.AddressZipCode),
    country: text(row.AddressCountryRegionId),
    is_primary: isPrimary,
  };
}

/**
 * Pure merge of D365 addresses into the CRM. A record edited by hand is left
 * alone, a record deleted by hand is not added again, and the customer's own
 * address block is filled only while it is empty.
 */
export function planCustomerAddresses(
  companies: readonly Row[],
  addresses: readonly Row[],
  seen: readonly string[],
  d365: D365Addresses,
): AddressPlan {
  const known = new Set(seen);
  let nextId = addresses.reduce(
    (max, a) => Math.max(max, Number(a.id) || 0),
    0,
  );
  let records: Row[] = [...addresses];
  const added: Row[] = [];
  const updated: Row[] = [];
  const filled: Row[] = [];
  const nextCompanies = companies.map((company) => {
    const account = accountOf(company);
    if (!account) return company;
    let result = company;
    for (const row of d365.rows) {
      const location = text(row.AddressLocationId);
      if (text(row.CustomerAccountNumber) !== account || !location) continue;
      const isPrimary = d365.primary.get(account) === location;
      const next = values(row, isPrimary);
      if (!next.address && !next.province && !next.zipcode) continue;
      const key = company.id + ":" + location;
      const current = records.find(
        (a) =>
          String(a.company_id) === String(company.id) &&
          a.d365_location_id === location,
      );
      if (!current && !known.has(key)) {
        const record = {
          id: ++nextId,
          company_id: company.id,
          ...next,
          d365_location_id: location,
          d365_values: snapshot(next),
        };
        records = [...records, record];
        added.push(record);
        known.add(key);
      } else if (
        current &&
        current.d365_values === snapshot(current) &&
        current.d365_values !== snapshot(next)
      ) {
        const record = { ...current, ...next, d365_values: snapshot(next) };
        records = records.map((a) => (a === current ? record : a));
        updated.push(record);
      }
      const empty = ["address", "zipcode", "state_abbr"].every(
        (field) => !text(result[field]),
      );
      if (isPrimary && empty && next.address) {
        result = {
          ...result,
          address: next.address,
          zipcode: next.zipcode,
          state_abbr: next.province,
          city: text(result.city) || next.city,
        };
        filled.push(result);
      }
    }
    return result;
  });
  return {
    companies: nextCompanies,
    addresses: records,
    seen: [...known],
    added,
    updated,
    filled,
  };
}

export async function readD365Addresses(
  token: string,
  signal: AbortSignal,
  accounts: readonly string[],
): Promise<D365Addresses> {
  const rows: Entity[] = [];
  const primary = new Map<string, string>();
  for (let i = 0; i < accounts.length; i += ACCOUNTS_PER_READ) {
    const chunk = accounts.slice(i, i + ACCOUNTS_PER_READ);
    const any = (field: string) =>
      "(" + chunk.map((a) => field + " eq '" + a + "'").join(" or ") + ")";
    for (let skip = 0; ; skip += PAGE) {
      if (skip >= MAX_ROWS) throw Error("Address page limit");
      const page = await odataGet(token, signal, {
        set: "CustomerPostalAddresses",
        companyField: "CustomerLegalEntityId",
        filter:
          "CustomerLegalEntityId eq 'ddc' and " + any("CustomerAccountNumber"),
        fields: [
          "CustomerLegalEntityId",
          "CustomerAccountNumber",
          "AddressLocationId",
          "AddressDescription",
          "AddressStreet",
          "AddressCity",
          "AddressCountyId",
          "AddressZipCode",
          "AddressCountryRegionId",
          "IsRoleDelivery",
        ],
        order: ["CustomerAccountNumber", "AddressLocationId"],
        top: PAGE,
        skip,
      });
      for (const row of page) {
        if (!chunk.includes(String(row.CustomerAccountNumber)))
          throw Error("Unexpected account");
        rows.push(row);
      }
      if (page.length < PAGE) break;
    }
    const customers = await odataGet(token, signal, {
      set: "CustomersV3",
      filter: "dataAreaId eq 'ddc' and " + any("CustomerAccount"),
      fields: ["dataAreaId", "CustomerAccount", "AddressLocationId"],
      order: ["CustomerAccount"],
      top: ACCOUNTS_PER_READ,
      skip: 0,
    });
    for (const row of customers)
      primary.set(String(row.CustomerAccount), text(row.AddressLocationId));
  }
  return { rows, primary };
}

/** Reads D365, then writes both collections only if nobody changed them. */
export async function syncCustomerAddresses(
  db: D1Database,
  token: string,
  signal: AbortSignal,
) {
  const load = async (name: string) => {
    const row = await db
      .prepare("SELECT body,revision FROM crm_collections WHERE name=?")
      .bind(name)
      .first<{ body: string; revision: number }>();
    return row
      ? { rows: JSON.parse(row.body) as Row[], revision: row.revision }
      : { rows: [] as Row[], revision: 0 };
  };
  const linked = (await load("companies")).rows;
  const accounts = [
    ...new Set(linked.flatMap((c) => accountOf(c) ?? [])),
  ].sort();
  const d365 = await readD365Addresses(token, signal, accounts);
  // Read again after the slow D365 reads so the write window stays short.
  const companies = await load("companies");
  const addresses = await load("company_addresses");
  const seen = await db
    .prepare("SELECT value FROM crm_meta WHERE key='d365_address_seen'")
    .first<string>("value");
  const plan = planCustomerAddresses(
    companies.rows,
    addresses.rows,
    seen ? (JSON.parse(seen) as string[]) : [],
    d365,
  );
  const summary = {
    accounts: accounts.length,
    added: plan.added.length,
    updated: plan.updated.length,
    filled: plan.filled.length,
  };
  if (!summary.added && !summary.updated && !summary.filled) return summary;
  const now = new Date().toISOString();
  const write = (name: string, rows: Row[], revision: number) => {
    const body = JSON.stringify(rows);
    if (new TextEncoder().encode(body).length > MAX_COLLECTION_BYTES)
      throw Error("Collection exceeds 900 KB");
    // A changed revision makes body NULL and rolls back the whole batch.
    return db
      .prepare(
        "INSERT INTO crm_collections(name,body,updated_at,revision) VALUES(?,?,?,?) ON CONFLICT(name) DO UPDATE SET body=CASE WHEN crm_collections.revision=? THEN excluded.body ELSE NULL END,updated_at=excluded.updated_at,revision=excluded.revision",
      )
      .bind(name, body, now, revision + 1, revision);
  };
  const meta = (key: string, value: string) =>
    db
      .prepare(
        "INSERT INTO crm_meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
      )
      .bind(key, value);
  await db.batch([
    write("companies", plan.companies, companies.revision),
    write("company_addresses", plan.addresses, addresses.revision),
    meta("d365_address_seen", JSON.stringify(plan.seen)),
    meta("updated_at", now),
    db.prepare(
      "INSERT INTO crm_meta(key,value) VALUES('revision','1') ON CONFLICT(key) DO UPDATE SET value=CAST(value AS INTEGER)+1",
    ),
  ]);
  return summary;
}
