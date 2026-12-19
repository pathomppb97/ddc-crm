# DDC CRM modules

## Data quality and sales development

Open `/#/calendar?view=quality` to review active ownership, contact links, open task ownership and valid dates. Each customer and open task contributes two checks. The score is the share of checks passed, not a sales KPI. A customer filter narrows tasks to linked customers. Duplicate suggestions are pairs within the filtered set and never cause an automatic merge. Fitment gaps cover the catalog and are excluded from the score.

Managers can select accounts or open tasks separately. Preview the selected records and confirm once. Setting a missing date preserves existing valid dates. The workspace writes the group atomically and checks the collection revision. The last 50 assignment events recorded since rollout are visible to managers with both update permissions. Quality CSV exports require report export and management permission, record the actor, selection, time and count, and contain identifiers and due dates only.

Open `/#/calendar?view=development` to see each requirement account once. An order match means the same account ID appears in accessible orders. It never establishes item equivalence or causation. Seasonal quantities are historical evidence. The pending state applies when the register is unavailable. Record a coordinator, need, specification, expected purchase window and chosen path after contact. A repeat order opens the customer's register for duplicate review. Trials use the existing visit and sample workflows. New developments link to a prefilled RFQ. No automatic opportunity, order or communication is generated.

## Sales follow-up and order handoff

The Cloudflare dashboard links to the existing calendar. Use `/#/calendar?view=today` for today's open work and `view=overdue` for the signed-in employee's open or in-progress tasks before the current Bangkok date. The bell separates approval messages from overdue tasks. The dashboard sales KPI excludes imported account plans, internal work and unlinked tasks. The calendar still includes those assignments.

* In `view=unassigned`, managers can preview one account, select related open work and eligible draft or rejected quotes, choose an active employee and confirm. The normal workspace audit records the actor and changed rows. Locked documents and unselected work retain the original owner.
* On Customer 360 or an assigned task, record a call or LINE conversation manually. A follow-up or pause requires a date. Closing requires a reason. Saving from an assigned task completes that task and writes any successor in the same workspace transaction. Full visits retain their GPS, media and survey workflow.
* In `view=samples`, the original imported sample stays read-only. Record the specification, lot, evidence reference and reviewer for a pass or failure. Link a passed activity from the same company to a deal, RFQ or quotation. A link records evidence without certifying product fitment. Company-level order matching cannot prove conversion.
* On an accepted quotation, review remaining quantities, enter the tracking number and order date, and give a reason for partial conversion. The draft stays on screen until confirmation creates the CRM order. An identified catalog part, unit and valid positive quantity are required. The Worker checks the accepted revision and all earlier allocations, protects the original ordered lines and rejects competing allocations. No ERP order is submitted.
* In `view=deliveries`, open an order and enable delivery review in its editor to set the owner, date, hold reason and release authority. The date does not automatically release the hold. Shipment receipts and promises remain separate.
* In `view=metrics`, results cover readable records across all dates. RFQ age uses Bangkok calendar days from the recorded receipt date. Acceptance uses the latest revision and counts accepted and declined decisions. Delivery performance covers due orders with a recorded final receipt and displays evidence gaps separately. Monthly weighted amounts use visible open stages, an active owner, the expected closing month and an explicit or stage probability. Incomplete rows and currencies remain separate.

The dashboard uses current CRM data. Weekly frozen forecasts, management-approved targets, net invoice reconciliation and live messaging integrations are outside this release. To exercise this workflow locally, build the Cloudflare assets and set `DDC_QUEUE_TEST=1` for `node scripts/verify-fulfillment.mjs`. The harness runs on loopback with disposable D1 data.

## Module index

Status legend: **Implemented** = working screens + persistence + tests. **Partial** = described limits apply.

| Module | Status | Where |
|---|---|---|
| Customer master | Implemented | Customers (`companies`), contacts (Atomic), addresses, territories, business relationships, product interests |
| Multi business model classification | Implemented | `company_business_models`: any number of (business model, sales channel) per customer; models / channels configurable |
| Duplicate detection | Implemented | Live warning in the customer form, conversion and import (tax id, normalized Thai / English name, domain, phone). Suggestion only, no automatic merge |
| Excel / CSV import & export | Implemented for customers, leads, products | Validation per row with spreadsheet row numbers, downloadable error report, template; Excel export of the filtered list; CSV export on every list. Contacts keep Atomic's CSV import |
| Custom fields | Partial | Definitions are configurable (`custom_field_definitions`), values stored in `custom_fields` jsonb; they are **not yet rendered** in the generic forms |
| Leads | Implemented | Qualification statuses, sources, follow-up, transactional conversion to customer + contact + opportunity |
| Opportunities | Implemented | Atomic Kanban + configurable pipelines per business model (selector on the board), probability, quantity, currency, products, competitors, loss reasons, RFQ / quotation links |
| Activities & visits | Implemented | Types configurable, participants, products discussed, action items with due dates, month calendar, overdue list, 90-day customer coverage |
| Product master | Implemented | Agriculture family > category > type > model hierarchy, part numbers, customer part numbers, specifications (entered, never derived), revisions, relations, brands |
| Agriculture applications | Implemented | Agricultural machine models (manufacturer, equipment type, series, years) ↔ products many-to-many, verification with evidence |
| RFQ | Implemented | Registration, items, requirements, target prices, delivery dates, engineering review (stamped), cost estimate reference |
| Quotations | Implemented | Lines with discounts, totals, revisions, configurable approval rules by amount / currency / role, segregation of duties, notifications, customer status |
| Order fulfillment | Implemented in the shared Cloudflare CRM | Customer orders, dated stock observations and commitments, independent PR approval, PO progress, dispatches, customer receipts and order-to-customer lead time. [Operator guide](ORDER-FULFILLMENT.md) |
| OEM / ODM development | Implemented | Projects, requirements, feasibility, process / material / tooling notes, milestones by department, samples, customer approval, risks, documents |
| OBM & aftermarket | Implemented | Brands, distributor / dealer network per territory, product coverage. Repeat-purchase analysis needs ERP orders (Partial) |
| Complaints & service cases | Implemented | Categories, priorities, departments, affected products / lots, communication log, 8D / NCR / CAPA references, closure |
| Dashboard | Implemented | Current LINE orders by receipt date and unit, monthly and daily order counts, separate net billing by document date, scheduled SOs, order and document drilldowns, dated visit demand, undated survey requirements, scoped KPI export and D1 record coverage. [Data audit and operator walkthrough](DASHBOARD-EVIDENCE.md) |
| RBAC | Implemented | 9 roles, editable matrix, own-record scope, enforced by RLS |
| Audit log | Implemented | Database trigger, per-record history on every detail page, audit list |
| Notifications | Implemented | Approval requests / decisions in-app; overdue follow-ups. No e-mail notifications |
| Localization | Implemented | Thai default, English. Some Atomic CRM screens (contact details, notes, settings) fall back to English for untranslated texts |
| ERP integration layer | Implemented (mock only) | See ERP-INTEGRATION.md |
| Mobile | Partial | Desktop layout is responsive; Atomic's dedicated mobile layout (contacts / tasks) is unchanged and does not include DDC modules |
