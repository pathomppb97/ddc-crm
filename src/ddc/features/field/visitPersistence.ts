import type { Identifier } from "ra-core";

// The legacy key has no owner. Never load, migrate or remove it on sign-in.
export function visitDraftKey(accountId: Identifier) {
  return "ddc_field_visit_draft_v2:" + encodeURIComponent(String(accountId));
}
