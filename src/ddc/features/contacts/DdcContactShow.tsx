import {
  CanAccess,
  useGetList,
  useRecordContext,
  type RaRecord,
} from "ra-core";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { NotebookText, Pencil, Star } from "lucide-react";
import { ReferenceField } from "@/components/admin/reference-field";
import { Show } from "@/components/admin/show";
import { TopToolbar } from "@/components/atomic-crm/layout/TopToolbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { dateText, useText } from "../fulfillment/presentation";
import { ContactChannels } from "./ContactChannels";
import { contactName, contactRole, type ContactLike } from "./contactView";

type ContactRecord = RaRecord &
  ContactLike & {
    company_id?: unknown;
    first_seen?: string | null;
    last_seen?: string | null;
    background?: string | null;
  };

/** DDC contact page: who, which customer, how to reach them, recent notes. */
export const DdcContactShow = () => (
  <Show title={<ContactTitle />} actions={<ContactShowActions />}>
    <ContactBody />
  </Show>
);

function ContactTitle() {
  const record = useRecordContext<ContactRecord>();
  const t = useText();
  if (!record) return null;
  return <span>{contactName(record) || t("ผู้ติดต่อ", "Contact")}</span>;
}

function ContactShowActions() {
  const record = useRecordContext<ContactRecord>();
  const t = useText();
  if (!record) return null;
  return (
    <TopToolbar className="min-w-0 flex-wrap">
      <CanAccess resource="contacts" action="edit" record={record}>
        <Button
          variant="outline"
          className="min-h-11 gap-2"
          nativeButton={false}
          render={
            <Link to={`/contacts/${encodeURIComponent(String(record.id))}`} />
          }
        >
          <Pencil aria-hidden="true" />
          {t("แก้ไข", "Edit")}
        </Button>
      </CanAccess>
    </TopToolbar>
  );
}

function ContactBody() {
  const record = useRecordContext<ContactRecord>();
  const t = useText();
  if (!record) return null;
  const role = contactRole(record);
  const details: [string, ReactNode][] = [
    [t("ตำแหน่ง", "Title"), record.title || "—"],
    [t("แผนก", "Department"), record.department || "—"],
    [
      t("ติดต่อล่าสุด", "Last contact"),
      record.last_seen ? dateText(record.last_seen, t) : "—",
    ],
    [
      t("บันทึกครั้งแรก", "First recorded"),
      record.first_seen ? dateText(record.first_seen, t) : "—",
    ],
  ];
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="gap-1">
          <CardTitle className="flex flex-wrap items-center gap-2 text-xl">
            {contactName(record) || t("ไม่ระบุชื่อ", "Unnamed")}
            {record.is_primary ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                <Star className="size-3" aria-hidden="true" />
                {t("ผู้ติดต่อหลัก", "Primary contact")}
              </span>
            ) : null}
          </CardTitle>
          {role ? (
            <p className="text-sm text-muted-foreground">{role}</p>
          ) : null}
          <p className="text-sm">
            {record.company_id != null ? (
              <ReferenceField
                source="company_id"
                reference="companies"
                link="show"
              />
            ) : (
              <span className="text-muted-foreground">
                {t("ยังไม่ผูกลูกค้า", "No customer linked")}
              </span>
            )}
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ContactChannels contact={record} showEmail />
          <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium text-muted-foreground">
                  {label}
                </dt>
                <dd className="mt-0.5 text-sm">{value}</dd>
              </div>
            ))}
          </dl>
          {record.background?.trim() ? (
            <div>
              <h3 className="text-xs font-medium text-muted-foreground">
                {t("ข้อมูลเพิ่มเติม", "Background")}
              </h3>
              <p className="mt-0.5 whitespace-pre-line text-sm">
                {record.background}
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>
      <ContactNotes contactId={record.id} />
    </div>
  );
}

function ContactNotes({ contactId }: { contactId: RaRecord["id"] }) {
  const t = useText();
  const { data, isPending, error } = useGetList("contact_notes", {
    filter: { contact_id: contactId },
    sort: { field: "date", order: "DESC" },
    pagination: { page: 1, perPage: 20 },
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <NotebookText className="size-4" aria-hidden="true" />
          {t("บันทึกการติดต่อ", "Contact notes")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <p role="status" className="text-sm text-muted-foreground">
            {t("กำลังโหลด…", "Loading…")}
          </p>
        ) : error ? (
          <p role="alert" className="text-sm text-destructive">
            {t("โหลดบันทึกไม่สำเร็จ", "Notes could not be loaded")}
          </p>
        ) : !data?.length ? (
          <p className="text-sm text-muted-foreground">
            {t(
              "ยังไม่มีบันทึก การเข้าพบลูกค้าบันทึกได้ที่เมนูบันทึกเข้าพบ",
              "No notes yet. Record customer visits from Field visit.",
            )}
          </p>
        ) : (
          <ol className="flex flex-col gap-3">
            {data.map((note) => (
              <li key={note.id} className="border-l-2 pl-3">
                <p className="text-xs text-muted-foreground">
                  {note.date ? dateText(String(note.date), t, true) : "—"}
                </p>
                <p className="whitespace-pre-line text-sm">
                  {String(note.text ?? "")}
                </p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
