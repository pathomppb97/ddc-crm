import {
  CanAccess,
  RecordContextProvider,
  useListContext,
  type RaRecord,
} from "ra-core";
import { Link } from "react-router";
import { ChevronRight, Plus, SearchX, Star, UsersRound } from "lucide-react";
import { ExportButton } from "@/components/admin/export-button";
import { List } from "@/components/admin/list";
import { ReferenceField } from "@/components/admin/reference-field";
import { SearchInput } from "@/components/admin/search-input";
import { TopToolbar } from "@/components/atomic-crm/layout/TopToolbar";
import { Button } from "@/components/ui/button";
import { dateText, useText } from "../fulfillment/presentation";
import { ContactChannels } from "./ContactChannels";
import { contactName, contactRole, type ContactLike } from "./contactView";

type ContactRecord = RaRecord & ContactLike & { company_id?: unknown };

/** DDC contact register: name, company and tap-to-call, no pipeline status. */
export const DdcContactList = () => {
  const t = useText();
  const hint = t("ชื่อ ตำแหน่ง หรือบริษัท", "Name, title or company");
  return (
    <section className="ddc-resource-list">
      <List
        title={<ContactHeading />}
        sort={{ field: "last_seen", order: "DESC" }}
        perPage={25}
        filters={[
          <SearchInput
            key="q"
            source="q"
            alwaysOn
            placeholder={hint}
            aria-label={hint}
            className="ddc-list-query"
          />,
        ]}
        actions={<ContactActions />}
      >
        <ContactRows />
      </List>
    </section>
  );
};

function ContactHeading() {
  const t = useText();
  const { total, isPending } = useListContext();
  return (
    <span className="ddc-register-title">
      {t("ผู้ติดต่อ", "Contacts")}
      {!isPending && total != null && <span>{total.toLocaleString()}</span>}
    </span>
  );
}

function ContactActions() {
  const t = useText();
  return (
    <TopToolbar className="min-w-0 flex-wrap">
      <CanAccess resource="contacts" action="export">
        <ExportButton className="min-h-11 cursor-pointer" />
      </CanAccess>
      <CanAccess resource="contacts" action="create">
        <Button
          className="min-h-11 gap-2"
          nativeButton={false}
          render={<Link to="/contacts/create" />}
        >
          <Plus aria-hidden="true" />
          {t("เพิ่มผู้ติดต่อ", "Add contact")}
        </Button>
      </CanAccess>
    </TopToolbar>
  );
}

function ContactRows() {
  const t = useText();
  const { data, isPending, error, refetch, filterValues, setFilters } =
    useListContext<ContactRecord>();
  if (isPending)
    return (
      <p className="ddc-empty" role="status">
        {t("กำลังโหลดผู้ติดต่อ…", "Loading contacts…")}
      </p>
    );
  if (error)
    return (
      <div className="ddc-empty" role="alert">
        {t("โหลดผู้ติดต่อไม่สำเร็จ", "Contacts could not be loaded")}
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => void refetch()}
        >
          {t("ลองอีกครั้ง", "Retry")}
        </Button>
      </div>
    );
  const filtered = Object.values(filterValues ?? {}).some(
    (value) => value != null && value !== "",
  );
  if (!data?.length)
    return (
      <div className="ddc-empty" role="status">
        {filtered ? (
          <SearchX aria-hidden="true" />
        ) : (
          <UsersRound aria-hidden="true" />
        )}
        <strong>
          {filtered
            ? t("ไม่พบผู้ติดต่อที่ตรงกับคำค้น", "No matching contacts")
            : t("ยังไม่มีผู้ติดต่อ", "No contacts yet")}
        </strong>
        <span>
          {filtered
            ? t("ลองคำค้นอื่น", "Try another search")
            : t(
                "เพิ่มผู้ติดต่อจากหน้าลูกค้า หรือกดปุ่มสร้าง",
                "Add contacts from a customer page or use Create",
              )}
        </span>
        {filtered ? (
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => setFilters({}, {})}
          >
            {t("ล้างคำค้น", "Clear search")}
          </Button>
        ) : null}
      </div>
    );
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {data.map((record) => (
        <RecordContextProvider key={record.id} value={record}>
          <ContactRow record={record} />
        </RecordContextProvider>
      ))}
    </ul>
  );
}

function ContactRow({ record }: { record: ContactRecord }) {
  const t = useText();
  const name = contactName(record) || t("ไม่ระบุชื่อ", "Unnamed");
  const role = contactRole(record);
  const lastSeen = record.last_seen as string | null | undefined;
  return (
    <li className="grid gap-3 p-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] md:items-center">
      <div className="min-w-0">
        <Link
          to={`/contacts/${encodeURIComponent(String(record.id))}/show`}
          className="flex min-h-11 items-center gap-2 rounded-md font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="truncate">{name}</span>
          {record.is_primary ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
              <Star className="size-3" aria-hidden="true" />
              {t("ผู้ติดต่อหลัก", "Primary")}
            </span>
          ) : null}
          <ChevronRight
            className="ml-auto size-4 shrink-0 md:hidden"
            aria-hidden="true"
          />
        </Link>
        {role ? (
          <p className="truncate text-sm text-muted-foreground">{role}</p>
        ) : null}
        <p className="truncate text-sm">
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
      </div>
      <ContactChannels contact={record} limit={2} />
      <p className="text-sm text-muted-foreground md:text-right">
        {t("ติดต่อล่าสุด", "Last contact")}{" "}
        <span className="text-foreground">
          {lastSeen ? dateText(lastSeen, t) : t("ยังไม่มี", "None")}
        </span>
      </p>
    </li>
  );
}
