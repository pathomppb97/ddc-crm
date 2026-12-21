import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Camera,
  Clock,
  ClipboardList,
  FlaskConical,
  Gauge,
  Receipt,
  Tractor,
  Users,
  Wrench,
} from "lucide-react";
import type { C360Tab } from "./c360Model";

export const C360_TAB_META: Record<
  C360Tab,
  { th: string; en: string; icon: LucideIcon }
> = {
  requests: { th: "คำขอ/SO", en: "Requests/SO", icon: ClipboardList },
  forecast: {
    th: "Forecast vs Actual",
    en: "Forecast vs Actual",
    icon: BarChart3,
  },
  timeline: { th: "ประวัติเข้าพบ", en: "Visits", icon: Clock },
  contacts: { th: "ผู้ติดต่อ", en: "Contacts", icon: Users },
  fleet: { th: "รถตัดอ้อย", en: "Harvesters", icon: Tractor },
  requirements: { th: "ความต้องการใบมีด", en: "Blade needs", icon: Wrench },
  samples: { th: "ตัวอย่าง/ทดสอบ", en: "Samples/tests", icon: FlaskConical },
  purchases: { th: "ประวัติซื้อ", en: "Purchases", icon: Receipt },
  capacity: { th: "การใช้งาน", en: "Capacity", icon: Gauge },
  photos: { th: "รูปถ่าย", en: "Photos", icon: Camera },
};
