import { SearchCheck } from "lucide-react";
import { useText } from "../presentation";
import type { Lookup } from "./types";
import { ActionButton, FormField, fieldClass } from "./ui";

export type Environment = "test" | "production";

type Props = {
  productionEnabled?: boolean;
  enabled: boolean;
  environment: Environment;
  setEnvironment: (value: Environment) => void;
  account: string;
  setAccount: (value: string) => void;
  suggested: string;
  lookup: Lookup | null;
  locationId: string;
  setLocationId: (value: string) => void;
  check: () => void;
};

/** Sales Admin D365 customer check: account, delivery address, folded D365 codes. */
export function D365LookupSection({
  productionEnabled,
  enabled,
  environment,
  setEnvironment,
  account,
  setAccount,
  suggested,
  lookup,
  locationId,
  setLocationId,
  check,
}: Props) {
  const t = useText();
  return (
    <div className="space-y-3 rounded-lg border bg-muted/40 p-3">
      {productionEnabled && (
        <FormField
          label={"D365 · " + t("ปลายทาง", "Destination")}
          htmlFor="rq-env"
        >
          <select
            id="rq-env"
            className={fieldClass}
            value={environment}
            onChange={(e) =>
              setEnvironment(
                e.target.value === "production" ? "production" : "test",
              )
            }
          >
            <option value="test">TEST</option>
            <option value="production">
              PRODUCTION · {t("ใบขายจริง", "Real order")}
            </option>
          </select>
        </FormField>
      )}
      <FormField
        label={t("รหัสลูกค้า D365", "D365 customer account")}
        htmlFor="rq-account"
      >
        <input
          id="rq-account"
          className={fieldClass}
          maxLength={60}
          value={account}
          onChange={(e) => setAccount(e.target.value)}
        />
      </FormField>
      <div className="flex flex-wrap gap-2">
        {suggested && (
          <ActionButton onClick={() => setAccount(suggested)}>
            {t("ใช้รหัสอ้างอิง", "Use reference")} {suggested}
          </ActionButton>
        )}
        <ActionButton disabled={!account.trim() || !enabled} onClick={check}>
          <SearchCheck aria-hidden="true" />
          {environment === "production"
            ? t("ตรวจ D365 Production", "Check D365 Production")
            : t("ตรวจ D365 Test", "Check D365 Test")}
        </ActionButton>
      </div>
      {lookup && (
        <>
          <p className="font-medium">
            {lookup.account} · {lookup.name}
          </p>
          <FormField
            label={t("ที่อยู่จัดส่ง", "Delivery address")}
            htmlFor="rq-location"
          >
            <select
              id="rq-location"
              className={fieldClass}
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
            >
              <option value="">
                {t("เลือกสถานที่นัดส่ง", "Choose delivery address")}
              </option>
              {lookup.locations.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.address}
                </option>
              ))}
            </select>
          </FormField>
          <details className="rounded-md border bg-card p-3">
            <summary className="flex min-h-11 cursor-pointer items-center font-medium">
              {t("รหัส D365 (อัตโนมัติ)", "D365 codes (automatic)")}
            </summary>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              <FormField label="Invoice Account" htmlFor="rq-invoice">
                <input
                  id="rq-invoice"
                  className={fieldClass}
                  readOnly
                  value={lookup.invoice}
                />
              </FormField>
              <FormField label="Site" htmlFor="rq-site">
                <input
                  id="rq-site"
                  className={fieldClass}
                  required
                  name="site"
                  defaultValue={lookup.site}
                />
              </FormField>
              <FormField label="Warehouse" htmlFor="rq-warehouse">
                <input
                  id="rq-warehouse"
                  className={fieldClass}
                  required
                  name="warehouse"
                  defaultValue={lookup.warehouse}
                />
              </FormField>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
