import { expect, it } from "vitest";
import { isAgricultureItem } from "./agricultureScope";

it.each([
  "สเตอร์แพ็คชุด DDC 3in1 DR/W125/110i LED(428)-36T,14T,106L(H)",
  "สเตอร์หน้า ดอกบัว DREAM-14T ชุบแข็ง",
  "สเตอร์หลัง เพชร ไฮคาร์บอน DREAM-35T",
])("leaves out the motorcycle item %s", (name) => {
  expect(isAgricultureItem(name)).toBe(false);
});

it.each([
  "เฟืองรถตัดอ้อย จอห์นเดียร์ 11T มีฮับ ชุบEDP",
  "SPROCKET JOHN DEERE-17 T WITH HUB",
  "ใบมีดตัดโคนอ้อย 90x260x5mm 16°",
  "ใบมีดตัดหญ้า 14 นิ้ว",
])("keeps the agriculture item %s", (name) => {
  expect(isAgricultureItem(name)).toBe(true);
});
