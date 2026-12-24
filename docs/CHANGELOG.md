# DDC Agriculture CRM — Enterprise Changelog

## 2026-12-23 — Harvester model filter in the product catalog

- The catalog filters products by 11 harvester models and shows how many products each has.
- Shear plate cards show straight or offset holes. Model and hole type come from drawings DDC-MC-461 to DDC-MC-472, recorded in `src/ddc/domain/partFitment.ts`. Parts without a drawing for hole type show no badge.

## Unreleased: Product group chart in monthly sales

- Top products opens with a product group donut; a group opens its products, and a product opens its customers.
- Invoice and credit note totals open their documents for the whole period.

## Unreleased: Dashboard is the start page

- Every role starts on the Dashboard after sign-in; Sales and Sales Admin menus include it. Deep links still open.

## Unreleased: top products in monthly sales

- The monthly sales popup can rank the selected month by product, by value or quantity.

## Unreleased: motorcycle sprockets left out

- Posted sales and open SO lines whose item name is a motorcycle sprocket are no longer ingested.

## Unreleased: D365 delivery and customer addresses

- The sales order register and tracked orders with an SO show the D365 header delivery address.
- Customer addresses can be imported from D365; off until the `CUSTOMER_ADDRESS_SYNC` binding is `true`.
- Deploy order: apply `cloudflare/migrations/0011_erp_delivery.sql`, then deploy.

## 2026-12-22 — Live open sales orders

The dashboard reads [open sales orders](ddc/ERP-INTEGRATION.md#open-sales-orders) from D365 Production instead of the 26 November export. It shows the order count, the value at order prices and the overdue lines. The order register keeps open orders of any age until D365 closes them.

## 2026-12-21 — D365 billing

Dashboard, Analytics, customer lists and Customer 360 now read [posted invoices and credit notes](ddc/ERP-INTEGRATION.md#posted-invoices-and-credit-notes) from D365 Production. Field sales can read assigned accounts with existing sales access. The CRM displays the read time or an explicit unavailable state. Legacy open-order valuations retain their own source.

## 2026-12-21 — Dashboard popups

The desktop dashboard now opens a monthly billing breakdown with searchable source documents, a product survey with selectable categories, and a follow-up list with overdue and assignment filters. Task editing stays in the dialog. See [dashboard details](ddc/brand-spec.md#desktop-dashboard-details).

## 2026-12-21 — All role menus and SO actions for Super Admin

Desktop Super Admins see the full sidebar, sales and manager shortcuts, customer assignment, linked D365 history and the combined SO queue in the ordinary workspace. Review remains independent of the seller and the person confirming Actual. View As stays read-only. See [normal workspace](ddc/brand-spec.md#super-admin-normal-workspace).

## 2026-12-21 — Super Admin view switcher

Desktop Super Admins can preview an active employee or a role, compare the current route, then return without changing the authenticated session. The Worker permits reads only in the preview namespace. See [desktop preview behavior](ddc/brand-spec.md#super-admin-view-as).

## 2026-12-21 — Sales history

Customer 360 reads all years for assigned Sales customers. Scoped recent register and dashboard history. Protected CRM assignments and D365 mappings.


## 2026-12-21 — In-place details across the 22 desktop screens

Added [per-screen actions](ddc/brand-spec.md#desktop-action-review-21-december-2026), related record previews, dialog navigation, keyboard search previews, filtered reports and password help. Customer 360 can now read [older D365 sales orders](ddc/ERP-INTEGRATION.md#customer-360-order-history) on demand, show lines and reconcile the billing history with invoice and credit documents. The rolling register sync, access grants, CRM schema and ERP writes are unchanged.

## 2026-12-21 — Desktop details and actions

Separated executive summaries from tabbed reports. Added in-place detail views, a follow-up tracker, order actions, customer visit shortcuts and weekly scheduling. See [desktop interactions](ddc/brand-spec.md#reading-details-on-desktop). No migration or permission change is required.

## 2026-12-21 — Agriculture CRM desktop

Implemented the [22 desktop views](ddc/brand-spec.md#desktop-screens-21-december-2026) in the existing CRM. Back office includes sales analysis, province coverage, procurement and shipment views. Existing records, in-app sign-in, approval rules, data services and smaller-screen workflows remain in use. No schema migration is required.

## 2026-12-15 — Data quality and sales development

Added filtered quality checks, manager batch assignments with review, ownership history and audited quality exports. Demand groups, seasonal evidence and recorded sales paths now use the existing calendar and customer activity history. See [usage](ddc/MODULES.md#data-quality-and-sales-development) and [acceptance checks](ddc/PHASE234_UAT.md).

All notable changes to the DDC Agriculture CRM Enterprise Platform and Admin Control Plane are documented in this file.

---

## 2026-12-15 — Sales follow-up and accepted quotations

The existing Cloudflare CRM now links daily work, Customer 360, trial reviews and delivery follow-up. See [the sales workflow](ddc/MODULES.md#sales-follow-up-and-order-handoff) for evidence requirements and limitations. No database migration or customer reassignment runs during deployment.

## [Phase 1] - 2026-11-27 — Architecture, Database & Security Foundation

### Phase 0 — Audit, Gap Analysis & Documentation
- Audited full workspace (`ddc-crm/`, `dev-admin/`, `Document-Pilot/`), 47 SQL migrations, 7 Supabase Edge Functions, CI/CD workflows, and baseline test suites (316 passing DB + Function tests).
- Documented 12 security findings (`SEC-01` through `SEC-12`), technical debt inventory, Architecture Decision Records (`ADR-001` through `ADR-007`), and prioritized Phases 0–8 roadmap.
- Created all 15 required enterprise documentation artifacts (`AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/ERD.md`, `docs/DATABASE_SCHEMA.md`, `docs/API_SPECIFICATION.md`, `docs/PERMISSION_MATRIX.md`, `docs/DESIGN_SYSTEM.md`, `docs/ADMIN_CONTROL_CENTER.md`, `docs/CONFIGURATION_MANAGEMENT.md`, `docs/DEPLOYMENT_RUNBOOK.md`, `docs/SECURITY.md`, `docs/BACKUP_RECOVERY.md`, `docs/TEST_PLAN.md`, `docs/DEVELOPMENT_ROADMAP.md`, `docs/CHANGELOG.md`) plus OpenAPI 3.1 contract (`docs/openapi/v1.openapi.yaml`).

### Security Hardening
- **SEC-01**: Hardened `public.is_admin()` to reject disabled accounts (`NOT s.disabled`) and recognize `super_admin`. Added `public.is_active_user()`.
- **SEC-02**: Hardened `supabase/functions/users/index.ts` to reject disabled callers (`401`), removed invalid `password` field from `createSale()`, added `X-Request-Id` correlation.
- **SEC-03**: Fixed raw SQL string interpolation in `supabase/functions/merge_contacts/index.ts`, added active-user and self-merge guards, and preserved DDC contact fields (`line_id`, `nickname`, `department`, `is_primary`, `custom_fields`).
- **SEC-05 & SEC-06**: Revoked excessive `anon` grants (`activity_log`, `favicons_excluded_domains`, `get_avatar_for_email`, `merge_contacts`, legacy sequences) and hardened RLS on `tags`, `sales`, `configuration`, RBAC tables, and `storage.objects`.
- **SEC-07**: Replaced unconditional wildcard CORS in `supabase/functions/_shared/cors.ts` with configurable origin allowlist (`ALLOWED_ORIGINS`) and added `X-Request-Id` / `Idempotency-Key` support.
- **SEC-08**: Hardened `document_references` RLS with parent-record ownership checks (`ddc_can_document_reference()`).
- **SEC-09**: Enhanced `public.ddc_audit()` with automatic secret redaction, oversized base64 payload truncation, and request correlation fields (`request_id`, `actor_ip`, `actor_user_agent`, `reason`).

### Database Foundation (`20261127140000_ddc_enterprise_foundation.sql`)
- Added enterprise control-plane roles (`super_admin`, `release_manager`, `data_admin`, `executive_viewer`) and control-plane permission resources (`roles`, `sales_orders`, `ui_config`, `feature_flags`, `releases`, `deployments`, `jobs`, `api_management`, `backups`, `system_settings`, `data_management`, `admin_console`).
- Added normalized backward-compatible tables: `teams`, `team_members`, `data_scopes`, `role_field_permissions`, `user_sessions`, `login_history`, `service_accounts`, `api_keys`, `customer_segments`, `company_segments`, `customer_machines`, `machine_specifications`, `price_lists`, `price_list_items`, `sales_orders`, `sales_order_items`, `sales_targets`, `sales_forecasts`, `saved_views`, `ui_config_versions`, `feature_flags`, `feature_flag_history`, `releases`, `deployments`, `scheduled_jobs`, `scheduled_job_logs`, `api_idempotency_keys`, `backup_records`.
- Added optimistic concurrency (`version`) and soft deletion (`deleted_at`) columns to core CRM tables (`companies`, `contacts`, `leads`, `deals`, `products`, `rfqs`, `quotations`).
- Added atomic transactional RPCs: `publish_ui_config_version()`, `rollback_ui_config_version()`, and `claim_scheduled_job()`.
- Synchronized `src/ddc/domain/defaultPermissions.ts` and `src/ddc/demo/referenceData.json`.

### Modular Monorepo & Independent Applications Foundation
- Created shared packages: `packages/shared-auth`, `packages/shared-config`, `packages/shared-api` (including allowlisted Dynamic Query Builder), `packages/shared-ui`.
- Scaffolded independent Admin Control Center SPA (`apps/admin-control-center/`, `vite.admin.config.ts` → `dist-admin/`) with responsive 15-module navigation shell, RBAC guard, and Phase 1 System Overview & Security Posture view.
- Scaffolded versioned API-First Gateway (`apps/api/` + `supabase/functions/api_v1/`) separating `/api/v1/*` and `/admin/v1/*` with auth, RBAC, rate limiting, idempotency, request IDs, and allowlisted query validation.
- Scaffolded Durable Background Worker & Scheduler foundation (`apps/worker/`) with UTC/Asia/Bangkok time handling, job state machine, distributed lease contract, and exponential retry policies.
