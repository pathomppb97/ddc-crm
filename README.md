# DDC CRM

Customer relationship management for **DDC Sprocket Co., Ltd.** (Agriculture division),
built on [Atomic CRM](https://github.com/marmelab/atomic-crm) (MIT license, see [LICENSE.md](LICENSE.md)
and [README.atomic-crm.md](README.atomic-crm.md)).

Thai is the default interface language; English is available from the language menu.

| Document | Content |
|---|---|
| [docs/ddc/ARCHITECTURE.md](docs/ddc/ARCHITECTURE.md) | Layers, modules, data flow, security model |
| [docs/ddc/DATABASE.md](docs/ddc/DATABASE.md) | Tables, relationships, workflow functions, RLS |
| [docs/ddc/MODULES.md](docs/ddc/MODULES.md) | What each functional module does |
| [docs/ddc/ERP-INTEGRATION.md](docs/ddc/ERP-INTEGRATION.md) | Dynamics 365 F&O integration layer, contracts, Entra ID, approval |
| [docs/ddc/OPEN-DECISIONS.md](docs/ddc/OPEN-DECISIONS.md) | Unverified external facts and decisions DDC must take |

## Stack

React 19 + TypeScript + Vite, react-admin (ra-core) + shadcn-admin-kit, Supabase (PostgreSQL, Auth,
Storage, Edge Functions), Vitest, PGlite (PostgreSQL in WASM, used by the database tests).

## Two ways to run it

### 1. Evaluation mode (no backend, synthetic data)

The local demo entry now loads **Customer List.xlsx** (129 customers) from the saved source import.
Imported records reload from disk-backed bundled JSON; screen edits are session-only and reset on reload.
See [Customer List import](docs/ddc/CUSTOMER-LIST-IMPORT.md) for relationships, counts and source limitations.
The original synthetic generator remains available for automated tests. The reference data
(roles, permissions, code lists, pipelines, ERP contracts) is exported from the real migrations. The
ERP runs on the mock Dynamics 365 connector.

```bash
npm install
```

```bash
npm run dev:demo
```

Open http://localhost:5174. The app signs in as the demo administrator. To evaluate another role,
log out and sign in with one of these accounts (any password, e.g. `demo`):

| Account | Role |
|---|---|
| admin@demo.ddc.test | System Administrator |
| management@demo.ddc.test | Management |
| sales.manager@demo.ddc.test | Sales Manager |
| sales.a@demo.ddc.test, sales.b@demo.ddc.test | Sales Representative |
| marketing@demo.ddc.test | Marketing |
| engineering@demo.ddc.test | Engineering |
| quality@demo.ddc.test | Quality |
| finance@demo.ddc.test | Finance |
| readonly@demo.ddc.test | Read-Only |

In evaluation mode permissions are applied by the interface and the business operations, not by
PostgreSQL row level security. Use the Supabase mode to evaluate enforcement.

### 2. Supabase mode (real database, real authentication)

Requirements: Node 22+, Docker (for the local Supabase stack), the Supabase CLI (installed as a dev
dependency, `npx supabase`).

```bash
npm install
```

```bash
npx supabase start
```

```bash
npx supabase db reset --local
```

`db reset` applies `supabase/migrations/*` including the eight `*_ddc_*.sql` migrations, which create
the DDC schema, policies and reference data. No operational business data is seeded.

```bash
npm run dev
```

Open http://localhost:5173 and create the first account: the first user becomes administrator
(Atomic CRM behaviour). Then, in **Administration → Users**, invite users and give each one a role.
A user without a role sees no business data.

Environment: `.env.development` holds the local Supabase URL and publishable key (`VITE_SUPABASE_URL`,
`VITE_SB_PUBLISHABLE_KEY`). Never put a service role key or ERP secret in a `VITE_*` variable: those
are bundled into the browser.

## Commands

| Command | Purpose |
|---|---|
| `npm run typecheck` | TypeScript check of `src` and `demo` |
| `npm run lint` | ESLint |
| `npm run test:db` | Database tests (schema, RLS, workflows, ERP sync on the real schema) and domain logic, in Node with PGlite. No Docker needed |
| `npx vitest run --config vitest.config.ts --project functions` | Edge function and ERP connector tests |
| `npx vitest run --config vitest.config.ts --project app` | React component tests in headless Chromium |
| `npm run build` | Production build (Supabase mode) |
| `npm run build:demo` | Build of the evaluation mode |
| `npm run ddc:export-reference-data` | Regenerate `src/ddc/demo/referenceData.json` after changing a migration (a test fails when it is stale) |

## Deployment (outline)

1. Create a Supabase project (region and plan to be chosen by DDC IT). Link it: `npx supabase link`.
2. Push the schema: `npx supabase db push`. Review the migrations first; they are additive to Atomic CRM.
3. Deploy edge functions: `npx supabase functions deploy` (includes `erp_sync`, `users`, `merge_contacts`...).
4. Configure Auth (SMTP for invitations, allowed redirect URLs). SSO with Microsoft Entra ID for user
   sign-in is supported by Supabase Auth (SAML) and by the existing Atomic CRM SSO login; it is not
   configured here.
5. Build the frontend with the project URL and publishable key, `npm run build`, and host `dist/` on a
   static host behind HTTPS with the security headers listed in [docs/ddc/ARCHITECTURE.md](docs/ddc/ARCHITECTURE.md).
6. Sign up the first administrator, assign roles, review the proposed permission matrix, code lists,
   pipelines and approval rules with the business owners.

ERP connectivity stays disabled after deployment; see [docs/ddc/ERP-INTEGRATION.md](docs/ddc/ERP-INTEGRATION.md).

## Operational considerations

- **Backups**: use Supabase point-in-time recovery or scheduled `pg_dump`; the audit log grows with every change and should be archived by DDC policy.
- **Audit**: every insert/update/delete on business and configuration tables is written to `audit_log` by a database trigger, with the acting user.
- **Dashboard scale**: KPIs are computed in the browser from at most 10,000 rows per entity (a banner says so when the limit is hit). Move them to SQL views before the data grows past that.
- **Attachments**: document references store a link and metadata. Controlled documents stay in PLM / QMS / document control.
- **Telemetry**: Atomic CRM's anonymous telemetry ping is disabled in the CRM component.
