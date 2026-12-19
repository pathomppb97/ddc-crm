import { useState } from "react";
import { fulfillmentRequest } from "../client";
import { useText } from "../presentation";
import { confirmationLines, validateActual, type ActualEntry } from "./actual";
import type { RequestGroup } from "./groups";
import { fmt } from "./stage";
import type { Lookup, Queue } from "./types";

type Props = {
  group: RequestGroup;
  queue: Queue;
  suggested: string;
  reload: () => Promise<unknown>;
};

const field = "block w-full rounded-md border bg-background p-2";

/** Sales Admin: confirm Actual per line with the customer, then send to co-check. */
export function ActualForm({ group, queue, suggested, reload }: Props) {
  const t = useText();
  const [entries, setEntries] = useState<ActualEntry[]>(() =>
    group.lines.map((l) => ({
      qty: l.actual === undefined ? "" : String(l.actual),
      reason: l.reason ?? "",
    })),
  );
  const [environment, setEnvironment] = useState<"test" | "production">("test");
  const [account, setAccount] = useState("");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [locationId, setLocationId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const missingItem = group.plans.some(
    (p) => !p.data.item || !p.data.companyId,
  );
  const [primary, ...rest] = group.plans;
  function reset() {
    setLookup(null);
    setLocationId("");
  }
  function update(i: number, patch: Partial<ActualEntry>) {
    setEntries(entries.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  }
  async function check() {
    setBusy(true);
    setMessage("");
    reset();
    try {
      setLookup(
        await fulfillmentRequest<Lookup>("/so-requests", {
          method: "POST",
          body: {
            action: "lookup",
            environment,
            account: account.trim(),
            forecastId: primary.id,
            extra: rest.map((p) => p.id),
          },
        }),
      );
    } catch (err) {
      setMessage(String(err));
    } finally {
      setBusy(false);
    }
  }
  async function submit(form: HTMLFormElement) {
    const invalid = validateActual(entries, t);
    if (invalid) {
      setMessage(invalid);
      return;
    }
    const v = new FormData(form);
    setBusy(true);
    setMessage("");
    try {
      await fulfillmentRequest("/so-requests", {
        method: "POST",
        body: {
          id: crypto.randomUUID(),
          environment,
          ...confirmationLines(group, entries),
          receiptDate: v.get("date"),
          confirmation: v.get("confirmation"),
          delivery: lookup?.locations
            .find((a) => a.id === locationId)
            ?.address.slice(0, 240),
          account: account.trim(),
          site: v.get("site"),
          warehouse: v.get("warehouse"),
          location: locationId || undefined,
          invoiceAccount: lookup?.invoice || undefined,
        },
      });
      setMessage(t("ส่งให้ Sales Manager แล้ว", "Sent to Sales Manager"));
    } catch (e) {
      setMessage(String(e));
    } finally {
      await reload();
      setBusy(false);
    }
  }
  if (missingItem)
    return (
      <p role="status">
        {t(
          "ทุกบรรทัดต้องมีลูกค้า CRM และรหัสสินค้า D365 ก่อนยืนยัน",
          "Every line needs a CRM customer and a D365 item before confirmation",
        )}
      </p>
    );
  return (
    <form
      className="space-y-3 rounded-lg border p-3"
      onSubmit={(e) => {
        e.preventDefault();
        void submit(e.currentTarget);
      }}
    >
      <fieldset disabled={busy} className="space-y-3">
        <legend className="font-semibold">
          Sales Admin ·{" "}
          {t("ยืนยันยอดกับลูกค้า (Actual)", "Confirm Actual with the customer")}
        </legend>
        <table className="rq-lines">
          <thead>
            <tr>
              <th>{t("สินค้า", "Item")}</th>
              <th>Forecast</th>
              <th>Actual</th>
              <th>{t("เหตุผล (บังคับเมื่อ 0)", "Reason (required for 0)")}</th>
            </tr>
          </thead>
          <tbody>
            {group.plans.map((p, i) => (
              <tr key={p.id}>
                <td className="rq-item">
                  {p.data.item} · {p.data.description}
                </td>
                <td data-label="Forecast">
                  {fmt(p.data.qty)} {p.data.unit}
                </td>
                <td>
                  <input
                    className={field}
                    aria-label={"Actual " + p.data.item}
                    required
                    type="number"
                    min="0"
                    step="0.001"
                    value={entries[i].qty}
                    onChange={(e) => update(i, { qty: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    className={field}
                    aria-label={t("เหตุผล", "Reason") + " " + p.data.item}
                    maxLength={240}
                    required={
                      entries[i].qty.trim() !== "" &&
                      Number(entries[i].qty) === 0
                    }
                    value={entries[i].reason}
                    onChange={(e) => update(i, { reason: e.target.value })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            {t("วันนัดรับที่ยืนยัน", "Confirmed receipt date")}
            <input className={field} type="date" required name="date" />
          </label>
          <label>
            {t(
              "บันทึกการยืนยัน เช่น โทรคุยกับใคร",
              "Confirmation note / contact",
            )}
            <input
              className={field}
              required
              name="confirmation"
              maxLength={240}
            />
          </label>
        </div>
        <div className="space-y-2 rounded-lg bg-muted/40 p-3">
          {queue.productionEnabled && (
            <label>
              D365 · {t("ปลายทาง", "Destination")}
              <select
                className={field}
                value={environment}
                onChange={(e) => {
                  setEnvironment(
                    e.target.value === "production" ? "production" : "test",
                  );
                  setAccount("");
                  reset();
                }}
              >
                <option value="test">TEST</option>
                <option value="production">
                  PRODUCTION · {t("ใบขายจริง", "Real order")}
                </option>
              </select>
            </label>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <label className="min-w-0 flex-1">
              {t("รหัสลูกค้า D365", "D365 customer account")}
              <input
                className={field}
                required
                maxLength={60}
                value={account}
                onChange={(e) => {
                  setAccount(e.target.value);
                  reset();
                }}
              />
            </label>
            {suggested && (
              <button
                type="button"
                className="ff-outline"
                onClick={() => {
                  setAccount(suggested);
                  reset();
                }}
              >
                {t("ใช้รหัสอ้างอิง", "Use reference")} {suggested}
              </button>
            )}
            <button
              type="button"
              className="ff-outline"
              disabled={!account.trim() || !queue.enabled}
              onClick={() => void check()}
            >
              {environment === "production"
                ? t("ตรวจ D365 Production", "Check D365 Production")
                : t("ตรวจ D365 Test", "Check D365 Test")}
            </button>
          </div>
          {lookup && (
            <>
              <p className="font-medium">
                {lookup.account} · {lookup.name}
              </p>
              <label>
                {t("ที่อยู่จัดส่ง", "Delivery address")}
                <select
                  required
                  className={field}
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
              </label>
              <details>
                <summary>
                  {t("รหัส D365 (อัตโนมัติ)", "D365 codes (automatic)")}
                </summary>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <label>
                    Invoice Account
                    <input className={field} readOnly value={lookup.invoice} />
                  </label>
                  <label>
                    Site
                    <input
                      className={field}
                      required
                      name="site"
                      defaultValue={lookup.site}
                    />
                  </label>
                  <label>
                    Warehouse
                    <input
                      className={field}
                      required
                      name="warehouse"
                      defaultValue={lookup.warehouse}
                    />
                  </label>
                </div>
              </details>
            </>
          )}
        </div>
        <button disabled={!lookup || !locationId} className="ff-primary">
          {t(
            "ส่งให้ Sales Manager ตรวจร่วม",
            "Send to Sales Manager for co-check",
          )}
        </button>
      </fieldset>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
