/**
 * DDC sells motorcycle sprockets through the same D365 company. Their item names
 * start with front, rear or set sprocket; agricultural gears use other words.
 */
const motorcycleSprocket = /^สเตอร์\s*(หน้า|หลัง|แพ็ค)/;

export function isAgricultureItem(itemName: string): boolean {
  return !motorcycleSprocket.test(itemName.normalize("NFC").trim());
}
