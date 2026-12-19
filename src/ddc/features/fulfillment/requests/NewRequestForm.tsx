import { useRef, useState } from "react";
import { useGetList } from "ra-core";
import { fulfillmentRequest } from "../client";
import { useText } from "../presentation";

type Line = { item: string; description: string; unit: string; qty: string };

type Props = {
  company: string | null;
  item?: string | null;
  done: () => Promise<unknown>;
  cancel: () => void;
};

const field = "block w-full min-w-0 rounded-md border bg-background p-2";
const blank: Line = { item: "", description: "", unit: "", qty: "" };

/** Sales / Sales Engineer: one customer, several lines; one forecast per line sharing a batch. */
export function NewRequestForm({ company, item, done, cancel }: Props) {
  const t = useText();
  const customers = useGetList("companies", {
    pagination: { page: 1, perPage: 10000 },
    sort: { field: "name", order: "ASC" },
  });
  const products = useGetList("products", {
    pagination: { page: 1, perPage: 10000 },
    sort: { field: "part_number", order: "ASC" },
  });
  const [companyId, setCompanyId] = useState(company ?? "");
  const [customerName, setCustomerName] = useState("");
  const [season, setSeason] = useState("");
  const [delivery, setDelivery] = useState("");
  const [lines, setLines] = useState<Line[]>([{ ...blank, item: item ?? "" }]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const crmName = String(
    customers.data?.find((c) => String(c.id) === companyId)?.name ?? "",
  );
  const product = (code: string) =>
    products.data?.find((r) => r.part_number === code);
  function update(i: number, patch: Partial<Line>) {
    setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  }
  const batchRef = useRef<string | undefined>(undefined);
  async function submit() {
    setBusy(true);
    setError("");
    // Keep one batch across retries so lines saved earlier stay in the same request group.
    const batch = batchRef.current ?? (batchRef.current = crypto.randomUUID());
    let saved = 0;
    try {
      for (const l of lines) {
        const match = product(l.item);
        await fulfillmentRequest("/forecasts", {
          method: "POST",
          body: {
            id: crypto.randomUUID(),
            expectedRevision: 0,
            data: {
              batch,
              season,
              companyId,
              customer: crmName || customerName,
              item: l.item.trim(),
              description: l.description || String(match?.name ?? ""),
              unit: l.unit,
              qty: Number(l.qty),
              invoice: "",
              delivery,
            },
          },
        });
        saved += 1;
      }
      batchRef.current = undefined;
      await done();
    } catch (err) {
      setError(
        String(err) +
          (saved
            ? " · " +
              t("บันทึกแล้ว", "Saved") +
              " " +
              saved +
              "/" +
              lines.length
            : ""),
      );
      if (saved) setLines(lines.slice(saved));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="rq-detail space-y-3 rounded-lg bg-muted/40 p-4 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <h2 className="text-lg font-semibold">
        {t("คำขอเปิด SO ใหม่ (Forecast)", "New SO request (Forecast)")}
      </h2>
      <fieldset disabled={busy} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            {t("ลูกค้า", "Customer")}
            <select
              className={field}
              required
              disabled={!!company}
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
            >
              <option value="">
                {t("ลูกค้าใหม่ / ยังไม่มีรหัส", "New / Pending ID")}
              </option>
              {customers.data?.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {String(c.name)}
                </option>
              ))}
            </select>
          </label>
          {!crmName && (
            <label>
              {t("ชื่อลูกค้า", "Customer name")}
              <input
                className={field}
                required
                maxLength={160}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </label>
          )}
          <label>
            {t("ซีซัน", "Season")}
            <input
              className={field}
              required
              maxLength={160}
              value={season}
              onChange={(e) => setSeason(e.target.value)}
            />
          </label>
          <label>
            {t(
              "วันรับที่ขอ / ที่อยู่ / หมายเหตุ",
              "Requested receipt date / address / note",
            )}
            <input
              className={field}
              maxLength={240}
              value={delivery}
              onChange={(e) => setDelivery(e.target.value)}
            />
          </label>
        </div>
        <table className="rq-lines">
          <thead>
            <tr>
              <th>#</th>
              <th>{t("รหัสสินค้า D365", "D365 item")}</th>
              <th>{t("รายการ", "Description")}</th>
              <th>{t("หน่วย", "Unit")}</th>
              <th>Forecast</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td className="rq-item">
                  <input
                    className={field}
                    aria-label={t("รหัสสินค้า", "Item") + " " + (i + 1)}
                    list="rq-products"
                    maxLength={160}
                    value={l.item}
                    onChange={(e) => {
                      const match = product(e.target.value);
                      update(
                        i,
                        match
                          ? {
                              item: e.target.value,
                              description: String(match.name ?? ""),
                            }
                          : { item: e.target.value },
                      );
                    }}
                  />
                </td>
                <td className="rq-item">
                  <input
                    className={field}
                    aria-label={t("รายการ", "Description") + " " + (i + 1)}
                    required
                    maxLength={160}
                    placeholder={String(product(l.item)?.name ?? "")}
                    value={l.description}
                    onChange={(e) => update(i, { description: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    className={field}
                    aria-label={t("หน่วย", "Unit") + " " + (i + 1)}
                    required
                    maxLength={160}
                    value={l.unit}
                    onChange={(e) => update(i, { unit: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    className={field}
                    aria-label={"Forecast " + (i + 1)}
                    required
                    type="number"
                    min="0.001"
                    step="0.001"
                    value={l.qty}
                    onChange={(e) => update(i, { qty: e.target.value })}
                  />
                </td>
                <td>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      className="ff-outline"
                      onClick={() => setLines(lines.filter((_, j) => j !== i))}
                    >
                      {t("ลบ", "Remove")}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          type="button"
          className="ff-outline"
          onClick={() => setLines([...lines, { ...blank }])}
        >
          + {t("เพิ่มรายการ", "Add line")}
        </button>
      </fieldset>
      <datalist id="rq-products">
        {products.data
          ?.filter((a) => a.part_number)
          .map((a) => (
            <option key={a.id} value={String(a.part_number)}>
              {String(a.name)}
            </option>
          ))}
      </datalist>
      {error && <p role="alert">{error}</p>}
      <div className="flex gap-2">
        <button disabled={busy} className="ff-primary">
          {t("ส่งให้ Sales Admin", "Send to Sales Admin")}
        </button>
        <button
          disabled={busy}
          type="button"
          className="ff-outline"
          onClick={cancel}
        >
          {t("ยกเลิก", "Cancel")}
        </button>
      </div>
    </form>
  );
}
