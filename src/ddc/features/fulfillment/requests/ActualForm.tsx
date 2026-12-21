import { useState } from "react";
import { Send } from "lucide-react";
import { fulfillmentRequest } from "../client";
import { dateText, useText } from "../presentation";
import {
  actualLineError,
  confirmationLines,
  validateActual,
  type ActualEntry,
} from "./actual";
import { D365LookupSection, type Environment } from "./D365LookupSection";
import type { RequestGroup } from "./groups";
import { fmt } from "./stage";
import type { Lookup, Queue } from "./types";
import { ActionBar, ActionButton, FormField, fieldClass } from "./ui";

type Props = {
  group: RequestGroup;
  queue: Queue;
  suggested: string;
  reload: () => Promise<unknown>;
};

/** Sales Admin: confirm Actual per line with the customer, then send to co-check. */
export function ActualForm({ group, queue, suggested, reload }: Props) {
  const t = useText();
  const [entries, setEntries] = useState<ActualEntry[]>(() =>
    group.lines.map((l) => ({
      qty: l.actual === undefined ? "" : String(l.actual),
      reason: l.reason ?? "",
    })),
  );
  const [environment, setEnvironment] = useState<Environment>("test");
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
    if (!form.reportValidity()) return;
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
      <p role="status" className="rounded-lg border p-3">
        {t(
          "ทุกบรรทัดต้องมีลูกค้า CRM และรหัสสินค้า D365 ก่อนยืนยัน",
          "Every line needs a CRM customer and a D365 item before confirmation",
        )}
      </p>
    );
  return (
    <form
      className="space-y-4 rounded-lg border bg-card p-3 sm:p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit(e.currentTarget);
      }}
    >
      <fieldset disabled={busy} className="space-y-4">
        <legend className="text-base font-semibold">
          Sales Admin ·{" "}
          {t("ยืนยันยอดกับลูกค้า (Actual)", "Confirm Actual with the customer")}
        </legend>
        <ol className="rq-editor">
          {group.plans.map((p, i) => {
            const error = actualLineError(entries[i], t);
            const id = "rq-actual-" + p.id;
            return (
              <li key={p.id} className="rq-line rq-actual-line">
                <div className="rq-line-head">
                  <span className="min-w-0">
                    <strong className="font-mono">{p.data.item}</strong> ·{" "}
                    {p.data.description}
                  </span>
                  <span className="whitespace-nowrap tabular-nums">
                    Forecast {fmt(p.data.qty)} {p.data.unit}
                  </span>
                </div>
                <FormField
                  label="Actual"
                  htmlFor={id}
                  error={error}
                  errorId={id + "-error"}
                >
                  <input
                    id={id}
                    className={fieldClass + " tabular-nums"}
                    aria-label={"Actual " + p.data.item}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? id + "-error" : undefined}
                    inputMode="decimal"
                    value={entries[i].qty}
                    onChange={(e) => update(i, { qty: e.target.value })}
                  />
                </FormField>
                <FormField
                  label={t("เหตุผล (บังคับเมื่อ 0)", "Reason (required for 0)")}
                  htmlFor={id + "-reason"}
                >
                  <input
                    id={id + "-reason"}
                    className={fieldClass}
                    aria-label={t("เหตุผล", "Reason") + " " + p.data.item}
                    maxLength={240}
                    value={entries[i].reason}
                    onChange={(e) => update(i, { reason: e.target.value })}
                  />
                </FormField>
              </li>
            );
          })}
        </ol>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label={t("วันนัดรับที่ยืนยัน", "Confirmed receipt date")}
            htmlFor="rq-receipt"
            hint={
              group.requestedDate
                ? t("ลูกค้าขอรับ", "Customer requested") +
                  " " +
                  dateText(group.requestedDate, t)
                : undefined
            }
          >
            <input
              id="rq-receipt"
              className={fieldClass}
              type="date"
              required
              name="date"
              defaultValue={group.requestedDate ?? ""}
            />
          </FormField>
          <FormField
            label={t(
              "บันทึกการยืนยัน เช่น โทรคุยกับใคร",
              "Confirmation note / contact",
            )}
            htmlFor="rq-confirmation"
          >
            <input
              id="rq-confirmation"
              className={fieldClass}
              required
              name="confirmation"
              maxLength={240}
            />
          </FormField>
        </div>
        <D365LookupSection
          productionEnabled={queue.productionEnabled}
          enabled={queue.enabled}
          environment={environment}
          setEnvironment={(value) => {
            setEnvironment(value);
            setAccount("");
            reset();
          }}
          account={account}
          setAccount={(value) => {
            setAccount(value);
            reset();
          }}
          suggested={suggested}
          lookup={lookup}
          locationId={locationId}
          setLocationId={setLocationId}
          check={() => void check()}
        />
      </fieldset>
      {message && (
        <p role="status" className="font-medium">
          {message}
        </p>
      )}
      <ActionBar>
        <ActionButton
          tone="primary"
          type="submit"
          disabled={busy || !lookup || !locationId}
        >
          <Send aria-hidden="true" />
          {t(
            "ส่งให้ Sales Manager ตรวจร่วม",
            "Send to Sales Manager for co-check",
          )}
        </ActionButton>
      </ActionBar>
    </form>
  );
}
