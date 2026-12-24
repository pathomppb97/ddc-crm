# Live open sales orders on the dashboard

Approved by the user on 2026-12-22.

**Why:** the open SO figures came from an export dated 2026-11-26. On 2026-12-22, 23 of the 38 displayed SO lines (THB 2.28M of 4.53M) had no remaining quantity in D365. Managers and sales need a figure they can act on.

**Goal:** open SO count, lines, remaining quantity and value match D365 Production at read time.

**Non-goals:** writing to D365, showing customers not linked to D365, changing permissions, deploying without separate approval.

## Approaches

| Approach | Trade-off |
|---|---|
| **A. Read live with billing (chosen)** | Current data and existing access rules with no new table. No figure while D365 is down. |
| B. Mirror lines into D1 every 5 minutes | Survives an outage, but adds a table and can show stale data. |

## Behaviour

- Source: `SalesLineCDREntities`, company `ddc`, status `Backorder`, `CustAccount` within the linked accounts the user may read. Lines with no remaining quantity are left out.
- Quantity: `RemainSalesPhysical`. Value: `LineAmount / SalesQty * RemainSalesPhysical`, before VAT and before order-level discounts or charges.
- A zero price or a currency other than THB is labelled as having no THB price. It counts as a line and adds nothing to the value.
- One value card replaces the historical-price and estimated-price cards. An overdue card counts lines whose requested ship date is before today in Bangkok.
- The backlog is a current state, so open SO figures cover every ship date and ignore the dashboard date range. Customer and product filters still apply.
- A failed or incomplete read shows a dash and a retry button, never zero or old figures. Billing and open SO failures are independent.
- The manual close list is removed. D365 decides what is open, including SSO2614612 1DD17630, SSO2615610 1DD17625 and SSO2615610 1DD17629.
- The SO register also syncs every Backorder header of any age, and refreshes older mirrored orders until they are Invoiced or Canceled.

## Left to the builder

File layout, copy details and test fixtures. The archived evidence file stays for the source catalog.
