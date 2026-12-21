import { SalesLink } from "./SalesLink";
import { useState, type ReactNode } from "react";
import {
  CanAccess,
  RecordContextProvider,
  useCanAccess,
  useGetList,
  useListContext,
  useRecordContext,
  type RaRecord,
} from "ra-core";
import { Link } from "react-router";
import {
  Box,
  CalendarDays,
  Camera,
  ChartNoAxesCombined,
  Check,
  CheckSquare,
  CircleDot,
  ExternalLink,
  Factory,
  FileText,
  Flag,
  Headset,
  Layers,
  Mail,
  Phone,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Target,
  TriangleAlert,
  UserRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { ReferenceField } from "@/components/admin/reference-field";
import { dateText, useText } from "../features/fulfillment/presentation";
import { CaseStatusBadge } from "../features/serviceCases/CaseBadges";
import { caseSoNumber } from "../features/serviceCases/serviceCaseLogic";
import { isDesignPreview } from "../pages/pageDesign";
import { getResourceDef, fieldOf } from "../resources/registry";
import type { ResourceDef } from "../resources/schema";
import { AddChildButton } from "../ui/GenericResource";
import { useLabel } from "../ui/labels";
import { useDesktop } from "./useDesktop";
import { milestoneAxis, milestoneProgress } from "./SalesTimeline";
import "./SalesDetails.css";

function Heading({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <h3>
      <Icon aria-hidden />
      {children}
    </h3>
  );
}

function Owner({ details = false }: { details?: boolean }) {
  const row = useRecordContext();
  const name =
    [row?.first_name, row?.last_name].filter(Boolean).join(" ") ||
    row?.username;
  return (
    <div className="sales-person">
      <strong>{name || "—"}</strong>
      {details && (
        <div>
          {row?.phone && (
            <span>
              <Phone aria-hidden />
              {row.phone}
            </span>
          )}
          {row?.email && (
            <span>
              <Mail aria-hidden />
              {row.email}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function OwnerField({ details = false }: { details?: boolean }) {
  const { canAccess } = useCanAccess({ resource: "sales", action: "list" });
  const row = useRecordContext();
  return canAccess ? (
    <ReferenceField source="sales_id" reference="sales" link={false} empty="—">
      <Owner details={details} />
    </ReferenceField>
  ) : (
    <strong>{row?.sales_id != null ? "#" + row.sales_id : "—"}</strong>
  );
}

function useChildren(
  resource: string,
  filter: Record<string, unknown>,
  enabled: boolean,
) {
  const { canAccess } = useCanAccess({ resource, action: "list" });
  const query = useGetList(
    resource,
    {
      filter,
      pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
      sort: getResourceDef(resource)?.sort ?? { field: "id", order: "ASC" },
    },
    { enabled: enabled && !!canAccess, placeholderData: undefined },
  );
  return {
    data: enabled && canAccess ? query.data : undefined,
    error: query.error,
  };
}

function choice(resource: string, source: string, value: unknown) {
  const def = getResourceDef(resource);
  return (
    def && fieldOf(def, source)?.choices?.find((c) => c.id === value)?.label
  );
}

export function SalesCase() {
  const row = useRecordContext();
  const t = useText();
  const label = useLabel();
  const { data: products = [], error: productError } = useChildren(
    "service_case_products",
    { case_id: row?.id },
    row != null,
  );
  const { data: docs = [], error: docError } = useChildren(
    "document_references",
    { entity_type: "service_cases", entity_id: row?.id },
    row != null,
  );
  const lots = [
    ...new Set(products.map((p) => p.lot_reference).filter(Boolean)),
  ];
  const resolution = [
    {
      icon: ShieldCheck,
      title: t("รับเรื่อง", "Received"),
      detail: row?.received_date && dateText(row.received_date, t),
      key: "open",
    },
    {
      icon: Search,
      title: t("การตรวจสอบ", "Investigation"),
      detail: row?.investigation_summary,
      key: "investigating",
    },
    {
      icon: Wrench,
      title: t("การแก้ไข", "Corrective action"),
      detail: row?.corrective_action_summary,
      key: "corrective_action",
    },
    {
      icon: CheckSquare,
      title: t("สรุปการปิดเรื่อง", "Closure"),
      detail: row?.closure_summary,
      key: "closed",
    },
  ];
  const unavailable = t("โหลดข้อมูลไม่สำเร็จ", "Unable to load");
  return (
    <div className="sales-overview">
      <div className="sales-claim-summary">
        <section className="ag-hero">
          <Heading icon={Headset}>{t("เคส (Claim)", "Claim")}</Heading>
          <strong>
            {row?.case_no ||
              (row ? "#" + row.id : t("ยังไม่มีเคส", "No cases"))}
          </strong>
          {row && <CaseStatusBadge status={row.status} />}
        </section>
        <div className="ag-card">
          <section>
            <Heading icon={Factory}>{t("ลูกค้า", "Customer")}</Heading>
            <strong>
              {row?.company_id != null ? (
                <ReferenceField
                  source="company_id"
                  reference="companies"
                  link="show"
                  empty="—"
                />
              ) : (
                "—"
              )}
            </strong>
          </section>
          <section>
            <Heading icon={Box}>{t("ล็อต (Lot)", "Lot")}</Heading>
            <strong>
              {productError ? unavailable : lots.join(", ") || "—"}
            </strong>
          </section>
          <section>
            <Heading icon={Layers}>{t("ชิ้นส่วน (Part)", "Part")}</Heading>
            <strong>
              {productError
                ? unavailable
                : products.length
                  ? products.map((item) => (
                      <span key={item.id}>
                        {item.product_id != null ? (
                          <ReferenceField
                            record={item}
                            reference="products"
                            source="product_id"
                            link="show"
                            empty={item.description || "—"}
                          />
                        ) : (
                          item.description || "—"
                        )}
                        <span className="text-sm">
                          <SalesLink
                            inline
                            resource="service_case_products"
                            id={item.id}
                            label={t("รายละเอียดล็อต", "Lot details")}
                          />
                        </span>
                      </span>
                    ))
                  : "—"}
            </strong>
          </section>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 empty:hidden">
        <SalesLink
          resource="companies"
          id={row?.company_id}
          label={t("ดูลูกค้า", "View customer")}
        />
        <SalesLink
          resource="contacts"
          id={row?.contact_id}
          label={t("ดูผู้ติดต่อ", "View contact")}
        />
      </div>
      <div className="sales-claim-details">
        <section className="ag-card">
          <Heading icon={FileText}>
            {t("รายละเอียดเคส", "Case details")}
          </Heading>
          <dl>
            {[
              [t("หัวข้อ", "Subject"), row?.subject],
              [t("เลข SO", "SO no."), row && caseSoNumber(row)],
              [t("เลขอ้างอิง", "Customer ref."), row?.customer_reference],
              [
                t("วันที่แจ้ง", "Received"),
                row?.received_date && dateText(row.received_date, t),
              ],
              [
                t("ความสำคัญ", "Priority"),
                label(choice("service_cases", "priority", row?.priority)),
              ],
              [t("รายละเอียด", "Description"), row?.description],
            ].map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value || "—"}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="ag-card sales-inspection">
          <Heading icon={Camera}>
            {t("ภาพและเอกสารตรวจสอบ", "Inspection records")}
          </Heading>
          {docError ? (
            <p>{unavailable}</p>
          ) : docs.length ? (
            docs.map((doc) => {
              const url = String(doc.external_url || "");
              const local =
                /^\/api\/media\/media\/attachments\/[a-zA-Z0-9_-]+\.(png|jpe?g|webp)$/i.test(
                  url,
                );
              const linked = local || /^https?:\/\//i.test(url);
              return (
                <div key={doc.id}>
                  {local && <img alt={doc.title || ""} src={url} />}
                  <SalesLink
                    inline
                    resource="document_references"
                    id={doc.id}
                    label={
                      doc.title ||
                      doc.reference_no ||
                      t("ดูเอกสาร", "View document")
                    }
                  />
                  {linked && (
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink aria-hidden />
                      {t("เปิดไฟล์ในแท็บใหม่", "Open file in new tab")}
                    </a>
                  )}
                </div>
              );
            })
          ) : (
            <div className="sales-no-image">
              <Camera aria-hidden />
              {t("ยังไม่มีเอกสารที่เชื่อมโยง", "No linked documents")}
            </div>
          )}
        </section>
        <section className="ag-card">
          <Heading icon={Layers}>
            {t("ลำดับการแก้ไขปัญหา", "Issue resolution")}
          </Heading>
          <ol className="sales-resolution">
            {resolution.map(({ icon: Icon, key, title, detail }) => (
              <li
                key={key}
                data-recorded={!!detail}
                data-current={row?.status === key}
              >
                <div>{detail ? <Check aria-hidden /> : null}</div>
                <Icon aria-hidden />
                <div>
                  <strong>{title}</strong>
                  <p>{detail || "—"}</p>
                </div>
              </li>
            ))}
          </ol>
          {row?.status === "awaiting_customer" && (
            <p>{label(choice("service_cases", "status", row.status))}</p>
          )}
        </section>
      </div>
      <div className="sales-claim-footer">
        <section className="ag-card">
          <Heading icon={UserRound}>{t("ผู้รับผิดชอบ", "Owner")}</Heading>
          {row ? <OwnerField details /> : "—"}
        </section>
        <section className="ag-card">
          <Heading icon={CalendarDays}>
            {t("กำหนดตอบกลับ", "Reply due")}
          </Heading>
          <strong>{row?.due_date ? dateText(row.due_date, t) : "—"}</strong>
        </section>
        <section className="ag-card">
          <Heading icon={FileText}>
            {t("อ้างอิงรายงาน 8D", "8D reference")}
          </Heading>
          <strong>{row?.external_8d_ref || "—"}</strong>
        </section>
      </div>
    </div>
  );
}

function Timeline({ tasks }: { tasks: RaRecord[] }) {
  const t = useText();
  const label = useLabel();
  const { labels, points } = milestoneAxis(tasks, t("th-TH", "en-GB"));
  return (
    <div className="sales-time-scroll">
      <table className="sales-schedule">
        <thead>
          <tr>
            <th>#</th>
            <th>{t("งานวิศวกรรม", "Engineering task")}</th>
            {labels.length ? (
              labels.map((month) => <th key={month}>{month}</th>)
            ) : (
              <th>{t("กำหนดการ", "Schedule")}</th>
            )}
          </tr>
        </thead>
        <tbody>
          {tasks.map((task, index) => (
            <tr key={task.id}>
              <td>{index + 1}</td>
              <td>
                <SalesLink
                  inline
                  resource="dev_project_milestones"
                  id={task.id}
                  label={task.name || t("ดู Milestone", "View milestone")}
                />
                <small>
                  {label(
                    choice("dev_project_milestones", "status", task.status),
                  )}
                </small>
              </td>
              {labels.length ? (
                labels.map((month, j) => {
                  const point = points[index];
                  const planned = point.plan === j;
                  const completed = point.actual === j;
                  return (
                    <td key={month}>
                      {planned && (
                        <span className="sales-plan">
                          {dateText(task.planned_date, t)}
                        </span>
                      )}
                      {completed && (
                        <span className="sales-actual">
                          {dateText(task.actual_date, t)}
                        </span>
                      )}
                    </td>
                  );
                })
              ) : (
                <td>—</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SalesProject() {
  const t = useText();
  const label = useLabel();
  const row = useRecordContext();
  const { data: tasks = [], error: taskError } = useChildren(
    "dev_project_milestones",
    { project_id: row?.id },
    row != null,
  );
  const { data: risks = [], error: riskError } = useChildren(
    "dev_project_risks",
    { project_id: row?.id },
    row != null,
  );
  const progress = milestoneProgress(tasks);
  const unavailable = t("โหลดข้อมูลไม่สำเร็จ", "Unable to load");
  return (
    <div className="sales-overview">
      <div className="sales-project-summary">
        <section className="ag-hero">
          <Heading icon={Settings}>
            {t("โครงการ", "Project")} {row?.project_no || ""}
          </Heading>
          <strong>{row?.name || t("ยังไม่มีโครงการ", "No projects")}</strong>
        </section>
        <section className="ag-card">
          <Heading icon={UserRound}>{t("เจ้าของโครงการ", "Owner")}</Heading>
          {row ? <OwnerField /> : "—"}
        </section>
        <section className="ag-card">
          <Heading icon={Target}>
            {t("คาดว่าพร้อมผลิต", "Production readiness")}
          </Heading>
          <strong>
            {row?.estimated_production_ready_date
              ? dateText(row.estimated_production_ready_date, t)
              : "—"}
          </strong>
          {row?.status && (
            <small>
              {label(choice("dev_projects", "status", row.status)) ||
                row.status}
            </small>
          )}
        </section>
        <section className="ag-card">
          <Heading icon={Layers}>
            {t("Milestone ที่เสร็จ", "Milestones complete")}
          </Heading>
          <div className="sales-progress">
            <div>
              {progress != null && <span style={{ width: progress + "%" }} />}
            </div>
            <strong>{progress != null ? progress + "%" : "—"}</strong>
          </div>
        </section>
      </div>
      <div className="flex flex-wrap gap-2 empty:hidden">
        <SalesLink
          resource="companies"
          id={row?.company_id}
          label={t("ดูลูกค้า", "View customer")}
        />
        <SalesLink
          resource="deals"
          id={row?.deal_id}
          label={t("ดูดีล", "View deal")}
        />
        <SalesLink
          resource="rfqs"
          id={row?.rfq_id}
          label={t("ดู RFQ", "View RFQ")}
        />
        <SalesLink
          resource="products"
          id={row?.product_id}
          label={t("ดูสินค้า", "View product")}
        />
      </div>
      <section className="ag-card sales-milestones">
        <Heading icon={Flag}>
          {t("ผลสำเร็จตามเป้าหมาย (Milestone)", "Milestones")}
        </Heading>
        {taskError ? (
          <p>{unavailable}</p>
        ) : tasks.length ? (
          <ol>
            {tasks.map((task) => (
              <li key={task.id} data-status={task.status}>
                <span>
                  {task.status === "done" ? (
                    <Check aria-hidden />
                  ) : task.status === "in_progress" ? (
                    <CircleDot aria-hidden />
                  ) : null}
                </span>
                <SalesLink
                  inline
                  resource="dev_project_milestones"
                  id={task.id}
                  label={task.name || t("ดู Milestone", "View milestone")}
                />
                <small>
                  {label(
                    choice("dev_project_milestones", "status", task.status),
                  )}
                </small>
              </li>
            ))}
          </ol>
        ) : (
          <p>{t("ยังไม่มี Milestone", "No milestones recorded")}</p>
        )}
      </section>
      <section className="ag-card sales-sheet">
        <header>
          <Heading icon={ChartNoAxesCombined}>
            {t("แผนงานวิศวกรรม", "Engineering schedule")}
          </Heading>
          <span className="sales-time-key">{t("กำหนดส่ง", "Planned")}</span>
          <span className="sales-time-key">{t("เสร็จจริง", "Actual")}</span>
          {row && (
            <AddChildButton
              resource="dev_project_milestones"
              target="project_id"
              label={t("เพิ่ม Milestone", "Add milestone")}
            />
          )}
        </header>
        {taskError ? (
          <p>{unavailable}</p>
        ) : tasks.length ? (
          <Timeline tasks={tasks} />
        ) : (
          <p>
            {t(
              "บันทึกวันที่วางแผนและวันที่เสร็จจริงเพื่อเปรียบเทียบกำหนดการ",
              "Record planned and actual milestone dates to compare the schedule.",
            )}
          </p>
        )}
      </section>
      <section className="ag-card sales-sheet">
        <header>
          <Heading icon={TriangleAlert}>
            {t("ความเสี่ยงของโครงการ", "Project risks")}
          </Heading>
          {row && (
            <AddChildButton
              resource="dev_project_risks"
              target="project_id"
              label={t("เพิ่มความเสี่ยง", "Add risk")}
            />
          )}
        </header>
        <table className="sales-risks">
          <thead>
            <tr>
              {[
                "#",
                t("ความเสี่ยง", "Risk"),
                t("ระดับ", "Severity"),
                t("สถานะ", "Status"),
                t("แนวทางลดความเสี่ยง", "Mitigation"),
              ].map((title) => (
                <th key={title}>{title}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {riskError || !risks.length ? (
              <tr>
                <td colSpan={5}>
                  {riskError
                    ? unavailable
                    : t("ยังไม่มีความเสี่ยงที่บันทึกไว้", "No recorded risks")}
                </td>
              </tr>
            ) : (
              risks.map((risk, index) => (
                <tr key={risk.id}>
                  <td>{index + 1}</td>
                  <td>
                    <SalesLink
                      inline
                      resource="dev_project_risks"
                      id={risk.id}
                      label={risk.description || t("ดูความเสี่ยง", "View risk")}
                    />
                  </td>
                  <td>
                    <span data-level={risk.severity}>
                      {label(
                        choice("dev_project_risks", "severity", risk.severity),
                      ) || "—"}
                    </span>
                  </td>
                  <td>
                    {label(
                      choice("dev_project_risks", "status", risk.status),
                    ) || "—"}
                  </td>
                  <td>{risk.mitigation || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export function SalesRegister({
  def,
  children,
}: {
  def: ResourceDef;
  children: ReactNode;
}) {
  const desktop = useDesktop();
  const t = useText();
  const { data = [], isPending, error, filterValues } = useListContext();
  const [selected, setSelected] = useState("");
  const cases = def.name === "service_cases";
  const [alternate, setAlternate] = useState(false);
  if (
    !desktop ||
    isDesignPreview ||
    isPending ||
    error ||
    (!cases && def.name !== "dev_projects")
  )
    return <>{children}</>;
  const row = data.find((item) => String(item.id) === selected) ?? data[0];
  const filtered = Object.keys(filterValues ?? {}).length > 0;
  const table = cases && row ? !alternate : alternate;
  const full = table || (!row && filtered);
  return (
    <>
      <div className="sales-context">
        {!cases && (
          <h1>
            <span className="ag-title">
              {t("โครงการพัฒนาสินค้า", "Product development")}
            </span>
          </h1>
        )}
        {row && !full && (
          <>
            <select
              value={row.id}
              onChange={(event) => setSelected(event.target.value)}
              aria-label={
                cases
                  ? t("เลือกเคส", "Choose case")
                  : t("เลือกโครงการ", "Choose project")
              }
            >
              {data.map((item) => (
                <option key={item.id} value={item.id}>
                  {cases
                    ? [item.case_no, item.subject].filter(Boolean).join(" · ")
                    : [item.project_no, item.name].filter(Boolean).join(" · ")}
                </option>
              ))}
            </select>
            <Link
              to={"/" + def.name + "/" + encodeURIComponent(row.id) + "/show"}
            >
              <FileText aria-hidden />
              {t("ดูรายละเอียด", "Details")}
            </Link>
          </>
        )}
        {(row || !filtered) && (
          <button type="button" onClick={() => setAlternate(!alternate)}>
            <ChartNoAxesCombined aria-hidden />
            {table
              ? t("ภาพรวม", "Overview")
              : t("ทะเบียนและตัวกรอง", "List and filters")}
          </button>
        )}
        {!cases && !full && (
          <CanAccess resource={def.name} action="create">
            <Link className="ag-primary" to="/dev_projects/create">
              <Plus aria-hidden />
              {t("สร้างโครงการใหม่", "New project")}
            </Link>
          </CanAccess>
        )}
        {cases && row && !full && (
          <RecordContextProvider value={row}>
            <AddChildButton
              resource="service_case_communications"
              target="case_id"
              label={t("บันทึกการบริการ", "Log communication")}
            />
          </RecordContextProvider>
        )}
      </div>
      {full ? (
        children
      ) : (
        <RecordContextProvider value={row || null}>
          {cases ? <SalesCase /> : <SalesProject />}
        </RecordContextProvider>
      )}
    </>
  );
}
