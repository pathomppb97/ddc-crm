/** Response of GET /so-requests. */
export type Queue = {
  productionEnabled?: boolean;
  admin: boolean;
  manager: boolean;
  /** Super Admin only; the server enforces it. */
  canDelete?: boolean;
  enabled: boolean;
  requests: RequestRow[];
};

export type RequestLine = {
  forecastId?: string;
  item: string;
  unit: string;
  description?: string;
  forecast?: number;
  qty: number;
  reason?: string;
};

export type RequestRow = {
  canReview?: boolean;
  id: string;
  forecast_id: string;
  requested_by: string;
  created_at: string;
  status: string;
  erp_so: string | null;
  erp_header: string | null;
  reviewed_by: string | null;
  reviewed_at?: string | null;
  reason: string | null;
  body: {
    qty: number;
    unit: string;
    receiptDate: string;
    confirmation: string;
    delivery: string;
    environment?: "test" | "production";
    confirmedChannel?: string;
    erpCustomer?: string;
    account: string;
    site: string;
    warehouse: string;
    location?: string;
    invoiceAccount?: string;
    lineReason?: string;
    lines?: RequestLine[];
  };
};

/** D365 customer lookup result (POST /so-requests action lookup). */
export type Lookup = {
  account: string;
  name: string;
  site: string;
  warehouse: string;
  invoice: string;
  locations: { id: string; address: string }[];
};
