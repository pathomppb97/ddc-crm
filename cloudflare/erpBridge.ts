import { odataGet, type Entity } from "./erpOData.ts";
import { ErpMcpError } from "./erpMcp.ts";
export const sources = {
  customer: [
    "Customers",
    "CustomerAccount",
    "CustomerAccount Name InvoiceAccount CompanyChain",
    "customers",
  ],
  product: [
    "DVReleasedProducts",
    "ItemNumber",
    "ItemNumber ProductName SalesUnitSymbol",
    "products",
  ],
  so: [
    "SalesOrderHeadersV2",
    "SalesOrderNumber",
    "SalesOrderNumber SalesOrderStatus OrderingCustomerAccountNumber InvoiceCustomerAccountNumber RequestedReceiptDate",
    "sales_orders",
  ],
  lines: [
    "SalesOrderLines",
    "SalesOrderNumber",
    "SalesOrderNumber LineNumber ItemNumber OrderedSalesQuantity SalesUnitSymbol ShippingWarehouseId SalesOrderLineStatus",
    "sales_orders",
  ],
  production: [
    "ProdTableBiEntities",
    "ProdId",
    "ProdId InventRefId ProdStatus ItemId QtySched SchedEnd",
    "erp_documents",
  ],
  pr: [
    "PurchaseRequisitionLinesV2",
    "RequisitionNumber",
    "RequisitionNumber RequisitionLineNumber ItemNumber LineStatus PurchaseUnitSymbol",
    "erp_documents",
  ],
  po: [
    "PurchLineBiEntities",
    "PurchId",
    "PurchId PurchReqId InventRefId ItemId PurchStatus QtyOrdered DeliveryDate",
    "erp_documents",
  ],
  delivery: [
    "CustPackingSlipTransBiEntities",
    "SalesId",
    "SalesId PackingSlipId ItemId Qty SalesUnit DeliveryDate",
    "erp_documents",
  ],
  invoice: [
    "CustInvoiceTransBiEntities",
    "SalesId",
    "SalesId InvoiceId ItemId Qty SalesUnit InvoiceDate",
    "erp_documents",
  ],
} as const;
export type Domain = keyof typeof sources;
export const validRef = (s: string) => /^[a-zA-Z0-9_./-]{1,60}$/.test(s);
export async function readDomain(
  token: string,
  signal: AbortSignal,
  domain: Domain,
  ref: string,
  bySO = false,
) {
  if (!validRef(ref))
    throw new ErpMcpError(400, "invalid_reference", "Invalid document number");
  const [set, key, columns] = sources[domain];
  const companyField = domain === "pr" ? "BuyingLegalEntityId" : "dataAreaId";
  const field =
    bySO && (domain === "production" || domain === "po") ? "InventRefId" : key;
  const fields = columns.split(" ");
  const rows = await odataGet(token, signal, {
    set,
    companyField,
    fields: [companyField, ...fields],
    filter: companyField + " eq 'ddc' and " + field + " eq '" + ref + "'",
    top: 501,
    skip: 0,
  });
  if (
    rows.length >= 501 ||
    rows.some((r) => String(r[field]).toUpperCase() !== ref.toUpperCase())
  )
    throw new ErpMcpError(
      502,
      "erp_odata_contract",
      "Unexpected or truncated result",
    );
  return rows.map(
    (r) => Object.fromEntries(fields.map((f) => [f, r[f]])) as Entity,
  );
}
export async function readChain(
  token: string,
  so: string,
  signal: AbortSignal,
) {
  const result: Record<string, Entity[]> = {},
    errors: Record<string, string> = {};
  const load = async (domain: Domain, ref: string, bySO = false) => {
    try {
      result[domain] = await readDomain(token, signal, domain, ref, bySO);
    } catch (e) {
      errors[domain] = e instanceof ErpMcpError ? e.code : "unavailable";
    }
  };
  await load("so", so);
  if (result.so?.length === 1) {
    await Promise.all([
      load("lines", so),
      load("production", so, true),
      load("po", so, true),
      load("delivery", so),
      load("invoice", so),
      load("customer", String(result.so[0].OrderingCustomerAccountNumber)),
    ]);
    const collect = async (domain: "pr" | "product", values: unknown[]) => {
      const refs = [
        ...new Set(
          values.filter((v): v is string => typeof v === "string" && !!v),
        ),
      ];
      if (refs.length > 12) {
        errors[domain] = "too_many_references";
        return;
      }
      if (!refs.length) return;
      try {
        result[domain] = (
          await Promise.all(
            refs.map((r) => readDomain(token, signal, domain, r)),
          )
        ).flat();
      } catch (e) {
        errors[domain] = e instanceof ErpMcpError ? e.code : "unavailable";
      }
    };
    await Promise.all([
      collect("pr", result.po?.map((a) => a.PurchReqId) ?? []),
      collect("product", result.lines?.map((a) => a.ItemNumber) ?? []),
    ]);
  }
  return { result, errors };
}
