# DDC CRM | Sales order integration

## Connect

Start **ddc-crm** in VS Code's MCP server list for this workspace. Restart the server if it was already running. The local stdio adapter uses the two protected account prompts configured in [mcp.json](../.vscode/mcp.json). Use the employee's own identity. Never put credentials, session data or environment values in chat, source files or diagnostic reports.

Run **crm_status** and check the role. The VS Code profile enables workflow mode. Without that profile, the default is read-only. A new session is required when switching roles. The CRM Worker, not the client, checks permissions. No Azure user sign-in is required.

## Shared workflow

1. Sales or Sales Engineer: call **crm_companies**, **crm_products**, **crm_erp_stock** and **crm_d365_orders** before sending a request. For stock, check the snapshot flag and timestamp. Compare existing orders by customer and reference; do not infer a match by quantity alone.
2. **crm_submit_forecast** takes a caller-generated UUID requestId, companyId, customer, item, description, qty, unit, season, optional invoice and delivery, and confirm=SUBMIT_FORECAST. Preserve the same requestId after any timeout. A forecast is not an ERP order.
3. Sales Admin: **crm_forecasts**, then **crm_get_delivery_addresses** with forecastId, account, environment=test. Confirm with the customer outside the tool. **crm_confirm_actual** takes a new immutable UUID id, forecastId, revision, qty, receiptDate (YYYY-MM-DD), confirmation note, account, site, warehouse, location, invoiceAccount, environment and confirm=CUSTOMER_CONFIRMED. This submits for review, not ERP posting.
4. Sales Manager: **crm_pending_approvals**, then **crm_return_so** with reason or **crm_approve_test_so** only after explicit per-request approval. Supply the confirmation UUID id, reason and confirm=APPROVE_TEST_SO. Never use Test for a real order. No Production approval tool is exposed.
5. **crm_order_sync_status** accepts the forecast or confirmation UUID. For an uncertain transaction, the manager can call **crm_verify_so** on a verify-state record. This is a readback, not another ERP creation. A header without its line requires manual reconciliation, not a new UUID.
6. **crm_d365_orders** returns Production headers for mapped DDC customers refreshed over a rolling 90-day window. Search by q, offset and limit. For full ERP details use **crm_erp_documents**, domain=chain and ref=SO number. These rows are not added to sales totals. Check checked_at and sync status. Do not infer proof of receipt from an invoice.

## REST API

Use HTTPS at the canonical CRM origin. Authenticate with POST /api/lan-accounts/login, retain the secure session only in memory, send the canonical Origin on mutations, and POST /api/lan-accounts/logout when done. Use JSON and X-DDC-Channel: api to mark source. This label is not authentication.

- GET /api/crm/fulfillment/forecasts; POST with id, expectedRevision (0 on create) and data matching [forecastSchema](./src/ddc/domain/fulfillment.ts).
- GET /api/crm/fulfillment/so-requests; POST action=lookup for verified addresses. Confirmation and decisions share the validation rules in [soRequests.ts](./cloudflare/soRequests.ts). The REST confirmation includes delivery, which is replaced with the validated D365 address.
- GET /api/crm/fulfillment/erp-orders?q=...&offset=0; GET /api/erp/bridge?domain=chain&ref=...
- 401: reauthenticate. 403: check role. 409: reload and reconcile; never retry with a new ID. 422: correct master data. For 5xx or timeout check the request state first.

## Production boundary

The default hosted configuration has no Production writer. Enabling the Production workflow requires separately authorized write bindings and the explicit Worker switch. Read credentials are not a fallback writer. The target is pinned on each confirmation. Demo identities must not be used for Production. Real orders require a mapped customer and a separate manager's explicit confirmation through CRM. The flow currently handles one item per confirmation.

## Verification

Run node --test cloudflare/crmMcp.node.mjs cloudflare/salesOrderMirror.node.mjs cloudflare/fulfillmentWorkerd.node.mjs for isolated tests. The optional cloudflare/verifyAgentReadback.mjs requires the D365 Test connection and existing reference; it rejects outbound ERP mutations.
