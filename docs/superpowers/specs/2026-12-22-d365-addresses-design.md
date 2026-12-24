# D365 delivery and customer addresses

Approved by the user on 22 December 2026 (approach A).

## Intent

- The delivery address on a sales order header is where the job is really delivered.
- Customer addresses are the location of the shop, factory or workshop.

## Delivery address

- The 5-minute sales order sync stores the header delivery address in `crm_erp_delivery`, keyed by SO.
- Register rows and tracked orders with a linked SO show it. D365 is the only source; it is read only in CRM.
- An order without a street shows a dash. The customer address is never substituted.

## Customer addresses

- Source: `CustomerPostalAddresses`; the primary one is `CustomersV3.AddressLocationId`.
- Every address becomes a `company_addresses` record. Delivery role maps to `shipping`, everything else to `other`.
  D365 does not say shop, factory or workshop, so the type is never guessed.
- The primary address also fills the customer's own address block, only when address, province and postal code are all empty.
- A record edited by hand is left alone. A record deleted by hand is not added again.
- The sync runs at most once a day and only when the `CUSTOMER_ADDRESS_SYNC` binding is `true`.
  The binding stays off until the user has reviewed a preview.

## Approaches

- A, stored in CRM and refreshed (chosen): searchable, survives a D365 outage, needs a new table and data writes.
- B, live read on open: no storage, but not searchable.

## Out of scope

Editing D365, maps and geocoding, choosing address types automatically.
