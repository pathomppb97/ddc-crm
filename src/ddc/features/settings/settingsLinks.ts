/** Sections of the super_admin settings hub (`#/settings`). */
import type { Label } from "../../resources/schema";

export interface SettingsLink {
  to: string;
  label: Label;
  hint: Label;
}

export interface SettingsSection {
  key: string;
  title: Label;
  links: SettingsLink[];
}

/** The previous `/settings` page (CRM configuration) now lives here. */
export const CRM_SETTINGS_PATH = "/settings/crm";

const l = (th: string, en: string): Label => ({ th, en });

export function settingsSections(options: {
  lanAccounts: boolean;
}): SettingsSection[] {
  return [
    {
      key: "access",
      title: l("ผู้ใช้และสิทธิ์", "Users and permissions"),
      links: [
        {
          to: options.lanAccounts ? "/lan-account" : "/sales",
          label: l("ผู้ใช้งาน", "Users"),
          hint: l("สร้างบัญชีและกำหนดบทบาท", "Create accounts, set roles"),
        },
        {
          to: "/permissions",
          label: l("สิทธิ์ตามบทบาท", "Role permissions"),
          hint: l("สิทธิ์อ่าน/แก้ไขของแต่ละบทบาท", "Read/write per role"),
        },
      ],
    },
    {
      key: "master",
      title: l("ข้อมูลหลัก", "Master data"),
      links: [
        {
          to: "/business_models",
          label: l("รูปแบบธุรกิจ", "Business models"),
          hint: l("ประเภทลูกค้า เช่น OEM, Dealer", "Customer types"),
        },
        {
          to: "/territories",
          label: l("เขตการขาย", "Territories"),
          hint: l("พื้นที่รับผิดชอบของทีมขาย", "Sales areas"),
        },
        {
          to: "/pipelines",
          label: l("ขั้นตอนการขาย", "Pipelines"),
          hint: l("ขั้นตอนและสถานะของงานขาย", "Sales stages"),
        },
        {
          to: "/master_options",
          label: l("ตัวเลือกกลาง", "Master options"),
          hint: l("ค่าตัวเลือกในฟอร์ม", "Form choice values"),
        },
        {
          to: "/product_hierarchy_nodes",
          label: l("กลุ่มสินค้า", "Product families"),
          hint: l("โครงสร้างกลุ่มสินค้า", "Product hierarchy"),
        },
        {
          to: "/machine_models",
          label: l("รุ่นเครื่องจักร", "Machine models"),
          hint: l("รุ่นรถและเครื่องจักรของลูกค้า", "Customer machines"),
        },
        {
          to: "/brands",
          label: l("แบรนด์เครื่องจักร", "Machine brands"),
          hint: l("แบรนด์และผู้ผลิต", "Brands and manufacturers"),
        },
        {
          to: "/manufacturers",
          label: l("ผู้ผลิตเครื่องจักร", "Machine manufacturers"),
          hint: l("ผู้ผลิตที่ผูกกับแบรนด์", "Makers behind brands"),
        },
        {
          to: "/product_machine_applications",
          label: l("การใช้งานสินค้ากับเครื่องจักร", "Product fitment"),
          hint: l("สินค้าใช้กับรุ่นใด", "Which part fits which model"),
        },
        {
          to: "/custom_field_definitions",
          label: l("ฟิลด์เพิ่มเติม", "Custom fields"),
          hint: l("ฟิลด์เสริมในฟอร์ม", "Extra form fields"),
        },
        {
          to: "/approval_rules",
          label: l("กฎการอนุมัติ", "Approval rules"),
          hint: l("ลำดับผู้อนุมัติใบเสนอราคา", "Quotation approvers"),
        },
      ],
    },
    {
      key: "system",
      title: l("ระบบและ D365", "System and D365"),
      links: [
        {
          to: "/erp-integration",
          label: l("ตั้งค่า D365 Test/Prod", "D365 Test/Prod settings"),
          hint: l("การเชื่อมต่อและสภาพแวดล้อม", "Connection and environment"),
        },
        {
          to: CRM_SETTINGS_PATH,
          label: l("ตั้งค่า CRM", "CRM settings"),
          hint: l("ชื่อระบบ ธีม และค่าเริ่มต้น", "Branding and defaults"),
        },
        {
          to: "/import",
          label: l("นำเข้าข้อมูล JSON", "JSON data import"),
          hint: l("นำเข้าข้อมูลจากไฟล์", "Import from a file"),
        },
      ],
    },
  ];
}
