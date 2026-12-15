import { a as e } from "./rolldown-runtime-CWfV2p-C.js";
import {
  Bi as t,
  Hr as n,
  Ii as r,
  It as i,
  Mi as a,
  Na as o,
  Pa as s,
  ai as c,
  ci as l,
  di as u,
  ei as d,
  fi as f,
  g as p,
  gr as m,
  h,
  hi as g,
  ii as ee,
  l as _,
  li as v,
  m as y,
  mi as b,
  ni as x,
  no as S,
  oi as C,
  pi as w,
  ri as T,
  si as E,
  so as D,
  ti as O,
  to as te,
  u as k,
  ui as A,
  yi as ne,
} from "./labels-B-dYs7Pj.js";
import {
  A as j,
  B as M,
  C as N,
  F as re,
  H as P,
  I as F,
  L as ie,
  M as ae,
  N as I,
  P as oe,
  R as se,
  S as L,
  U as ce,
  V as le,
  W as ue,
  _ as R,
  a as z,
  b as B,
  c as V,
  d as de,
  f as H,
  g as U,
  h as W,
  i as G,
  j as fe,
  l as K,
  m as q,
  n as pe,
  o as me,
  p as J,
  r as he,
  s as ge,
  t as _e,
  u as Y,
  v as ve,
  x as X,
  y as Z,
  z as ye,
} from "./register-Csn7qX-y.js";
var be = b(`arrow-left`, [
    [`path`, { d: `m12 19-7-7 7-7`, key: `1l729n` }],
    [`path`, { d: `M19 12H5`, key: `x3x0zl` }],
  ]),
  xe = b(`calendar`, [
    [`path`, { d: `M8 2v4`, key: `1cmpym` }],
    [`path`, { d: `M16 2v4`, key: `4m81vk` }],
    [
      `rect`,
      { width: `18`, height: `18`, x: `3`, y: `4`, rx: `2`, key: `1hopcy` },
    ],
    [`path`, { d: `M3 10h18`, key: `8toen8` }],
  ]),
  Se = b(`store`, [
    [
      `path`,
      { d: `M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5`, key: `slp6dd` },
    ],
    [
      `path`,
      {
        d: `M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244`,
        key: `o0xfot`,
      },
    ],
    [
      `path`,
      { d: `M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05`, key: `wn3emo` },
    ],
  ]),
  Q = e(D(), 1),
  $ = S();
function OrderTable({ rows: e, customer: t, onOpen: n }) {
  let r = q();
  return (0, $.jsxs)(`table`, {
    className: `ff-table`,
    "aria-label": r(`รายการออเดอร์`, `Orders`),
    children: [
      (0, $.jsx)(`thead`, {
        children: (0, $.jsxs)(`tr`, {
          children: [
            (0, $.jsx)(`th`, {
              scope: `col`,
              children: r(`ลูกค้า / ออเดอร์`, `Customer / Order`),
            }),
            (0, $.jsx)(`th`, {
              scope: `col`,
              children: r(`สินค้า / ยอดสั่ง`, `Products / Qty`),
            }),
            (0, $.jsx)(`th`, {
              scope: `col`,
              children: r(`การจัดสรร`, `Allocation`),
            }),
            (0, $.jsx)(`th`, {
              scope: `col`,
              children: r(`จัดซื้อ / จัดส่ง`, `PR / Delivery`),
            }),
            (0, $.jsx)(`th`, {
              scope: `col`,
              children: r(`วันส่งตามสัญญา`, `Promised date`),
            }),
            (0, $.jsx)(`th`, {
              scope: `col`,
              children: r(`ขั้นตอนถัดไป`, `Next step`),
            }),
          ],
        }),
      }),
      (0, $.jsx)(`tbody`, {
        children: e.map((e) => {
          let { record: i, summary: a, short: o, unchecked: s } = e,
            c = i.data,
            { title: l, subtitle: u } = z(c, t(c.companyId), r),
            d = c.lines.length - 1,
            f = !c.promisedDate && c.customerOrder?.deliveryRequest,
            p = G(e, r),
            m = o
              ? r(`จัดสรรไม่ครบ`, `Shortage`)
              : s
                ? r(`รอยืนยันยอด`, `Unconfirmed`)
                : r(`จัดสรรครบ`, `Covered`),
            h = o ? v : s ? le : P,
            g = (a.daysLate ?? 0) > 0;
          return (0, $.jsxs)(
            `tr`,
            {
              children: [
                (0, $.jsxs)(`td`, {
                  children: [
                    (0, $.jsxs)(`button`, {
                      type: `button`,
                      className: `ff-order`,
                      onClick: () => n(i.id),
                      children: [
                        (0, $.jsx)(`span`, { children: l }),
                        (0, $.jsx)(A, { "aria-hidden": `true` }),
                      ],
                    }),
                    (0, $.jsx)(`span`, {
                      className: `ff-sub ff-order-reference`,
                      children: u,
                    }),
                    a.jobStatus === `on_hold` &&
                      (0, $.jsx)(`strong`, {
                        className: `ff-hold`,
                        children: J(`on_hold`, r),
                      }),
                  ],
                }),
                (0, $.jsxs)(`td`, {
                  children: [
                    (0, $.jsxs)(`span`, {
                      className: `ff-product`,
                      children: [
                        c.lines[0].partNumber,
                        d > 0 &&
                          (0, $.jsxs)(`span`, {
                            className: `ff-more-products`,
                            children: [
                              ` `,
                              r(`และอีก ${d} รายการ`, `+ ${d} more`),
                            ],
                          }),
                      ],
                    }),
                    (0, $.jsxs)(`strong`, {
                      className: `ff-ordered`,
                      children: [d > 0 && r(`รวม `, `Total `), me(c.lines, r)],
                    }),
                  ],
                }),
                (0, $.jsx)(`td`, {
                  children: (0, $.jsxs)(`span`, {
                    className: `ff-badge`,
                    "data-state": o ? `short` : s ? `unknown` : `ok`,
                    children: [(0, $.jsx)(h, { "aria-hidden": `true` }), m],
                  }),
                }),
                (0, $.jsxs)(`td`, {
                  children: [
                    (0, $.jsx)(`span`, {
                      className: `ff-sub`,
                      children:
                        c.prStatus === `unassessed`
                          ? r(`ยังไม่ประเมิน PR`, `PR unassessed`)
                          : J(c.prStatus, r),
                    }),
                    (0, $.jsxs)(`span`, {
                      className: `ff-dispatch`,
                      children: [
                        (0, $.jsx)(O, { "aria-hidden": `true` }),
                        J(a.deliveryStatus, r),
                      ],
                    }),
                  ],
                }),
                (0, $.jsxs)(`td`, {
                  children: [
                    f
                      ? (0, $.jsxs)(`span`, {
                          className: `ff-request`,
                          children: [
                            (0, $.jsx)(`span`, {
                              className: `ff-sub`,
                              children: r(
                                `ยังไม่ระบุวันตามสัญญา`,
                                `No promised date`,
                              ),
                            }),
                            r(`ช่วงที่ขอ`, `Requested`),
                            ` `,
                            f,
                          ],
                        })
                      : (0, $.jsxs)(`span`, {
                          className: `ff-due`,
                          "data-late": g,
                          children: [
                            (0, $.jsx)(xe, { "aria-hidden": `true` }),
                            (0, $.jsxs)(`span`, {
                              children: [
                                (0, $.jsxs)(`span`, {
                                  className: `ff-mobile-label`,
                                  children: [
                                    r(`วันส่งตามสัญญา`, `Promised date`),
                                    ` `,
                                  ],
                                }),
                                K(c.promisedDate, r),
                              ],
                            }),
                          ],
                        }),
                    a.finalReceiptDate
                      ? (0, $.jsxs)(`span`, {
                          className: `ff-sub`,
                          children: [
                            r(`ใช้จริง`, `Actual`),
                            ` `,
                            Y(a.actualLeadDays, r),
                          ],
                        })
                      : c.etaDate &&
                        (0, $.jsxs)(`span`, {
                          className: `ff-sub`,
                          children: [`ETA `, K(c.etaDate, r)],
                        }),
                    g &&
                      (0, $.jsxs)(`span`, {
                        className: `ff-late`,
                        children: [r(`ช้า`, `Late by`), ` `, Y(a.daysLate, r)],
                      }),
                  ],
                }),
                (0, $.jsx)(`td`, {
                  children: (0, $.jsxs)(`button`, {
                    type: `button`,
                    className: `ff-next`,
                    onClick: () => n(i.id, p.tab),
                    children: [
                      (0, $.jsx)(`span`, { children: p.label }),
                      (0, $.jsx)(A, { "aria-hidden": `true` }),
                    ],
                  }),
                }),
              ],
            },
            i.id,
          );
        }),
      }),
    ],
  });
}
function RegisterPagination({
  page: e,
  pages: t,
  total: n,
  start: r,
  end: i,
  onPage: a,
}) {
  let o = q();
  return (0, $.jsxs)(`footer`, {
    className: `ff-pagination`,
    children: [
      (0, $.jsxs)(`span`, {
        "aria-live": `polite`,
        children: [
          r,
          `–`,
          i,
          ` `,
          o(`จาก`, `of`),
          ` `,
          n,
          ` `,
          o(`งาน`, n === 1 ? `order` : `orders`),
        ],
      }),
      t > 1 &&
        (0, $.jsxs)(`nav`, {
          "aria-label": o(`หน้ารายการออเดอร์`, `Order pages`),
          children: [
            (0, $.jsx)(`button`, {
              type: `button`,
              disabled: e === 1,
              "aria-label": o(`ก่อนหน้า`, `Previous`),
              onClick: () => a(e - 1),
              children: (0, $.jsx)(u, { "aria-hidden": `true` }),
            }),
            V(e, t).map((t) =>
              (0, $.jsx)(
                `button`,
                {
                  type: `button`,
                  "aria-current": e === t ? `page` : void 0,
                  "aria-label": o(`หน้า`, `Page`) + ` ` + t,
                  onClick: () => a(t),
                  children: t,
                },
                t,
              ),
            ),
            (0, $.jsx)(`button`, {
              type: `button`,
              disabled: e === t,
              "aria-label": o(`ถัดไป`, `Next`),
              onClick: () => a(e + 1),
              children: (0, $.jsx)(A, { "aria-hidden": `true` }),
            }),
          ],
        }),
    ],
  });
}
function OrderProgress({ data: e, summary: t }) {
  let n = q(),
    { deliveryRequest: r, requirements: i } = e.customerOrder ?? {},
    a = e.shipments.length > 0,
    o = e.shipments.reduce(
      (e, t) => (!e || t.shippedDate < e ? t.shippedDate : e),
      null,
    ),
    s = t.deliveryStatus === `delivered`,
    c = s ? 3 : a ? 2 : 1,
    u = [
      { label: n(`รับออเดอร์`, `Order received`), date: e.orderDate, icon: w },
      {
        label: a ? n(`เริ่มจัดส่ง`, `First dispatch`) : J(`not_shipped`, n),
        date: o,
        icon: C,
      },
      {
        label:
          t.deliveryStatus === `partially_received` ||
          t.deliveryStatus === `partially_shipped`
            ? J(t.deliveryStatus, n)
            : n(`กำลังขนส่ง`, `In transit`),
        date: null,
        icon: O,
      },
      { label: J(`delivered`, n), date: t.finalReceiptDate, icon: C },
    ];
  return (0, $.jsxs)(`section`, {
    className: `ff-panel ff-progress`,
    "aria-label": n(`การส่งมอบ`, `Delivery status`),
    children: [
      (0, $.jsx)(`ol`, {
        children: u.map(({ label: e, date: t, icon: r }, i) => {
          let a = s || i < c;
          return (0, $.jsxs)(
            `li`,
            {
              "data-state": a ? `complete` : i === c ? `current` : `pending`,
              "aria-current": i === c ? `step` : void 0,
              children: [
                (0, $.jsx)(`span`, {
                  className: `ff-stage-icon`,
                  children: (0, $.jsx)(a ? w : r, { "aria-hidden": `true` }),
                }),
                (0, $.jsx)(`span`, { children: e }),
                t && (0, $.jsx)(`time`, { dateTime: t, children: K(t, n) }),
              ],
            },
            i,
          );
        }),
      }),
      (0, $.jsxs)(`dl`, {
        className: r ? `ff-with-request` : void 0,
        children: [
          (0, $.jsxs)(`div`, {
            children: [
              (0, $.jsx)(`dt`, {
                children: s
                  ? n(`ใช้เวลาส่งมอบ`, `Delivery time`)
                  : n(`ผ่านมาแล้ว`, `Elapsed`),
              }),
              (0, $.jsx)(`dd`, { children: Y(t.elapsedDays, n) }),
            ],
          }),
          r &&
            (0, $.jsxs)(`div`, {
              className: `ff-request`,
              children: [
                (0, $.jsx)(`dt`, {
                  children: n(`ช่วงส่งที่แจ้ง`, `Requested timing`),
                }),
                (0, $.jsx)(`dd`, { children: r }),
              ],
            }),
          (0, $.jsxs)(`div`, {
            children: [
              (0, $.jsx)(`dt`, {
                children: n(`กำหนดตามสัญญา`, `Promised arrival`),
              }),
              (0, $.jsx)(`dd`, {
                className: t.daysLate && !s ? `ff-overdue` : void 0,
                children: e.promisedDate
                  ? K(e.promisedDate, n)
                  : n(`ยังไม่ยืนยัน`, `Not confirmed`),
              }),
            ],
          }),
          (0, $.jsxs)(`div`, {
            children: [
              (0, $.jsx)(`dt`, {
                children: n(`คาดว่าจะถึง (ETA)`, `Estimated arrival (ETA)`),
              }),
              (0, $.jsx)(`dd`, {
                children: e.etaDate
                  ? K(e.etaDate, n)
                  : n(`รอประเมิน`, `Not estimated`),
              }),
            ],
          }),
        ],
      }),
      i &&
        (0, $.jsxs)(`p`, {
          className: `ff-order-requirements`,
          children: [
            (0, $.jsx)(l, { "aria-hidden": `true` }),
            (0, $.jsxs)(`span`, {
              children: [
                (0, $.jsx)(`strong`, {
                  children: n(
                    `รายละเอียดที่ลูกค้าระบุ`,
                    `Customer requirements`,
                  ),
                }),
                ` `,
                i,
              ],
            }),
          ],
        }),
    ],
  });
}
function totalsByUnit(e, t) {
  let n = new Map();
  return (
    e.forEach((e, t) => {
      let r = j(e),
        i = n.get(r) ?? [];
      (i.push(t), n.set(r, i));
    }),
    Array.from(n, ([n, r]) => {
      let i = e[r[0]].stockAsOf,
        a = new Set(r.map((t) => e[t].partNumber.toLowerCase())),
        o =
          i &&
          a.size === r.length &&
          r.every((t) => e[t].stockAsOf === i && e[t].onHandQty !== null),
        sum = (e) => r.reduce((t, n) => t + Math.round(e(n) * 1e3), 0) / 1e3;
      return {
        unit: n,
        count: r.length,
        orderedQty: sum((t) => e[t].orderedQty),
        onHandQty: o ? sum((t) => e[t].onHandQty) : null,
        shippedQty: sum((e) => t.lines[e].shippedQty),
        receivedQty: sum((e) => t.lines[e].receivedQty),
        toShipQty: sum((e) => t.lines[e].toShipQty),
      };
    })
  );
}
function PartName({ name: e }) {
  let t = e.match(
    /\s+\(?(รอยืนยัน[^()]*|รอระบุ[^()]*|pending confirmation[^()]*)\)?$/iu,
  );
  return t
    ? (0, $.jsxs)($.Fragment, {
        children: [
          e.slice(0, t.index),
          ` `,
          (0, $.jsx)(`span`, { className: `ff-qualifier`, children: t[1] }),
        ],
      })
    : e;
}
function OrderStock({ record: e, summary: t }) {
  let n = q(),
    r = (0, Q.useId)(),
    { lines: i } = e.data,
    [a, o] = (0, Q.useState)(null),
    s = totalsByUnit(i, t),
    c = s.length > 1,
    displayUnit = (e) =>
      e === `blade`
        ? n(`ใบ`, `blades`)
        : /^pcs$/i.test(e)
          ? n(`ชิ้น`, `pcs`)
          : /^sets?$/i.test(e)
            ? n(`ชุด`, `sets`)
            : e,
    l = n(`ยังไม่ทราบ`, `Unknown`),
    u = new Intl.NumberFormat(n(`th-TH`, `en-GB`), {
      maximumFractionDigits: 3,
    }),
    qty = (e) => (e == null ? l : u.format(e)),
    d = [
      [`orderedQty`, n(`สั่งซื้อ`, `Ordered`)],
      [`onHandQty`, n(`คงคลัง`, `On hand`)],
      [`shippedQty`, n(`ส่งแล้ว`, `Shipped`)],
      [`receivedQty`, n(`รับแล้ว`, `Received`)],
      [`toShipQty`, n(`รอส่ง`, `To ship`)],
    ];
  function cells(e) {
    return d.map(([t, n]) =>
      (0, $.jsxs)(
        `td`,
        {
          className:
            t === `toShipQty` && e.toShipQty > 0 ? `ff-to-ship` : void 0,
          children: [
            (0, $.jsx)(`span`, {
              className: `ff-line-label`,
              "aria-hidden": `true`,
              children: n,
            }),
            e[t] === null
              ? (0, $.jsx)(`span`, { "aria-label": l, children: `—` })
              : qty(e[t]),
          ],
        },
        t,
      ),
    );
  }
  return (0, $.jsxs)(`section`, {
    className: `ff-panel ff-stock`,
    "aria-labelledby": r,
    children: [
      (0, $.jsxs)(`header`, {
        children: [
          (0, $.jsx)(`h2`, {
            id: r,
            children: n(`รายการสินค้า`, `Order items`),
          }),
          (0, $.jsx)(`span`, {
            children: c
              ? n(`แยกยอดตามหน่วย`, `Totals by unit`)
              : n(`หน่วยเป็น`, `Unit · `) + displayUnit(s[0]?.unit ?? ``),
          }),
        ],
      }),
      (0, $.jsxs)(`table`, {
        className: `ff-lines`,
        "aria-labelledby": r,
        children: [
          (0, $.jsx)(`thead`, {
            children: (0, $.jsxs)(`tr`, {
              children: [
                (0, $.jsx)(`th`, {
                  scope: `col`,
                  children: n(`สินค้า`, `Product`),
                }),
                d.map(([e, t]) =>
                  (0, $.jsx)(`th`, { scope: `col`, children: t }, e),
                ),
                (0, $.jsx)(`th`, { "aria-hidden": `true` }),
              ],
            }),
          }),
          i.map((e, i) => {
            let s = t.lines[i],
              l = a === e.id,
              u = r + `-` + i;
            return (0, $.jsxs)(
              `tbody`,
              {
                children: [
                  (0, $.jsxs)(`tr`, {
                    className: `ff-stock-row`,
                    children: [
                      (0, $.jsx)(`th`, {
                        scope: `row`,
                        children: (0, $.jsxs)(`button`, {
                          type: `button`,
                          "aria-expanded": l,
                          "aria-controls": l ? u : void 0,
                          onClick: () => o(l ? null : e.id),
                          children: [
                            (0, $.jsx)(PartName, { name: e.partNumber }),
                            c &&
                              (0, $.jsxs)(`span`, {
                                className: `ff-stock-unit`,
                                children: [` `, `· `, displayUnit(j(e))],
                              }),
                          ],
                        }),
                      }),
                      cells({ ...e, ...s }),
                      (0, $.jsx)(`td`, {
                        "aria-hidden": `true`,
                        children: (0, $.jsx)(A, {}),
                      }),
                    ],
                  }),
                  l &&
                    (0, $.jsx)(`tr`, {
                      id: u,
                      className: `ff-breakdown`,
                      children: (0, $.jsx)(`td`, {
                        colSpan: 7,
                        children: (0, $.jsxs)(`dl`, {
                          children: [
                            (0, $.jsx)(U, {
                              label: n(`หน่วย`, `Unit`),
                              value: displayUnit(j(e)),
                            }),
                            (0, $.jsx)(U, {
                              label: n(`สต็อก ณ วันที่`, `Stock as of`),
                              value: K(e.stockAsOf, n),
                            }),
                            (0, $.jsx)(U, {
                              label: n(
                                `คลัง / ตำแหน่งเก็บ`,
                                `Warehouse / stock location`,
                              ),
                              value:
                                e.stockLocation ||
                                n(`ยังไม่ระบุ`, `Not recorded`),
                            }),
                            (0, $.jsx)(U, {
                              label: n(
                                `จำนวนขอซื้อใน PR`,
                                `PR requested quantity`,
                              ),
                              value: qty(e.prQty),
                            }),
                            (0, $.jsx)(U, {
                              label: n(`จัดสรรสะสม`, `Total committed`),
                              value: qty(e.allocatedQty),
                            }),
                            (0, $.jsx)(U, {
                              label: n(
                                `จัดสรรแล้วยังไม่ส่ง`,
                                `Reserved to dispatch`,
                              ),
                              value: qty(s.reservedRemainingQty),
                            }),
                            (0, $.jsx)(U, {
                              label: n(
                                `ยังขาดการจัดสรร`,
                                `Allocation shortage`,
                              ),
                              value: qty(s.shortageQty),
                            }),
                            (0, $.jsx)(U, {
                              label: n(`อยู่ระหว่างขนส่ง`, `In transit`),
                              value: qty(s.inTransitQty),
                            }),
                            (0, $.jsx)(U, {
                              label: n(`ค้างถึงลูกค้า`, `Outstanding receipt`),
                              value: qty(s.toReceiveQty),
                            }),
                          ],
                        }),
                      }),
                    }),
                ],
              },
              e.id,
            );
          }),
          (0, $.jsx)(`tfoot`, {
            children: s.map((e) =>
              (0, $.jsxs)(
                `tr`,
                {
                  children: [
                    (0, $.jsxs)(`th`, {
                      scope: `row`,
                      children: [
                        n(`รวม`, `Total`),
                        ` `,
                        e.count,
                        ` `,
                        n(`รายการ`, e.count === 1 ? `item` : `items`),
                        c && ` · ` + displayUnit(e.unit),
                      ],
                    }),
                    cells(e),
                    (0, $.jsx)(`td`, { "aria-hidden": `true` }),
                  ],
                },
                e.unit,
              ),
            ),
          }),
        ],
      }),
      (0, $.jsxs)(`footer`, {
        children: [
          (0, $.jsx)(`span`, {
            children: i.every((e) => e.onHandQty === null)
              ? n(`— ยังไม่มีข้อมูลสต็อก`, `— Stock not yet recorded`)
              : s.some((e) => e.onHandQty === null)
                ? n(
                    `— ไม่รวมยอดที่ข้อมูลไม่ครบ ตรวจต่างวัน หรือพาร์ทซ้ำ`,
                    `— Incomplete counts, different dates or repeated parts prevent a stock total`,
                  )
                : n(
                    `ยอดคงคลังตามวันที่ตรวจแต่ละพาร์ท`,
                    `Stock as counted on each part’s recorded date`,
                  ),
          }),
          (0, $.jsxs)(`span`, {
            children: [
              n(`อัปเดตโดย`, `Updated by`),
              ` `,
              e.updatedBy,
              ` ·`,
              ` `,
              K(e.updatedAt, n, !0),
            ],
          }),
        ],
      }),
    ],
  });
}
function documentNumber(e) {
  return e && !Z(e) ? e : void 0;
}
function ProductLead({ data: e }) {
  let t = q(),
    n = e.lines[0],
    r = e.lines.length - 1;
  return (0, $.jsxs)(`p`, {
    className: `ff-product-lead`,
    children: [
      (0, $.jsx)(C, { "aria-hidden": `true` }),
      (0, $.jsx)(`span`, { children: n.partNumber }),
      (0, $.jsx)(`strong`, { children: me([n], t) }),
      r > 0 &&
        (0, $.jsxs)(`span`, {
          className: `ff-other-items`,
          children: [
            t(`และอีก`, `and`),
            ` `,
            r,
            ` `,
            t(`รายการ`, r === 1 ? `more item` : `more items`),
          ],
        }),
    ],
  });
}
function OrderInstructions({ data: e }) {
  let t = q(),
    n = e.customerOrder;
  if (!n) return null;
  let r = [
    [t(`ผู้ติดต่อ`, `Contact`), n.contact],
    [t(`PO ลูกค้า`, `Customer PO`), documentNumber(n.customerPoNumber)],
    [
      t(`เลขที่ SO ที่ยืนยันแล้ว`, `Confirmed SO`),
      documentNumber(n.salesOrderNo),
    ],
    [t(`ช่วงส่งที่แจ้ง`, `Requested timing`), n.deliveryRequest],
    [t(`รายละเอียดที่ลูกค้าระบุ`, `Customer requirements`), n.requirements],
    [t(`ขั้นตอนถัดไป`, `Next step`), n.nextStep],
  ].filter(([, e]) => e);
  return r.length
    ? (0, $.jsx)(`dl`, {
        className: `ff-order-instructions`,
        children: r.map(([e, t]) => (0, $.jsx)(U, { label: e, value: t }, e)),
      })
    : null;
}
function OrderDetail({
  record: e,
  company: t,
  actorId: n,
  onBack: r,
  onEdit: s,
  onCheckStock: l,
  initialTab: u,
  onSaved: d,
  refresh: f,
}) {
  let p = q(),
    { data: h } = e,
    g = Z(h.orderNo),
    ee =
      !t.trim() || /^(ลูกค้า|Customer) #\S+$/i.test(t)
        ? p(`ออเดอร์ลูกค้า`, `Customer order`)
        : t,
    _ = h.customerOrder,
    v = documentNumber(_?.customerPoNumber),
    y = documentNumber(_?.salesOrderNo),
    b = `/companies/` + encodeURIComponent(h.companyId) + `/show`,
    x = (0, Q.useRef)(null),
    S = (0, Q.useRef)(null),
    C = (0, Q.useRef)(null),
    w = X(h),
    [T, D] = (0, Q.useState)(``),
    [O, te] = (0, Q.useState)(null),
    [k, A] = (0, Q.useState)(null),
    [ne, j] = (0, Q.useState)(!1),
    N = o({
      queryKey: [`fulfillment-history`, e.id, e.revision, n],
      queryFn: ({ pageParam: t, signal: n }) =>
        ae(`/${e.id}/history${t ? `?before=` + t : ``}`, { signal: n }),
      initialPageParam: null,
      getNextPageParam: (e) => e.nextBefore,
      retry: !1,
    }),
    P = N.data?.pages.flatMap((e) => e.events) ?? [],
    I = P.find((e) => e.action === `pr_approved` || e.action === `pr_rejected`),
    L = p(`ยังไม่ทราบ`, `Unknown`),
    ce = p(`ยังไม่ระบุ`, `Not recorded`);
  async function applyDecision() {
    if (O && !ne) {
      (j(!0), A(null));
      try {
        let t = await ae(`/${e.id}/decision`, {
          method: `POST`,
          body: { expectedRevision: e.revision, decision: O, reason: T.trim() },
        });
        (te(null), D(``), d(t.record));
      } catch (e) {
        A(e instanceof Error ? e : Error(String(e)));
      } finally {
        j(!1);
      }
    }
  }
  let le = w.jobStatus === `on_hold`,
    ue = w.finalReceiptDate ? void 0 : _?.nextStep,
    z =
      h.prStatus === `unassessed` &&
      h.lines.some(
        (e, t) =>
          w.lines[t].toShipQty > 0 &&
          (e.onHandQty === null || e.allocatedQty === null),
      ),
    B =
      u ??
      (h.prStatus === `submitted`
        ? `procurement`
        : w.finalReceiptDate
          ? `delivery`
          : `stock`),
    V = le
      ? { ref: S, label: p(`ดูประวัติงาน`, `View history`) }
      : ue && h.shipments.length
        ? { ref: x, label: p(`ดูการจัดส่ง`, `View delivery`) }
        : ue && ![`unassessed`, `not_required`].includes(h.prStatus)
          ? { ref: C, label: p(`ดูการจัดซื้อ`, `View purchasing`) }
          : null;
  return (0, $.jsxs)(`div`, {
    className: `ff-detail`,
    children: [
      (0, $.jsxs)(`nav`, {
        className: `ff-crumb`,
        "aria-label": p(`เส้นทางการนำทาง`, `Breadcrumb`),
        children: [
          (0, $.jsxs)(`button`, {
            type: `button`,
            "aria-label": p(`กลับทะเบียนงาน`, `Back to register`),
            onClick: r,
            children: [
              (0, $.jsx)(be, { "aria-hidden": `true` }),
              p(`ทะเบียนงาน`, `Order register`),
            ],
          }),
          (0, $.jsx)(`span`, { "aria-hidden": `true`, children: `/` }),
          (0, $.jsx)(`span`, {
            "aria-current": `page`,
            children: p(`รายละเอียดออเดอร์`, `Order details`),
          }),
        ],
      }),
      (0, $.jsxs)(`header`, {
        className: `ff-detail-title`,
        children: [
          (0, $.jsxs)(`div`, {
            children: [
              (0, $.jsxs)(`div`, {
                className: `ff-detail-reference`,
                children: [
                  (0, $.jsx)(`h1`, {
                    children: g
                      ? (0, $.jsx)(a, { to: b, children: ee })
                      : h.orderNo,
                  }),
                  (0, $.jsx)(`span`, {
                    className: `ff-job-status`,
                    "data-status": w.jobStatus,
                    children: J(w.jobStatus, p),
                  }),
                ],
              }),
              g
                ? (0, $.jsx)(ProductLead, { data: h })
                : (0, $.jsxs)(a, {
                    className: `ff-order-company`,
                    to: b,
                    children: [(0, $.jsx)(Se, { "aria-hidden": `true` }), t],
                  }),
              (_?.contact || y || v) &&
                (0, $.jsxs)(`div`, {
                  className: `ff-order-meta`,
                  children: [
                    _?.contact &&
                      (0, $.jsxs)(`span`, {
                        children: [
                          (0, $.jsx)(se, { "aria-hidden": `true` }),
                          p(`ผู้ติดต่อ`, `Contact`),
                          ` `,
                          (0, $.jsx)(`strong`, { children: _.contact }),
                        ],
                      }),
                    v &&
                      (0, $.jsxs)(`span`, {
                        children: [
                          (0, $.jsx)(E, { "aria-hidden": `true` }),
                          p(`PO ลูกค้า`, `Customer PO`),
                          ` `,
                          (0, $.jsx)(`strong`, { children: v }),
                        ],
                      }),
                    y &&
                      (0, $.jsxs)(`span`, {
                        children: [
                          (0, $.jsx)(E, { "aria-hidden": `true` }),
                          p(`เลขที่ SO ที่ยืนยันแล้ว`, `Confirmed SO`),
                          ` `,
                          (0, $.jsx)(`strong`, { children: y }),
                        ],
                      }),
                  ],
                }),
            ],
          }),
          e.canEdit &&
            (0, $.jsxs)(m, {
              type: `button`,
              className: `ff-primary`,
              onClick: s,
              children: [
                (0, $.jsx)(c, { "aria-hidden": `true` }),
                p(`แก้ไขงาน`, `Edit order`),
              ],
            }),
        ],
      }),
      (0, $.jsx)(OrderProgress, { data: h, summary: w }),
      (le || ue || z) &&
        (0, $.jsxs)(`div`, {
          className: `ff-attention`,
          children: [
            (0, $.jsx)(M, { "aria-hidden": `true` }),
            (0, $.jsx)(`p`, {
              children: ue
                ? (0, $.jsxs)($.Fragment, {
                    children: [
                      (0, $.jsx)(`span`, {
                        children: p(`ขั้นตอนถัดไป`, `Next step`),
                      }),
                      ` `,
                      ue,
                    ],
                  })
                : le
                  ? g
                    ? p(
                        `ตรวจสอบเงื่อนไขก่อนดำเนินการต่อ`,
                        `Review the hold before proceeding.`,
                      )
                    : p(`พักงาน`, `On hold`) + (h.notes ? ` · ` + h.notes : ``)
                  : p(
                      `ตรวจสอบสต็อกเพื่อประเมินว่าต้องเปิด PR หรือไม่`,
                      `Check stock to determine whether a PR is needed.`,
                    ),
            }),
            V
              ? (0, $.jsx)(m, {
                  type: `button`,
                  className: `ff-outline`,
                  variant: `outline`,
                  onClick: () => {
                    (V.ref.current?.click(), V.ref.current?.focus());
                  },
                  children: V.label,
                })
              : e.canEdit &&
                z &&
                (0, $.jsx)(m, {
                  type: `button`,
                  className: `ff-outline`,
                  variant: `outline`,
                  onClick: l ?? s,
                  children: p(`ตรวจสอบสต็อก`, `Check stock`),
                }),
          ],
        }),
      (0, $.jsxs)(ie, {
        defaultValue: B,
        children: [
          (0, $.jsxs)(oe, {
            className: `ff-detail-tabs`,
            "aria-label": p(`รายละเอียดออเดอร์`, `Order details`),
            children: [
              (0, $.jsxs)(F, {
                value: `stock`,
                children: [
                  p(`สินค้าและสต็อก`, `Products & stock`),
                  ` (`,
                  h.lines.length,
                  `)`,
                ],
              }),
              (0, $.jsx)(F, {
                value: `procurement`,
                ref: C,
                children: p(`จัดซื้อ PR / PO`, `Purchasing PR / PO`),
              }),
              (0, $.jsx)(F, {
                value: `delivery`,
                ref: x,
                children: p(`การจัดส่ง`, `Delivery`),
              }),
              (0, $.jsx)(F, {
                value: `history`,
                ref: S,
                children: p(`บันทึกและประวัติ`, `Notes & history`),
              }),
            ],
          }),
          (0, $.jsx)(re, {
            value: `stock`,
            children: (0, $.jsx)(OrderStock, { record: e, summary: w }),
          }),
          (0, $.jsx)(re, {
            value: `procurement`,
            children: (0, $.jsxs)(R, {
              title: p(
                `การอนุมัติ PR และสถานะจัดซื้อ`,
                `PR approval and procurement`,
              ),
              children: [
                (0, $.jsxs)(`dl`, {
                  className: `grid grid-cols-2 gap-3 sm:grid-cols-3`,
                  children: [
                    (0, $.jsx)(U, {
                      label: p(`สถานะ PR`, `PR status`),
                      value: J(h.prStatus, p),
                    }),
                    (0, $.jsx)(U, {
                      label: p(`เลขที่ PR`, `PR number`),
                      value: h.prNumber || ce,
                    }),
                    (0, $.jsx)(U, {
                      label: p(`เลขที่ PO`, `PO number`),
                      value: h.poNumber || ce,
                    }),
                  ],
                }),
                I &&
                  [`approved`, `ordered`, `received`, `rejected`].includes(
                    h.prStatus,
                  ) &&
                  (0, $.jsxs)(`p`, {
                    className: `text-sm`,
                    children: [
                      J(I.data.prStatus, p),
                      ` ·`,
                      ` `,
                      I.actor,
                      ` · `,
                      K(I.at, p, !0),
                      I.reason &&
                        (0, $.jsx)(`span`, {
                          className: `block break-words`,
                          children: I.reason,
                        }),
                    ],
                  }),
                ![`unassessed`, `not_required`].includes(h.prStatus) &&
                  (0, $.jsx)(`ul`, {
                    className: `space-y-1 text-sm`,
                    children: h.lines
                      .filter((e) => (e.prQty ?? 0) > 0)
                      .map((e) =>
                        (0, $.jsxs)(
                          `li`,
                          {
                            className: `break-words`,
                            children: [
                              e.partNumber,
                              ` · `,
                              p(`ขอซื้อ`, `Requested`),
                              ` `,
                              (0, $.jsxs)(`strong`, {
                                children: [e.prQty, ` `, e.unit],
                              }),
                            ],
                          },
                          e.id,
                        ),
                      ),
                  }),
                h.prStatus === `submitted` &&
                  (e.canApprove && e.submittedBy !== n
                    ? (0, $.jsxs)(`div`, {
                        className: `space-y-3 border-t pt-3`,
                        children: [
                          (0, $.jsx)(`p`, {
                            className: `text-sm`,
                            children: p(
                              `ตรวจสอบพาร์ท หน่วย และจำนวนขอซื้อด้านบนก่อนลงความเห็น`,
                              `Review the listed parts, units and PR quantities before deciding.`,
                            ),
                          }),
                          O
                            ? (0, $.jsxs)(`form`, {
                                className: `space-y-3`,
                                onSubmit: (e) => {
                                  (e.preventDefault(), applyDecision());
                                },
                                children: [
                                  (0, $.jsx)(W, {
                                    label:
                                      O === `rejected`
                                        ? p(
                                            `เหตุผลที่ปฏิเสธ *`,
                                            `Reason for rejection *`,
                                          )
                                        : p(
                                            `ความเห็นผู้อนุมัติ`,
                                            `Approval note`,
                                          ),
                                    children: (0, $.jsx)(i, {
                                      maxLength: 2e3,
                                      required: O === `rejected`,
                                      value: T,
                                      onChange: (e) => D(e.target.value),
                                    }),
                                  }),
                                  (0, $.jsxs)(`div`, {
                                    className: `flex flex-wrap gap-2`,
                                    children: [
                                      (0, $.jsx)(m, {
                                        disabled:
                                          ne || (O === `rejected` && !T.trim()),
                                        type: `submit`,
                                        children:
                                          O === `approved`
                                            ? p(
                                                `ยืนยันอนุมัติ PR`,
                                                `Confirm PR approval`,
                                              )
                                            : p(
                                                `ยืนยันปฏิเสธ PR`,
                                                `Confirm PR rejection`,
                                              ),
                                      }),
                                      (0, $.jsx)(m, {
                                        disabled: ne,
                                        type: `button`,
                                        variant: `outline`,
                                        onClick: () => {
                                          (te(null), A(null), D(``));
                                        },
                                        children: p(`ยกเลิก`, `Cancel`),
                                      }),
                                    ],
                                  }),
                                ],
                              })
                            : (0, $.jsxs)(`div`, {
                                className: `flex flex-wrap gap-2`,
                                children: [
                                  (0, $.jsx)(m, {
                                    type: `button`,
                                    onClick: () => te(`approved`),
                                    children: p(`อนุมัติ PR`, `Approve PR`),
                                  }),
                                  (0, $.jsx)(m, {
                                    type: `button`,
                                    variant: `outline`,
                                    onClick: () => te(`rejected`),
                                    children: p(`ปฏิเสธ PR`, `Reject PR`),
                                  }),
                                ],
                              }),
                          k &&
                            (0, $.jsxs)(`div`, {
                              role: `alert`,
                              className: `text-destructive`,
                              children: [
                                de(k, p),
                                ` `,
                                (0, $.jsx)(m, {
                                  type: `button`,
                                  variant: `link`,
                                  onClick: f,
                                  children: p(
                                    `อ่านข้อมูลล่าสุด`,
                                    `Refresh order`,
                                  ),
                                }),
                              ],
                            }),
                        ],
                      })
                    : (0, $.jsx)(`p`, {
                        className: `text-sm text-muted-foreground`,
                        children:
                          e.submittedBy === n
                            ? p(
                                `คุณเป็นผู้ส่ง PR นี้ อยู่ระหว่างรอผู้มีสิทธิ์อีกคนอนุมัติ`,
                                `You submitted this PR. An independent approver must decide.`,
                              )
                            : p(
                                `รอผู้มีสิทธิ์อนุมัติ PR`,
                                `Awaiting a decision by an authorized approver.`,
                              ),
                      })),
              ],
            }),
          }),
          (0, $.jsxs)(re, {
            value: `delivery`,
            children: [
              (0, $.jsxs)(R, {
                title: p(
                  `ระยะเวลาถึงลูกค้า (Lead time)`,
                  `Order-to-customer lead time`,
                ),
                children: [
                  (0, $.jsx)(OrderInstructions, { data: h }),
                  (0, $.jsxs)(`dl`, {
                    className: `grid grid-cols-2 gap-4 lg:grid-cols-4`,
                    children: [
                      (0, $.jsx)(U, {
                        label: p(`กำหนดถึงตามสัญญา`, `Promised arrival`),
                        value: K(h.promisedDate, p),
                      }),
                      (0, $.jsx)(U, {
                        label: p(`คาดว่าจะถึงล่าสุด (ETA)`, `Current ETA`),
                        value: K(h.etaDate, p),
                      }),
                      (0, $.jsx)(U, {
                        label: p(
                          `วันที่ลูกค้ารับครบ`,
                          `Final customer receipt`,
                        ),
                        value: w.finalReceiptDate
                          ? K(w.finalReceiptDate, p)
                          : p(`รอลูกค้ารับครบ`, `Awaiting full receipt`),
                      }),
                      (0, $.jsx)(U, {
                        label: p(`เลยกำหนดสัญญา`, `Days past promise`),
                        value: Y(w.daysLate, p),
                      }),
                      (0, $.jsx)(U, {
                        label: p(`ตามสัญญา`, `Planned lead time`),
                        value: Y(w.plannedLeadDays, p),
                      }),
                      (0, $.jsx)(U, {
                        label: p(`คาดการณ์`, `Estimated lead time`),
                        value: Y(w.estimatedLeadDays, p),
                      }),
                      (0, $.jsx)(U, {
                        label: p(`ใช้จริงถึงรับครบ`, `Actual lead time`),
                        value:
                          w.actualLeadDays === null
                            ? p(`รอลูกค้ารับครบ`, `Awaiting full receipt`)
                            : Y(w.actualLeadDays, p),
                      }),
                      (0, $.jsx)(U, {
                        label: p(`เวลาที่ผ่านไป`, `Elapsed time`),
                        value: Y(w.elapsedDays, p),
                      }),
                    ],
                  }),
                  (0, $.jsx)(`p`, {
                    className: `text-xs text-muted-foreground`,
                    children: p(
                      `นับวันปฏิทินจากวันที่รับ Order ตามเวลาไทย ลูกค้ารับครบในวันเดียวกันเท่ากับ 0 วัน`,
                      `Calendar days from order receipt in Bangkok. Same-day delivery in full is 0 days.`,
                    ),
                  }),
                ],
              }),
              (0, $.jsxs)(R, {
                title: p(`รายละเอียดการจัดส่ง`, `Dispatch and receipt records`),
                children: [
                  (0, $.jsx)(`p`, {
                    className: `font-semibold`,
                    children: J(w.deliveryStatus, p),
                  }),
                  h.shipments.length === 0 &&
                    (0, $.jsx)(`p`, {
                      className: `text-sm text-muted-foreground`,
                      children: p(
                        `ยังไม่มีรายการจัดส่ง`,
                        `No dispatches recorded.`,
                      ),
                    }),
                  h.shipments.map((e) => {
                    let t = h.lines.find((t) => t.id === e.lineId);
                    return (0, $.jsxs)(
                      `div`,
                      {
                        className: `grid gap-2 border-t pt-3 text-sm sm:grid-cols-3`,
                        children: [
                          (0, $.jsxs)(`div`, {
                            className: `min-w-0`,
                            children: [
                              (0, $.jsx)(`strong`, {
                                className: `break-all`,
                                children: e.reference,
                              }),
                              (0, $.jsxs)(`p`, {
                                className: `break-words`,
                                children: [
                                  t?.partNumber,
                                  ` · `,
                                  e.quantity,
                                  ` `,
                                  t?.unit,
                                ],
                              }),
                            ],
                          }),
                          (0, $.jsxs)(`p`, {
                            children: [
                              p(`ส่งจริง`, `Dispatched`),
                              ` · `,
                              K(e.shippedDate, p),
                            ],
                          }),
                          (0, $.jsxs)(`p`, {
                            children: [
                              p(`ลูกค้ารับ`, `Customer receipt`),
                              ` ·`,
                              ` `,
                              e.receivedDate
                                ? K(e.receivedDate, p)
                                : p(`รอยืนยัน`, `Unconfirmed`),
                            ],
                          }),
                        ],
                      },
                      e.id,
                    );
                  }),
                ],
              }),
            ],
          }),
          (0, $.jsxs)(re, {
            value: `history`,
            children: [
              (0, $.jsxs)(R, {
                title: p(`บันทึกงาน`, `Order notes`),
                aside: (0, $.jsxs)(`span`, {
                  className: `text-sm text-muted-foreground`,
                  children: [
                    p(`แก้ไขล่าสุดโดย`, `Last updated by`),
                    ` `,
                    e.updatedBy,
                    ` ·`,
                    ` `,
                    K(e.updatedAt, p, !0),
                    ` · v`,
                    e.revision,
                  ],
                }),
                children: [
                  (0, $.jsxs)(`dl`, {
                    className: `grid grid-cols-2 gap-4 lg:grid-cols-4`,
                    children: [
                      (0, $.jsx)(U, {
                        label: p(`สถานะงาน`, `Work stage`),
                        value: J(w.jobStatus, p),
                      }),
                      (0, $.jsx)(U, {
                        label: p(`การส่งมอบ`, `Delivery status`),
                        value: J(w.deliveryStatus, p),
                      }),
                      (0, $.jsx)(U, {
                        label: p(`การจัดซื้อ`, `Procurement`),
                        value: J(h.prStatus, p),
                      }),
                      (0, $.jsx)(U, {
                        label: p(`วันที่รับออเดอร์`, `Order received`),
                        value: K(h.orderDate, p),
                      }),
                    ],
                  }),
                  (0, $.jsx)(OrderInstructions, { data: h }),
                  g
                    ? (0, $.jsxs)(`details`, {
                        className: `ff-origin`,
                        children: [
                          (0, $.jsx)(`summary`, {
                            children: p(
                              `ดูแหล่งที่มาและบันทึกเดิม`,
                              `Source and original notes`,
                            ),
                          }),
                          (0, $.jsxs)(`p`, {
                            children: [
                              p(`รหัสอ้างอิงภายใน`, `Internal reference`),
                              ` · `,
                              h.orderNo,
                            ],
                          }),
                          h.notes && (0, $.jsx)(`p`, { children: h.notes }),
                        ],
                      })
                    : (0, $.jsx)(`p`, {
                        className: `whitespace-pre-wrap break-words border-t pt-3`,
                        children:
                          h.notes || p(`ยังไม่มีบันทึก`, `No notes yet.`),
                      }),
                ],
              }),
              (0, $.jsxs)(R, {
                title: p(`ประวัติการเปลี่ยนแปลง`, `Order history`),
                children: [
                  N.isLoading &&
                    (0, $.jsx)(`p`, {
                      role: `status`,
                      children: p(`กำลังอ่านประวัติ…`, `Loading history…`),
                    }),
                  N.isError &&
                    (0, $.jsxs)(`p`, {
                      role: `alert`,
                      children: [
                        de(N.error, p),
                        ` `,
                        (0, $.jsx)(m, {
                          type: `button`,
                          variant: `link`,
                          onClick: () => void N.refetch(),
                          children: p(`ลองอีกครั้ง`, `Retry`),
                        }),
                      ],
                    }),
                  P.map((e) => {
                    let t = X(e.data),
                      n =
                        e.action === `order_created`
                          ? p(`เปิดงาน`, `Order created`)
                          : e.action === `order_updated`
                            ? p(`ปรับปรุงงาน`, `Order updated`)
                            : J(e.data.prStatus, p);
                    return (0, $.jsxs)(
                      `div`,
                      {
                        className: `grid gap-1 border-t pt-2 text-sm`,
                        children: [
                          (0, $.jsxs)(`div`, {
                            className: `flex flex-wrap gap-x-3`,
                            children: [
                              (0, $.jsxs)(`strong`, {
                                children: [
                                  `v`,
                                  e.revision,
                                  ` · `,
                                  n,
                                  ` · `,
                                  e.actor,
                                ],
                              }),
                              (0, $.jsx)(`span`, { children: K(e.at, p, !0) }),
                            ],
                          }),
                          (0, $.jsxs)(`p`, {
                            children: [
                              J(e.data.prStatus, p),
                              ` ·`,
                              ` `,
                              J(t.jobStatus, p),
                              ` ·`,
                              ` `,
                              J(t.deliveryStatus, p),
                            ],
                          }),
                          e.reason &&
                            (!g || e.action.startsWith(`pr_`)) &&
                            (0, $.jsx)(`p`, {
                              className: `whitespace-pre-wrap break-words`,
                              children: e.reason,
                            }),
                          (0, $.jsxs)(`details`, {
                            children: [
                              (0, $.jsx)(`summary`, {
                                className: `cursor-pointer text-primary`,
                                children: p(
                                  `ดูรายละเอียด ณ เวลาบันทึก`,
                                  `View recorded details`,
                                ),
                              }),
                              (0, $.jsxs)(`div`, {
                                className: `mt-2 space-y-1 text-sm`,
                                children: [
                                  (0, $.jsx)(OrderInstructions, {
                                    data: e.data,
                                  }),
                                  (0, $.jsxs)(`p`, {
                                    children: [
                                      p(`เลขอ้างอิง`, `Reference`),
                                      ` · `,
                                      e.data.orderNo,
                                    ],
                                  }),
                                  e.reason &&
                                    g &&
                                    !e.action.startsWith(`pr_`) &&
                                    (0, $.jsx)(`p`, {
                                      className: `whitespace-pre-wrap break-words`,
                                      children: e.reason,
                                    }),
                                  e.data.notes &&
                                    (0, $.jsx)(`p`, {
                                      className: `whitespace-pre-wrap break-words`,
                                      children: e.data.notes,
                                    }),
                                  (0, $.jsxs)(`p`, {
                                    children: [
                                      `PR · `,
                                      e.data.prNumber || ce,
                                      ` · PO ·`,
                                      ` `,
                                      e.data.poNumber || ce,
                                    ],
                                  }),
                                  (0, $.jsxs)(`p`, {
                                    children: [`ETA · `, K(e.data.etaDate, p)],
                                  }),
                                  e.data.lines.map((e, n) =>
                                    (0, $.jsxs)(
                                      `p`,
                                      {
                                        className: `break-words`,
                                        children: [
                                          e.partNumber,
                                          ` (`,
                                          e.unit,
                                          `) ·`,
                                          ` `,
                                          p(`สั่ง`, `Ordered`),
                                          ` `,
                                          e.orderedQty,
                                          ` · PR`,
                                          ` `,
                                          e.prQty ?? ce,
                                          ` · `,
                                          p(`จัดสรร`, `Committed`),
                                          ` `,
                                          e.allocatedQty ?? L,
                                          ` ·`,
                                          ` `,
                                          p(`ส่ง`, `Dispatched`),
                                          ` `,
                                          t.lines[n].shippedQty,
                                          ` ·`,
                                          ` `,
                                          p(`ลูกค้ารับ`, `Customer receipt`),
                                          ` `,
                                          t.lines[n].receivedQty,
                                        ],
                                      },
                                      e.id,
                                    ),
                                  ),
                                ],
                              }),
                            ],
                          }),
                        ],
                      },
                      e.revision,
                    );
                  }),
                  N.hasNextPage &&
                    (0, $.jsx)(m, {
                      type: `button`,
                      variant: `outline`,
                      size: `sm`,
                      disabled: N.isFetchingNextPage,
                      onClick: () => void N.fetchNextPage(),
                      children: p(`ดูประวัติก่อนหน้า`, `Earlier history`),
                    }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}
var newLine = () => ({
    id: crypto.randomUUID(),
    partNumber: ``,
    unit: ``,
    orderedQty: 0,
    prQty: null,
    allocatedQty: null,
    onHandQty: null,
    stockAsOf: null,
  }),
  newOrder = () => ({
    orderNo: ``,
    companyId: ``,
    orderDate: ``,
    promisedDate: null,
    etaDate: null,
    stage: `open`,
    notes: ``,
    prNumber: ``,
    poNumber: ``,
    prStatus: `unassessed`,
    lines: [newLine()],
    shipments: [],
  }),
  Ce = [
    `unassessed`,
    `not_required`,
    `draft`,
    `submitted`,
    `approved`,
    `rejected`,
    `ordered`,
    `received`,
  ],
  numberOrNull = (e) => (e === `` ? null : Number(e)),
  we = `ff-editor-grid`;
function OrderEditor({
  initial: e,
  focusStock: t = !1,
  source: n,
  companyId: r,
  companyName: a,
  onSaved: o,
  onClose: s,
  reload: c,
}) {
  let l = q(),
    [u, d] = (0, Q.useState)(() => {
      if (e) return structuredClone(e.data);
      let t = { ...newOrder(), companyId: r ?? `` };
      return n
        ? {
            ...t,
            orderNo: n.orderNo,
            customerOrder: { salesOrderNo: n.orderNo },
            companyId: n.companyId,
            lines: n.lines.map((e) => ({ ...newLine(), ...e })),
            notes: `Open SO export ${n.asOf} · open_so_agri_unified_clean.csv · rows ${n.sourceRows.join(`, `)}`,
          }
        : t;
    }),
    [f] = (0, Q.useState)(() => e?.id ?? crypto.randomUUID()),
    [h, g] = (0, Q.useState)(``),
    [_, v] = (0, Q.useState)(``),
    [y, b] = (0, Q.useState)(!1),
    [S, C] = (0, Q.useState)(null),
    [w, T] = (0, Q.useState)(null),
    [E, D] = (0, Q.useState)(!1),
    O = ne(`companies`, {
      pagination: { page: 1, perPage: 200 },
      sort: { field: `name`, order: `ASC` },
      filter: h.trim() ? { q: h.trim() } : {},
    }),
    te = ne(`products`, {
      pagination: { page: 1, perPage: 2e3 },
      sort: { field: `part_number`, order: `ASC` },
    }),
    k = e && ve(e.data.prStatus),
    A = !!e && Z(e.data.orderNo),
    j = t
      ? Math.max(0, e?.data.lines.findIndex((e) => e.onHandQty === null) ?? 0)
      : -1,
    set = (e, t) => {
      (D(!0), d((n) => ({ ...n, [e]: t })));
    },
    customerField = (e, t) => {
      let n = { ...u.customerOrder, [e]: t };
      (t || delete n[e], set(`customerOrder`, n));
    },
    lineField = (e, t) =>
      set(
        `lines`,
        u.lines.map((n) => (n.id === e ? { ...n, ...t } : n)),
      ),
    shipmentField = (e, t) =>
      set(
        `shipments`,
        u.shipments.map((n) => (n.id === e ? { ...n, ...t } : n)),
      ),
    M = e?.data.prStatus,
    re = Ce.filter(
      (e) =>
        e === M ||
        (M ? e !== `approved` && e !== `rejected` && L(M, e) : !ve(e)),
    ),
    P = N();
  function leave(e) {
    (!E ||
      window.confirm(
        l(`ยกเลิกการแก้ไขที่ยังไม่ได้บันทึก?`, `Discard unsaved changes?`),
      )) &&
      e();
  }
  async function save(t) {
    if ((t.preventDefault(), !y)) {
      (C(null), b(!0));
      try {
        let t = B(u);
        o(
          (
            await ae(e ? `/${f}` : ``, {
              method: e ? `PUT` : `POST`,
              body: e
                ? { expectedRevision: e.revision, data: t }
                : { id: f, data: t },
            })
          ).record,
        );
      } catch (e) {
        C(e instanceof Error ? e : Error(String(e)));
      } finally {
        b(!1);
      }
    }
  }
  let F = O.data ?? [],
    ie = _ || a || `#${u.companyId}`;
  return (0, $.jsx)(`form`, {
    onSubmit: save,
    className: `ff-editor space-y-4`,
    "aria-label": l(`แบบฟอร์มงาน`, `Order form`),
    children: (0, $.jsxs)(`fieldset`, {
      disabled: y,
      className: `min-w-0 space-y-4`,
      children: [
        (0, $.jsxs)(`div`, {
          className: `ff-editor-heading`,
          children: [
            (0, $.jsxs)(`div`, {
              children: [
                (0, $.jsx)(`h1`, {
                  className: `text-2xl font-semibold`,
                  children: e
                    ? l(`แก้ไขงาน`, `Edit order`)
                    : l(`เปิดงานใหม่`, `New order`),
                }),
                u.companyId &&
                  (0, $.jsx)(`p`, {
                    children:
                      F.find((e) => String(e.id) === u.companyId)?.name ?? ie,
                  }),
              ],
            }),
            (0, $.jsx)(m, {
              type: `button`,
              variant: `outline`,
              className: `ff-outline`,
              onClick: () => leave(s),
              children: l(`ยกเลิก`, `Cancel`),
            }),
          ],
        }),
        (0, $.jsxs)(R, {
          title: l(`ลูกค้าและคำสั่งซื้อ`, `Customer and order`),
          children: [
            n &&
              (0, $.jsx)(`p`, {
                className: `mb-3 rounded-md bg-muted p-3 text-sm`,
                children: l(
                  `คัดลอกเลขที่ SO ลูกค้า พาร์ท และจำนวนสั่งจากรายงาน ณ ` +
                    n.asOf +
                    ` กรุณาตรวจว่างานยังเปิดอยู่และยืนยันวันที่รับ Order ก่อนบันทึก กำหนดส่งตามไฟล์ดูได้ใน Dashboard`,
                  `Order number, customer, parts and ordered quantities come from the ` +
                    n.asOf +
                    ` export. Confirm the order remains open and enter the actual order receipt date before saving. The original scheduled dispatch is in the dashboard.`,
                ),
              }),
            (0, $.jsxs)(`div`, {
              className: we,
              children: [
                (0, $.jsx)(W, {
                  label: l(`ค้นชื่อลูกค้าใน CRM`, `Search CRM customers`),
                  children: (0, $.jsx)(i, {
                    type: `search`,
                    disabled: k,
                    placeholder: l(
                      `พิมพ์ชื่อเพื่อกรองรายชื่อลูกค้า`,
                      `Filter customer names`,
                    ),
                    value: h,
                    onChange: (e) => g(e.target.value),
                  }),
                }),
                (0, $.jsx)(W, {
                  label: l(`ลูกค้า *`, `Customer *`),
                  children: (0, $.jsxs)(`select`, {
                    required: !0,
                    disabled: k,
                    className: H,
                    value: u.companyId,
                    onChange: (e) => {
                      (v(e.target.selectedOptions[0]?.text ?? ``),
                        set(`companyId`, e.target.value));
                    },
                    children: [
                      (0, $.jsx)(`option`, {
                        value: ``,
                        children: l(`เลือกลูกค้า`, `Select customer`),
                      }),
                      u.companyId &&
                        !F.some((e) => String(e.id) === u.companyId) &&
                        (0, $.jsx)(`option`, {
                          value: u.companyId,
                          children: ie,
                        }),
                      F.map((e) =>
                        (0, $.jsxs)(
                          `option`,
                          {
                            value: String(e.id),
                            children: [String(e.name), ` · #`, e.id],
                          },
                          e.id,
                        ),
                      ),
                    ],
                  }),
                }),
                (0, $.jsx)(W, {
                  label: l(`ผู้ติดต่อของลูกค้า`, `Customer contact`),
                  children: (0, $.jsx)(i, {
                    name: `customerOrder.contact`,
                    maxLength: 160,
                    value: u.customerOrder?.contact ?? ``,
                    onChange: (e) => customerField(`contact`, e.target.value),
                  }),
                }),
              ],
            }),
            O.isError &&
              (0, $.jsxs)(`p`, {
                role: `alert`,
                children: [
                  l(`โหลดรายชื่อลูกค้าไม่สำเร็จ`, `Customer lookup failed`),
                  ` `,
                  (0, $.jsx)(m, {
                    variant: `link`,
                    type: `button`,
                    onClick: () => void O.refetch(),
                    children: l(`ลองอีกครั้ง`, `Retry`),
                  }),
                ],
              }),
            (0, $.jsxs)(`div`, {
              className: we,
              children: [
                (0, $.jsx)(W, {
                  label: l(
                    `เลขที่ใบสั่งซื้อของลูกค้า (PO)`,
                    `Customer purchase order (PO)`,
                  ),
                  children: (0, $.jsx)(i, {
                    name: `customerOrder.customerPoNumber`,
                    maxLength: 160,
                    value: u.customerOrder?.customerPoNumber ?? ``,
                    onChange: (e) =>
                      customerField(`customerPoNumber`, e.target.value),
                  }),
                }),
                (0, $.jsx)(W, {
                  label: l(`เลขที่ใบสั่งขาย (SO)`, `Sales order (SO)`),
                  children: (0, $.jsx)(i, {
                    name: `customerOrder.salesOrderNo`,
                    maxLength: 160,
                    value: u.customerOrder?.salesOrderNo ?? ``,
                    onChange: (e) =>
                      customerField(`salesOrderNo`, e.target.value),
                  }),
                }),
                !A &&
                  (0, $.jsx)(W, {
                    label: l(`เลขที่ Order *`, `Order number *`),
                    children: (0, $.jsx)(i, {
                      required: !0,
                      maxLength: 160,
                      disabled: k,
                      placeholder: l(
                        `เลขอ้างอิงงานใน CRM`,
                        `CRM order reference`,
                      ),
                      value: u.orderNo,
                      onChange: (e) => set(`orderNo`, e.target.value),
                    }),
                  }),
              ],
            }),
            (0, $.jsxs)(`div`, {
              className: `ff-editor-grid ff-editor-request`,
              children: [
                (0, $.jsx)(W, {
                  label: l(`ความต้องการของลูกค้า`, `Customer requirements`),
                  children: (0, $.jsx)(p, {
                    name: `customerOrder.requirements`,
                    maxLength: 1200,
                    placeholder: l(
                      `รุ่น สเปก และเงื่อนไขที่ลูกค้าระบุ`,
                      `Requested models, specifications and conditions`,
                    ),
                    value: u.customerOrder?.requirements ?? ``,
                    onChange: (e) =>
                      customerField(`requirements`, e.target.value),
                  }),
                }),
                (0, $.jsx)(W, {
                  label: l(`กำหนดส่งที่ลูกค้าขอ`, `Customer delivery request`),
                  children: (0, $.jsx)(p, {
                    name: `customerOrder.deliveryRequest`,
                    maxLength: 240,
                    placeholder: l(
                      `วันที่หรือช่วงเวลาที่ขอ วิธีรับ และจุดส่ง`,
                      `Requested date or window, pickup and destination`,
                    ),
                    value: u.customerOrder?.deliveryRequest ?? ``,
                    onChange: (e) =>
                      customerField(`deliveryRequest`, e.target.value),
                  }),
                }),
                (0, $.jsx)(W, {
                  label: l(`สิ่งที่ต้องติดตาม`, `Next action`),
                  children: (0, $.jsx)(p, {
                    name: `customerOrder.nextStep`,
                    maxLength: 800,
                    placeholder: l(
                      `สิ่งที่รอยืนยันและผู้รับผิดชอบ`,
                      `Pending confirmation and who will follow up`,
                    ),
                    value: u.customerOrder?.nextStep ?? ``,
                    onChange: (e) => customerField(`nextStep`, e.target.value),
                  }),
                }),
              ],
            }),
            (0, $.jsxs)(`div`, {
              className: `ff-editor-grid ff-editor-dates`,
              children: [
                (0, $.jsx)(W, {
                  label: l(`วันที่รับ Order *`, `Order received date *`),
                  children: (0, $.jsx)(i, {
                    required: !0,
                    type: `date`,
                    max: P,
                    value: u.orderDate,
                    onChange: (e) => set(`orderDate`, e.target.value),
                  }),
                }),
                (0, $.jsx)(W, {
                  label: l(
                    `กำหนดถึงลูกค้าตามสัญญา`,
                    `Promised customer delivery`,
                  ),
                  children: (0, $.jsx)(i, {
                    type: `date`,
                    min: u.orderDate,
                    value: u.promisedDate ?? ``,
                    onChange: (e) =>
                      set(`promisedDate`, e.target.value || null),
                  }),
                }),
                (0, $.jsx)(W, {
                  label: l(
                    `คาดว่าจะถึงลูกค้าล่าสุด (ETA)`,
                    `Current arrival estimate (ETA)`,
                  ),
                  children: (0, $.jsx)(i, {
                    type: `date`,
                    min: u.orderDate,
                    value: u.etaDate ?? ``,
                    onChange: (e) => set(`etaDate`, e.target.value || null),
                  }),
                }),
                (0, $.jsx)(W, {
                  label: l(`สถานะการทำงาน`, `Work stage`),
                  children: (0, $.jsx)(`select`, {
                    className: H,
                    value: u.stage,
                    onChange: (e) => set(`stage`, e.target.value),
                    children: [`open`, `in_progress`, `on_hold`].map((e) =>
                      (0, $.jsx)(`option`, { value: e, children: J(e, l) }, e),
                    ),
                  }),
                }),
              ],
            }),
            (0, $.jsx)(`p`, {
              className: `text-sm text-muted-foreground`,
              children: l(
                `กรอกวันถึงตามสัญญาเมื่อยืนยันกับลูกค้าแล้ว และระบุ ETA เมื่อมีประมาณการล่าสุด`,
                `Enter the promised arrival date once agreed with the customer. Use ETA for the latest estimate.`,
              ),
            }),
            A
              ? (0, $.jsxs)(`details`, {
                  className: `ff-editor-source`,
                  children: [
                    (0, $.jsx)(`summary`, {
                      children: l(`ข้อมูลอ้างอิงเดิม`, `Original references`),
                    }),
                    (0, $.jsxs)(`p`, {
                      children: [
                        l(`รหัสนำเข้าภายใน`, `Internal import reference`),
                        ` `,
                        (0, $.jsx)(`strong`, { children: u.orderNo }),
                      ],
                    }),
                    u.notes && (0, $.jsx)(`p`, { children: u.notes }),
                  ],
                })
              : (0, $.jsx)(W, {
                  label: l(
                    `บันทึกความคืบหน้า / สาเหตุที่พักงาน`,
                    `Progress notes / hold reason`,
                  ),
                  children: (0, $.jsx)(p, {
                    maxLength: 4e3,
                    value: u.notes,
                    onChange: (e) => set(`notes`, e.target.value),
                  }),
                }),
          ],
        }),
        (0, $.jsxs)(R, {
          title: l(`รายการสั่งซื้อและสต็อก`, `Order lines and stock`),
          aside: (0, $.jsxs)(m, {
            type: `button`,
            size: `sm`,
            variant: `outline`,
            disabled: k,
            onClick: () => set(`lines`, [...u.lines, newLine()]),
            children: [(0, $.jsx)(ee, {}), l(`เพิ่มพาร์ท`, `Add line`)],
          }),
          children: [
            (0, $.jsx)(`p`, {
              className: `text-sm text-muted-foreground`,
              children: l(
                `กรอกตามผลตรวจคลัง ณ วันที่ระบุ ยอดจัดสรรเป็นยอดสะสมที่กันให้งานนี้ รวมจำนวนที่ส่งแล้ว เว้นว่างเมื่อยังไม่ทราบ`,
                `Enter dated warehouse observations. Committed stock includes quantities already dispatched for this order. Leave unknown quantities blank.`,
              ),
            }),
            (0, $.jsx)(`datalist`, {
              id: `fulfillment-parts`,
              children: te.data
                ?.filter((e) => e.part_number)
                .map((e) =>
                  (0, $.jsx)(
                    `option`,
                    {
                      value: String(e.part_number),
                      children: String(e.name ?? ``),
                    },
                    e.id,
                  ),
                ),
            }),
            u.lines.map((e, t) =>
              (0, $.jsxs)(
                `fieldset`,
                {
                  className: `min-w-0 rounded-md border p-3`,
                  children: [
                    (0, $.jsxs)(`legend`, {
                      className: `px-1 text-sm font-semibold`,
                      children: [l(`รายการ`, `Line`), ` `, t + 1],
                    }),
                    (0, $.jsxs)(`div`, {
                      className: we,
                      children: [
                        (0, $.jsx)(W, {
                          label: l(`รหัสพาร์ท *`, `Part number *`),
                          children: (0, $.jsx)(i, {
                            required: !0,
                            list: `fulfillment-parts`,
                            disabled: k,
                            value: e.partNumber,
                            onChange: (t) =>
                              lineField(e.id, { partNumber: t.target.value }),
                          }),
                        }),
                        (0, $.jsx)(W, {
                          label: l(`จำนวนสั่ง *`, `Ordered quantity *`),
                          children: (0, $.jsx)(i, {
                            type: `number`,
                            min: `0`,
                            step: `any`,
                            required: !0,
                            disabled: k,
                            value: e.orderedQty || ``,
                            onChange: (t) =>
                              lineField(e.id, {
                                orderedQty: Number(t.target.value),
                              }),
                          }),
                        }),
                        (0, $.jsx)(W, {
                          label: l(`หน่วย *`, `Unit *`),
                          children: (0, $.jsx)(i, {
                            required: !0,
                            disabled: k,
                            value: e.unit,
                            onChange: (t) =>
                              lineField(e.id, { unit: t.target.value }),
                          }),
                        }),
                        (0, $.jsx)(W, {
                          label: l(`จำนวนขอซื้อใน PR`, `PR requested quantity`),
                          children: (0, $.jsx)(i, {
                            type: `number`,
                            min: `0`,
                            step: `0.001`,
                            max: e.orderedQty || void 0,
                            disabled: k,
                            value: e.prQty ?? ``,
                            onChange: (t) =>
                              lineField(e.id, {
                                prQty: numberOrNull(t.target.value),
                              }),
                          }),
                        }),
                        (0, $.jsx)(W, {
                          label: l(`คงคลังที่ตรวจนับ`, `Warehouse on hand`),
                          children: (0, $.jsx)(i, {
                            autoFocus: t === j,
                            type: `number`,
                            min: `0`,
                            step: `any`,
                            value: e.onHandQty ?? ``,
                            onChange: (t) =>
                              lineField(e.id, {
                                onHandQty: numberOrNull(t.target.value),
                              }),
                          }),
                        }),
                        (0, $.jsx)(W, {
                          label: l(
                            `จัดสรรสะสมให้งานนี้`,
                            `Committed to this order`,
                          ),
                          children: (0, $.jsx)(i, {
                            type: `number`,
                            min: `0`,
                            step: `any`,
                            value: e.allocatedQty ?? ``,
                            onChange: (t) =>
                              lineField(e.id, {
                                allocatedQty: numberOrNull(t.target.value),
                              }),
                          }),
                        }),
                        (0, $.jsx)(W, {
                          label: l(
                            `คลัง / ตำแหน่งเก็บ`,
                            `Warehouse / stock location`,
                          ),
                          children: (0, $.jsx)(i, {
                            maxLength: 160,
                            value: e.stockLocation ?? ``,
                            onChange: (t) =>
                              lineField(e.id, {
                                stockLocation: t.target.value || null,
                              }),
                          }),
                        }),
                        (0, $.jsx)(W, {
                          label: l(`วันที่ตรวจสต็อก`, `Stock observation date`),
                          children: (0, $.jsx)(i, {
                            type: `date`,
                            max: P,
                            required:
                              e.allocatedQty !== null || e.onHandQty !== null,
                            value: e.stockAsOf ?? ``,
                            onChange: (t) =>
                              lineField(e.id, {
                                stockAsOf: t.target.value || null,
                              }),
                          }),
                        }),
                      ],
                    }),
                    u.lines.length > 1 &&
                      !k &&
                      !u.shipments.some((t) => t.lineId === e.id) &&
                      (0, $.jsxs)(m, {
                        className: `mt-2`,
                        type: `button`,
                        size: `sm`,
                        variant: `ghost`,
                        onClick: () =>
                          set(
                            `lines`,
                            u.lines.filter((t) => t.id !== e.id),
                          ),
                        children: [
                          (0, $.jsx)(x, {}),
                          l(`ลบรายการนี้`, `Remove line`),
                        ],
                      }),
                  ],
                },
                e.id,
              ),
            ),
          ],
        }),
        (0, $.jsxs)(R, {
          title: l(
            `ใบขอซื้อและใบสั่งซื้อที่ออกให้ผู้ขาย`,
            `Purchase requisition and supplier PO`,
          ),
          children: [
            (0, $.jsxs)(`div`, {
              className: we,
              children: [
                (0, $.jsx)(W, {
                  label: l(`สถานะ PR`, `PR status`),
                  children: (0, $.jsx)(`select`, {
                    className: H,
                    value: u.prStatus,
                    onChange: (e) => set(`prStatus`, e.target.value),
                    children: re.map((e) =>
                      (0, $.jsx)(`option`, { value: e, children: J(e, l) }, e),
                    ),
                  }),
                }),
                (0, $.jsx)(W, {
                  label: l(`เลขที่ PR`, `PR number`),
                  children: (0, $.jsx)(i, {
                    disabled: k,
                    required: ve(u.prStatus),
                    value: u.prNumber,
                    onChange: (e) => set(`prNumber`, e.target.value),
                  }),
                }),
                (0, $.jsx)(W, {
                  label: l(`เลขที่ PO`, `PO number`),
                  children: (0, $.jsx)(i, {
                    placeholder: l(
                      `เลขที่ PO ที่ออกให้ผู้ขาย`,
                      `PO issued to the supplier`,
                    ),
                    disabled:
                      !!e && [`ordered`, `received`].includes(e.data.prStatus),
                    required: [`ordered`, `received`].includes(u.prStatus),
                    value: u.poNumber,
                    onChange: (e) => set(`poNumber`, e.target.value),
                  }),
                }),
              ],
            }),
            (0, $.jsx)(`p`, {
              className: `text-sm text-muted-foreground`,
              children: l(
                `ระบุจำนวนขอซื้อเฉพาะพาร์ทที่ต้องการในแต่ละบรรทัด บันทึกร่างก่อนส่ง PR ให้ผู้มีสิทธิ์อีกคนอนุมัติ`,
                `Enter a requested quantity on each part you need to purchase. Save a draft before submitting the PR to an independent approver.`,
              ),
            }),
          ],
        }),
        (0, $.jsxs)(R, {
          title: l(
            `การจัดส่งและลูกค้ารับของ`,
            `Dispatch and customer receipts`,
          ),
          aside: (0, $.jsxs)(m, {
            variant: `outline`,
            size: `sm`,
            type: `button`,
            onClick: () =>
              set(`shipments`, [
                ...u.shipments,
                {
                  id: crypto.randomUUID(),
                  lineId: u.lines[0].id,
                  reference: ``,
                  quantity: 0,
                  shippedDate: ``,
                  receivedDate: null,
                },
              ]),
            children: [(0, $.jsx)(ee, {}), l(`เพิ่มเที่ยวส่ง`, `Add dispatch`)],
          }),
          children: [
            !u.shipments.length &&
              (0, $.jsx)(`p`, {
                className: `text-sm text-muted-foreground`,
                children: l(`ยังไม่มีรายการจัดส่ง`, `No dispatches recorded.`),
              }),
            u.shipments.map((e, t) =>
              (0, $.jsxs)(
                `fieldset`,
                {
                  className: `min-w-0 rounded-md border p-3`,
                  children: [
                    (0, $.jsxs)(`legend`, {
                      className: `px-1 text-sm font-semibold`,
                      children: [
                        l(`รายการจัดส่ง`, `Dispatch line`),
                        ` `,
                        t + 1,
                      ],
                    }),
                    (0, $.jsxs)(`div`, {
                      className: we,
                      children: [
                        (0, $.jsx)(W, {
                          label: l(`พาร์ทที่จัดส่ง`, `Order line`),
                          children: (0, $.jsx)(`select`, {
                            className: H,
                            value: e.lineId,
                            onChange: (t) =>
                              shipmentField(e.id, { lineId: t.target.value }),
                            children: u.lines.map((e, t) =>
                              (0, $.jsxs)(
                                `option`,
                                {
                                  value: e.id,
                                  children: [t + 1, ` · `, e.partNumber],
                                },
                                e.id,
                              ),
                            ),
                          }),
                        }),
                        (0, $.jsx)(W, {
                          label: l(
                            `เลขใบส่งของ / Tracking *`,
                            `Dispatch reference / tracking *`,
                          ),
                          children: (0, $.jsx)(i, {
                            required: !0,
                            value: e.reference,
                            onChange: (t) =>
                              shipmentField(e.id, {
                                reference: t.target.value,
                              }),
                          }),
                        }),
                        (0, $.jsx)(W, {
                          label: l(`จำนวนที่ส่ง *`, `Dispatched quantity *`),
                          children: (0, $.jsx)(i, {
                            required: !0,
                            type: `number`,
                            step: `any`,
                            min: `0`,
                            value: e.quantity || ``,
                            onChange: (t) =>
                              shipmentField(e.id, {
                                quantity: Number(t.target.value),
                              }),
                          }),
                        }),
                        (0, $.jsx)(W, {
                          label: l(`วันที่ส่งจริง *`, `Actual dispatch date *`),
                          children: (0, $.jsx)(i, {
                            required: !0,
                            type: `date`,
                            min: u.orderDate,
                            max: P,
                            value: e.shippedDate,
                            onChange: (t) =>
                              shipmentField(e.id, {
                                shippedDate: t.target.value,
                              }),
                          }),
                        }),
                        (0, $.jsx)(W, {
                          label: l(
                            `วันที่ลูกค้ารับจริง`,
                            `Confirmed customer receipt`,
                          ),
                          children: (0, $.jsx)(i, {
                            type: `date`,
                            min: e.shippedDate,
                            max: P,
                            value: e.receivedDate ?? ``,
                            onChange: (t) =>
                              shipmentField(e.id, {
                                receivedDate: t.target.value || null,
                              }),
                          }),
                        }),
                      ],
                    }),
                    (0, $.jsxs)(`div`, {
                      className: `mt-3 flex flex-wrap gap-2`,
                      children: [
                        !e.receivedDate &&
                          e.quantity > 0 &&
                          (0, $.jsx)(m, {
                            type: `button`,
                            variant: `outline`,
                            size: `sm`,
                            onClick: () => T({ id: e.id, qty: `` }),
                            children: l(
                              `แยกจำนวนรับบางส่วน`,
                              `Split for partial receipt`,
                            ),
                          }),
                        (0, $.jsxs)(m, {
                          type: `button`,
                          variant: `ghost`,
                          size: `sm`,
                          onClick: () =>
                            set(
                              `shipments`,
                              u.shipments.filter((t) => t.id !== e.id),
                            ),
                          children: [
                            (0, $.jsx)(x, {}),
                            l(`ลบรายการส่ง`, `Remove dispatch line`),
                          ],
                        }),
                      ],
                    }),
                    w?.id === e.id &&
                      (0, $.jsxs)(`div`, {
                        className: `mt-3 space-y-2`,
                        children: [
                          (0, $.jsx)(W, {
                            label: l(
                              `จำนวนที่จะแยกไปบันทึกรับจริง`,
                              `Quantity to split for receipt`,
                            ),
                            children: (0, $.jsx)(i, {
                              type: `number`,
                              step: `any`,
                              min: `0`,
                              value: w.qty,
                              onChange: (e) => T({ ...w, qty: e.target.value }),
                            }),
                          }),
                          (0, $.jsx)(m, {
                            type: `button`,
                            size: `sm`,
                            variant: `outline`,
                            disabled: !(
                              Number(w.qty) > 0 && Number(w.qty) < e.quantity
                            ),
                            onClick: () => {
                              let n = Number(w.qty),
                                r = [...u.shipments];
                              (r.splice(
                                t,
                                1,
                                {
                                  ...e,
                                  quantity: Number((e.quantity - n).toFixed(6)),
                                },
                                { ...e, id: crypto.randomUUID(), quantity: n },
                              ),
                                set(`shipments`, r),
                                T(null));
                            },
                            children: l(
                              `แยกรายการ แล้วระบุวันที่รับในแถวใหม่`,
                              `Split and enter receipt date on the new line`,
                            ),
                          }),
                        ],
                      }),
                  ],
                },
                e.id,
              ),
            ),
          ],
        }),
        S &&
          (0, $.jsxs)(`div`, {
            className: `space-y-2 text-sm text-destructive`,
            role: `alert`,
            children: [
              de(S, l),
              S instanceof fe &&
                S.status === 409 &&
                e &&
                (0, $.jsx)(m, {
                  type: `button`,
                  variant: `outline`,
                  onClick: () => leave(c),
                  children: l(`เปิดข้อมูลล่าสุด`, `Open latest revision`),
                }),
            ],
          }),
        (0, $.jsx)(m, {
          type: `submit`,
          className: `ff-primary`,
          children: y
            ? l(`กำลังบันทึก…`, `Saving…`)
            : l(`บันทึกงาน`, `Save order`),
        }),
      ],
    }),
  });
}
function total(e) {
  return e.reduce((e, t) => e + Math.round(t * 1e3), 0) / 1e3;
}
function summarizeObservedStock(e) {
  let t = new Map();
  for (let n of e) {
    if (n.onHandQty === null || !n.stockAsOf) continue;
    let e = t.get(n.stockLocation);
    ((!e || n.stockAsOf > e.date) &&
      ((e = { date: n.stockAsOf, values: new Set(), observations: 0 }),
      t.set(n.stockLocation, e)),
      e.date === n.stockAsOf && (e.values.add(n.onHandQty), e.observations++));
  }
  let n = [...t]
    .map(([e, t]) => ({
      location: e,
      date: t.date,
      observations: t.observations,
      conflict: t.values.size > 1,
      quantity: t.values.size === 1 ? [...t.values][0] : null,
    }))
    .sort(
      (e, t) =>
        t.date.localeCompare(e.date) ||
        (e.location ?? ``).localeCompare(t.location ?? ``),
    );
  return {
    locations: n,
    quantity: n.length === 1 ? n[0].quantity : null,
    conflict: n.some((e) => e.conflict),
  };
}
function stockByPart(e, t = N()) {
  let n = new Map();
  for (let { id: r, data: i } of e) {
    let e = X(i, t);
    i.lines.forEach((t, a) => {
      let o = t.partNumber.trim(),
        s = t.unit.trim(),
        c = JSON.stringify([o, s]),
        l = n.get(c);
      l || ((l = { partNumber: o, unit: s, lines: [] }), n.set(c, l));
      let u = e.lines[a];
      l.lines.push({
        orderId: r,
        orderNo: i.orderNo,
        lineId: t.id,
        orderedQty: t.orderedQty,
        toShipQty: u.toShipQty,
        reservedQty: u.reservedRemainingQty,
        shortageQty: u.shortageQty,
        onHandQty: t.onHandQty,
        stockLocation: t.stockLocation?.trim() || null,
        stockAsOf: t.stockAsOf,
      });
    });
  }
  return [...n.entries()]
    .map(([e, { partNumber: t, unit: n, lines: r }]) => {
      let i = r.filter((e) => e.shortageQty !== null && e.reservedQty !== null);
      return {
        key: e,
        partNumber: t,
        unit: n,
        lines: r,
        orderCount: new Set(r.map((e) => e.orderId)).size,
        orderedQty: total(r.map((e) => e.orderedQty)),
        toShipQty: total(r.map((e) => e.toShipQty)),
        reservedKnownQty: i.length ? total(i.map((e) => e.reservedQty)) : null,
        shortageKnownQty: i.length ? total(i.map((e) => e.shortageQty)) : null,
        unknownAllocationLines: r.length - i.length,
        stock: summarizeObservedStock(r),
      };
    })
    .sort(
      (e, t) =>
        e.partNumber.localeCompare(t.partNumber) ||
        e.unit.localeCompare(t.unit),
    );
}
var Te = 15;
function StockByPart({ orders: e, customer: t, onOpen: n }) {
  let r = q(),
    [a, o] = (0, Q.useState)(``),
    [s, c] = (0, Q.useState)(`all`),
    [l, u] = (0, Q.useState)(Te),
    d = (0, Q.useMemo)(() => stockByPart(e), [e]),
    f = a.trim().toLocaleLowerCase(),
    p = new Map(
      e.map(({ id: e, data: n }) => {
        let i =
            t?.(n.companyId) ?? `${r(`ลูกค้า`, `Customer`)} #${n.companyId}`,
          { title: a, subtitle: o } = z(n, i, r);
        return [
          e,
          {
            label: Z(n.orderNo) ? [a, o].join(` · `) : a,
            match: !!f && he(n, i, f),
          },
        ];
      }),
    ),
    h = d.filter((e) =>
      (s === `short` && !(e.shortageKnownQty && e.shortageKnownQty > 0)) ||
      (s === `pending` && !e.unknownAllocationLines) ||
      (s === `check` && !e.stock.conflict)
        ? !1
        : !f ||
          e.partNumber.toLowerCase().includes(f) ||
          e.lines.some(
            (e) =>
              p.get(e.orderId)?.match ||
              e.stockLocation?.toLowerCase().includes(f),
          ),
    ),
    g = r(`ยังไม่ทราบ`, `Unknown`),
    qty = (e) =>
      e === null
        ? g
        : e.toLocaleString(r(`th-TH`, `en-GB`), { maximumFractionDigits: 3 }),
    partiallyKnown = (e, t) =>
      e !== null && t
        ? r(`${qty(e)} ที่ยืนยันแล้ว`, `${qty(e)} confirmed`)
        : qty(e);
  return (0, $.jsxs)(`section`, {
    className: `min-w-0 space-y-4 pt-3`,
    "aria-label": r(`Stock ตามรหัสสินค้า`, `Stock by part number`),
    children: [
      (0, $.jsx)(`p`, {
        className: `text-sm text-muted-foreground`,
        children: r(
          `รวมยอด Order และยอดจัดสรรจากงานที่แสดง แยกตามรหัสสินค้าและหน่วย ยอดตรวจนับใช้รายงานล่าสุดของแต่ละตำแหน่งคลัง`,
          `Order and allocation totals cover the displayed orders by part and unit. Physical counts use the latest report for each warehouse location.`,
        ),
      }),
      (0, $.jsxs)(`div`, {
        className: `grid gap-3 sm:grid-cols-2`,
        children: [
          (0, $.jsx)(W, {
            label: r(
              `ค้นหาด้วยสินค้า ลูกค้า เลขออเดอร์ หรือคลัง`,
              `Find parts by product, customer, order or location`,
            ),
            children: (0, $.jsx)(i, {
              type: `search`,
              value: a,
              onChange: (e) => {
                (o(e.target.value), u(Te));
              },
            }),
          }),
          (0, $.jsx)(W, {
            label: r(`กรองตามสถานะสต็อก`, `Stock filter`),
            children: (0, $.jsxs)(`select`, {
              className: H,
              value: s,
              onChange: (e) => {
                (c(e.target.value), u(Te));
              },
              children: [
                (0, $.jsx)(`option`, {
                  value: `all`,
                  children: r(`ทั้งหมด`, `All parts`),
                }),
                (0, $.jsx)(`option`, {
                  value: `short`,
                  children: r(
                    `ยืนยันว่ายังขาดการจัดสรร`,
                    `Confirmed allocation shortage`,
                  ),
                }),
                (0, $.jsx)(`option`, {
                  value: `pending`,
                  children: r(`รอยืนยันการจัดสรร`, `Allocation unknown`),
                }),
                (0, $.jsx)(`option`, {
                  value: `check`,
                  children: r(
                    `ยอดตรวจนับต้องตรวจสอบ`,
                    `Conflicting physical counts`,
                  ),
                }),
              ],
            }),
          }),
        ],
      }),
      !h.length &&
        (0, $.jsx)(`p`, {
          className: `py-3 text-sm`,
          children: r(
            `ไม่พบสินค้าที่ตรงกับตัวกรอง`,
            `No parts match these filters.`,
          ),
        }),
      h.slice(0, l).map((e) => {
        let t = e.stock.locations,
          i = e.stock.conflict
            ? r(`ยอดขัดกัน · ตรวจสอบ`, `Conflicting counts`)
            : t.length > 1
              ? r(`${t.length} ตำแหน่งคลัง`, `${t.length} locations`)
              : qty(e.stock.quantity);
        return (0, $.jsxs)(
          `article`,
          {
            className: `rounded-md border text-sm`,
            children: [
              (0, $.jsxs)(`div`, {
                className: `px-4 py-3`,
                children: [
                  (0, $.jsxs)(`h3`, {
                    className: `break-all font-semibold`,
                    children: [e.partNumber, ` · `, e.unit],
                  }),
                  (0, $.jsxs)(`dl`, {
                    className: `mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5`,
                    children: [
                      (0, $.jsx)(U, {
                        label: r(`ยอดสั่ง`, `Ordered`),
                        value: qty(e.orderedQty),
                      }),
                      (0, $.jsx)(U, {
                        label: r(`ค้างส่งออก`, `Awaiting dispatch`),
                        value: qty(e.toShipQty),
                      }),
                      (0, $.jsx)(U, {
                        label: r(`จัดสรรแล้วรอส่ง`, `Reserved to dispatch`),
                        value: partiallyKnown(
                          e.reservedKnownQty,
                          e.unknownAllocationLines,
                        ),
                      }),
                      (0, $.jsx)(U, {
                        label: r(`ยังขาดการจัดสรร`, `Allocation shortage`),
                        value: partiallyKnown(
                          e.shortageKnownQty,
                          e.unknownAllocationLines,
                        ),
                      }),
                      (0, $.jsx)(U, {
                        label: r(`ยอดตรวจนับล่าสุด`, `Reported on hand`),
                        value: i,
                      }),
                    ],
                  }),
                  e.unknownAllocationLines > 0 &&
                    (0, $.jsx)(`span`, {
                      className: `mt-3 block text-xs`,
                      children: r(
                        `รอยืนยันการจัดสรรอีก ${e.unknownAllocationLines} บรรทัด`,
                        `Allocation pending on ${e.unknownAllocationLines} line(s)`,
                      ),
                    }),
                ],
              }),
              (0, $.jsxs)(`details`, {
                children: [
                  (0, $.jsxs)(`summary`, {
                    className: `cursor-pointer px-4 pb-3 font-medium`,
                    children: [
                      r(`ดูแหล่งข้อมูลจาก`, `View reports from`),
                      ` `,
                      e.orderCount,
                      ` `,
                      r(`Order`, `order(s)`),
                    ],
                  }),
                  (0, $.jsxs)(`div`, {
                    className: `space-y-4 border-t p-4 text-sm`,
                    children: [
                      !!t.length &&
                        (0, $.jsxs)(`div`, {
                          children: [
                            (0, $.jsx)(`h3`, {
                              className: `font-medium`,
                              children: r(
                                `ยอดตรวจนับล่าสุดแยกตามตำแหน่งคลัง`,
                                `Latest physical count per location`,
                              ),
                            }),
                            (0, $.jsx)(`ul`, {
                              className: `mt-1 space-y-1 text-muted-foreground`,
                              children: t.map((t) =>
                                (0, $.jsxs)(
                                  `li`,
                                  {
                                    children: [
                                      t.location ||
                                        r(
                                          `ไม่ได้ระบุตำแหน่งคลัง`,
                                          `Location unspecified`,
                                        ),
                                      ` `,
                                      `· `,
                                      K(t.date, r),
                                      ` ·`,
                                      ` `,
                                      t.conflict
                                        ? r(
                                            `รายงานวันเดียวกันมียอดต่างกัน`,
                                            `Same-date reports disagree`,
                                          )
                                        : `${qty(t.quantity)} ${e.unit}`,
                                      ` · `,
                                      t.observations,
                                      ` `,
                                      r(`รายการที่รายงาน`, `report(s)`),
                                    ],
                                  },
                                  JSON.stringify(t.location),
                                ),
                              ),
                            }),
                          ],
                        }),
                      e.lines.map((e) =>
                        (0, $.jsxs)(
                          `div`,
                          {
                            className: `grid gap-2 border-t pt-2 sm:grid-cols-[minmax(8rem,1fr)_3fr]`,
                            children: [
                              (0, $.jsx)(`button`, {
                                type: `button`,
                                className: `w-fit max-w-full text-left font-medium text-primary underline underline-offset-2 [overflow-wrap:anywhere]`,
                                onClick: () => n(e.orderId),
                                children: p.get(e.orderId)?.label,
                              }),
                              (0, $.jsxs)(`dl`, {
                                className: `grid grid-cols-2 gap-2 text-xs sm:grid-cols-3`,
                                children: [
                                  (0, $.jsx)(U, {
                                    label: r(
                                      `รอส่ง / จำนวนสั่ง`,
                                      `To dispatch / ordered`,
                                    ),
                                    value:
                                      qty(e.toShipQty) +
                                      ` / ` +
                                      qty(e.orderedQty),
                                  }),
                                  (0, $.jsx)(U, {
                                    label: r(
                                      `ยังขาดการจัดสรร`,
                                      `Allocation shortage`,
                                    ),
                                    value: qty(e.shortageQty),
                                  }),
                                  (0, $.jsx)(U, {
                                    label: r(`ยอดตรวจนับ`, `Reported count`),
                                    value:
                                      e.onHandQty === null
                                        ? g
                                        : `${qty(e.onHandQty)} · ${e.stockLocation || r(`ไม่ระบุคลัง`, `Unspecified location`)} · ${K(e.stockAsOf, r)}`,
                                  }),
                                ],
                              }),
                            ],
                          },
                          JSON.stringify([e.orderId, e.lineId]),
                        ),
                      ),
                    ],
                  }),
                ],
              }),
            ],
          },
          e.key,
        );
      }),
      h.length > l &&
        (0, $.jsxs)(m, {
          type: `button`,
          variant: `outline`,
          onClick: () => u(l + Te),
          children: [
            r(`แสดงสินค้าเพิ่มเติม`, `Show more parts`),
            ` (`,
            h.length - l,
            `)`,
          ],
        }),
    ],
  });
}
var Ee = 5,
  De = [
    [`open`, l, `hold`],
    [`short`, C, `unchecked`],
    [`approval`, E, `prUnknown`],
    [`late`, le, `promiseMissing`],
  ];
function FulfillmentPage() {
  let e = q(),
    i = n(),
    [a, o] = t(),
    c = r(),
    { identity: l, error: u, refetch: p } = g(),
    v = te(),
    b = [`fulfillment-register`, l?.id],
    x = s({
      queryKey: b,
      queryFn: ({ signal: e }) => I(e),
      enabled: !!l,
      retry: !1,
      gcTime: 0,
      refetchInterval: 6e4,
    }),
    [S, C] = (0, Q.useState)(() => {
      let e = c.state?.sourceOrder;
      return e &&
        e.companyId === a.get(`companyId`) &&
        e.lines?.length &&
        !a.has(`order`)
        ? { source: e }
        : null;
    }),
    [w, E] = (0, Q.useState)(``),
    [D, O] = (0, Q.useState)(``),
    [ne, j] = (0, Q.useState)(1),
    M = (0, Q.useRef)(null),
    [N, re] = (0, Q.useState)(`newest`),
    P = a.get(`order`),
    F = a.get(`companyId`);
  function setView(e) {
    let t = new URLSearchParams(a);
    (e === `all` ? t.delete(`status`) : t.set(`status`, e),
      j(1),
      o(t, { replace: !0 }));
  }
  let ie = x.data?.records ?? [],
    ae = [...new Set([...ie.map((e) => e.data.companyId), ...(F ? [F] : [])])],
    oe = ue(
      `companies`,
      { ids: ae.map((e) => (String(Number(e)) === e ? Number(e) : e)) },
      { enabled: ae.length > 0 },
    ),
    se = new Map((oe.data ?? []).map((e) => [String(e.id), String(e.name)])),
    customer = (t) => se.get(t) ?? `${e(`ลูกค้า`, `Customer`)} #${t}`,
    L = ie.find((e) => e.id === P);
  function open(e, t) {
    let n = new URLSearchParams(a);
    (e ? n.set(`order`, e) : n.delete(`order`),
      C(null),
      E(``),
      o(n, { state: t ? { fulfillmentTab: t } : null }),
      window.scrollTo({ top: 0 }));
  }
  function edit(e, t = !1) {
    (E(``), C({ initial: e, focusStock: t }), window.scrollTo({ top: 0 }));
  }
  function saved(t) {
    (v.setQueryData(
      b,
      (e) =>
        e && { ...e, records: [t, ...e.records.filter((e) => e.id !== t.id)] },
    ),
      open(t.id),
      E(e(`บันทึกแล้ว`, `Saved`)),
      v.invalidateQueries({ queryKey: b }));
  }
  let le = e(`ติดตามออเดอร์และการส่งมอบ`, `Order fulfillment`);
  if (u)
    return (0, $.jsxs)(`div`, {
      role: `alert`,
      className: `space-y-2 py-4`,
      children: [
        (0, $.jsx)(`p`, {
          children: e(
            `อ่านบัญชี CRM ปัจจุบันไม่สำเร็จ`,
            `Could not load the current CRM account.`,
          ),
        }),
        (0, $.jsx)(m, {
          type: `button`,
          variant: `outline`,
          onClick: () => void p(),
          children: e(`ลองอีกครั้ง`, `Retry`),
        }),
      ],
    });
  if (x.isPending && !x.data)
    return (0, $.jsx)(`p`, {
      className: `py-6`,
      role: `status`,
      children: e(`กำลังโหลดทะเบียนงาน…`, `Loading the order register…`),
    });
  let R = x.error instanceof fe && [401, 403].includes(x.error.status);
  if (x.isError && (!x.data || R))
    return (0, $.jsxs)(`div`, {
      className: `space-y-3 py-6`,
      children: [
        (0, $.jsx)(`h1`, { children: le }),
        (0, $.jsx)(`p`, { role: `alert`, children: de(x.error, e) }),
        (0, $.jsx)(m, {
          type: `button`,
          onClick: () => {
            x.error instanceof fe && x.error.status === 401
              ? window.location.reload()
              : x.refetch();
          },
          children: e(`ลองอีกครั้ง`, `Retry`),
        }),
      ],
    });
  let z = ie.filter((e) => !F || e.data.companyId === F).map(ge),
    B = {
      all: e(`ทุกสถานะ`, `All statuses`),
      stockMissing: e(`ขาดยอดตรวจนับ`, `Missing stock count`),
      promiseMissing: e(`ยังไม่ระบุวันตามสัญญา`, `No promised date`),
      allocationMissing: e(`ขาดยอดจัดสรร`, `Missing allocation`),
      prUnknown: e(`ยังไม่ประเมิน PR`, `PR unassessed`),
      etaMissing: e(`ยังขาด ETA`, `Missing ETA`),
      approvalGranted: e(
        `อนุมัติ PR แล้วหรือขั้นถัดไป`,
        `PR approved or later`,
      ),
      dispatched: e(`มีการส่งออกแล้ว`, `With a dispatch`),
      open: e(`งานเปิด`, `Open orders`),
      short: e(`จัดสรรไม่ครบ`, `Allocation shortage`),
      unchecked: e(`รอยืนยันยอดจัดสรร`, `Allocation unknown`),
      approval: e(`รออนุมัติ PR`, `Pending PR approval`),
      hold: e(`พักงาน`, `On hold`),
      approved: J(`approved`, e),
      rejected: J(`rejected`, e),
      ordered: J(`ordered`, e),
      received: e(`รับของจากผู้ขายแล้ว`, `Supplier delivery received`),
      partialReceipt: J(`partially_received`, e),
      atRisk: e(`ETA ช้ากว่ากำหนดสัญญา`, `ETA later than promise`),
      late: e(`เกินกำหนดส่ง`, `Overdue`),
      transit: e(`อยู่ระหว่างขนส่ง`, `In transit`),
      complete: e(`ลูกค้ารับครบ`, `Delivered in full`),
    },
    V = D.trim().toLocaleLowerCase(),
    H = a.get(`status`) ?? `all`,
    U = Object.hasOwn(B, H) ? H : `all`,
    W = U !== `all` || !!V,
    count = (e) => z.filter((t) => pe(e, t)).length,
    G = z.filter((e) => {
      let t = e.record.data;
      return (
        pe(U, e) &&
        (!V ||
          he(t, customer(t.companyId), V) ||
          t.lines.some((e) => e.partNumber.toLocaleLowerCase().includes(V)))
      );
    });
  G.sort((e, t) => _e(N, e, t));
  let me = e(`สรุปสต็อกตามพาร์ท`, `Stock and orders by part`),
    Y = Math.max(1, Math.ceil(G.length / Ee)),
    ve = Math.min(Y, ne),
    X = (ve - 1) * Ee,
    Z = new Date(x.dataUpdatedAt);
  return (0, $.jsxs)(`div`, {
    className: `ff-page`,
    children: [
      x.isError &&
        (0, $.jsxs)(`p`, {
          role: `alert`,
          className: `text-sm text-destructive`,
          children: [
            e(
              `รีเฟรชไม่สำเร็จ กำลังแสดงข้อมูลที่อ่านได้ครั้งล่าสุด`,
              `Refresh failed. Showing the last successful read.`,
            ),
            ` `,
            (0, $.jsx)(m, {
              size: `sm`,
              variant: `link`,
              onClick: () => void x.refetch(),
              children: e(`ลองอีกครั้ง`, `Retry`),
            }),
          ],
        }),
      w &&
        (0, $.jsx)(`p`, {
          role: `status`,
          className: `text-sm font-medium`,
          children: w,
        }),
      S && (S.initial || x.data?.permissions.create)
        ? (0, $.jsx)(
            OrderEditor,
            {
              initial: S.initial,
              focusStock: S.focusStock,
              source: S.source,
              companyId: F ?? void 0,
              companyName: S.initial
                ? customer(S.initial.data.companyId)
                : F
                  ? customer(F)
                  : void 0,
              onSaved: saved,
              onClose: () => {
                (C(null), window.scrollTo({ top: 0 }));
              },
              reload: () => {
                (C(null), x.refetch());
              },
            },
            S.initial?.id ?? `create`,
          )
        : L
          ? (0, $.jsx)(
              OrderDetail,
              {
                record: L,
                company: customer(L.data.companyId),
                actorId: x.data.actorId,
                onBack: () => open(null),
                initialTab: c.state?.fulfillmentTab,
                onEdit: () => edit(L),
                onCheckStock: () => edit(L, !0),
                onSaved: saved,
                refresh: () => void x.refetch(),
              },
              L.id + `-` + L.revision,
            )
          : P
            ? (0, $.jsxs)(`div`, {
                className: `space-y-2`,
                children: [
                  (0, $.jsx)(`p`, {
                    role: `status`,
                    children: e(
                      `ไม่พบ Order ที่เปิดได้ด้วยบัญชีนี้`,
                      `This order is unavailable to your account.`,
                    ),
                  }),
                  (0, $.jsx)(m, {
                    type: `button`,
                    onClick: () => open(null),
                    children: e(`กลับทะเบียนงาน`, `Back to register`),
                  }),
                ],
              })
            : (0, $.jsxs)(`div`, {
                className: `ff-register`,
                children: [
                  (0, $.jsxs)(`header`, {
                    className: `ff-heading`,
                    children: [
                      (0, $.jsxs)(`div`, {
                        children: [
                          (0, $.jsx)(`h1`, { children: le }),
                          (0, $.jsxs)(`p`, {
                            children: [
                              e(`อัปเดตล่าสุด`, `Last updated`),
                              ` `,
                              x.dataUpdatedAt
                                ? (0, $.jsxs)(`time`, {
                                    dateTime: Z.toISOString(),
                                    children: [
                                      K(Z.toISOString(), e),
                                      e(` เวลา `, ` at `),
                                      Z.toLocaleTimeString(
                                        e(`th-TH`, `en-GB`),
                                        {
                                          timeZone: `Asia/Bangkok`,
                                          hour: `2-digit`,
                                          minute: `2-digit`,
                                        },
                                      ),
                                      e(` น.`, ``),
                                    ],
                                  })
                                : `—`,
                            ],
                          }),
                        ],
                      }),
                      (0, $.jsxs)(`div`, {
                        className: `ff-actions`,
                        children: [
                          (0, $.jsxs)(`button`, {
                            type: `button`,
                            className: `ff-outline`,
                            "aria-busy": x.isFetching,
                            disabled: x.isFetching,
                            onClick: () => void x.refetch(),
                            children: [
                              (0, $.jsx)(ye, {
                                className: x.isFetching
                                  ? `motion-safe:animate-spin`
                                  : ``,
                                "aria-hidden": `true`,
                              }),
                              e(`รีเฟรช`, `Refresh`),
                            ],
                          }),
                          x.data?.permissions.create &&
                            (0, $.jsxs)(`button`, {
                              type: `button`,
                              className: `ff-primary`,
                              onClick: () => edit(),
                              children: [
                                (0, $.jsx)(ee, { "aria-hidden": `true` }),
                                e(`เปิดงานใหม่`, `New order`),
                              ],
                            }),
                        ],
                      }),
                    ],
                  }),
                  F &&
                    (0, $.jsxs)(`div`, {
                      className: `flex flex-wrap items-center gap-2 text-sm`,
                      children: [
                        (0, $.jsx)(`strong`, { children: customer(F) }),
                        (0, $.jsx)(m, {
                          type: `button`,
                          size: `sm`,
                          variant: `link`,
                          onClick: () => {
                            let e = new URLSearchParams(a);
                            (e.delete(`companyId`), o(e), j(1));
                          },
                          children: e(`ดูทุกลูกค้า`, `Show all customers`),
                        }),
                      ],
                    }),
                  (0, $.jsx)(`div`, {
                    className: `ff-metrics`,
                    children: De.map(([e, t, n]) =>
                      (0, $.jsxs)(
                        `div`,
                        {
                          className: `ff-panel ff-metric-card`,
                          children: [
                            (0, $.jsxs)(`button`, {
                              type: `button`,
                              className: `ff-metric`,
                              "data-metric": e,
                              "aria-pressed": U === e,
                              onClick: () => setView(U === e ? `all` : e),
                              children: [
                                (0, $.jsx)(`span`, {
                                  className: `ff-metric-icon`,
                                  children: (0, $.jsx)(t, {
                                    "aria-hidden": `true`,
                                  }),
                                }),
                                (0, $.jsxs)(`span`, {
                                  children: [
                                    B[e],
                                    (0, $.jsx)(`strong`, {
                                      children: count(e),
                                    }),
                                  ],
                                }),
                              ],
                            }),
                            (0, $.jsxs)(`button`, {
                              type: `button`,
                              className: `ff-related`,
                              "data-metric": n,
                              "aria-pressed": U === n,
                              onClick: () => setView(U === n ? `all` : n),
                              children: [
                                (0, $.jsx)(`span`, { children: B[n] }),
                                (0, $.jsx)(`strong`, { children: count(n) }),
                                (0, $.jsx)(A, { "aria-hidden": `true` }),
                              ],
                            }),
                          ],
                        },
                        e,
                      ),
                    ),
                  }),
                  (0, $.jsxs)(`section`, {
                    className: `ff-panel ff-list`,
                    "aria-labelledby": `ff-list-title`,
                    children: [
                      (0, $.jsxs)(`div`, {
                        className: `ff-toolbar`,
                        children: [
                          (0, $.jsxs)(`div`, {
                            className: `ff-list-title`,
                            children: [
                              (0, $.jsxs)(`div`, {
                                className: `ff-result-summary`,
                                children: [
                                  (0, $.jsxs)(`h2`, {
                                    id: `ff-list-title`,
                                    ref: M,
                                    tabIndex: -1,
                                    children: [
                                      e(`รายการออเดอร์`, `Orders`),
                                      ` `,
                                      (0, $.jsx)(`span`, {
                                        "aria-live": `polite`,
                                        children: W
                                          ? e(
                                              `${G.length} จาก ${z.length}`,
                                              `${G.length} of ${z.length}`,
                                            )
                                          : G.length,
                                      }),
                                    ],
                                  }),
                                  W &&
                                    (0, $.jsxs)(`button`, {
                                      type: `button`,
                                      className: `ff-clear`,
                                      onClick: () => {
                                        (O(``),
                                          setView(`all`),
                                          M.current?.focus({
                                            preventScroll: !0,
                                          }));
                                      },
                                      children: [
                                        (0, $.jsx)(d, {
                                          "aria-hidden": `true`,
                                        }),
                                        e(`ล้างตัวกรอง`, `Clear filters`),
                                      ],
                                    }),
                                ],
                              }),
                              (0, $.jsxs)(_, {
                                children: [
                                  (0, $.jsxs)(h, {
                                    className: `ff-outline`,
                                    "aria-label": me,
                                    children: [
                                      (0, $.jsx)(ce, { "aria-hidden": `true` }),
                                      i ? e(`สรุปสต็อก`, `Stock by part`) : me,
                                    ],
                                  }),
                                  (0, $.jsxs)(k, {
                                    className: `max-h-[88dvh] overflow-y-auto p-4 sm:max-w-4xl sm:p-6`,
                                    children: [
                                      (0, $.jsx)(y, {
                                        className: `pr-9 text-xl font-semibold`,
                                        children: me,
                                      }),
                                      (0, $.jsx)(StockByPart, {
                                        orders: G.map(({ record: e }) => e),
                                        customer,
                                        onOpen: open,
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                            ],
                          }),
                          (0, $.jsxs)(`div`, {
                            className: `ff-filters`,
                            children: [
                              (0, $.jsxs)(`div`, {
                                className: `ff-search`,
                                children: [
                                  (0, $.jsx)(T, { "aria-hidden": `true` }),
                                  (0, $.jsx)(`input`, {
                                    type: `search`,
                                    "aria-label": e(
                                      `ค้นหางาน`,
                                      `Search orders`,
                                    ),
                                    value: D,
                                    placeholder: e(
                                      `ลูกค้า สินค้า หรือเลขเอกสาร`,
                                      `Customer, part or order`,
                                    ),
                                    onChange: (e) => {
                                      (O(e.target.value), j(1));
                                    },
                                  }),
                                ],
                              }),
                              (0, $.jsxs)(`div`, {
                                children: [
                                  (0, $.jsx)(`select`, {
                                    "aria-label": e(
                                      `กรองตามสถานะ`,
                                      `Filter status`,
                                    ),
                                    "data-active": U !== `all`,
                                    value: U,
                                    onChange: (e) => setView(e.target.value),
                                    children: Object.keys(B).map((e) =>
                                      (0, $.jsx)(
                                        `option`,
                                        { value: e, children: B[e] },
                                        e,
                                      ),
                                    ),
                                  }),
                                  (0, $.jsx)(f, { "aria-hidden": `true` }),
                                ],
                              }),
                              (0, $.jsxs)(`div`, {
                                children: [
                                  (0, $.jsxs)(`select`, {
                                    "aria-label": e(
                                      `เรียงลำดับ`,
                                      `Sort orders`,
                                    ),
                                    value: N,
                                    onChange: (e) => {
                                      (re(e.target.value), j(1));
                                    },
                                    children: [
                                      (0, $.jsx)(`option`, {
                                        value: `newest`,
                                        children: e(
                                          `ออเดอร์ใหม่สุดก่อน`,
                                          `Newest first`,
                                        ),
                                      }),
                                      (0, $.jsx)(`option`, {
                                        value: `oldest`,
                                        children: e(
                                          `ออเดอร์เก่าสุดก่อน`,
                                          `Oldest first`,
                                        ),
                                      }),
                                      (0, $.jsx)(`option`, {
                                        value: `due`,
                                        children: e(
                                          `กำหนดส่งใกล้สุด`,
                                          `Earliest due date`,
                                        ),
                                      }),
                                      (0, $.jsx)(`option`, {
                                        value: `updated`,
                                        children: e(
                                          `อัปเดตล่าสุดก่อน`,
                                          `Recently updated`,
                                        ),
                                      }),
                                    ],
                                  }),
                                  (0, $.jsx)(f, { "aria-hidden": `true` }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      }),
                      G.length
                        ? (0, $.jsxs)($.Fragment, {
                            children: [
                              (0, $.jsx)(OrderTable, {
                                rows: G.slice(X, X + Ee),
                                customer,
                                onOpen: open,
                              }),
                              (0, $.jsx)(RegisterPagination, {
                                page: ve,
                                pages: Y,
                                total: G.length,
                                start: X + 1,
                                end: Math.min(X + Ee, G.length),
                                onPage: (e) => {
                                  j(e);
                                  let t = M.current;
                                  t &&
                                    t.getBoundingClientRect().top < 68 &&
                                    (t.focus({ preventScroll: !0 }),
                                    window.scrollTo({
                                      top:
                                        window.scrollY +
                                        t.getBoundingClientRect().top -
                                        88,
                                    }));
                                },
                              }),
                            ],
                          })
                        : (0, $.jsxs)(`div`, {
                            className: `space-y-2 px-5 py-8`,
                            role: `status`,
                            children: [
                              (0, $.jsx)(`h2`, {
                                className: `font-semibold`,
                                children: z.length
                                  ? e(
                                      `ไม่พบงานที่ตรงกับตัวกรอง`,
                                      `No matching orders`,
                                    )
                                  : e(
                                      `ยังไม่มี Order ในทะเบียนนี้`,
                                      `No orders in this register`,
                                    ),
                              }),
                              (0, $.jsx)(`p`, {
                                className: `text-sm text-muted-foreground`,
                                children: z.length
                                  ? e(
                                      `ลองค้นหาด้วยเลขที่เอกสารหรือเปลี่ยนตัวกรอง`,
                                      `Try another reference or change the status filter.`,
                                    )
                                  : e(
                                      `เมื่อบันทึก Order แรก จะแสดงยอดสั่งซื้อและสต็อกที่ตรวจยืนยันสำหรับงานนั้น`,
                                      `The first saved order will show its ordered quantities and confirmed stock observations.`,
                                    ),
                              }),
                            ],
                          }),
                    ],
                  }),
                ],
              }),
    ],
  });
}
export { FulfillmentPage };
