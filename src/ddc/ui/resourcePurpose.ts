import type { Label, ResourceDef } from "../resources/schema";

/** Why each list page exists, shown in its empty state together with the next step. */
const PURPOSE: Record<string, Label> = {
  companies: {
    th: "ทะเบียนลูกค้าของทีมขาย ใช้ค้นหาลูกค้า ดูประวัติ และเริ่มคำขอเปิด SO",
    en: "The sales team's customer register: find customers, see history and start SO requests.",
  },
  leads: {
    th: "รายชื่อผู้สนใจที่ยังไม่เป็นลูกค้า เมื่อพร้อมให้แปลงเป็นลูกค้า",
    en: "Prospects who are not customers yet; convert them when they are ready.",
  },
  products: {
    th: "ข้อมูลหลักสินค้าและรหัส D365 ที่ใช้ในคำขอ SO และแค็ตตาล็อก",
    en: "Product master data and D365 item IDs used by SO requests and the catalog.",
  },
  activities: {
    th: "บันทึกการเข้าพบและการติดต่อลูกค้าของทีมขาย",
    en: "Customer visits and contacts logged by the sales team.",
  },
  action_items: {
    th: "งานติดตามลูกค้าที่ต้องทำต่อหลังการเข้าพบ พร้อมกำหนดเสร็จ",
    en: "Customer follow-ups due after visits, with due dates.",
  },
  rfqs: {
    th: "คำขอราคาชั่วคราวสำหรับ Sales และ Sales Engineer (ไม่ใช่ขั้นตอนเปิด SO)",
    en: "Temporary price requests for Sales and Sales Engineers (not part of the SO flow).",
  },
  quotations: {
    th: "ใบเสนอราคาชั่วคราวสำหรับ Sales และ Sales Engineer (ไม่ใช่ขั้นตอนเปิด SO)",
    en: "Temporary quotations for Sales and Sales Engineers (not part of the SO flow).",
  },
  service_cases: {
    th: "เรื่องร้องเรียนและปัญหาหลังการขายที่ต้องติดตามจนปิดเรื่อง",
    en: "After-sales complaints and issues tracked until closed.",
  },
  dev_projects: {
    th: "โครงการพัฒนาสินค้า OEM/ODM ร่วมกับลูกค้า",
    en: "OEM/ODM product development projects with customers.",
  },
  dealer_networks: {
    th: "ตัวแทนจำหน่ายและเครือข่ายบริการในแต่ละพื้นที่",
    en: "Dealers and service partners per area.",
  },
  customer_fleets: {
    th: "รถตัดอ้อยและเครื่องจักรของลูกค้า (ข้อมูลอ้างอิงจากไฟล์นำเข้า)",
    en: "Customers' harvesters and machines (reference data from imported files).",
  },
  customer_requirements: {
    th: "ความต้องการใบมีดและอะไหล่ของลูกค้า ใช้เตรียมรายการในคำขอ SO",
    en: "Customers' blade and part needs, used to prepare SO request lines.",
  },
  customer_samples: {
    th: "ตัวอย่างสินค้าที่ส่งให้ลูกค้าทดสอบ และผลการทดสอบ",
    en: "Samples sent to customers for trials, with the results.",
  },
  customer_purchase_history: {
    th: "ปริมาณตามฤดูกาลจาก Excel เป็นข้อมูลอ้างอิงเท่านั้น ยอดซื้อจริงดูจาก SO ใน D365",
    en: "Seasonal volumes from Excel, for reference only; real purchases come from D365 SOs.",
  },
  machine_models: {
    th: "รุ่นรถและเครื่องจักรที่ใช้จับคู่อะไหล่ที่ใส่ได้",
    en: "Machine models used to match compatible parts.",
  },
  manufacturers: {
    th: "แบรนด์ผู้ผลิตเครื่องจักร",
    en: "Machine manufacturers and brands.",
  },
  erp_sales_orders: {
    th: "ใบสั่งขายที่อ่านจาก D365 (อ่านอย่างเดียว)",
    en: "Sales orders read from D365 (read-only).",
  },
  erp_deliveries: {
    th: "การส่งสินค้าที่อ่านจาก D365 (อ่านอย่างเดียว)",
    en: "Deliveries read from D365 (read-only).",
  },
  erp_invoices: {
    th: "ใบแจ้งหนี้ที่อ่านจาก D365 (อ่านอย่างเดียว)",
    en: "Invoices read from D365 (read-only).",
  },
  erp_inventory_availability: {
    th: "ยอดสินค้าคงคลังที่อ่านจาก D365 ตามเวลาที่ซิงก์ล่าสุด",
    en: "Stock levels read from D365 as of the last sync.",
  },
  audit_log: {
    th: "ประวัติการแก้ไขข้อมูลในระบบ ใช้ตรวจสอบย้อนหลัง",
    en: "History of data changes, for audits.",
  },
};

/** Purpose of a list page; falls back to a sentence built from its label. */
export function resourcePurpose(def: ResourceDef): Label {
  return (
    PURPOSE[def.name] ?? {
      th: `หน้านี้รวบรวมรายการ${def.label.many.th}ไว้ที่เดียว`,
      en: `This page keeps all ${def.label.many.en.toLowerCase()} in one place.`,
    }
  );
}
