# Microsoft Dynamics 365 Finance and Operations integration layer

## Production status

Production reads from Dynamics 365 are enabled. Writes to Dynamics 365 remain disabled. When reads are switched off, the Worker blocks ERP requests before it requests a Microsoft token.

The dashboard requires the build setting `VITE_ENABLE_ERP_READ=true` and the Worker requires the boolean binding `ERP_READ_ENABLED` to be `true` for live reads. Both default to disabled. The shared CRM workspace continues to use D1 through `VITE_REMOTE_WORKSPACE`.

## Live dashboard when enabled

When enabled, **ERP live dashboard** is available at `/#/erp-integration`. The browser calls the CRM Worker using the normal CRM session. The Worker authenticates to Microsoft Entra with the DDC CRM application's client ID and secret, obtains an access token for the DDC Finance and Operations environment, and reads the fixed OData endpoints subject to ERP permissions.

| Dashboard dataset | Finance and Operations entity set | Fields shown |
|---|---|---|
| Products | `DVReleasedProducts` | Product number and name |
| Customers | `Customers` | Customer account and name |
| On-hand stock | `DDCInventOnHandDetails` | Item number and physical inventory summed across inventory dimensions |

The dashboard refreshes the first page of each dataset once per visible minute. Each page shows up to 25 items and its last successful read time in Bangkok. Loading more opens a paged view. An unavailable service marks previously read rows stale. A permission denial clears affected rows. The Worker checks the CRM user's `erp_integration:read` grant and the dataset's `products:read`, `customers:read` or `erp_documents:read` grant with scope `all` for each read. ERP separately enforces the service user's data entity and legal entity permissions.

### Server credential and ERP access

1. Use the single-tenant Microsoft Entra application **DDC CRM**, client ID `fe1a986e-9821-401d-a348-ec8d69035e43`. The existing `ddc-crm` Worker reads `ERP_TENANT_ID`, `ERP_CLIENT_ID` and `ERP_CLIENT_SECRET` from its secret bindings. It uses `client_credentials` with scope `https://ddcthailand.operations.dynamics.com/.default`. Only the Worker receives the secret and resulting short-lived access token.
2. In Finance and Operations open **System administration → Setup → Microsoft Entra applications**. Register this client ID with name **DDC CRM** and choose a dedicated service **User ID**. Set the service user's default company to `ddc` and grant read access to the three listed entity sets in that company. An ERP administrator controls this mapping.
3. Open the CRM dashboard. The browser's same-origin GET endpoints are `/api/erp/status` and `/api/erp/read?domain=products`, `domain=customers` or `domain=stock`. The status response confirms the application configuration is present. Verify a successful response on each dataset, and compare a known record with the same company in ERP. A read returns `company`, `dataset`, `rows`, `columns`, `nextCursor` and UTC `readAt`. A successful empty response has zero rows. Business data, application tokens and client secrets are excluded from operational logs.

F&O OData is the production transport for this dashboard. The DDC ERP MCP permission previously consented for employee sign-in is independent of the service-to-service OData mapping. Existing dashboard URLs and CRM account permissions continue to apply.

[Microsoft Finance and Operations service-to-service authentication and app mapping](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/dev-itpro/data-entities/services-home-page#register-your-external-application) · [Microsoft OData query options and default company](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/dev-itpro/data-entities/odata) · [Microsoft client credentials flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-client-creds-grant-flow)

## Supabase synchronization connector

The synchronization workflow described below is disabled by default. Its mock mode uses synthetic data.

## Components

| File | Role |
|---|---|
| `supabase/functions/_shared/erp/types.ts` | Contracts: `ErpConnector` port, `SyncStore` port, entity / mapping / run types |
| `.../mockConnector.ts` | Mock F&O: legal entities, server driven paging, incremental filter, throttling (429) and transient failures, on synthetic data |
| `.../d365Connector.ts` | OData adapter: Entra ID client credentials, `cross-company=true` + `dataAreaId` filter, `Prefer: odata.maxpagesize`, `@odata.nextLink` (same origin only), 429 `Retry-After`, 5xx transient, token refresh on 401, secrets never in errors |
| `.../mapping.ts` | Field mapping with transforms, composite keys, payload hash |
| `.../targets.ts` | Per entity target rules (linking order lines to orders, items to products, invoices to customers) |
| `.../syncEngine.ts` | Guards, paging, retries, idempotent upsert, conflict handling, cursor, retry queue, reconciliation |
| `.../tableStore.ts` | `SyncStore` over the `erp_*` tables (Supabase service client or in-memory) |
| `supabase/functions/erp_sync/index.ts` | Authenticated, authorized edge function: `health`, `register_legal_entities`, `sync`, `reconcile` |
| `src/ddc/features/ErpAdminPage.tsx` | Administration screen |

## Behaviour

- **Disabled by default**: `erp_connector_config.is_enabled = false`, `connector_type = 'mock'`.
  A `d365fo` connector can only be enabled once `approval_status = 'approved'` (database constraint),
  and the edge function also needs the Entra ID secrets.
- **Per contract decisions**: each entity has a direction, a system of record, permitted operations
  and a decision status. Synchronization is refused while the system of record is `undecided`.
- **Legal entities**: every query is scoped to one `dataAreaId`; `erp_external_ids` is unique per
  (entity, legal entity, ERP key). The same item number in two legal entities is **not** merged into
  one CRM product: it is reported as a conflict for DDC to decide.
- **CRM ids are independent**: CRM records keep their own ids; the link lives in `erp_external_ids`.
- **Incremental**: cursor per (entity, legal entity) in `erp_sync_cursors`, from the modified-date field
  (`D365_MODIFIED_FIELD`, unverified). The cursor only moves after a complete run.
- **Idempotent**: a record whose mapped payload hash is unchanged is skipped; reruns create nothing.
- **Conflicts**: when the CRM is the system of record, ERP changes are reported, not applied.
- **Failures**: a failing record is logged in `erp_sync_errors` with its payload and retried with
  exponential back-off (`mode: retry`) up to 5 attempts; then it waits for manual resolution.
- **Throttling**: 429 waits `Retry-After` (bounded retries); 5xx retries with back-off.
- **Reconciliation**: compares ERP keys and mapped keys, read-only.
- **Monitoring**: `erp_sync_runs` (counters, cursors, status, user), `erp_sync_errors`, audit log on
  configuration changes; the ERP page shows health, last sync, failures and approval state.

Implemented directions: **inbound** (ERP → CRM) for customers, contacts, products, released products,
inventory availability, price lists, sales orders, sales order lines, deliveries and invoices.
Outbound (e.g. pushing quotations or prospects to the ERP) is modelled in the contracts but **not
implemented**: it needs DDC decisions on ownership and numbering first.

## Candidate data entities (UNVERIFIED)

The seeded contracts name candidate public data entities (`CustomersV3`, `ReleasedProductsV2`,
`SalesOrderHeadersV2`, `SalesOrderLines`, `SalesInvoiceHeadersV2`, `SalesPackingSlipHeadersV2`,
`WarehousesOnHandV2`, `SalesPriceAgreements`, `ContactsV2`, `ProductsV2`, `SalesQuotationHeadersV2`) and
candidate field names. Entity availability, field names, keys and the modified-date field depend on the
F&O version, enabled configuration keys and customizations of the DDC environment. Each mapping has an
`is_verified` flag; all are false.

## Microsoft Entra ID application registration (to request from DDC IT)

1. Register a single-tenant application in the DDC Entra ID tenant (e.g. "DDC CRM integration – sandbox").
2. Create a client secret (or, preferably, a certificate) with a short expiry; store it only as a
   Supabase secret (`D365_CLIENT_SECRET`), never in the repository.
3. In F&O (**System administration > Setup > Microsoft Entra applications**), register the client id
   and map it to a dedicated integration user.
4. Give that user a **custom least-privilege security role** with read access to the confirmed data
   entities only (and write access only for confirmed outbound contracts), restricted to the confirmed
   legal entities.
5. Use a **sandbox** environment URL first. Production requires a separate registration and approval.

## Activation procedure (after authorization)

1. Record the decisions in **ERP integration → contract** (system of record, direction, operations,
   decision note with approver / date / reference), set the contract to `confirmed`.
2. Verify each mapping against the sandbox metadata (`$metadata`) and tick `is_verified`.
3. Set secrets: `npx supabase secrets set D365_TENANT_ID=... D365_CLIENT_ID=... D365_CLIENT_SECRET=... D365_MODIFIED_FIELD=...`
4. As a database administrator (SQL, not from the web app), record the approval and switch the connector:
   ```sql
   update public.erp_connector_config
   set approval_status = 'approved', approved_by_name = '<name>', approved_at = now(),
       approval_reference = '<document>', connector_type = 'd365fo',
       environment_type = 'sandbox', environment_url = 'https://<sandbox host>', is_enabled = true;
   ```
5. Run `health`, `register_legal_entities`, mark the confirmed legal entities `is_verified`, then one
   entity at a time: `full` sync, `reconcile`, review errors, then `incremental`.

## Test procedure

- Automated: `npx vitest run --config vitest.config.ts --project functions` and `npm run test:db`
  (sync on the real schema). These use the mock connector and a fake HTTP layer only.
- Sandbox acceptance (manual, after approval): row counts vs. F&O for each entity and legal entity,
  spot check of 20 records per entity, rerun idempotency (0 created), incremental after a change in
  the sandbox, throttling behaviour under load, error queue handling, reconciliation report.

## Rollback

- Immediate stop: `update erp_connector_config set is_enabled = false` (or untick in the ERP page for
  the mock). Per entity: untick the contract.
- Inbound data is isolated: ERP documents live in `erp_*` tables and links in `erp_external_ids`; they
  can be deleted per entity / legal entity without touching CRM-owned records. Records created in
  `companies` / `products` by a sync are listed in `erp_external_ids` (crm_table, crm_id) for removal.
- No outbound operation exists, so no ERP data can have been changed by the CRM.

## Deployment approval checklist

- [ ] F&O version, legal entities, enabled data entities confirmed by DDC IT
- [ ] Sandbox environment URL and integration user provided
- [ ] Entra ID app registration with least-privilege role
- [ ] System of record and direction confirmed per entity (signed decision)
- [ ] Field mappings verified against sandbox metadata
- [ ] Data protection review (customer data leaving / entering the ERP)
- [ ] Sandbox acceptance tests passed and signed off
- [ ] Production activation approved by management and IT


## Customer 360 order history

The operational register synchronizes sales headers created in the last 90 days, plus open (`Backorder`) orders of any age. A mirrored order that is not yet invoiced or canceled is read again by its number until Dynamics 365 closes it. Invoice dates can be later. An empty register result does not establish a customer's lifetime history.

Customer 360 Purchases and Requests read `GET /api/erp/bridge?domain=customer-orders&companyId=<crm-id>&ref=<ordering-account>&offset=0`. Sales reps and sales engineers use an assignment-only exception for this endpoint and order lines. The Worker requires a matching CRM owner and D365 account, rejects conflicting owners, and checks the SO header before returning lines. Managers assign customers in CRM. Unassigned customers remain inaccessible to field sales. Other roles retain their previous policy. The existing CRM session, ERP read switch, full-scope integration, sales-order and customer read grants apply, with the existing super-admin exception. The Worker checks the account against a production DDC customer link in D1. The environment and company cannot be supplied by the caller.

The read uses `SalesOrderHeadersV2` on `ddcthailand.operations.dynamics.com`, company `ddc`, and an exact `OrderingCustomerAccountNumber`. Headers are ordered by creation date descending and then SO number. Fields include SO number, ordering account, customer requisition reference, status, creation time and requested receipt date. The request reads 51 headers for a 50-row page. Use the next offset while `more` is true. The result is checked for matching accounts. No historical backfill, database writes or broader permission grants are made. The existing `lines` reader supplies ordered quantities by SO when allowed.

A denied or unavailable live read is labelled separately and may show the synchronized register within its own access rules. The billing section uses the same authorized, company-linked history and before-VAT calculations as the overview. It groups invoices and credit notes by document and keeps their coverage visible. Billing documents, order counts and seasonal reference data remain separate.

## Posted invoices and credit notes

The authenticated Worker route `GET /api/crm/dashboard-history` uses the configured D365 Production application identity with ERP reads enabled. It reads the following OData sets on `ddcthailand.operations.dynamics.com`, company `ddc`. The client cannot provide a tenant, account list, filter expression or continuation URL.

| Source | Selection and validation |
| --- | --- |
| `CustInvoiceJourBiEntities` | Select posted documents through the current Bangkok calendar day by `InvoiceDate`, without a lower date limit. Match either `OrderAccount` or `InvoiceAccount` against production DDC links in CRM. Prefer the invoice account if both match. Count each `SourceKey` once. |
| `CustInvoiceTransBiEntities` | Match `ParentRecId` to the allowed journal keys. Check the document ID, date, company and unique line key. Return item, name, quantity, unit, SO and adjusted THB amounts. |
| CRM assignments | Enforce report and customer read scopes, field restrictions and effective View As identity. Field sales with sales order read access may read their assigned bills without a general ERP document grant. Reject conflicting account owners and documents with another mapped counterparty outside scope. Other roles need ERP document read access. |

Net THB before VAT equals `InvoiceAmountMST - SumTaxMST`. A negative document contributes a signed credit once. Validate the sum of `LineAmountMST` against `SalesBalanceMST` and the net against that balance plus `SumMarkupMST` less `EndDiscMST`. Allocate any adjustment over absolute line amounts in integer satang, retaining the original line value for inspection. Customer records sharing the same eligible account show the account balance with a shared-account notice. Aggregates count each document once.

Each batch uses a stable order and verifies the full OData count. A missing link, read failure or failed reconciliation cannot substitute file-based bills. Dashboard totals no longer use the retained archive. Customer 360 displays the full billing history. The dashboard applies its date and product filters. A mounted active query refreshes every minute and on focus. The live response includes the read time. The existing bridge health task periodically checks the same read path and records only aggregate availability, counts and coverage in `crm_meta`. No invoices are written into CRM or D365.

Run `node --test cloudflare/billingWorkerd.node.mjs cloudflare/dashboardHistoryWorkerd.node.mjs` to check account boundaries, View As, document math, failure states and archive isolation.

## Open sales orders

The same route returns open sales order lines from `SalesLineCDREntities`, company `ddc`, for the customer accounts linked in CRM. A line is open when its status is `Backorder` and `RemainSalesPhysical` is above zero.

| Figure | Rule |
| --- | --- |
| Quantity | `RemainSalesPhysical`, never the ordered quantity |
| Value | `LineAmount / SalesQty * RemainSalesPhysical`, before VAT and order-level discounts |
| No price | A line with a zero price or a currency other than THB counts in orders and quantity, not in value |
| Overdue | The requested ship date is before today in Bangkok |

Open orders cover every requested ship date, so the dashboard date range does not change them. Customer and product filters still apply. Assignment, field and View As rules match those for billing. Billing and open orders fail separately: a failed or incomplete read shows `—` with a retry, never an older file or zero.

Run `node --test cloudflare/openOrdersWorkerd.node.mjs cloudflare/salesOrderMirror.node.mjs` to check them.

## Delivery and customer addresses

- `SalesOrderHeadersV2` delivery fields are mirrored to `crm_erp_delivery`; no street means no address.
- `CustomerPostalAddresses`: the province is `AddressCountyId`; `AddressState` holds the sales region.
- Preview: `node scripts/preview-customer-addresses.mjs <env-file> <out.csv>` (read only).

