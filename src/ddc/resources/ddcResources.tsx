import type { ComponentType } from "react";
import { Resource } from "ra-core";
import { CustomerDuplicateWarning } from "../features/DuplicateWarning";
import { LeadConvertPanel } from "../features/LeadConvertPanel";
import {
  isQuotationLocked,
  QuotationWorkflowPanel,
} from "../features/QuotationWorkflowPanel";
import {
  QuotationItemFormAssistant,
  RfqItemFormAssistant,
} from "../features/QuotationItemAssistant";
import { makeImportExportActions } from "../features/SpreadsheetImport";
import {
  makeGenericResource,
  type ResourceExtensions,
} from "../ui/GenericResource";
import { UI_RESOURCE_DEFS } from "./registry";
import { isResourceEnabled } from "../featureFlags";
import { PartImagesForm } from "../features/PartImages";
import { Customer360Panel } from "../features/field/Customer360Panel";
import { CustomerGroupFilterBar } from "../features/field/CustomerGroupFilterBar";
import {
  ProductMasterList,
  ProductShowPanel,
} from "../features/masterData/ProductMasterList";
import { ServiceCaseList } from "../features/serviceCases/ServiceCaseList";
import {
  ServiceCaseSoField,
  ServiceCaseSoPanel,
} from "../features/serviceCases/ServiceCaseSo";

const EXTENSIONS: Record<string, ResourceExtensions> = {
  companies: {
    formExtras: CustomerDuplicateWarning,
    listActions: makeImportExportActions("companies"),
    listAside: <CustomerGroupFilterBar />,
    showPanel: Customer360Panel,
  },
  leads: {
    showPanel: LeadConvertPanel,
    listActions: makeImportExportActions("leads"),
  },
  products: {
    listActions: makeImportExportActions("products"),
    formExtras: PartImagesForm,
    showPanel: ProductShowPanel,
  },
  service_cases: {
    formExtras: ServiceCaseSoField,
    showPanel: ServiceCaseSoPanel,
  },
  rfq_items: {
    formExtras: RfqItemFormAssistant,
  },
  quotations: {
    showPanel: QuotationWorkflowPanel,
    isLocked: isQuotationLocked,
  },
  quotation_items: {
    // Lines of a submitted quotation are locked by the database as well
    isLocked: () => false,
    formExtras: QuotationItemFormAssistant,
  },
};

/** DDC-designed list screens replacing the generated table. */
const LIST_OVERRIDES: Record<string, ComponentType> = {
  products: ProductMasterList,
  service_cases: ServiceCaseList,
};

/** Resources whose screens are generated from their definitions. */
export const ddcResourceElements = () =>
  UI_RESOURCE_DEFS.map((def) => {
    const generated = makeGenericResource(def, EXTENSIONS[def.name]);
    return (
      <Resource
        key={def.name}
        name={def.name}
        {...generated}
        list={generated.list && (LIST_OVERRIDES[def.name] ?? generated.list)}
      />
    );
  });

/** Supporting tables used through references only. */
export const ddcSupportResources = [
  "permission_resources",
  "role_permissions",
  "app_settings",
  "notifications",
  "erp_connector_config",
  "erp_external_ids",
  "configuration",
]
  .filter(isResourceEnabled)
  .map((name) => <Resource key={name} name={name} />);
