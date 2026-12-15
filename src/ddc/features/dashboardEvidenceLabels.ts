type Wording = readonly [thai: string, english: string];

export interface SourceDefinition {
  key: string;
  name: Wording;
  empty: Wording;
}

export const evidenceSources: SourceDefinition[] = [
  {
    key: "companies",
    name: ["ลูกค้า", "Customers"],
    empty: [
      "เพิ่มบัญชีลูกค้าเพื่อเชื่อมงานขายและ Order",
      "Create a customer account to link sales and orders.",
    ],
  },
  {
    key: "contacts",
    name: ["ผู้ติดต่อ", "Contacts"],
    empty: [
      "เพิ่มผู้ติดต่อและเชื่อมกับบัญชีลูกค้า",
      "Add a contact and link their customer account.",
    ],
  },
  {
    key: "activities",
    name: ["กิจกรรมและการเข้าพบ", "Activities and visits"],
    empty: [
      "บันทึกการเข้าพบพร้อมลูกค้าและวันที่",
      "Record a visit with its customer and date.",
    ],
  },
  {
    key: "action_items",
    name: ["งานติดตาม", "Follow-up actions"],
    empty: [
      "บันทึกงานติดตามพร้อมผู้รับผิดชอบและวันครบกำหนด",
      "Record a follow-up with an owner and due date.",
    ],
  },
  {
    key: "customer_requirements",
    name: ["ความต้องการลูกค้าจากต้นฉบับ", "Source customer requirements"],
    empty: [
      "ตรวจสอบต้นฉบับความต้องการลูกค้า",
      "Review the source customer requirements.",
    ],
  },
  {
    key: "customer_samples",
    name: ["ตัวอย่างทดสอบจากต้นฉบับ", "Source sample records"],
    empty: [
      "ตรวจสอบหลักฐานตัวอย่างและวันที่ทดสอบ",
      "Review the sample and test-date evidence.",
    ],
  },
  {
    key: "customer_fleets",
    name: ["รถในทะเบียนต้นฉบับ", "Source fleet records"],
    empty: [
      "ตรวจสอบต้นฉบับรถที่ลูกค้าใช้งาน",
      "Review the source customer fleet records.",
    ],
  },
  {
    key: "customer_purchase_history",
    name: [
      "ปริมาณซื้อตามฤดูจาก Excel",
      "Seasonal purchase quantities from Excel",
    ],
    empty: [
      "ตรวจสอบปริมาณและฤดูตามบันทึกต้นทาง",
      "Review quantities and seasons in the source workbook.",
    ],
  },
  {
    key: "products",
    name: ["พาร์ท", "Parts"],
    empty: [
      "บันทึกรหัสพาร์ทเพื่อใช้ค้นหาใน Order",
      "Record part numbers for order entry.",
    ],
  },
  {
    key: "product_specifications",
    name: ["สเปกพาร์ท", "Part specifications"],
    empty: [
      "บันทึกสเปกจากเอกสารวิศวกรรมที่ยืนยันได้",
      "Record specifications from verified engineering documents.",
    ],
  },
  {
    key: "machine_models",
    name: ["รุ่นเครื่องจักร", "Machine models"],
    empty: [
      "ตรวจสอบรุ่นเครื่องจักรในทะเบียน",
      "Review machine models in the register.",
    ],
  },
  {
    key: "product_machine_applications",
    name: ["การใช้งานพาร์ทกับรุ่นเครื่อง", "Part-to-machine applications"],
    empty: [
      "เชื่อมพาร์ทกับรุ่นเครื่องตามหลักฐาน",
      "Link parts to machines using verified evidence.",
    ],
  },
  {
    key: "leads",
    name: ["ลูกค้าเป้าหมาย", "Leads"],
    empty: [
      "บันทึก Lead ที่ทีมได้รับจริง",
      "Record a lead received by the team.",
    ],
  },
  {
    key: "deals",
    name: ["โอกาสการขาย", "Opportunities"],
    empty: [
      "บันทึกโอกาสการขายและลูกค้าที่เกี่ยวข้อง",
      "Record an opportunity and its customer.",
    ],
  },
  {
    key: "rfqs",
    name: ["ใบขอเสนอราคา (RFQ)", "Requests for quotation"],
    empty: [
      "บันทึก RFQ เมื่อได้รับคำขอจากลูกค้า",
      "Record an RFQ when a customer requests pricing.",
    ],
  },
  {
    key: "quotations",
    name: ["ใบเสนอราคา", "Quotations"],
    empty: [
      "บันทึกใบเสนอราคาที่ออกให้ลูกค้า",
      "Record issued customer quotations.",
    ],
  },
  {
    key: "fulfillment",
    name: ["Order ที่ทีมติดตามใน CRM", "CRM fulfillment orders"],
    empty: [
      "เปิดงานจาก Order ที่ยืนยันแล้ว พร้อมพาร์ท หน่วย และจำนวนจริง",
      "Enter a confirmed order with its parts, units and quantities.",
    ],
  },
  {
    key: "customer_source_rows",
    name: ["แถวต้นทางข้อมูลลูกค้า", "Customer source rows"],
    empty: [
      "ตรวจสอบแถวในไฟล์ลูกค้าต้นทาง",
      "Review the source customer workbook.",
    ],
  },
  {
    key: "document_references",
    name: ["เอกสารอ้างอิง", "Document references"],
    empty: [
      "เชื่อมเอกสารอ้างอิงของพาร์ทหรืองาน",
      "Attach a reference for the part or job.",
    ],
  },
  {
    key: "manufacturers",
    name: ["ผู้ผลิต", "Manufacturers"],
    empty: ["ตรวจสอบทะเบียนผู้ผลิต", "Review the manufacturer register."],
  },
  {
    key: "dev_projects",
    name: ["โครงการพัฒนาผลิตภัณฑ์", "Development projects"],
    empty: [
      "บันทึกโครงการที่เริ่มดำเนินการ",
      "Record an active development project.",
    ],
  },
  {
    key: "service_cases",
    name: ["งานบริการ", "Service cases"],
    empty: [
      "บันทึกงานบริการเมื่อได้รับแจ้ง",
      "Record a service case when one is reported.",
    ],
  },
  {
    key: "dealer_networks",
    name: ["เครือข่ายผู้แทนจำหน่าย", "Dealer networks"],
    empty: ["ตรวจทะเบียนเครือข่ายตัวแทน", "Review the dealer register."],
  },
  {
    key: "tasks",
    name: ["งานที่มอบหมาย", "Assigned tasks"],
    empty: ["บันทึกงานและผู้รับผิดชอบ", "Record a task and its owner."],
  },
  {
    key: "rfq_items",
    name: ["รายการพาร์ทใน RFQ", "RFQ lines"],
    empty: ["ระบุพาร์ทและจำนวนใน RFQ", "Add parts and quantities to the RFQ."],
  },
  {
    key: "quotation_items",
    name: ["รายการในใบเสนอราคา", "Quotation lines"],
    empty: ["ระบุรายการในใบเสนอราคา", "Add lines to a quotation."],
  },
  {
    key: "product_revisions",
    name: ["ฉบับแก้ไขพาร์ท", "Part revisions"],
    empty: [
      "บันทึก Revision ตามเอกสารควบคุม",
      "Record the revision from the controlled document.",
    ],
  },
  {
    key: "customer_part_usage",
    name: ["การใช้พาร์ทของลูกค้า", "Customer part usage"],
    empty: [
      "บันทึกการใช้พาร์ทที่พบหน้างาน",
      "Record part usage observed on a customer visit.",
    ],
  },
  {
    key: "customer_capacity_profiles",
    name: ["กำลังการผลิตที่บันทึกหน้างาน", "Field capacity profiles"],
    empty: [
      "บันทึกข้อมูลกำลังผลิตจากการเข้าพบ",
      "Record capacity during a customer visit.",
    ],
  },
];

export interface MetricDefinition {
  key: string;
  name: Wording;
  base: Wording;
  missing?: Wording;
  route?: string;
}

export const fulfillmentCoverage: MetricDefinition[] = [
  {
    key: "ordersPromised",
    name: ["Order ที่มีวันกำหนดถึงตามสัญญา", "Orders with a promised arrival"],
    base: ["Order", "orders"],
    missing: [
      "ยืนยันวันที่ส่งถึงกับลูกค้า",
      "Confirm the promised arrival date with the customer.",
    ],
    route: "/fulfillment?status=promiseMissing",
  },
  {
    key: "stockObserved",
    name: ["บรรทัดพาร์ทที่บันทึกยอดคงคลัง", "Lines with an on-hand count"],
    base: ["บรรทัดพาร์ท", "order lines"],
    missing: [
      "บันทึกยอดที่ตรวจนับและวันที่ตรวจ",
      "Enter the physical count and observation date.",
    ],
    route: "/fulfillment?status=stockMissing",
  },
  {
    key: "allocationKnown",
    name: [
      "บรรทัดพาร์ทที่ยืนยันยอดจัดสรร",
      "Lines with a confirmed allocation",
    ],
    base: ["บรรทัดพาร์ท", "order lines"],
    missing: [
      "ระบุยอดจัดสรรสะสมให้ Order",
      "Enter the quantity committed to the order.",
    ],
    route: "/fulfillment?status=allocationMissing",
  },
  {
    key: "prAssessed",
    name: [
      "Order ที่ประเมินความจำเป็นต้องเปิด PR",
      "Orders assessed for purchasing",
    ],
    base: ["Order", "orders"],
    missing: ["ระบุว่าต้องเปิด PR หรือไม่", "Record whether a PR is needed."],
    route: "/fulfillment?status=prUnknown",
  },
  {
    key: "etaKnown",
    name: ["Order ที่มีวันคาดว่าจะถึงลูกค้า", "Orders with a customer ETA"],
    base: ["Order", "orders"],
    missing: [
      "ระบุวันที่คาดว่าจะถึงจากแผนจัดส่ง",
      "Enter the expected arrival date from the delivery plan.",
    ],
    route: "/fulfillment?status=etaMissing",
  },
];

export const activityCoverage: MetricDefinition[] = [
  {
    key: "specificationsLinked",
    name: [
      "รายการสเปกที่เชื่อมพาร์ทได้",
      "Specification rows linked to a part",
    ],
    base: ["รายการสเปก", "specification rows"],
    missing: [
      "ตรวจรหัสพาร์ทในรายการสเปก",
      "Check the part reference on specification rows.",
    ],
  },
  {
    key: "visitsDated",
    name: ["การเข้าพบ/ประชุมที่มีวันที่", "Dated visits and meetings"],
    base: ["การเข้าพบและประชุม", "visits and meetings"],
    missing: [
      "ตรวจวันที่เริ่มต้นของกิจกรรม",
      "Review the activity start date.",
    ],
  },
  {
    key: "actionsLinked",
    name: ["งานติดตามที่เชื่อมลูกค้า", "Follow-ups linked to a customer"],
    base: ["งานติดตาม", "follow-ups"],
    missing: [
      "ตรวจว่างานนั้นเกี่ยวข้องกับลูกค้ารายใด",
      "Check which customer the action concerns.",
    ],
  },
  {
    key: "actionsDated",
    name: ["งานติดตามที่มีวันครบกำหนด", "Follow-ups with a due date"],
    base: ["งานติดตาม", "follow-ups"],
    missing: [
      "ตรวจวันครบกำหนดกับผู้รับผิดชอบ",
      "Confirm the due date with the owner.",
    ],
  },
  {
    key: "requirementsLinked",
    name: [
      "ความต้องการที่เชื่อมกับลูกค้า",
      "Requirements linked to a customer",
    ],
    base: ["รายการความต้องการ", "requirement rows"],
    missing: [
      "ตรวจรหัสลูกค้าเทียบกับต้นฉบับ",
      "Verify the customer reference against the source.",
    ],
  },
  {
    key: "historyLinked",
    name: [
      "ปริมาณซื้อตามฤดูที่เชื่อมลูกค้า",
      "Seasonal quantity rows linked to a customer",
    ],
    base: ["แถวจาก Excel", "workbook rows"],
    missing: [
      "ตรวจรหัสลูกค้าของแถวประวัติตามฤดู",
      "Check the customer reference on the seasonal record.",
    ],
  },
  {
    key: "companiesWithOwner",
    name: [
      "ลูกค้าที่ระบุผู้รับผิดชอบการขาย",
      "Customers with a recorded sales owner",
    ],
    base: ["ลูกค้า", "customers"],
    missing: [
      "ให้หัวหน้าฝ่ายขายตรวจและมอบหมายบัญชี เพื่อให้เจ้าของเห็นเอกสารในรายงานส่วนตัว",
      "Ask the sales manager to confirm account ownership for own-scope reports.",
    ],
  },
  {
    key: "companiesGrouped",
    name: ["ลูกค้าที่ระบุกลุ่ม", "Customers with a recorded group"],
    base: ["ลูกค้า", "customers"],
  },
  {
    key: "customersWithContacts",
    name: ["ลูกค้าที่มีผู้ติดต่อ", "Customers with a contact"],
    base: ["ลูกค้า", "customers"],
  },
  {
    key: "customersWithVisits",
    name: [
      "ลูกค้าที่มีการเข้าพบ/ประชุมแล้วเสร็จและระบุวันที่",
      "Customers with a dated, completed visit or meeting",
    ],
    base: ["ลูกค้า", "customers"],
  },
  {
    key: "historyQuantityRecorded",
    name: [
      "ประวัติตามฤดูที่มีข้อมูลจำนวน",
      "Seasonal rows with a recorded quantity",
    ],
    base: ["แถวจาก Excel", "workbook rows"],
  },
  {
    key: "productsWithSpecs",
    name: ["พาร์ทที่เชื่อมรายการสเปก", "Parts with a specification record"],
    base: ["พาร์ท", "parts"],
  },
  {
    key: "productsWithApplications",
    name: [
      "พาร์ทที่เชื่อมการใช้งานกับรุ่นเครื่อง",
      "Parts with a machine application record",
    ],
    base: ["พาร์ท", "parts"],
  },
  {
    key: "productsWithRevisions",
    name: ["พาร์ทที่มีรายการ Revision", "Parts with a revision record"],
    base: ["พาร์ท", "parts"],
  },
  {
    key: "documentsLinkedToRecords",
    name: [
      "เอกสารที่เชื่อมถึงรายการต้นทางใน CRM",
      "Document references with a matching CRM record",
    ],
    base: ["รายการอ้างอิง", "reference rows"],
    missing: [
      "ตรวจประเภทและรหัสของรายการที่อ้างอิง",
      "Check the referenced record type and ID.",
    ],
  },
  {
    key: "documentsWithLinks",
    name: ["เอกสารอ้างอิงที่ระบุลิงก์", "Document references with a link"],
    base: ["รายการอ้างอิง", "reference rows"],
  },
];
