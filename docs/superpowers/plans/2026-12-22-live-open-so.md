# Live Open SO Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Read open sales orders live from D365 for the dashboard and keep every open SO in the register.

**Architecture:** `readOpenOrders` runs beside `readBilling` in `/api/crm/dashboard-history` and shares its account scoping, paging and deadline. The trend model gains an `open` view across all ship dates.

**Tech Stack:** Cloudflare Worker, D1, React 19, node:test, Vitest.

**Spec:** [design](../specs/2026-12-22-live-open-so-design.md)

## Global Constraints

- D365 GET only. Unknown is a dash or null, never 0. No deploy, push or commit without the user's approval.

## Review Focus

- D365 fails for SO lines only: billing stays live and open SO is unavailable (Task 1).
- A sales rep never triggers a read of another owner's account (Task 1).
- A line without a THB price keeps its quantity and adds no value (Tasks 1, 3).
- A January ship date is counted while the date filter ends today (Task 3).
- An order older than 90 days that gets invoiced stops showing Backorder (Task 2).

### Task 1: Live reader
**Files:** create `cloudflare/openOrders.ts`; modify `cloudflare/billing.ts`, `cloudflare/dashboardHistory.ts`, `src/ddc/domain/salesEvidence.ts`; test `cloudflare/openOrdersWorkerd.node.mjs`.
**Produces:** `readOpenOrders(master, owner, authorize, signal): Promise<{openOrders: DashboardOpenOrders; rows: SalesEvidenceRow[]; coverage}>`; payload field `openOrders {status, fetchedAt, today, linkedCompanyIds, sharedCompanyIds}`; valuations `order_price` and `unpriced`.
- [ ] Failing tests for values, scope and failures; implement; `node --test cloudflare/openOrdersWorkerd.node.mjs` passes.

### Task 2: Register
**Files:** `cloudflare/salesOrderMirror.ts` and its test; labels in `ErpOrderRegister.tsx`, `RealDataSnapshot.tsx`.
- [ ] Failing test: an old Backorder order is mirrored, then becomes Invoiced; implement; test passes.

### Task 3: Dashboard
**Files:** `dashboardSalesTrend.ts`, `salesEvidenceTotals.ts`, `salesTrendMeasure.ts`, `useDashboardHistory.ts`, `DashboardSalesTrend.tsx`, `MonthlySalesPopup.tsx`, `DashboardHistory.tsx`, `DdcDashboard.tsx`, `DashboardSourceTag.tsx`, `OrderEditor.tsx`.
**Produces:** `model.open = {totals, months, overdue}`; `openValue`, `openUnpricedLineCount`; measure key `openValue`.
- [ ] Failing model tests; implement; Vitest dashboard tests pass.

### Task 4: Verify
- [ ] Worker tests, both typechecks, eslint, build, live comparison, browser check with an isolated local fixture; update docs.
