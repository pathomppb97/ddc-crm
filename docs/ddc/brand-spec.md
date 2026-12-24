# DDC Agriculture CRM • Workspace design

## Product and scope

The production surface is the existing [DDC Agriculture CRM](https://ddc-crm.ddc-booth-operations.workers.dev). A signed-out visitor receives a standalone Worker login. The authenticated React app uses the existing hash routes. This release covers that app, its administration pages, the Worker login, and the alternate React sign-in screen. The separate enterprise control center, ERP services, background jobs, database schema and permission grants are outside the visual release.

## Desktop screens, 21 December 2026

The 22 supplied DDC desktop mockups guide layout, hierarchy and imagery. The figures, sales stages, staff identity, permissions and status come from the current CRM. The effective desktop breakpoint is 1,024 CSS pixels. The existing smaller-screen navigation remains available below that width. The desktop navigation retains the daily queue and existing links under Back office. Search with Ctrl+K or Command+K.

| Reference | How to find it in the authenticated CRM | Data and actions |
| --- | --- | --- |
| 01, 17 | `#/` and `#/analytics` | Filter by year or open the detailed filters. Billing uses live D365 posted invoices less credits, before VAT. Show the read time and distinguish absent account links, failed reads and zero sales. Percentages on the overview bars compare months with the highest month. Open the matching month, quarter or product demand in a dialog. Use Reports to explore live D365 data and other report tabs. |
| 02, 16 | `#/work` and `#/calendar` | Open the original queue with `?full=1` on Work. Select a free slot to create an activity with a suggested time. Select an event to view its details. The guide accepts `?step=01.01`. Month, list, timeline and the existing sales queues are available alongside the weekly schedule. |
| 03–06 | `#/companies`, customer detail, `#/field-visit`, `#/customer_samples` | Open a customer in place or start a visit for that customer. Switch to the full tables for extended filters. Retain Customer 360 tabs, the visit draft, sample history and recorded trial outcomes. |
| 07, 08, 13 | `#/catalog`, product detail and `#/machine_models` | Respect STEP and DRAFT labels. The harvester photo is illustrative. Only recorded applications confirm fitment. |
| 09, 10, 14, 15 | `#/fulfillment`, order detail, `?tab=procurement` and `?tab=shipments` | View or edit an order in the register dialog. Action buttons depend on the order stage and access rights. Preserve the SO request queue, ERP view and distinction between dispatch, promise and recorded receipt. The map shows the customer province. |
| 11, 12 | `#/deals` and `#/quotations/create` | Use the configured pipeline stages. Save a quotation with lines in the revision-checked workspace. Approval remains a separate action. |
| 18 | `#/coverage` | Select a province, search customers or inspect unmatched records. Map counts reflect the customers visible to the user. |
| 19, 20 | Open a case in `#/service_cases` or project in `#/dev_projects` | Use recorded evidence, milestones and risks. Existing edit forms and related records remain available. |
| 21 | `#/settings` | Super admins can access account management, audit history and the latest read-only ERP health check. |
| 22 | Signed-out root | The Worker serves the login panel with the supplied illustration. The optional remember setting stores only the employee ID on this browser. Password help points to the CRM administrator. |

### Reading details on desktop

Select a dashboard figure, a work item, a customer or a product to inspect its details in context. Use Back inside the dialog to return to the preceding result. Close with the cross or Escape. Open full page explicitly to work with the original route. Main navigation and standalone links continue to work. Creation and editing can still use dedicated forms. Unsaved order edits must be saved or cancelled before closing.

| View | Direct link | Use |
| --- | --- | --- |
| Reports | `#/reports` | Review sales and product data. Tabs for `?tab=orders`, `?tab=forecast`, `?tab=field` and `?tab=sources` each mount only their selected content, subject to access. |
| Follow-ups | `#/action_items` | Check owner, due date, status and task details. Return to the filtered results or choose Edit task and status when permitted. |

### Desktop action review, 21 December 2026

Use a regular click to view records. The dialog retains the parent page and supports a deliberate full-page link. The same rule applies to record results from the keyboard search, full data tables and supported CRM references. The sidebar selects a workspace. A dedicated create, edit, import or submission action can start a separate workflow. Outside services such as Maps and controlled files retain their external links. Available actions depend on access, the record state and the presence of linked data.

| Desktop screen | Actions and checks |
| --- | --- |
| 01 | Open KPI lists, billing periods, product demand or follow-ups. Change dates, export or log a visit. |
| 02 | Inspect due work, today's visits, pending trials, full work queue and guide. Create an activity. |
| 03 | View Customer 360, open the map with a province or start a visit for that customer. |
| 04 | Use metric shortcuts, purchases, D365 lines, billing documents, visits, fleet and linked requirements. |
| 05 | Inspect customers and parts without leaving a visit draft. Review the summary before saving. |
| 06 | Inspect sample records, review results and filter related samples by customer. |
| 07 | Open specifications or the product register. Start visits and SO requests where permitted. |
| 08 | Check applications, models, product hierarchy and document metadata independently. |
| 09 | Inspect or edit an order in place. Keep the register filters. |
| 10 | Inspect linked customer, quote and shipment. Use stage-specific stock, date, dispatch and receipt actions. |
| 11 | Open a deal, inspect the customer, edit or archive when allowed. |
| 12 | Inspect selected parties and products without submitting the draft. Add lines and save. |
| 13 | Select a model, inspect its record or review linked fitment data. |
| 14 | Inspect an order from a procurement row. Review shortages and edit PR or PO data. |
| 15 | Inspect orders and customers. Copy the shipment reference or record a receipt. |
| 16 | Open event details, monthly view, list or timeline. Select a free slot to create an appointment. |
| 17 | Inspect documents behind customer and product rankings. Switch between monthly and quarterly analysis. |
| 18 | Filter and clear map results. Open a customer or log a visit. |
| 19 | Inspect the customer, contact, affected lots, documents and related order. |
| 20 | Inspect milestones, risks, customer, deal, RFQ and product records. |
| 21 | Review accounts, audit records, roles, master data and ERP status. Refresh status and recent activity. |
| 22 | Open password assistance in a dialog, switch language, toggle password visibility or remember the employee ID. |

The login illustration and sidebar landscape are cropped from the supplied DDC mockups. Province shapes in `src/ddc/desktop/provinces.json` use [GeoThai, from OCHA COD-AB and the Royal Thai Survey Department](https://github.com/GeoThai/boundaries). Boundaries are simplified, projected and converted to compact paths for display. See [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/) for the source geometry and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) for GeoThai names and codes. No customer addresses are sent to a map service.

## Audit and decisions

| Observed constraint | Decision | Trade-off and check |
| --- | --- | --- |
| Navigation and text size changed when opening an order | Use a single workbar, logo, sidebar, and bilingual names | The theme and refresh controls move into the user menu. Verify Ctrl+K, mobile drawer and the theme submenu. |
| The previous back-office switch expanded a long list | Group permitted routes by work area and expose them through search | Desktop Super Admin starts with all groups open. Other roles open one group at a time, including on deep links. |
| Field staff had to scroll a long form to reach required sections | Add section navigation, validation focus, draft feedback and a route to the summary | Keep the original save flow and preserve unsaved draft contents. |
| Enterprise customer tables crowded narrow screens | Default to six customer columns and mobile contact cards | Full columns remain selectable. Authored column designs and preview take precedence. |
| Imported message numbers displaced customer names | Reuse order identity, contact and reference matching across the register and search | Imported IDs stay searchable. Requested timing, contractual due date and ETA remain separate. Source notes and revision history remain intact. |
| Sales period filters and pending work have different time scopes | Label the scope of the order links, expose active sales filters and keep supporting KPIs expandable | Test the register drilldowns and Excel exports alongside the date range. |
| Account changes could be triggered from a long table | Filter accounts, require confirmation before sensitive changes and mask reset inputs | Verify cancellation without changing a live employee account. The existing LAN role defaults remain in effect. |

## Visual guidance

Use the red DDC mark, the Agriculture CRM name and IBM Plex Sans Thai for authenticated pages. The standalone login uses locally available system fonts, a self-contained DDC mark and a cane-field illustration. It has no dependency on the gated application assets.

| Role | Light | Dark |
| --- | --- | --- |
| Canvas | #F5F7FA | #0B1320 |
| Card, sidebar and workbar | #FFFFFF | #141F2F |
| Primary text | #101A2D | #F1F6FC |
| Supporting text | #526076 | #B5C3D6 |
| Borders | #D6DEE8 | #35455A |
| Primary action | #006849 | Emerald from the dark theme |

Use 14px panel radii and 9px input radii. Preserve text labels for status, quantity units and follow-up actions. Reserve red for failures and overdue items, amber for pending work and green for selected or completed actions. Keep missing stock distinct from a recorded zero. Keep the current customer code visible when a name requires confirmation.

## Access and operation

- Use the sidebar for primary tasks. On mobile, the fixed bar exposes permitted shortcuts and the menu drawer. The header menu command collapses the desktop rail.
- Ctrl+K or Command+K opens the search field. Type at least two characters to search records. Arrow keys select, Enter opens and Escape closes. Search routes are derived from available menu items. Order results require the existing Worker authorization check and per-identity register response.
- Keep list filters, edit locks, source references, customer group filters, direct links and the original URL scheme. Use the role granted by the Worker for account actions. The visible matrix and the LAN authentication defaults are separate authorization paths.
- The Worker uses the existing D1 database, cookie gate and workspace revision contract. Do not infer live ERP inventory, procurement approval or receipt from notes.

## Source map and verification

| Area | Primary source |
| --- | --- |
| Route definitions | [CRM.tsx](../../src/components/atomic-crm/root/CRM.tsx), [registry.ts](../../src/ddc/resources/registry.ts) |
| Signed-out screen | [loginPage.ts](../../cloudflare/loginPage.ts) |
| Navigation and search | [DdcLayout.tsx](../../src/ddc/layout/DdcLayout.tsx), [DdcSearch.tsx](../../src/ddc/layout/DdcSearch.tsx) |
| Tokens and generated screens | [tokens.css](../../src/tokens.css), [GenericResource.tsx](../../src/ddc/ui/GenericResource.tsx) |
| Dashboard and visits | [DdcDashboard.tsx](../../src/ddc/features/DdcDashboard.tsx), [FieldVisitPage.tsx](../../src/ddc/features/field/FieldVisitPage.tsx) |
| Sales orders | [Register and identity](../../src/ddc/features/fulfillment/register.ts), [Order detail](../../src/ddc/features/fulfillment/OrderDetail.tsx) |
| Authentication and shared data | [Worker](../../cloudflare/worker.ts), [LAN auth](../../src/ddc/providers/lanAuth.ts), [shared workspace](../../src/ddc/providers/remoteWorkspace.ts) |
| Acceptance tests | [Workspace browser audit](../../scripts/verify-workspace-ux.mjs), [order and dashboard suite](../../scripts/verify-fulfillment.mjs) |

After building the Cloudflare bundle, set DDC_WORKSPACE_AUDIT and DDC_FULFILLMENT_CAPTURES to an output directory and run `node scripts/verify-fulfillment.mjs`. The tests create temporary accounts and fixtures in an isolated Worker. The generated coverage file lists route, viewport, overflow and rendering checks. A successful screen check does not exercise every write path.

## Super Admin normal workspace

Desktop Super Admin opens with the back office and all module groups expanded. Each module can be collapsed individually. Use the sidebar or search to reach sales, service, team visits, RFQs, quotations, reports, ERP and administration. The work desk links to frequent actions, including customer assignment and SO follow-up. Linked D365 orders open the customer history in place. When a D365 account belongs to several CRM records, choose the customer first.

The SO menu has shortcuts for creating a request, personal requests, confirmation, co-check and ERP verification, and the full queue. The confirmation queue includes returned requests. The co-check badge includes pending and verification records even when another reviewer must act. The row opens a dialog with the action for its stage. A Super Admin can create a forecast, record Actual on another seller's forecast and review requests made and confirmed by other people. The Worker rejects self-confirmation and self-review. A blocked action shows its reason. The existing D365 environment controls and production acknowledgment still apply.

Actions in the normal workspace use the signed-in Super Admin account. Use [View As](#super-admin-view-as) for read-only checks of a particular employee or role.

## Super Admin view as

The desktop header offers **ดูในมุมมองของ** (View as) to Super Admins. Choose **ตามพนักงาน** for the selected employee's actual work and D365 scope or **ตามบทบาท** for the role without personal assignments. Search accepts employee names, usernames, Thai and English role labels and role keys. The checkbox at the bottom keeps the current route for comparison. Otherwise the selected role opens at its usual landing page. Save unfinished work first. Switching reloads the application and resets transient filters, dialogs and drafts.

An amber read-only indicator identifies the current view. Select it to choose another view. **กลับเป็น Super Admin** returns to the original route. The control remains available when a preview window is resized. The normal administrator view and the employee's session remain independent.

The switch uses tab-local session storage, a fresh in-memory application store and the original HttpOnly session. The Worker authorizes the real Super Admin and resolves an enabled employee or an allowed role template other than Super Admin on each scoped read. The template uses an unassigned identifier. The preview API accepts GET and HEAD only. Changes to CRM records, passwords, profiles, approvals, orders and uploads are blocked. Customer history and D365 line reads retain the target's checks. The employee view skips local field-visit draft storage. The Worker logs preview workspace requests with the administrator ID, view ID and role.

See [Worker checks](../../cloudflare/viewAsWorkerd.node.mjs) and [switcher checks](../../src/ddc/layout/ViewAs.test.tsx).

## Desktop dashboard details

The dashboard and analytics retain the existing CRM navigation, brand, filters and data scopes. The desktop dialogs put the answer first and keep the next action beside the selected item. The full-page link is optional. Larger text, aligned values, source dates and explicit unavailable states replace the snapshot asterisks and long selectors.

- **Monthly sales** starts on net billing. The selected date range appears above the total, invoices and signed credit notes. The available periods and D365 read time remain visible. Open SO figures cover all requested ship dates and show their own D365 read time. The latest month with matching records is selected unless the dashboard supplied a month. Choose a month to see documents, search within it by document number, customer or product, then expand a result for all its source lines. A matching product keeps the entire document together. Null coverage is distinct from zero. The measure selector retains the customer order comparison and open SO valuation options within the current permissions.
- **Product demand** distinguishes survey responses from unique customers. The survey is undated, so it applies the customer and product filters across all dates. Select a product family for its records or open all survey records. Other sources keep their own units and dates.
- **Follow-ups** keeps quick filters, search, keyboard focus and list position when a user returns from a task. The detail separates the subject and next step, shows days overdue in Bangkok time, and offers the existing editable fields to authorized users in a dialog. View As remains read-only. Changes use the existing CRM provider and concurrency checks.
