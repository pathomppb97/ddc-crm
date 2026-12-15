import { a as e, r as t } from "./rolldown-runtime-CWfV2p-C.js";
import {
  $n as n,
  Bt as r,
  Cr as i,
  Gr as a,
  Jt as o,
  Kn as s,
  Kr as c,
  M as l,
  Pa as u,
  Sr as d,
  Wt as f,
  Yt as p,
  b as m,
  bi as h,
  br as g,
  c as v,
  i as y,
  in as b,
  ln as x,
  mi as S,
  no as C,
  s as w,
  so as T,
  to as E,
  tr as D,
  un as ee,
  ur as te,
  v as O,
  vi as k,
  vr as A,
  wr as j,
  x as ne,
  xr as re,
  y as ie,
} from "./labels-B-dYs7Pj.js";
var M = e(T(), 1),
  useGetMany = (e, t, n = {}) => {
    let { ids: r, meta: i } = t,
      a = h(),
      o = E(),
      {
        onError: s = noop,
        onSuccess: c = noop,
        onSettled: l = noop,
        enabled: d,
        ...f
      } = n,
      p = k(c),
      m = k(s),
      g = k(l),
      v = u({
        queryKey: [
          e,
          `getMany`,
          { ids: !r || r.length === 0 ? [] : r.map((e) => String(e)), meta: i },
        ],
        queryFn: (t) =>
          !r || r.length === 0
            ? Promise.resolve([])
            : a
                .getMany(e, {
                  ids: r,
                  meta: i,
                  signal: a.supportAbortSignal === !0 ? t.signal : void 0,
                })
                .then(({ data: e }) => e),
        placeholderData: () => {
          let t =
            !r || r.length === 0
              ? []
              : r.map((t) =>
                  o.getQueryData([e, `getOne`, { id: String(t), meta: i }]),
                );
          if (!t.some((e) => e === void 0)) return t;
        },
        retry: !1,
        enabled: d ?? r != null,
        ...f,
      }),
      y = (0, M.useRef)(i),
      b = (0, M.useRef)(e);
    return (
      (0, M.useEffect)(() => {
        y.current = i;
      }, [i]),
      (0, M.useEffect)(() => {
        b.current = e;
      }, [e]),
      (0, M.useEffect)(() => {
        v.data === void 0 ||
          v.error != null ||
          v.isFetching ||
          (v.data.forEach((e) => {
            o.setQueryData(
              [b.current, `getOne`, { id: String(e.id), meta: y.current }],
              (t) => t ?? e,
            );
          }),
          p(v.data));
      }, [o, p, v.data, v.error, v.isFetching]),
      (0, M.useEffect)(() => {
        v.error == null || v.isFetching || m(v.error);
      }, [m, v.error, v.isFetching]),
      (0, M.useEffect)(() => {
        v.status === `pending` || v.isFetching || g(v.data, v.error);
      }, [g, v.data, v.error, v.status, v.isFetching]),
      v
    );
  },
  noop = () => void 0,
  N = S(`boxes`, [
    [
      `path`,
      {
        d: `M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z`,
        key: `lc1i9w`,
      },
    ],
    [`path`, { d: `m7 16.5-4.74-2.85`, key: `1o9zyk` }],
    [`path`, { d: `m7 16.5 5-3`, key: `va8pkn` }],
    [`path`, { d: `M7 16.5v5.17`, key: `jnp8gn` }],
    [
      `path`,
      {
        d: `M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z`,
        key: `8zsnat`,
      },
    ],
    [`path`, { d: `m17 16.5-5-3`, key: `8arw3v` }],
    [`path`, { d: `m17 16.5 4.74-2.85`, key: `8rfmw` }],
    [`path`, { d: `M17 16.5v5.17`, key: `k6z78m` }],
    [
      `path`,
      {
        d: `M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z`,
        key: `1xygjf`,
      },
    ],
    [`path`, { d: `M12 8 7.26 5.15`, key: `1vbdud` }],
    [`path`, { d: `m12 8 4.74-2.85`, key: `3rx089` }],
    [`path`, { d: `M12 13.5V8`, key: `1io7kd` }],
  ]),
  P = S(`circle-check`, [
    [`circle`, { cx: `12`, cy: `12`, r: `10`, key: `1mglay` }],
    [`path`, { d: `m9 12 2 2 4-4`, key: `dzmm74` }],
  ]),
  F = S(`clock`, [
    [`path`, { d: `M12 6v6l4 2`, key: `mmk7yg` }],
    [`circle`, { cx: `12`, cy: `12`, r: `10`, key: `1mglay` }],
  ]),
  I = S(`info`, [
    [`circle`, { cx: `12`, cy: `12`, r: `10`, key: `1mglay` }],
    [`path`, { d: `M12 16v-4`, key: `1dtifu` }],
    [`path`, { d: `M12 8h.01`, key: `e9boi3` }],
  ]),
  L = S(`refresh-cw`, [
    [
      `path`,
      {
        d: `M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8`,
        key: `v9h5vc`,
      },
    ],
    [`path`, { d: `M21 3v5h-5`, key: `1q7to0` }],
    [
      `path`,
      {
        d: `M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16`,
        key: `3uifl3`,
      },
    ],
    [`path`, { d: `M8 16H3v5`, key: `1cv678` }],
  ]),
  ae = S(`user-round`, [
    [`circle`, { cx: `12`, cy: `8`, r: `5`, key: `1hypcn` }],
    [`path`, { d: `M20 21a8 8 0 0 0-16 0`, key: `rfgkzh` }],
  ]),
  oe = M.createContext(void 0);
function useTabsRootContext() {
  let e = M.useContext(oe);
  if (e === void 0) throw Error(d(64));
  return e;
}
var se = `data-activation-direction`,
  ce = { tabActivationDirection: (e) => ({ [se]: e }) },
  R = C(),
  z = M.forwardRef(function TabsRoot(e, t) {
    let {
        className: n,
        defaultValue: s = 0,
        onValueChange: c,
        orientation: l = `horizontal`,
        render: u,
        value: d,
        style: p,
        ...m
      } = e,
      h = e.defaultValue !== void 0,
      g = M.useRef([]),
      [v, y] = M.useState(() => new Map()),
      [x, S] = ne({ controlled: d, default: s, name: `Tabs`, state: `value` }),
      C = d !== void 0,
      [w, T] = M.useState(() => new Map()),
      E = M.useRef(void 0),
      D = M.useCallback((e) => findTabElement(w, e), [w]),
      [ee, te] = M.useState(() => ({
        previousValue: x,
        tabActivationDirection: `none`,
      })),
      { previousValue: O, tabActivationDirection: k } = ee,
      A = k,
      re = !1;
    O !== x &&
      ((A = computeActivationDirection(O, x, l, w)),
      (re = O != null && x != null && D(x) == null));
    let N = re ? O : x,
      P = O !== N || k !== A;
    i(() => {
      P && te({ previousValue: N, tabActivationDirection: A });
    }, [N, P, A]);
    let F = j((e, t) => {
        ((t.activationDirection = computeActivationDirection(x, e, l, w)),
          c?.(e, t),
          !t.isCanceled && S(() => e));
      }),
      I = j((e, t) => {
        c?.(e, b(t, void 0, void 0, { activationDirection: `none` }));
      }),
      L = j(
        (e, t) => (
          y((n) => {
            let r = new Map(n);
            return (r.set(e, t), r);
          }),
          () => {
            y((n) => {
              if (n.get(e) !== t) return n;
              let r = new Map(n);
              return (r.delete(e), r);
            });
          }
        ),
      ),
      ae = M.useCallback((e) => v.get(e), [v]),
      se = M.useCallback(
        (e) => {
          for (let t of w.values()) if (e === t.value) return t.id;
        },
        [w],
      ),
      z = M.useMemo(
        () => ({
          getTabElementBySelectedValue: D,
          getTabIdByPanelValue: se,
          getTabPanelIdByValue: ae,
          onValueChange: F,
          orientation: l,
          registerMountedTabPanel: L,
          setTabMap: T,
          tabActivationDirection: A,
          value: x,
        }),
        [D, se, ae, F, l, L, T, A, x],
      ),
      B = M.useMemo(() => {
        for (let e of w.values()) if (e.value === x) return e;
      }, [w, x]),
      le = M.useMemo(() => {
        for (let e of w.values()) if (!e.disabled) return e.value;
      }, [w]),
      V = M.useRef(!h),
      ue = M.useRef(s),
      de = M.useRef(h),
      fe = M.useRef(!1);
    i(() => {
      if (C) return;
      function commitAutomaticValueChange(e, t) {
        (S(() => e),
          te({ previousValue: e, tabActivationDirection: `none` }),
          I(e, t),
          (V.current = !1));
      }
      if (w.size === 0) {
        fe.current &&
          x !== null &&
          !E.current?.isConnected &&
          commitAutomaticValueChange(null, o);
        return;
      }
      ((fe.current = !0), (E.current = w.keys().next().value));
      let e = B?.disabled,
        t = B == null && x !== null;
      if (
        (!e && x === ue.current && (de.current = !1),
        de.current && e && x === ue.current)
      )
        return;
      let n = V.current;
      if (e || t) {
        let t = le ?? null;
        if (x === t) {
          V.current = !1;
          return;
        }
        let i = o;
        (n ? (i = f) : e && (i = r), commitAutomaticValueChange(t, i));
      } else n && B != null && (I(x, f), (V.current = !1));
    }, [le, C, I, B, S, w, x]);
    let pe = a(`div`, e, {
      state: { orientation: l, tabActivationDirection: A },
      ref: t,
      props: m,
      stateAttributesMapping: ce,
    });
    return (0, R.jsx)(oe.Provider, {
      value: z,
      children: (0, R.jsx)(ie, { elementsRef: g, children: pe }),
    });
  });
function findTabElement(e, t) {
  for (let [n, r] of e.entries()) if (t === r.value) return n;
  return null;
}
function computeActivationDirection(e, t, n, r) {
  if (e == null || t == null) return `none`;
  let [i, a, o] =
      n === `horizontal` ? [`left`, `left`, `right`] : [`top`, `up`, `down`],
    s = findTabElement(r, e),
    c = findTabElement(r, t);
  if (s == null || c == null)
    return s !== c &&
      (typeof e == `number` || typeof e == `string`) &&
      typeof e == typeof t
      ? t > e
        ? o
        : a
      : `none`;
  let l = s.getBoundingClientRect()[i],
    u = c.getBoundingClientRect()[i];
  return u < l ? a : u > l ? o : `none`;
}
var B = M.createContext(void 0);
function useTabsListContext() {
  let e = M.useContext(B);
  if (e === void 0) throw Error(d(65));
  return e;
}
var le = M.forwardRef(function TabsTab(e, t) {
    let {
        className: r,
        disabled: o = !1,
        render: s,
        value: c,
        id: l,
        nativeButton: u = !0,
        style: d,
        ...f
      } = e,
      {
        value: m,
        getTabPanelIdByValue: h,
        onValueChange: y,
        orientation: x,
        tabActivationDirection: S,
      } = useTabsRootContext(),
      {
        activateOnFocus: C,
        registerTabResizeObserverElement: w,
        tabsListElement: T,
      } = useTabsListContext(),
      { highlightedIndex: E, onHighlightedIndexChange: ee } = re(),
      k = te(l),
      ne = M.useMemo(() => ({ disabled: o, id: k, value: c }), [o, k, c]),
      { compositeProps: ie, compositeRef: N, index: P } = O({ metadata: ne }),
      F = c === m,
      I = M.useRef(!1),
      L = M.useRef(null),
      ae = j((e) => {
        (L.current?.(), (L.current = e ? w(e) : null));
      });
    i(() => {
      if (I.current) {
        I.current = !1;
        return;
      }
      if (!(F && P > -1 && E !== P)) return;
      let e = T;
      if (e != null) {
        let t = n(g(e));
        if (t && D(e, t)) return;
      }
      o || ee(P);
    }, [F, P, E, ee, o, T]);
    let { getButtonProps: oe, buttonRef: se } = A({
        disabled: o,
        native: u,
        focusableWhenDisabled: !0,
      }),
      R = h(c),
      z = M.useRef(!1),
      B = M.useRef(!1);
    function activate(e) {
      y(c, b(p, e.nativeEvent, void 0, { activationDirection: `none` }));
    }
    function onClick(e) {
      F || o || activate(e);
    }
    function onFocus(e) {
      F || o || (C && (!z.current || B.current) && activate(e));
    }
    function onPointerDown(e) {
      if (F || o) return;
      ((z.current = !0), (B.current = e.button === 0));
      let t = g(e.currentTarget);
      function handlePointerEnd() {
        ((z.current = !1),
          (B.current = !1),
          t.removeEventListener(`pointerup`, handlePointerEnd),
          t.removeEventListener(`pointercancel`, handlePointerEnd));
      }
      (t.addEventListener(`pointerup`, handlePointerEnd),
        t.addEventListener(`pointercancel`, handlePointerEnd));
    }
    return a(`button`, e, {
      state: {
        disabled: o,
        active: F,
        orientation: x,
        tabActivationDirection: S,
      },
      ref: [t, se, N, ae],
      props: [
        ie,
        {
          role: `tab`,
          "aria-controls": R,
          "aria-selected": F,
          id: k,
          onClick,
          onFocus,
          onPointerDown,
          [v]: F ? `` : void 0,
          onKeyDownCapture() {
            I.current = !0;
          },
        },
        f,
        oe,
      ],
      stateAttributesMapping: ce,
    });
  }),
  V = `data-index`,
  ue = { ...ce, ...s },
  de = M.forwardRef(function TabsPanel(e, t) {
    let {
        className: n,
        value: r,
        render: o,
        keepMounted: s = !1,
        style: c,
        ...u
      } = e,
      {
        value: d,
        getTabIdByPanelValue: f,
        orientation: p,
        tabActivationDirection: h,
        registerMountedTabPanel: g,
      } = useTabsRootContext(),
      v = te(),
      { ref: y, index: b } = m(),
      S = r === d,
      { mounted: C, transitionStatus: w, setMounted: T } = x(S),
      E = !C,
      D = f(r),
      O = {
        hidden: E,
        orientation: p,
        tabActivationDirection: h,
        transitionStatus: w,
      },
      k = M.useRef(null),
      A = a(`div`, e, {
        state: O,
        ref: [t, y, k],
        props: [
          {
            "aria-labelledby": D,
            hidden: E,
            id: v,
            role: `tabpanel`,
            tabIndex: S ? 0 : -1,
            inert: l(!S),
            [V]: b,
          },
          u,
        ],
        stateAttributesMapping: ue,
      });
    return (
      ee({
        open: S,
        ref: k,
        onComplete() {
          S || T(!1);
        },
      }),
      i(() => {
        if (!(v == null || (E && !s))) return g(r, v);
      }, [E, s, r, v, g]),
      s || C ? A : null
    );
  }),
  fe = M.forwardRef(function TabsList(e, t) {
    let {
        activateOnFocus: n = !1,
        className: r,
        loopFocus: a = !0,
        render: o,
        style: s,
        ...l
      } = e,
      {
        orientation: u,
        setTabMap: d,
        tabActivationDirection: f,
      } = useTabsRootContext(),
      [p, m] = M.useState(0),
      [h, g] = M.useState(null),
      v = M.useRef(new Set()),
      y = M.useRef(new Set()),
      b = M.useRef(null);
    i(() => {
      if (typeof ResizeObserver > `u`) return;
      let e = new ResizeObserver(() => {
        v.current.forEach((e) => {
          e();
        });
      });
      return (
        (b.current = e),
        h && e.observe(h),
        y.current.forEach((t) => {
          e.observe(t);
        }),
        () => {
          (e.disconnect(), (b.current = null));
        }
      );
    }, [h]);
    let x = j(
        (e) => (
          v.current.add(e),
          () => {
            v.current.delete(e);
          }
        ),
      ),
      S = j(
        (e) => (
          y.current.add(e),
          b.current?.observe(e),
          () => {
            (y.current.delete(e), b.current?.unobserve(e));
          }
        ),
      ),
      C = { orientation: u, tabActivationDirection: f },
      T = {
        "aria-orientation": u === `vertical` ? `vertical` : void 0,
        role: `tablist`,
      },
      E = M.useMemo(
        () => ({
          activateOnFocus: n,
          registerIndicatorUpdateListener: x,
          registerTabResizeObserverElement: S,
          tabsListElement: h,
        }),
        [n, x, S, h],
      );
    return (0, R.jsx)(B.Provider, {
      value: E,
      children: (0, R.jsx)(w, {
        render: o,
        className: r,
        style: s,
        state: C,
        refs: [t, g],
        props: [T, l],
        stateAttributesMapping: ce,
        highlightedIndex: p,
        enableHomeAndEndKeys: !0,
        loopFocus: a,
        orientation: u,
        onHighlightedIndexChange: m,
        onMapChange: d,
        disabledIndices: c,
      }),
    });
  }),
  RegisterError = class extends Error {
    status;
    code;
    constructor(e, t, n) {
      (super(t), (this.status = e), (this.code = n));
    }
  };
async function fulfillmentRequest(e, t = {}) {
  let n = await fetch(`/api/crm/fulfillment${e}`, {
      method: t.method ?? `GET`,
      credentials: `same-origin`,
      cache: `no-store`,
      signal: t.signal,
      headers: {
        Accept: `application/json`,
        ...(t.body && { "Content-Type": `application/json` }),
      },
      body: t.body ? JSON.stringify(t.body) : void 0,
    }),
    r = await n.json().catch(() => null);
  if (!n.ok || !r)
    throw new RegisterError(n.status, r?.error || `HTTP ${n.status}`, r?.code);
  return r;
}
async function readRegister(e) {
  let t = await fulfillmentRequest(``, { signal: e }),
    n = new Map(t.records.map((e) => [e.id, e])),
    r = new Set(),
    i = t.nextAfter;
  for (; i;) {
    if (r.has(i)) throw Error(`Repeated order cursor`);
    r.add(i);
    let t = await fulfillmentRequest(`?after=${encodeURIComponent(i)}`, {
      signal: e,
    });
    for (let e of t.records) n.set(e.id, e);
    i = t.nextAfter;
  }
  return {
    ...t,
    records: [...n.values()].sort((e, t) =>
      t.updatedAt.localeCompare(e.updatedAt),
    ),
    nextAfter: null,
  };
}
function summarizeSalesPeriod(e) {
  let t = new Set(),
    n = new Set(),
    r = new Set(),
    i = new Map(),
    a = 0,
    o = 0,
    s = 0,
    c = 0,
    l = 0,
    u = 0;
  for (let d of e) {
    let e = Math.round(d.valueExVat * 100);
    d.kind === `open_order`
      ? (a++,
        t.add(d.orderNo),
        d.openQty !== null &&
          i.set(d.unit, (i.get(d.unit) ?? 0) + Math.round(d.openQty * 1e3)),
        d.valuation === `estimated_price` ? (u += e) : (l += e))
      : ((c += e),
        d.kind === `invoice`
          ? (o++, n.add(d.documentNo))
          : (s++, r.add(d.documentNo)));
  }
  return {
    openOrderCount: t.size,
    openLineCount: a,
    invoiceCount: n.size,
    creditNoteCount: r.size,
    invoiceLineCount: o,
    creditLineCount: s,
    netInvoicedExVat: c / 100,
    openVerifiedValue: l / 100,
    openEstimatedValue: u / 100,
    openQtyByUnit: Object.fromEntries([...i].map(([e, t]) => [e, t / 1e3])),
  };
}
var pe = [
  `businessModelId`,
  `salesChannelId`,
  `territoryId`,
  `country`,
  `salesId`,
  `lifecycleStatusId`,
  `categoryId`,
];
function overlaps(e, t, n) {
  return n !== null && t >= n.from && e <= n.to;
}
function sourceRange(e, t) {
  if (!e.access[t]) return null;
  if (e.coverage) return e.coverage[t];
  let n = e.rows
    .filter((e) => (e.kind === `open_order`) == (t === `orders`))
    .map((e) => e.date)
    .sort();
  return n.length ? { from: n[0], to: n[n.length - 1] } : null;
}
function indexOfMonth(e) {
  return Number(e.slice(0, 4)) * 12 + Number(e.slice(5, 7)) - 1;
}
function monthStart(e) {
  return (
    String(Math.floor(e / 12)).padStart(4, `0`) +
    `-` +
    String((e % 12) + 1).padStart(2, `0`) +
    `-01`
  );
}
function monthEnd(e) {
  let t = Math.floor(e / 12),
    n = (e % 12) + 1,
    r = t % 4 == 0 && (t % 100 != 0 || t % 400 == 0),
    i = n === 2 ? (r ? 29 : 28) : [4, 6, 9, 11].includes(n) ? 30 : 31;
  return monthStart(e).slice(0, 8) + String(i);
}
var max = (e, t) => (e > t ? e : t),
  min = (e, t) => (e < t ? e : t);
function validDay(e) {
  if (!e || !/^\d{4}-\d{2}-\d{2}$/.test(e)) return !1;
  let t = new Date(e + `T00:00:00Z`);
  return Number.isFinite(t.valueOf()) && t.toISOString().slice(0, 10) === e;
}
function lineItemUnit({ unit: e, partNumber: t }) {
  let n = e.trim().toLowerCase();
  return n === `pcs` && t.trim().startsWith(`ใบมีด`)
    ? `blade`
    : n === `pcs` || n === `set`
      ? n
      : e.trim();
}
function summarizeLineOrders(e, t) {
  let n = new Map(),
    r = 0;
  for (let t of e ?? []) {
    r += t.lines.length;
    for (let e of t.lines) {
      let t = lineItemUnit(e);
      n.set(t, (n.get(t) ?? 0) + Math.round(e.orderedQty * 1e3));
    }
  }
  let i = e !== null && (e.length > 0 || !t);
  return {
    lineOrders: e,
    lineOrderCount: i ? e.length : null,
    lineItemCount: i ? r : null,
    lineQtyByUnit: Object.fromEntries([...n].map(([e, t]) => [e, t / 1e3])),
    lineUnresolved: t,
  };
}
function buildDashboardSalesTrend(e, t, n) {
  let r = {
      orders: sourceRange(e, `orders`),
      invoices: sourceRange(e, `invoices`),
    },
    i =
      e.access.orders && e.lineOrders
        ? new Map(
            e.lineOrders
              .filter((e) => validDay(e.orderDate))
              .map((e) => [e.id, e]),
          )
        : null,
    a = Array.from(i?.values() ?? [], (e) => e.orderDate).sort(),
    o =
      [r.orders?.from, r.invoices?.from, a[0]].filter((e) => !!e).sort()[0] ||
      e.asOf,
    s =
      [r.orders?.to, r.invoices?.to, a.at(-1)]
        .filter((e) => !!e)
        .sort()
        .at(-1) || e.asOf,
    c = validDay(t.from) ? t.from : o,
    l = validDay(t.to) ? t.to : s,
    u = min(c, l),
    d = max(c, l),
    f = pe.some((e) => t[e] != null && t[e] !== ``),
    p =
      t.productFamilyId == null || t.productFamilyId === ``
        ? null
        : String(t.productFamilyId),
    m = n === void 0 ? null : new Set([...n].map(String)),
    h = [],
    g = [];
  for (let e of i?.values() ?? []) {
    let { orderDate: t, companyId: n } = e;
    if (t < u || t > d || (f && m && n && !m.has(n))) continue;
    let r = e.lines.filter(({ productFamilyId: e }) =>
      p && e && e !== p
        ? !1
        : (f && (!m || !n)) || (p && !e)
          ? (g.push(t), !1)
          : !0,
    );
    r.length && h.push({ ...e, lines: r });
  }
  let v = [],
    y = [];
  for (let t of e.rows) {
    let n = t.kind === `open_order` ? `orders` : `invoices`;
    t.date < u ||
      t.date > d ||
      !e.access[n] ||
      !overlaps(t.date, t.date, r[n]) ||
      (f && t.linkedCompanyId && m && !m.has(t.linkedCompanyId)) ||
      (p && t.productFamilyId != null && String(t.productFamilyId) !== p) ||
      ((f && (!t.linkedCompanyId || !m)) || (p && t.productFamilyId == null)
        ? y.push(t)
        : v.push(t));
  }
  function period(t, n) {
    let a = v.filter((e) => e.date >= t && e.date <= n),
      o = y.filter((e) => e.date >= t && e.date <= n),
      calculateCoverage = (i) => {
        let s = r[i];
        return e.access[i]
          ? !s || !overlaps(t, n, s)
            ? `none`
            : o.some((e) => (e.kind === `open_order`) == (i === `orders`))
              ? a.some((e) => (e.kind === `open_order`) == (i === `orders`))
                ? `partial`
                : `none`
              : t >= s.from && n <= s.to
                ? `full`
                : `partial`
          : `denied`;
      },
      s = calculateCoverage(`invoices`),
      c = calculateCoverage(`orders`),
      l = summarizeSalesPeriod(a),
      u = new Map(),
      d = 0;
    for (let e of a)
      e.kind !== `open_order` &&
        (u.set(e.unit, (u.get(e.unit) ?? 0) + Math.round(e.quantity * 1e3)),
        e.kind === `credit_note` && (d += Math.round(e.valueExVat * 100)));
    let f = s === `full` || s === `partial`,
      p = c === `full` || c === `partial`;
    return {
      from: t,
      to: n,
      rows: a,
      ...summarizeLineOrders(
        i ? h.filter((e) => e.orderDate >= t && e.orderDate <= n) : null,
        g.filter((e) => e >= t && e <= n).length,
      ),
      invoiceCoverage: s,
      openCoverage: c,
      unresolved: o.length,
      netInvoicedExVat: f ? l.netInvoicedExVat : null,
      invoiceExVat: f ? (Math.round(l.netInvoicedExVat * 100) - d) / 100 : null,
      creditExVat: f ? d / 100 : null,
      invoiceQtyByUnit: Object.fromEntries(
        [...u].map(([e, t]) => [e, t / 1e3]),
      ),
      invoiceCount: f ? l.invoiceCount : null,
      creditNoteCount: f ? l.creditNoteCount : null,
      invoiceLineCount: f ? l.invoiceLineCount : null,
      creditLineCount: f ? l.creditLineCount : null,
      openOrderCount: p ? l.openOrderCount : null,
      openLineCount: p ? l.openLineCount : null,
      openQtyByUnit: p ? l.openQtyByUnit : {},
      openVerifiedValue: p ? l.openVerifiedValue : null,
      openEstimatedValue: p ? l.openEstimatedValue : null,
    };
  }
  let b = [],
    x = indexOfMonth(u),
    S = indexOfMonth(d),
    C = indexOfMonth(o),
    w = indexOfMonth(s);
  for (let e = x; e <= S; e++) {
    let t = e;
    (S - x > 35 && e < C && (t = Math.min(S, C - 1)),
      S - x > 35 && e > w && (t = S));
    let n = max(u, monthStart(e)),
      r = min(d, monthEnd(t));
    (b.push({
      ...period(n, r),
      partialMonth: n !== monthStart(e) || r !== monthEnd(t),
    }),
      (e = t));
  }
  return {
    asOf: e.asOf,
    access: e.access,
    coverage: r,
    accountFilter: f,
    familyFilter: p,
    totals: period(u, d),
    months: b,
  };
}
function dashboardSalesExport(e, t) {
  let n = t === `th`,
    r = [];
  for (let t of [e.totals, ...e.months]) {
    let i =
        (t === e.totals ? (n ? `รวม ` : `Total `) : ``) + t.from + ` – ` + t.to,
      add = (e, t, n, a) => {
        a !== `denied` &&
          r.push({
            metric: e,
            value: t ?? ``,
            unit: n,
            period: i,
            coverage: a,
          });
      };
    if (t.lineOrders !== null) {
      let e = t.lineUnresolved ? `partial` : `register`;
      (add(
        n
          ? `ออเดอร์ลูกค้าที่นำเข้าตามวันที่รับ`
          : `Imported customer orders by order date`,
        t.lineOrderCount,
        `orders`,
        e,
      ),
        add(
          n ? `รายการสินค้าในออเดอร์ลูกค้า` : `customer order lines`,
          t.lineItemCount,
          `lines`,
          e,
        ));
      for (let [r, i] of Object.entries(t.lineQtyByUnit))
        add(
          n ? `จำนวนสินค้าในออเดอร์ลูกค้า` : `Quantity in customer orders`,
          i,
          r,
          e,
        );
      t.lineUnresolved &&
        add(
          n
            ? `ออเดอร์ลูกค้าที่ยังยืนยันตัวกรองไม่ได้`
            : `Unresolved customer order lines`,
          t.lineUnresolved,
          `lines`,
          e,
        );
    }
    (add(
      n ? `ยอดสุทธิใบแจ้งหนี้หลังใบลดหนี้` : `Net invoiced after credits`,
      t.netInvoicedExVat,
      `THB`,
      t.invoiceCoverage,
    ),
      add(
        n ? `ใบแจ้งหนี้` : `Invoices`,
        t.invoiceCount,
        `documents`,
        t.invoiceCoverage,
      ),
      add(
        n ? `มูลค่าใบแจ้งหนี้ก่อนหักใบลดหนี้` : `Invoice value before credits`,
        t.invoiceExVat,
        `THB`,
        t.invoiceCoverage,
      ),
      add(
        n ? `มูลค่าใบลดหนี้ตามเอกสาร` : `Signed credit value`,
        t.creditExVat,
        `THB`,
        t.invoiceCoverage,
      ));
    for (let [e, r] of Object.entries(t.invoiceQtyByUnit))
      add(
        n
          ? `จำนวนตามใบแจ้งหนี้สุทธิหลังใบลดหนี้`
          : `Net invoiced quantity after credits`,
        r,
        e,
        t.invoiceCoverage,
      );
    (add(
      n ? `ใบลดหนี้` : `Credit notes`,
      t.creditNoteCount,
      `documents`,
      t.invoiceCoverage,
    ),
      add(
        n ? `บรรทัดใบแจ้งหนี้` : `Invoice lines`,
        t.invoiceLineCount,
        `lines`,
        t.invoiceCoverage,
      ),
      add(
        n ? `บรรทัดใบลดหนี้` : `Credit lines`,
        t.creditLineCount,
        `lines`,
        t.invoiceCoverage,
      ),
      add(
        n
          ? `SO ค้างตามวันที่กำหนดส่งในไฟล์`
          : `Open orders by scheduled ship date`,
        t.openOrderCount,
        `documents`,
        t.openCoverage,
      ),
      add(
        n ? `บรรทัด SO ค้าง` : `Open order lines`,
        t.openLineCount,
        `lines`,
        t.openCoverage,
      ));
    for (let [e, r] of Object.entries(t.openQtyByUnit))
      add(
        n ? `จำนวนค้างตามไฟล์` : `Outstanding quantity in export`,
        r,
        e,
        t.openCoverage,
      );
    (add(
      n ? `มูลค่า SO ตามราคาขายย้อนหลัง` : `Open value at historical prices`,
      t.openVerifiedValue,
      `THB`,
      t.openCoverage,
    ),
      add(
        n ? `มูลค่า SO ราคาประมาณ` : `Open value at estimated prices`,
        t.openEstimatedValue,
        `THB`,
        t.openCoverage,
      ));
  }
  return r;
}
function getEnumValues(e) {
  let t = Object.values(e).filter((e) => typeof e == `number`);
  return Object.entries(e)
    .filter(([e, n]) => t.indexOf(+e) === -1)
    .map(([e, t]) => t);
}
function joinValues(e, t = `|`) {
  return e.map((e) => stringifyPrimitive(e)).join(t);
}
function jsonStringifyReplacer(e, t) {
  return typeof t == `bigint` ? t.toString() : t;
}
var Cached = class {
  constructor(e) {
    ((this._getter = e), (this._value = void 0));
  }
  get value() {
    let e = this._getter;
    return (
      e !== void 0 && ((this._value = e()), (this._getter = void 0)),
      this._value
    );
  }
};
function cached(e) {
  return new Cached(e);
}
function nullish(e) {
  return e == null;
}
function cleanRegex(e) {
  let t = +!!e.startsWith(`^`),
    n = e.endsWith(`$`) ? e.length - 1 : e.length;
  return e.slice(t, n);
}
function floatSafeRemainder(e, t) {
  let n = e / t,
    r = Math.round(n),
    i = 4 * 2 ** -52 * Math.max(Math.abs(n), 1);
  return Math.abs(n - r) < i ? 0 : n - r;
}
function assignProp(e, t, n) {
  Object.defineProperty(e, t, {
    value: n,
    writable: !0,
    enumerable: !0,
    configurable: !0,
  });
}
function rawShape(e) {
  let t = Object.getOwnPropertyDescriptor(e, `shape`);
  return t?.get ? t.get.raw : t?.value;
}
function sourceShape(e) {
  return rawShape(e._zod.def) ?? e._zod.def.shape;
}
function deferProp(e, t, n) {
  Object.defineProperty(e, t, {
    get() {
      let e = n();
      return (assignProp(this, t, e), e);
    },
    enumerable: !0,
    configurable: !0,
  });
}
function putProp(e, t, n) {
  t in e ? assignProp(e, t, n) : (e[t] = n);
}
function mirrorShape(e, t, n, r) {
  let i = sourceShape(t);
  for (let a of n) {
    let n = Object.getOwnPropertyDescriptor(i, a);
    n.enumerable &&
      (n.get
        ? deferProp(e, a, () => {
            let e = t._zod.def.shape[a];
            return r ? r(e, a) : e;
          })
        : putProp(e, a, r ? r(n.value, a) : n.value));
  }
}
function mirrorProps(e, t) {
  for (let n of Reflect.ownKeys(t)) {
    let r = Object.getOwnPropertyDescriptor(t, n);
    r.enumerable &&
      (r.get ? deferProp(e, n, () => t[n]) : putProp(e, n, r.value));
  }
}
function mergeDefs(...e) {
  let t = {};
  for (let n of e) {
    let e = Object.getOwnPropertyDescriptors(n);
    Object.assign(t, e);
  }
  return Object.defineProperties({}, t);
}
function esc(e) {
  return JSON.stringify(e);
}
function slugify(e) {
  return e
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, ``)
    .replace(/[\s_-]+/g, `-`)
    .replace(/^-+|-+$/g, ``);
}
var me = `captureStackTrace` in Error ? Error.captureStackTrace : (...e) => {};
function isObject(e) {
  return typeof e == `object` && !!e && !Array.isArray(e);
}
var he = cached(() => {
  if (
    U.jitless ||
    (typeof navigator < `u` && navigator?.userAgent?.includes(`Cloudflare`))
  )
    return !1;
  try {
    return (Function(``), !0);
  } catch {
    return !1;
  }
});
function isPlainObject(e) {
  if (isObject(e) === !1) return !1;
  let t = e.constructor;
  if (t === void 0 || typeof t != `function`) return !0;
  let n = t.prototype;
  return (
    isObject(n) !== !1 &&
    Object.prototype.hasOwnProperty.call(n, `isPrototypeOf`) !== !1
  );
}
function shallowClone(e) {
  return isPlainObject(e)
    ? { ...e }
    : Array.isArray(e)
      ? [...e]
      : e instanceof Map
        ? new Map(e)
        : e instanceof Set
          ? new Set(e)
          : e;
}
var ge = new Set([`string`, `number`, `symbol`]);
function escapeRegex(e) {
  return e.replace(/[.*+?^${}()|[\]\\]/g, `\\$&`);
}
function clone(e, t, n) {
  let r = new e._zod.constr(t ?? e._zod.def);
  return ((!t || n?.parent) && (r._zod.parent = e), r);
}
function normalizeParams(e) {
  let t = e;
  if (!t) return {};
  if (typeof t == `string`) return { error: () => t };
  if (t?.message !== void 0) {
    if (t?.error !== void 0)
      throw Error("Cannot specify both `message` and `error` params");
    t.error = t.message;
  }
  return (
    delete t.message,
    typeof t.error == `string` ? { ...t, error: () => t.error } : t
  );
}
function stringifyPrimitive(e) {
  return typeof e == `bigint`
    ? e.toString() + `n`
    : typeof e == `string`
      ? `"${e}"`
      : `${e}`;
}
function optionalKeys(e) {
  return Object.keys(e).filter(
    (t) => e[t]._zod.optin !== void 0 && e[t]._zod.optout === `optional`,
  );
}
var _e = {
    safeint: [-(2 ** 53 - 1), 2 ** 53 - 1],
    int32: [-2147483648, 2147483647],
    uint32: [0, 4294967295],
    float32: [-34028234663852886e22, 34028234663852886e22],
    float64: [-Number.MAX_VALUE, Number.MAX_VALUE],
  },
  ve = {
    int64: [BigInt(`-9223372036854775808`), BigInt(`9223372036854775807`)],
    uint64: [BigInt(0), BigInt(`18446744073709551615`)],
  };
function pick(e, t) {
  let n = e._zod.def,
    r = n.checks;
  if (r && r.length > 0)
    throw Error(
      `.pick() cannot be used on object schemas containing refinements`,
    );
  let i = {};
  return (
    mirrorShape(i, e, maskedKeys(e, t)),
    clone(e, mergeDefs(n, { shape: i, checks: [] }))
  );
}
function maskedKeys(e, t) {
  let n = sourceShape(e),
    r = [];
  for (let e of Reflect.ownKeys(t)) {
    if (!Object.getOwnPropertyDescriptor(n, e)?.enumerable)
      throw Error(`Unrecognized key: "${String(e)}"`);
    t[e] && r.push(e);
  }
  return r;
}
function omit(e, t) {
  let n = e._zod.def,
    r = n.checks;
  if (r && r.length > 0)
    throw Error(
      `.omit() cannot be used on object schemas containing refinements`,
    );
  let i = new Set(maskedKeys(e, t)),
    a = {};
  return (
    mirrorShape(
      a,
      e,
      Reflect.ownKeys(sourceShape(e)).filter((e) => !i.has(e)),
    ),
    clone(e, mergeDefs(n, { shape: a, checks: [] }))
  );
}
function extend(e, t) {
  if (!isPlainObject(t))
    throw Error(`Invalid input to extend: expected a plain object`);
  let n = e._zod.def.checks;
  if (n && n.length > 0) {
    let n = sourceShape(e);
    for (let e of Reflect.ownKeys(t))
      if (Object.getOwnPropertyDescriptor(n, e) !== void 0)
        throw Error(
          "Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.",
        );
  }
  return clone(e, mergeDefs(e._zod.def, { shape: extended(e, t) }));
}
function extended(e, t) {
  let n = {};
  return (
    mirrorShape(n, e, Reflect.ownKeys(sourceShape(e))),
    mirrorProps(n, t),
    n
  );
}
function safeExtend(e, t) {
  if (!isPlainObject(t))
    throw Error(`Invalid input to safeExtend: expected a plain object`);
  return clone(e, mergeDefs(e._zod.def, { shape: extended(e, t) }));
}
function merge(e, t) {
  if (!t?._zod?.def)
    throw Error(
      "Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.",
    );
  if (e._zod.def.checks?.length)
    throw Error(
      `.merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.`,
    );
  let n = {};
  return (
    mirrorShape(n, e, Reflect.ownKeys(sourceShape(e))),
    mirrorShape(n, t, Reflect.ownKeys(sourceShape(t))),
    clone(
      e,
      mergeDefs(e._zod.def, {
        shape: n,
        get catchall() {
          return t._zod.def.catchall;
        },
        checks: t._zod.def.checks ?? [],
      }),
    )
  );
}
function partial(e, t, n, r = `partial`) {
  let i = t._zod.def.checks;
  if (i && i.length > 0)
    throw Error(
      `.${r}() cannot be used on object schemas containing refinements`,
    );
  let a = n ? new Set(maskedKeys(t, n)) : void 0,
    o = {};
  return (
    mirrorShape(
      o,
      t,
      Reflect.ownKeys(sourceShape(t)),
      e &&
        ((t, n) =>
          a && !a.has(n) ? t : new e({ type: `optional`, innerType: t })),
    ),
    clone(t, mergeDefs(t._zod.def, { shape: o, checks: [] }))
  );
}
function required(e, t, n) {
  let r = n ? new Set(maskedKeys(t, n)) : void 0,
    i = {};
  return (
    mirrorShape(i, t, Reflect.ownKeys(sourceShape(t)), (t, n) =>
      r && !r.has(n) ? t : new e({ type: `nonoptional`, innerType: t }),
    ),
    clone(t, mergeDefs(t._zod.def, { shape: i }))
  );
}
function aborted(e, t = 0) {
  if (e.aborted === !0) return !0;
  for (let n = t; n < e.issues.length; n++)
    if (e.issues[n]?.continue !== !0) return !0;
  return !1;
}
function explicitlyAborted(e, t = 0) {
  if (e.aborted === !0) return !0;
  for (let n = t; n < e.issues.length; n++)
    if (e.issues[n]?.continue === !1) return !0;
  return !1;
}
function prefixIssues(e, t) {
  return t.map((t) => {
    var n;
    return ((n = t).path ?? (n.path = []), t.path.unshift(e), t);
  });
}
function unwrapMessage(e) {
  return typeof e == `string` ? e : e?.message;
}
function sizeCaps(e) {
  let t = [];
  for (let n of e ?? []) {
    let e = n._zod.def;
    if (!/_(length|size)$|_equals$/.test(e.check)) break;
    let r = e.maximum ?? e.length ?? e.size;
    r >= 0 && t.push([r, n]);
  }
  return t;
}
function attachSchema(e, t, n) {
  var r;
  for (let i = t; i < e.length; i++) (r = e[i]).schema ?? (r.schema = n);
}
function finalizeIssue(e, t, n) {
  var r;
  let i = e.inst?._zod?.traits;
  i?.has(`$ZodType`) &&
    (i.has(`$ZodCheck`)
      ? ((r = e).schema ?? (r.schema = e.inst))
      : (e.schema = e.inst));
  let a = e.schema === e.inst ? void 0 : e.schema?._zod.def?.error,
    o = e.message
      ? e.message
      : (unwrapMessage(e.inst?._zod.def?.error?.(e)) ??
        unwrapMessage(a?.(e)) ??
        unwrapMessage(t?.error?.(e)) ??
        unwrapMessage(n.customError?.(e)) ??
        unwrapMessage(n.localeError?.(e)) ??
        `Invalid input`),
    s = {};
  for (let t of Object.keys(e))
    t !== `inst` &&
      t !== `schema` &&
      t !== `continue` &&
      t !== `input` &&
      t !== `__proto__` &&
      (s[t] = e[t]);
  return (
    (s.path ??= []),
    (s.message = o),
    t?.reportInput && (s.input = e.input),
    s
  );
}
var ye = /[\uD800-\uDBFF]/;
function codePointLength(e) {
  let t = e.length;
  if (!ye.test(e)) return t;
  let n = t;
  for (let r = 0; r < t - 1; r++)
    (e.charCodeAt(r) & 64512) == 55296 &&
      (e.charCodeAt(r + 1) & 64512) == 56320 &&
      (n--, r++);
  return n;
}
function getLengthableOrigin(e) {
  return Array.isArray(e)
    ? `array`
    : typeof e == `string`
      ? `string`
      : `unknown`;
}
function parsedType(e) {
  let t = typeof e;
  switch (t) {
    case `number`:
      return Number.isNaN(e) ? `nan` : `number`;
    case `object`: {
      if (e === null) return `null`;
      if (Array.isArray(e)) return `array`;
      let t = e;
      if (
        t &&
        Object.getPrototypeOf(t) !== Object.prototype &&
        `constructor` in t &&
        t.constructor
      )
        return t.constructor.name;
    }
  }
  return t;
}
function issue(...e) {
  let [t, n, r] = e;
  return typeof t == `string`
    ? { message: t, code: `custom`, input: n, inst: r }
    : { ...t };
}
function members(e, t) {
  for (let n in t) {
    let r = Object.getOwnPropertyDescriptor(t, n);
    r.get
      ? Object.defineProperty(e, n, { ...r, enumerable: !1 })
      : defineBound(e, n, r.value);
  }
}
function own(e, t, n, r = !0) {
  return (
    Object.defineProperty(e, t, {
      configurable: !0,
      writable: !0,
      enumerable: r,
      value: n,
    }),
    n
  );
}
function hide(e, t, n) {
  return own(e, t, n, !1);
}
function derived(e, t) {
  for (let n in e) {
    let r = e[n];
    Object.defineProperty(t, n, {
      configurable: !0,
      enumerable: !0,
      get() {
        return own(this, n, r(this));
      },
      set(e) {
        own(this, n, e);
      },
    });
  }
  return t;
}
function defineBound(e, t, n) {
  Object.defineProperty(e, t, {
    configurable: !0,
    get() {
      return this == null ? n : own(this, t, n.bind(this));
    },
    set(e) {
      own(this, t, e);
    },
  });
}
function claim(e, t) {
  let n = Object.getPrototypeOf(e);
  return t in n ? void 0 : n;
}
var be,
  H = !1,
  xe = {
    configurable: !0,
    get() {
      H = !0;
    },
  };
function defineLazyInternal(e, t, n) {
  let r = Object.getPrototypeOf(e._zod);
  t in r && be !== e._zod
    ? (be = void 0)
    : ((be = e._zod),
      Object.defineProperty(r, t, {
        configurable: !0,
        get() {
          Object.defineProperty(this, t, xe);
          let e = H;
          H = !1;
          try {
            let r = n(this);
            return (
              H
                ? delete this[t]
                : Object.defineProperty(this, t, {
                    configurable: !0,
                    writable: !0,
                    value: r,
                  }),
              (H ||= e),
              r
            );
          } catch (n) {
            throw (delete this[t], (H ||= e), n);
          }
        },
        set(e) {
          Object.defineProperty(this, t, {
            configurable: !0,
            writable: !0,
            value: e,
          });
        },
      }));
}
function installLazyProp(e, t, n, r) {
  let i = claim(e, t);
  i &&
    Object.defineProperty(i, t, {
      configurable: !0,
      get() {
        let e = {
          configurable: !0,
          writable: !0,
          enumerable: r,
          value: void 0,
        };
        return (
          Object.defineProperty(this, t, e),
          (e.value = n(this)),
          Object.defineProperty(this, t, e),
          e.value
        );
      },
      set(e) {
        Object.defineProperty(this, t, {
          configurable: !0,
          writable: !0,
          enumerable: r,
          value: e,
        });
      },
    });
}
var Se = `~constantCatch`;
function constantCatch(e) {
  let fn = () => e;
  return ((fn[Se] = !0), fn);
}
var Ce,
  we = { value: void 0, enumerable: !1 },
  Te = `captureStackTrace` in Error ? Error : null;
function newError(e) {
  let t = Te;
  if (t) {
    let n = t.stackTraceLimit;
    if (typeof n == `number`) {
      try {
        t.stackTraceLimit = 0;
      } catch {
        return ((Te = null), new e());
      }
      try {
        return new e();
      } finally {
        t.stackTraceLimit = n;
      }
    }
  }
  return new e();
}
function $constructor(e, t, n, r) {
  let i = {};
  function Internals(e) {
    ((this.def = e), (this.constr = _), (this.traits = new Set()));
  }
  Internals.prototype = i;
  let a = n,
    o = a && new WeakSet();
  function init(n, r) {
    if (!n._zod) {
      we.value = new Internals(r);
      try {
        Object.defineProperty(n, "_zod", we);
      } finally {
        we.value = void 0;
      }
    } else if (n._zod.traits.has(e)) return;
    if ((n._zod.traits.add(e), t(n, r), o)) {
      let e = Object.getPrototypeOf(n),
        t = n._zod.constr.prototype,
        r = e;
      for (; r && r !== t;) r = Object.getPrototypeOf(r);
      let i = r ?? e;
      o.has(i) || (o.add(i), members(i, a));
    }
    let i = _.prototype;
    for (let e in i)
      Object.prototype.hasOwnProperty.call(i, e) &&
        (e in n || (n[e] = i[e].bind(n)));
  }
  let s = r?.Parent ?? Object;
  class Definition extends s {}
  Object.defineProperty(Definition, "name", { value: e });
  function _(e) {
    let t = r?.Parent ? newError(Definition) : this;
    init(t, e);
    let n = t._zod.deferred;
    if (n) {
      for (let e of n) e();
      t._zod.deferred = void 0;
    }
    let i = globalThis.__zod_globalConfig?.postProcessor;
    return (i && i(t), t);
  }
  return (
    Object.defineProperty(_, "init", { value: init }),
    Object.defineProperty(_, Symbol.hasInstance, {
      value: (t) =>
        r?.Parent && t instanceof r.Parent ? !0 : t?._zod?.traits?.has(e),
    }),
    Object.defineProperty(_, "name", { value: e }),
    _
  );
}
var $ZodAsyncError = class extends Error {
    constructor() {
      super(
        `Encountered Promise during synchronous parse. Use .parseAsync() instead.`,
      );
    }
  },
  $ZodEncodeError = class extends Error {
    constructor(e) {
      (super(`Encountered unidirectional transform during encode: ${e}`),
        (this.name = `ZodEncodeError`));
    }
  };
(Ce = globalThis).__zod_globalConfig ?? (Ce.__zod_globalConfig = {});
var U = globalThis.__zod_globalConfig;
function config(e) {
  return (e && Object.assign(U, e), U);
}
function _getMessage() {
  let e = this._zod;
  return (
    (e.message ??= JSON.stringify(e.def, jsonStringifyReplacer, 2)),
    e.message
  );
}
function _setMessage(e) {
  this._zod.message = e;
}
var Ee = {
    get: _getMessage,
    set: _setMessage,
    enumerable: !0,
    configurable: !0,
  },
  De = { value: void 0, enumerable: !1 },
  Oe = new WeakSet([Object.prototype, Error.prototype]),
  ke = $constructor(
    `$ZodError`,
    t((e, t) => {
      ((e.name = `$ZodError`),
        (De.value = t),
        Object.defineProperty(e, "issues", De),
        (De.value = void 0),
        Object.defineProperty(e, "message", Ee));
      let n = Object.getPrototypeOf(e);
      Oe.has(n) ||
        (Oe.add(n),
        Object.defineProperty(n, "toString", {
          configurable: !0,
          enumerable: !1,
          get() {
            let value = () => this.message;
            return (
              Object.defineProperty(this, "toString", {
                value,
                configurable: !0,
                writable: !0,
              }),
              value
            );
          },
          set(e) {
            Object.defineProperty(this, "toString", {
              value: e,
              configurable: !0,
              writable: !0,
            });
          },
        }));
    }, `initializer`),
  );
function node(e, t, n) {
  return (
    Object.prototype.hasOwnProperty.call(e, t) ||
      (t === `__proto__`
        ? Object.defineProperty(e, t, {
            value: n(),
            writable: !0,
            enumerable: !0,
            configurable: !0,
          })
        : (e[t] = n())),
    e[t]
  );
}
function flattenError(e, t = (e) => e.message) {
  let n = {},
    r = [];
  for (let i of e.issues)
    i.path.length > 0 ? node(n, i.path[0], () => []).push(t(i)) : r.push(t(i));
  return { formErrors: r, fieldErrors: n };
}
function formatError(e, t = (e) => e.message) {
  let n = { _errors: [] },
    processError = (e, r = []) => {
      for (let i of e.issues)
        if (i.code === `invalid_union` && i.errors.length)
          i.errors.map((e) => processError({ issues: e }, [...r, ...i.path]));
        else if (i.code === `invalid_key`)
          processError({ issues: i.issues }, [...r, ...i.path]);
        else if (i.code === `invalid_element`)
          processError({ issues: i.issues }, [...r, ...i.path]);
        else {
          let e = [...r, ...i.path];
          if (e.length === 0) n._errors.push(t(i));
          else {
            let r = n,
              a = 0;
            for (; a < e.length;) {
              let n = e[a],
                o = a === e.length - 1;
              if (n === `_errors`) {
                (o && r._errors.push(t(i)), a++);
                continue;
              }
              Object.prototype.hasOwnProperty.call(r, n) ||
                Object.defineProperty(r, n, {
                  value: { _errors: [] },
                  enumerable: !0,
                  writable: !0,
                  configurable: !0,
                });
              let s = r[n];
              (o && s._errors.push(t(i)), (r = s), a++);
            }
          }
        }
    };
  return (processError(e), n);
}
function finalizeParams(e, t) {
  return { callee: t?.callee ?? e, Err: t?.Err };
}
var _parse = (e) => {
    let fn = (t, n, r, i) => {
      let a = r ? { ...r, async: !1 } : { async: !1 },
        o = t._zod.run({ value: n, issues: [] }, a);
      if (o instanceof Promise) throw new $ZodAsyncError();
      if (o.issues.length) {
        let t = new (i?.Err ?? e)(
          o.issues.map((e) => finalizeIssue(e, a, config())),
        );
        throw (me(t, i?.callee ?? fn), t);
      }
      return o.value;
    };
    return fn;
  },
  _parseAsync = (e) => {
    let fn = async (t, n, r, i) => {
      let a = r ? { ...r, async: !0 } : { async: !0 },
        o = t._zod.run({ value: n, issues: [] }, a);
      if ((o instanceof Promise && (o = await o), o.issues.length)) {
        let t = new (i?.Err ?? e)(
          o.issues.map((e) => finalizeIssue(e, a, config())),
        );
        throw (me(t, i?.callee ?? fn), t);
      }
      return o.value;
    };
    return fn;
  },
  _safeParse = (e) => (t, n, r) => {
    let i = r ? { ...r, async: !1 } : { async: !1 },
      a = t._zod.run({ value: n, issues: [] }, i);
    if (a instanceof Promise) throw new $ZodAsyncError();
    return a.issues.length
      ? failure(e, a.issues, i)
      : { success: !0, data: a.value };
  };
function failure(e, t, n) {
  let r;
  return {
    success: !1,
    get error() {
      return (
        r ||
          ((r = new e(t.map((e) => finalizeIssue(e, n, config())))),
          (t = void 0),
          (n = void 0)),
        r
      );
    },
    set error(e) {
      ((r = e), (t = void 0), (n = void 0));
    },
  };
}
var _safeParseAsync = (e) => async (t, n, r) => {
    let i = r ? { ...r, async: !0 } : { async: !0 },
      a = t._zod.run({ value: n, issues: [] }, i);
    return (
      a instanceof Promise && (a = await a),
      a.issues.length ? failure(e, a.issues, i) : { success: !0, data: a.value }
    );
  },
  Ae = Symbol.for(`zod.compile.invalid`),
  je = Symbol.for(`zod.compile.fallback`),
  validate = (e, t, n) => {
    let r = e._zod.bag.validator;
    if (r !== void 0) {
      if (r(t) !== Ae) return !0;
      if (r.definite === !0 && n === void 0) return !1;
    }
    return validateFallback(e, t, n);
  };
function validateFallback(e, t, n) {
  let r = n
      ? { ...n, async: !1, abortEarly: !0 }
      : { async: !1, abortEarly: !0 },
    i = e._zod.bag.fallbackRun,
    a;
  if (
    (i
      ? ((r[je] = !0), (a = i({ value: t, issues: [] }, r)))
      : (a = e._zod.run({ value: t, issues: [] }, r)),
    a instanceof Promise)
  )
    throw new $ZodAsyncError();
  return a.issues.length === 0;
}
var Me = t(async (e, t, n) => {
    let r = n
        ? { ...n, async: !0, abortEarly: !0 }
        : { async: !0, abortEarly: !0 },
      i = e._zod.run({ value: t, issues: [] }, r);
    return (i instanceof Promise && (i = await i), i.issues.length === 0);
  }, `validateAsync`),
  _encode = (e) => {
    let t = _parse(e),
      fn = (e, n, r, i) => {
        let a = r ? { ...r, direction: `backward` } : { direction: `backward` };
        return t(e, n, a, finalizeParams(fn, i));
      };
    return fn;
  },
  _decode = (e) => {
    let t = _parse(e),
      fn = (e, n, r, i) => t(e, n, r, finalizeParams(fn, i));
    return fn;
  },
  _encodeAsync = (e) => {
    let t = _parseAsync(e),
      fn = async (e, n, r, i) => {
        let a = r ? { ...r, direction: `backward` } : { direction: `backward` };
        return await t(e, n, a, finalizeParams(fn, i));
      };
    return fn;
  },
  _decodeAsync = (e) => {
    let t = _parseAsync(e),
      fn = async (e, n, r, i) => await t(e, n, r, finalizeParams(fn, i));
    return fn;
  },
  _safeEncode = (e) => (t, n, r) => {
    let i = r ? { ...r, direction: `backward` } : { direction: `backward` };
    return _safeParse(e)(t, n, i);
  },
  _safeDecode = (e) => (t, n, r) => _safeParse(e)(t, n, r),
  _safeEncodeAsync = (e) => async (t, n, r) => {
    let i = r ? { ...r, direction: `backward` } : { direction: `backward` };
    return _safeParseAsync(e)(t, n, i);
  },
  _safeDecodeAsync = (e) => async (t, n, r) => _safeParseAsync(e)(t, n, r),
  Ne = /^[cC][0-9a-z]{6,}$/,
  Pe = /^[0-9a-z]+$/,
  Fe = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/,
  Ie = /^[0-9a-vA-V]{20}$/,
  Le = /^[A-Za-z0-9]{27}$/,
  Re = /^[a-zA-Z0-9_-]{21}$/;
function nanoidOfLength(e) {
  return RegExp(`^[a-zA-Z0-9_-]{${e}}$`);
}
var ze =
    /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/,
  Be =
    /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/,
  uuid = (e) =>
    e
      ? RegExp(
          `^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${e}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`,
        )
      : /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/,
  Ve =
    /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/,
  He = `^(?=[\\s\\S]*[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20E3])[\\p{Extended_Pictographic}\\p{Emoji_Component}]+$`;
function emoji() {
  return new RegExp(He, `u`);
}
var Ue =
    /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/,
  We =
    /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/,
  Ge =
    /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/,
  Ke =
    /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/,
  qe =
    /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/,
  Je = /^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/,
  Ye = /^https?$/,
  Xe = /^\+[1-9]\d{6,14}$/,
  Ze = `(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))`;
function anchor(e) {
  return RegExp(`^${e}$`);
}
var Qe = anchor(Ze);
function timeSource(e) {
  let t = `(?:[01]\\d|2[0-3]):[0-5]\\d`;
  return typeof e.precision == `number`
    ? e.precision === -1
      ? `${t}`
      : e.precision === 0
        ? `${t}:[0-5]\\d`
        : `${t}:[0-5]\\d\\.\\d{${e.precision}}`
    : e.seconds
      ? `${t}:[0-5]\\d(?:\\.\\d+)?`
      : `${t}(?::[0-5]\\d(?:\\.\\d+)?)?`;
}
function time(e) {
  return RegExp(`^${timeSource(e)}$`);
}
function datetime(e) {
  let t = [`Z`];
  e.offset && t.push(`([+-](?:[01]\\d|2[0-3]):[0-5]\\d)`);
  let n = `${timeSource({ precision: e.precision, seconds: !0 })}(?:${t.join(`|`)})`,
    r = e.local ? `${n}|${timeSource({ precision: e.precision })}` : n;
  return RegExp(`^${Ze}T(?:${r})$`);
}
var $e = /^[\s\S]{0,}$/,
  et = /^-?\d+(?:\.\d+)?$/,
  tt = /^[^A-Z]*$/,
  nt = /^[^a-z]*$/,
  W = $constructor(`$ZodCheck`, (e, t) => {
    var n;
    ((e._zod ??= {}),
      (e._zod.def = t),
      (n = e._zod).onattach ?? (n.onattach = []));
  }),
  _whenHasLength = (e) => {
    let t = e.value;
    return !nullish(t) && t.length !== void 0;
  },
  rt = { number: `number`, bigint: `bigint`, object: `date` },
  it = $constructor(`$ZodCheckLessThan`, (e, t) => {
    W.init(e, t);
    let n = rt[typeof t.value];
    e._zod.check = (r) => {
      (t.inclusive ? r.value <= t.value : r.value < t.value) ||
        r.issues.push({
          origin: rt[typeof r.value] ?? n,
          code: `too_big`,
          maximum: typeof t.value == `object` ? t.value.getTime() : t.value,
          input: r.value,
          inclusive: t.inclusive,
          inst: e,
          continue: !t.abort,
        });
    };
  }),
  at = $constructor(`$ZodCheckGreaterThan`, (e, t) => {
    W.init(e, t);
    let n = rt[typeof t.value];
    e._zod.check = (r) => {
      (t.inclusive ? r.value >= t.value : r.value > t.value) ||
        r.issues.push({
          origin: rt[typeof r.value] ?? n,
          code: `too_small`,
          minimum: typeof t.value == `object` ? t.value.getTime() : t.value,
          input: r.value,
          inclusive: t.inclusive,
          inst: e,
          continue: !t.abort,
        });
    };
  }),
  ot = $constructor(`$ZodCheckMultipleOf`, (e, t) => {
    (W.init(e, t),
      (e._zod.check = (n) => {
        if (typeof n.value != typeof t.value)
          throw Error(`Cannot mix number and bigint in multiple_of check.`);
        (typeof n.value == `bigint`
          ? t.value !== BigInt(0) && n.value % t.value === BigInt(0)
          : floatSafeRemainder(n.value, t.value) === 0) ||
          n.issues.push({
            origin: typeof n.value,
            code: `not_multiple_of`,
            divisor: t.value,
            input: n.value,
            inst: e,
            continue: !t.abort,
          });
      }));
  }),
  st = $constructor(`$ZodCheckNumberFormat`, (e, t) => {
    (W.init(e, t), (t.format = t.format || `float64`));
    let n = t.format?.includes(`int`),
      r = n ? `int` : `number`,
      [i, a] = _e[t.format];
    e._zod.check = (o) => {
      let s = o.value;
      if (n) {
        if (!Number.isInteger(s)) {
          o.issues.push({
            expected: r,
            format: t.format,
            code: `invalid_type`,
            continue: !1,
            input: s,
            inst: e,
          });
          return;
        }
        if (!Number.isSafeInteger(s)) {
          s > 0
            ? o.issues.push({
                input: s,
                code: `too_big`,
                maximum: 2 ** 53 - 1,
                note: `Integers must be within the safe integer range.`,
                inst: e,
                origin: r,
                inclusive: !0,
                continue: !t.abort,
              })
            : o.issues.push({
                input: s,
                code: `too_small`,
                minimum: -(2 ** 53 - 1),
                note: `Integers must be within the safe integer range.`,
                inst: e,
                origin: r,
                inclusive: !0,
                continue: !t.abort,
              });
          return;
        }
      }
      (s < i &&
        o.issues.push({
          origin: `number`,
          input: s,
          code: `too_small`,
          minimum: i,
          inclusive: !0,
          inst: e,
          continue: !t.abort,
        }),
        s > a &&
          o.issues.push({
            origin: `number`,
            input: s,
            code: `too_big`,
            maximum: a,
            inclusive: !0,
            inst: e,
            continue: !t.abort,
          }));
    };
  }),
  ct = $constructor(`$ZodCheckMaxLength`, (e, t) => {
    var n;
    (W.init(e, t),
      (n = e._zod.def).when ?? (n.when = _whenHasLength),
      (e._zod.check = (n) => {
        let r = n.value,
          i = r.length;
        if (
          (typeof r == `string` && i > t.maximum ? codePointLength(r) : i) <=
          t.maximum
        )
          return;
        let a = getLengthableOrigin(r);
        n.issues.push({
          origin: a,
          code: `too_big`,
          maximum: t.maximum,
          inclusive: !0,
          input: r,
          inst: e,
          continue: !t.abort,
        });
      }));
  }),
  lt = $constructor(`$ZodCheckMinLength`, (e, t) => {
    var n;
    (W.init(e, t),
      (n = e._zod.def).when ?? (n.when = _whenHasLength),
      (e._zod.check = (n) => {
        let r = n.value,
          i = r.length;
        if (
          (typeof r == `string` && i >= t.minimum && i < t.minimum * 2
            ? codePointLength(r)
            : i) >= t.minimum
        )
          return;
        let a = getLengthableOrigin(r);
        n.issues.push({
          origin: a,
          code: `too_small`,
          minimum: t.minimum,
          inclusive: !0,
          input: r,
          inst: e,
          continue: !t.abort,
        });
      }));
  }),
  ut = $constructor(`$ZodCheckLengthEquals`, (e, t) => {
    var n;
    (W.init(e, t),
      (n = e._zod.def).when ?? (n.when = _whenHasLength),
      (e._zod.check = (n) => {
        let r = n.value,
          i = r.length,
          a =
            typeof r == `string` && i >= t.length && i <= t.length * 2
              ? codePointLength(r)
              : i;
        if (a === t.length) return;
        let o = getLengthableOrigin(r),
          s = a > t.length;
        n.issues.push({
          origin: o,
          ...(s
            ? { code: `too_big`, maximum: t.length }
            : { code: `too_small`, minimum: t.length }),
          inclusive: !0,
          exact: !0,
          input: n.value,
          inst: e,
          continue: !t.abort,
        });
      }));
  }),
  dt = $constructor(`$ZodCheckStringFormat`, (e, t) => {
    var n, r;
    (W.init(e, t),
      t.pattern
        ? ((n = e._zod).check ??
          (n.check = (n) => {
            ((t.pattern.lastIndex = 0),
              !t.pattern.test(n.value) &&
                n.issues.push({
                  origin: `string`,
                  code: `invalid_format`,
                  format: t.format,
                  input: n.value,
                  ...(t.pattern ? { pattern: t.pattern.toString() } : {}),
                  inst: e,
                  continue: !t.abort,
                }));
          }))
        : ((r = e._zod).check ?? (r.check = () => {})));
  }),
  ft = $constructor(`$ZodCheckRegex`, (e, t) => {
    (dt.init(e, t),
      (e._zod.check = (n) => {
        ((t.pattern.lastIndex = 0),
          !t.pattern.test(n.value) &&
            n.issues.push({
              origin: `string`,
              code: `invalid_format`,
              format: `regex`,
              input: n.value,
              pattern: t.pattern.toString(),
              inst: e,
              continue: !t.abort,
            }));
      }));
  }),
  pt = $constructor(`$ZodCheckLowerCase`, (e, t) => {
    ((t.pattern ??= tt), dt.init(e, t));
  }),
  mt = $constructor(`$ZodCheckUpperCase`, (e, t) => {
    ((t.pattern ??= nt), dt.init(e, t));
  }),
  ht = $constructor(`$ZodCheckIncludes`, (e, t) => {
    W.init(e, t);
    let n = escapeRegex(t.includes);
    ((t.pattern = new RegExp(
      typeof t.position == `number` ? `^.{${t.position},}${n}` : n,
    )),
      (e._zod.check = (n) => {
        n.value.includes(t.includes, t.position) ||
          n.issues.push({
            origin: `string`,
            code: `invalid_format`,
            format: `includes`,
            includes: t.includes,
            input: n.value,
            inst: e,
            continue: !t.abort,
          });
      }));
  }),
  gt = $constructor(`$ZodCheckStartsWith`, (e, t) => {
    W.init(e, t);
    let n = RegExp(`^${escapeRegex(t.prefix)}.*`);
    ((t.pattern ??= n),
      (e._zod.check = (n) => {
        n.value.startsWith(t.prefix) ||
          n.issues.push({
            origin: `string`,
            code: `invalid_format`,
            format: `starts_with`,
            prefix: t.prefix,
            input: n.value,
            inst: e,
            continue: !t.abort,
          });
      }));
  }),
  _t = $constructor(`$ZodCheckEndsWith`, (e, t) => {
    W.init(e, t);
    let n = RegExp(`.*${escapeRegex(t.suffix)}$`);
    ((t.pattern ??= n),
      (e._zod.check = (n) => {
        n.value.endsWith(t.suffix) ||
          n.issues.push({
            origin: `string`,
            code: `invalid_format`,
            format: `ends_with`,
            suffix: t.suffix,
            input: n.value,
            inst: e,
            continue: !t.abort,
          });
      }));
  }),
  vt = $constructor(`$ZodCheckOverwrite`, (e, t) => {
    (W.init(e, t),
      (e._zod.check = (e) => {
        e.value = t.tx(e.value);
      }));
  }),
  Doc = class {
    constructor(e = [], t = {}) {
      ((this.content = []),
        (this.indent = 0),
        (this.args = e),
        (this.closed = t));
    }
    indented(e) {
      this.indent += 1;
      try {
        e(this);
      } finally {
        --this.indent;
      }
    }
    write(e) {
      if (typeof e == `function`) {
        (e(this, { execution: `sync` }), e(this, { execution: `async` }));
        return;
      }
      let t = e
          .split(
            `
`,
          )
          .filter((e) => e),
        n = Math.min(...t.map((e) => e.length - e.trimStart().length)),
        r = t
          .map((e) => e.slice(n))
          .map((e) => ` `.repeat(this.indent * 2) + e);
      for (let e of r) this.content.push(e);
    }
    compile() {
      let e = Function,
        t = this?.content ?? [``];
      return new e(
        ...Object.keys(this.closed),
        `return function (${this.args.join(`, `)}) {\n${t.join(`
`)}\n};`,
      )(...Object.values(this.closed));
    }
  },
  yt = { major: 4, minor: 6, patch: 7 },
  G = $constructor(
    `$ZodType`,
    (e, t) => {
      var n;
      ((e ??= {}),
        (e._zod.def = t),
        (e._zod.bag = e._zod.bag || {}),
        (e._zod.version = yt));
      let r = e._zod.def.checks,
        i = e._zod.traits.has(`$ZodCheck`)
          ? [e, ...(r ?? [])]
          : r?.length
            ? [...r]
            : [];
      for (let t of i) for (let n of t._zod.onattach) n(e);
      if (i.length === 0)
        ((n = e._zod).deferred ?? (n.deferred = []),
          e._zod.deferred?.push(() => {
            e._zod.run = e._zod.parse;
          }));
      else {
        let runChecks = (t, n, r) => {
            if (t.memo) return t;
            let i = aborted(t),
              a;
            for (let o of n) {
              if (o._zod.def.when) {
                if (explicitlyAborted(t) || !o._zod.def.when(t)) continue;
              } else if (i) continue;
              let n = t.issues.length,
                s = o._zod.check(t);
              if (s instanceof Promise && r?.async === !1)
                throw new $ZodAsyncError();
              if (a || s instanceof Promise)
                a = (a ?? Promise.resolve()).then(async () => {
                  (await s,
                    t.issues.length !== n &&
                      (attachSchema(t.issues, n, e), (i ||= aborted(t, n))));
                });
              else {
                if (t.issues.length === n) continue;
                (attachSchema(t.issues, n, e), (i ||= aborted(t, n)));
              }
            }
            return a ? a.then(() => t) : t;
          },
          handleCanaryResult = (t, n, r) => {
            if (aborted(t)) return ((t.aborted = !0), t);
            let a = runChecks(n, i, r);
            if (a instanceof Promise) {
              if (r.async === !1) throw new $ZodAsyncError();
              return a.then((t) => e._zod.parse(t, r));
            }
            return e._zod.parse(a, r);
          };
        e._zod.run = (t, n) => {
          if (n.skipChecks) return e._zod.parse(t, n);
          if (n.direction === `backward`) {
            let r = e._zod.parse(
              { value: t.value, issues: [] },
              { ...n, skipChecks: !0 },
            );
            return r instanceof Promise
              ? r.then((e) => handleCanaryResult(e, t, n))
              : handleCanaryResult(r, t, n);
          }
          let r = e._zod.parse(t, n);
          if (r instanceof Promise) {
            if (n.async === !1) throw new $ZodAsyncError();
            return r.then((e) => runChecks(e, i, n));
          }
          return runChecks(r, i, n);
        };
      }
    },
    {
      get "~standard"() {
        return hide(this, `~standard`, standardProps(this));
      },
      set "~standard"(e) {
        own(this, `~standard`, e);
      },
    },
  ),
  toStandardResult = (e, t) =>
    e.issues.length
      ? { issues: e.issues.map((e) => finalizeIssue(e, t, config())) }
      : { value: e.value };
async function validateAsync(e, t) {
  let n = { async: !0 };
  return toStandardResult(await e._zod.run({ value: t, issues: [] }, n), n);
}
function standardProps(e) {
  return {
    validate: (t) => {
      let n = { async: !1 };
      try {
        let r = e._zod.run({ value: t, issues: [] }, n);
        if (!(r instanceof Promise)) return toStandardResult(r, n);
      } catch {}
      return validateAsync(e, t);
    },
    vendor: `zod`,
    version: 1,
  };
}
var bt = $constructor(`$ZodString`, (e, t) => {
    (G.init(e, t),
      (e._zod.pattern = t.pattern ?? $e),
      (e._zod.parse = (n, r) => {
        if (t.coerce)
          try {
            n.value = String(n.value);
          } catch {}
        return (
          typeof n.value == `string` ||
            n.issues.push({
              expected: `string`,
              code: `invalid_type`,
              input: n.value,
              inst: e,
            }),
          n
        );
      }));
  }),
  K = $constructor(`$ZodStringFormat`, (e, t) => {
    (dt.init(e, t), bt.init(e, t));
  }),
  xt = $constructor(`$ZodGUID`, (e, t) => {
    ((t.pattern ??= Be), K.init(e, t));
  }),
  St = $constructor(`$ZodUUID`, (e, t) => {
    if (t.version) {
      let e = { v1: 1, v2: 2, v3: 3, v4: 4, v5: 5, v6: 6, v7: 7, v8: 8 }[
        t.version
      ];
      if (e === void 0) throw Error(`Invalid UUID version: "${t.version}"`);
      t.pattern ??= uuid(e);
    } else t.pattern ??= uuid();
    K.init(e, t);
  }),
  Ct = $constructor(`$ZodEmail`, (e, t) => {
    ((t.pattern ??= Ve), K.init(e, t));
  });
function canParseURL(e) {
  try {
    return typeof URL < `u` && typeof URL.canParse == `function`
      ? URL.canParse(e)
      : (new URL(e), !0);
  } catch {
    return !1;
  }
}
function validateURL(e, t) {
  return !(`normalize` in t) && !(`hostname` in t) && !(`protocol` in t)
    ? canParseURL(e) || 2
    : parseURLObject(e, t);
}
function parseURLObject(e, t) {
  if (
    !t.normalize &&
    t.protocol?.source === Ye.source &&
    !/^https?:\/\//i.test(e)
  )
    return 1;
  try {
    if (typeof URL < `u`) {
      let t = URL;
      if (typeof t.parse == `function`) return t.parse(e) ?? 2;
    }
    return new URL(e);
  } catch {
    return 2;
  }
}
var wt = /[\t\n\r]/g;
function stripTabAndNewline(e) {
  return e.replace(wt, ``);
}
function urlHostnameOk(e, t) {
  return ((t.lastIndex = 0), t.test(e.hostname));
}
function urlProtocolOk(e, t) {
  return (
    (t.lastIndex = 0),
    t.test(e.protocol.endsWith(`:`) ? e.protocol.slice(0, -1) : e.protocol)
  );
}
var Tt = $constructor(`$ZodURL`, (e, t) => {
    (K.init(e, t),
      (e._zod.check = (n) => {
        try {
          let r = n.value.trim(),
            i = validateURL(r, t);
          if (i === 1) {
            n.issues.push({
              code: `invalid_format`,
              format: `url`,
              note: `Invalid URL format`,
              input: n.value,
              inst: e,
              continue: !t.abort,
            });
            return;
          }
          if (i === 2) {
            n.issues.push({
              code: `invalid_format`,
              format: `url`,
              input: n.value,
              inst: e,
              continue: !t.abort,
            });
            return;
          }
          if (i === !0) {
            n.value = stripTabAndNewline(r);
            return;
          }
          (t.hostname &&
            !urlHostnameOk(i, t.hostname) &&
            n.issues.push({
              code: `invalid_format`,
              format: `url`,
              note: `Invalid hostname`,
              pattern: t.hostname.source,
              input: n.value,
              inst: e,
              continue: !t.abort,
            }),
            t.protocol &&
              !urlProtocolOk(i, t.protocol) &&
              n.issues.push({
                code: `invalid_format`,
                format: `url`,
                note: `Invalid protocol`,
                pattern: t.protocol.source,
                input: n.value,
                inst: e,
                continue: !t.abort,
              }),
            (n.value = t.normalize ? i.href : stripTabAndNewline(r)));
          return;
        } catch {
          n.issues.push({
            code: `invalid_format`,
            format: `url`,
            input: n.value,
            inst: e,
            continue: !t.abort,
          });
        }
      }));
  }),
  Et = $constructor(`$ZodEmoji`, (e, t) => {
    ((t.pattern ??= emoji()), K.init(e, t));
  }),
  Dt = $constructor(`$ZodNanoID`, (e, t) => {
    if (t.length !== void 0 && (!Number.isInteger(t.length) || t.length < 1))
      throw Error(`Invalid nanoid length: ${t.length}`);
    ((t.pattern ??= t.length === void 0 ? Re : nanoidOfLength(t.length)),
      K.init(e, t));
  }),
  Ot = $constructor(`$ZodCUID`, (e, t) => {
    ((t.pattern ??= Ne), K.init(e, t));
  }),
  kt = $constructor(`$ZodCUID2`, (e, t) => {
    ((t.pattern ??= Pe), K.init(e, t));
  }),
  At = $constructor(`$ZodULID`, (e, t) => {
    ((t.pattern ??= Fe), K.init(e, t));
  }),
  jt = $constructor(`$ZodXID`, (e, t) => {
    ((t.pattern ??= Ie), K.init(e, t));
  }),
  Mt = $constructor(`$ZodKSUID`, (e, t) => {
    ((t.pattern ??= Le), K.init(e, t));
  }),
  Nt = $constructor(`$ZodISODateTime`, (e, t) => {
    ((t.pattern ??= datetime(t)), K.init(e, t));
  }),
  Pt = $constructor(`$ZodISODate`, (e, t) => {
    ((t.pattern ??= Qe), K.init(e, t));
  }),
  Ft = $constructor(`$ZodISOTime`, (e, t) => {
    ((t.pattern ??= time(t)), K.init(e, t));
  }),
  It = $constructor(`$ZodISODuration`, (e, t) => {
    ((t.pattern ??= ze), K.init(e, t));
  }),
  Lt = $constructor(`$ZodIPv4`, (e, t) => {
    ((t.pattern ??= Ue), K.init(e, t));
  }),
  Rt = /^[0-9a-fA-F:.]+$/;
function isValidIPv6(e) {
  return Rt.test(e) ? canParseURL(`http://[${e}]`) : !1;
}
var zt = $constructor(`$ZodIPv6`, (e, t) => {
    ((t.pattern ??= We),
      K.init(e, t),
      (e._zod.check = (n) => {
        isValidIPv6(n.value) ||
          n.issues.push({
            code: `invalid_format`,
            format: `ipv6`,
            input: n.value,
            inst: e,
            continue: !t.abort,
          });
      }));
  }),
  Bt = $constructor(`$ZodCIDRv4`, (e, t) => {
    ((t.pattern ??= Ge), K.init(e, t));
  });
function isValidCIDRv6(e) {
  let t = e.split(`/`);
  if (t.length !== 2) return !1;
  let [n, r] = t;
  if (!r) return !1;
  let i = Number(r);
  return `${i}` !== r || i < 0 || i > 128 ? !1 : isValidIPv6(n);
}
var Vt = $constructor(`$ZodCIDRv6`, (e, t) => {
  ((t.pattern ??= Ke),
    K.init(e, t),
    (e._zod.check = (n) => {
      isValidCIDRv6(n.value) ||
        n.issues.push({
          code: `invalid_format`,
          format: `cidrv6`,
          input: n.value,
          inst: e,
          continue: !t.abort,
        });
    }));
});
function isValidBase64(e) {
  if (e === ``) return !0;
  if (/\s/.test(e) || e.length % 4 != 0) return !1;
  try {
    return (atob(e), !0);
  } catch {
    return !1;
  }
}
var Ht = /^[0-9a-zA-Z+/]*={0,2}$/,
  Ut = $constructor(`$ZodBase64`, (e, t) => {
    ((t.pattern ??= Ht),
      K.init(e, t),
      (e._zod.check = (n) => {
        isValidBase64(n.value) ||
          n.issues.push({
            code: `invalid_format`,
            format: `base64`,
            input: n.value,
            inst: e,
            continue: !t.abort,
          });
      }));
  }),
  Wt = /^[A-Za-z0-9_-]*$/;
function isValidBase64URL(e) {
  if (!Wt.test(e)) return !1;
  let t = e.replace(/[-_]/g, (e) => (e === `-` ? `+` : `/`));
  return isValidBase64(t.padEnd(Math.ceil(t.length / 4) * 4, `=`));
}
var Gt = $constructor(`$ZodBase64URL`, (e, t) => {
    ((t.pattern ??= Wt),
      K.init(e, t),
      (e._zod.check = (n) => {
        isValidBase64URL(n.value) ||
          n.issues.push({
            code: `invalid_format`,
            format: `base64url`,
            input: n.value,
            inst: e,
            continue: !t.abort,
          });
      }));
  }),
  Kt = $constructor(`$ZodE164`, (e, t) => {
    ((t.pattern ??= Xe), K.init(e, t));
  });
function isValidJWT(e, t = null) {
  try {
    let n = e.split(`.`);
    if (n.length !== 3) return !1;
    let [r] = n;
    if (!r) return !1;
    let i = JSON.parse(atob(r));
    return !(
      (`typ` in i && i?.typ !== `JWT`) ||
      !i.alg ||
      (t && (!(`alg` in i) || i.alg !== t))
    );
  } catch {
    return !1;
  }
}
var qt = $constructor(`$ZodJWT`, (e, t) => {
    (K.init(e, t),
      (e._zod.check = (n) => {
        isValidJWT(n.value, t.alg) ||
          n.issues.push({
            code: `invalid_format`,
            format: `jwt`,
            input: n.value,
            inst: e,
            continue: !t.abort,
          });
      }));
  }),
  Jt = $constructor(`$ZodNumber`, (e, t) => {
    (G.init(e, t),
      (e._zod.pattern = et),
      (e._zod.parse = (n, r) => {
        if (t.coerce)
          try {
            n.value = Number(n.value);
          } catch {}
        let i = n.value;
        if (typeof i == `number` && !Number.isNaN(i) && Number.isFinite(i))
          return n;
        let a =
          typeof i == `number`
            ? Number.isNaN(i)
              ? `NaN`
              : Number.isFinite(i)
                ? void 0
                : String(i)
            : void 0;
        return (
          n.issues.push({
            expected: `number`,
            code: `invalid_type`,
            input: i,
            inst: e,
            ...(a ? { received: a } : {}),
          }),
          n
        );
      }));
  }),
  Yt = $constructor(`$ZodNumberFormat`, (e, t) => {
    (st.init(e, t), Jt.init(e, t));
  }),
  Xt = $constructor(`$ZodUnknown`, (e, t) => {
    (G.init(e, t), (e._zod.parse = (e) => e));
  }),
  Zt = $constructor(`$ZodNever`, (e, t) => {
    (G.init(e, t),
      (e._zod.parse = (t, n) => (
        t.issues.push({
          expected: `never`,
          code: `invalid_type`,
          input: t.value,
          inst: e,
        }),
        t
      )));
  });
function capSize(e, t) {
  let n = sizeCaps(e._zod.def.checks);
  if (!n.length) return;
  let r = Math.min(...n.map((e) => e[0])),
    i = e._zod.parse;
  e._zod.parse = (n, a) => {
    let o = t(n.value);
    if (o > r && !a?.skipChecks && a?.direction !== `backward`) {
      for (let [t, r] of sizeCaps(e._zod.def.checks))
        if (o > t && r._zod.def.when(n)) {
          let t = n.issues.length;
          return (
            r._zod.check(n),
            (n.issues[t].continue = !1),
            attachSchema(n.issues, t, e),
            n
          );
        }
    }
    return i(n, a);
  };
}
var arraySize = (e) => (Array.isArray(e) ? e.length : -1);
function handleArrayResult(e, t, n) {
  (e.issues.length && t.issues.push(...prefixIssues(n, e.issues)),
    (t.value[n] = e.value));
}
var Qt = $constructor(`$ZodArray`, (e, t) => {
  G.init(e, t);
  let n = U.memoizer;
  (n?.attach(e),
    (e._zod.parse = (r, i) => {
      let a = r.value;
      if (!Array.isArray(a))
        return (
          r.issues.push({
            expected: `array`,
            code: `invalid_type`,
            input: a,
            inst: e,
          }),
          r
        );
      r.value = n ? n.alloc(e, r, Array(a.length), i) : Array(a.length);
      let o = [],
        s = i?.abortEarly;
      for (let e = 0; e < a.length; e++) {
        let n = a[e],
          c = t.element._zod.run({ value: n, issues: [] }, i);
        if (c instanceof Promise)
          o.push(c.then((t) => handleArrayResult(t, r, e)));
        else if (
          (handleArrayResult(c, r, e), s && c.issues.length !== 0 && aborted(c))
        )
          break;
      }
      return o.length ? Promise.all(o).then(() => r) : r;
    }),
    capSize(e, arraySize));
});
function handlePropertyResult(e, t, n, r, i, a) {
  let o = n in r,
    s = a === `optional`;
  if (o || !s || i !== `optional`) {
    if (e.issues.length) {
      if (i !== void 0 && s && !o) return;
      t.issues.push(...prefixIssues(n, e.issues));
    }
    !o && i === void 0
      ? e.issues.length ||
        t.issues.push({
          code: `invalid_type`,
          expected: `nonoptional`,
          input: void 0,
          path: [n],
        })
      : e.value === void 0
        ? (o || (i === `defaulted` && !s)) && (t.value[n] = void 0)
        : (t.value[n] = e.value);
  }
}
var $t = [];
function normalizeDef(e) {
  let t = Object.keys(e.shape),
    n = Object.getOwnPropertySymbols(e.shape),
    r = n.length ? n : $t,
    i = r.length ? [...t, ...r] : t;
  for (let t of i)
    if (!e.shape?.[t]?._zod?.traits?.has(`$ZodType`))
      throw Error(
        `Invalid element at key "${String(t)}": expected a Zod schema`,
      );
  let a = optionalKeys(e.shape);
  return {
    ...e,
    allKeys: i,
    symbolKeys: r,
    keySet: new Set(t),
    numKeys: t.length,
    optionalKeys: new Set(a),
  };
}
function handleCatchall(e, t, n, r, i, a, o) {
  let s = [],
    c = i.keySet,
    l = i.catchall._zod,
    u = l.def.type,
    d = l.optin,
    f = l.optout,
    p = 0;
  for (let i in t) {
    if (o && n.issues.length !== p) {
      if (aborted(n, p)) break;
      p = n.issues.length;
    }
    if (c.has(i)) continue;
    if (i === `__proto__`) {
      u === `never` && s.push(i);
      continue;
    }
    if (u === `never`) {
      s.push(i);
      continue;
    }
    let a = l.run({ value: t[i], issues: [] }, r);
    a instanceof Promise
      ? e.push(a.then((e) => handlePropertyResult(e, n, i, t, d, f)))
      : handlePropertyResult(a, n, i, t, d, f);
  }
  return (
    s.length &&
      n.issues.push({
        code: `unrecognized_keys`,
        keys: s,
        input: t,
        inst: a,
        continue: !0,
      }),
    e.length ? Promise.all(e).then(() => n) : n
  );
}
var en = $constructor(`$ZodObject`, (e, t) => {
    G.init(e, t);
    let n = Object.getOwnPropertyDescriptor(t, `shape`),
      r = n?.get ? n.get.raw : (t.shape ?? {});
    if (r) {
      let get = () => {
        let e = { ...r };
        return (
          Object.defineProperty(t, "shape", { value: e }),
          (get.raw = e),
          e
        );
      };
      ((get.raw = r), Object.defineProperty(t, "shape", { get }));
    }
    let i = cached(() => normalizeDef(t));
    defineLazyInternal(e, `propValues`, (e) => {
      let t = e.def.shape,
        n = {};
      for (let e in t) {
        let r = t[e]._zod;
        if (r.values) {
          Object.prototype.hasOwnProperty.call(n, e) ||
            assignProp(n, e, new Set());
          for (let t of r.values) n[e].add(t);
          r.optin !== void 0 && n[e].add(void 0);
        }
      }
      return n;
    });
    let a = isObject,
      o = t.catchall,
      s,
      c = U.memoizer;
    (c?.attach(e),
      (e._zod.parse = (t, n) => {
        s ??= i.value;
        let r = t.value;
        if (!a(r))
          return (
            t.issues.push({
              expected: `object`,
              code: `invalid_type`,
              input: r,
              inst: e,
            }),
            t
          );
        t.value = c ? c.alloc(e, t, {}, n) : {};
        let l = [],
          u = s.shape,
          d = n?.abortEarly,
          f = t.issues.length;
        for (let e of s.allKeys) {
          if (d && t.issues.length !== f) {
            if (aborted(t, f)) break;
            f = t.issues.length;
          }
          if (e === `__proto__`) continue;
          let i = u[e],
            a = i._zod.optin,
            o = i._zod.optout,
            s = i._zod.run({ value: r[e], issues: [] }, n);
          s instanceof Promise
            ? l.push(s.then((n) => handlePropertyResult(n, t, e, r, a, o)))
            : handlePropertyResult(s, t, e, r, a, o);
        }
        return o
          ? handleCatchall(l, r, t, n, i.value, e, d === !0)
          : l.length
            ? Promise.all(l).then(() => t)
            : t;
      }));
  }),
  tn = $constructor(`$ZodObjectJIT`, (e, t) => {
    en.init(e, t);
    let n = e._zod.parse,
      r = cached(() => normalizeDef(t)),
      i = U.memoizer,
      generateFastpass = (t) => {
        let n = r.value,
          a = n.symbolKeys,
          o = new Doc([`payload`, `ctx`], {
            shape: t,
            inst: e,
            memo: i,
            syms: a,
          }),
          parseStr = (e) =>
            `shape[${e}]._zod.run({ value: input[${e}], issues: [] }, ctx)`,
          prefixStr = (e, t) => `
          let ${e}_ab = false;
          for (let i = 0; i < ${e}.issues.length; i++) {
            const iss = ${e}.issues[i];
            iss.path = iss.path ? [${t}, ...iss.path] : [${t}];
            payload.issues.push(iss);
            if (iss.continue !== true) ${e}_ab = true;
          }
          if (${e}_ab && ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }`;
        o.write(`const input = payload.value;`);
        let s = Object.create(null),
          c = 0;
        for (let e of n.allKeys) s[e] = `key_${c++}`;
        o.write(
          i
            ? `const newResult = memo.alloc(inst, payload, {}, ctx);`
            : `const newResult = {};`,
        );
        for (let e of n.allKeys) {
          if (e === `__proto__`) continue;
          let n = s[e],
            r = typeof e == `symbol` ? `syms[${a.indexOf(e)}]` : esc(e),
            i = `${r} in input`,
            c = t[e],
            l = c?._zod?.optin,
            u = l !== void 0,
            d = c?._zod?.optout === `optional`;
          if ((o.write(`const ${n} = ${parseStr(r)};`), u && d)) {
            let e =
              l === `optional`
                ? `${n}_present`
                : `${n}.value !== undefined || ${n}_present`;
            o.write(`
        const ${n}_present = ${i};
        if (!${n}.issues.length || ${n}_present) {
          if (${n}.issues.length) {${prefixStr(n, r)}
          }

          if (${e}) {
            newResult[${r}] = ${n}.value;
          }
        }

      `);
          } else
            u
              ? (o.write(`
        if (${n}.issues.length) {${prefixStr(n, r)}
        }
      `),
                l === `defaulted`
                  ? o.write(`newResult[${r}] = ${n}.value;`)
                  : o.write(`
        if (${n}.value !== undefined || ${i}) {
          newResult[${r}] = ${n}.value;
        }
      `))
              : o.write(`
        const ${n}_present = ${i};
        if (${n}.issues.length) {${prefixStr(n, r)}
        }
        if (!${n}_present && !${n}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${r}]
          });
          if (ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }
        }

        if (${n}_present) {
          newResult[${r}] = ${n}.value;
        }

      `);
        }
        return (
          o.write(`payload.value = newResult;`),
          o.write(`return payload;`),
          o.compile()
        );
      },
      a,
      o = isObject,
      s = !U.jitless,
      c = s && he.value,
      l = t.catchall,
      u;
    e._zod.parse = (i, d) => {
      u ??= r.value;
      let f = i.value;
      return o(f)
        ? s && c && d?.async === !1 && d.jitless !== !0
          ? ((a ||= generateFastpass(t.shape)),
            (i = a(i, d)),
            l ? handleCatchall([], f, i, d, u, e, d?.abortEarly === !0) : i)
          : n(i, d)
        : (i.issues.push({
            expected: `object`,
            code: `invalid_type`,
            input: f,
            inst: e,
          }),
          i);
    };
  });
function handleUnionResults(e, t, n, r) {
  for (let n of e) if (n.issues.length === 0) return ((t.value = n.value), t);
  let i = e.filter((e) => !aborted(e));
  return i.length === 1
    ? ((t.value = i[0].value), i[0])
    : (t.issues.push({
        code: `invalid_union`,
        input: t.value,
        inst: n,
        errors: e.map((e) =>
          e.issues.map((e) => finalizeIssue(e, r, config())),
        ),
      }),
      t);
}
var nn = $constructor(`$ZodUnion`, (e, t) => {
    (G.init(e, t),
      defineLazyInternal(e, `optin`, (e) =>
        e.def.options.some((e) => e._zod.optin === `defaulted`)
          ? `defaulted`
          : e.def.options.some((e) => e._zod.optin !== void 0)
            ? `optional`
            : void 0,
      ),
      defineLazyInternal(e, `optout`, (e) =>
        e.def.options.some((e) => e._zod.optout === `optional`)
          ? `optional`
          : void 0,
      ),
      defineLazyInternal(e, `values`, (e) => {
        if (e.def.options.every((e) => e._zod.values))
          return new Set(
            e.def.options.flatMap((e) => Array.from(e._zod.values)),
          );
      }),
      defineLazyInternal(e, `pattern`, (e) => {
        if (e.def.options.every((e) => e._zod.pattern)) {
          let t = e.def.options.map((e) => e._zod.pattern);
          return RegExp(`^(${t.map((e) => cleanRegex(e.source)).join(`|`)})$`);
        }
      }));
    let n = t.options.length === 1 ? t.options[0]._zod.run : null;
    e._zod.parse = (r, i) => {
      if (n) return n(r, i);
      let a = !1,
        o = [];
      for (let e of t.options) {
        let t = e._zod.run({ value: r.value, issues: [] }, i);
        if (t instanceof Promise) (o.push(t), (a = !0));
        else {
          if (t.issues.length === 0) return t;
          o.push(t);
        }
      }
      return a
        ? Promise.all(o).then((t) => handleUnionResults(t, r, e, i))
        : handleUnionResults(o, r, e, i);
    };
  }),
  rn = $constructor(`$ZodIntersection`, (e, t) => {
    (G.init(e, t),
      (e._zod.parse = (e, n) => {
        let r = e.value,
          i = t.left._zod.run({ value: r, issues: [] }, n),
          a = t.right._zod.run({ value: r, issues: [] }, n);
        return i instanceof Promise || a instanceof Promise
          ? Promise.all([i, a]).then(([t, n]) =>
              handleIntersectionResults(e, t, n),
            )
          : handleIntersectionResults(e, i, a);
      }));
  });
function mergeValues(e, t) {
  if (e === t || (e instanceof Date && t instanceof Date && +e == +t))
    return { valid: !0, data: e };
  if (isPlainObject(e) && isPlainObject(t)) {
    let n = Object.keys(t),
      r = Object.keys(e).filter((e) => n.indexOf(e) !== -1),
      i = { ...e, ...t };
    Object.prototype.hasOwnProperty.call(i, `__proto__`) && delete i.__proto__;
    for (let n of r) {
      if (n === `__proto__`) continue;
      let r = mergeValues(e[n], t[n]);
      if (!r.valid)
        return { valid: !1, mergeErrorPath: [n, ...r.mergeErrorPath] };
      i[n] = r.data;
    }
    return { valid: !0, data: i };
  }
  if (Array.isArray(e) && Array.isArray(t)) {
    if (e.length !== t.length) return { valid: !1, mergeErrorPath: [] };
    let n = [];
    for (let r = 0; r < e.length; r++) {
      let i = e[r],
        a = t[r],
        o = mergeValues(i, a);
      if (!o.valid)
        return { valid: !1, mergeErrorPath: [r, ...o.mergeErrorPath] };
      n.push(o.data);
    }
    return { valid: !0, data: n };
  }
  return { valid: !1, mergeErrorPath: [] };
}
function handleIntersectionResults(e, t, n) {
  let r = new Map(),
    i,
    a = new Map(),
    collect = (e, t) => {
      let n;
      if (e.code === `unrecognized_keys` && !e.path?.length)
        ((i ??= e), (n = e.keys));
      else if (
        e.code === `invalid_key` &&
        e.origin === `record` &&
        e.path?.length === 1
      ) {
        let t = String(e.path[0]);
        (a.has(t) || a.set(t, e), (n = [t]));
      } else return !1;
      for (let e of n) (r.has(e) || r.set(e, {}), (r.get(e)[t] = !0));
      return !0;
    };
  for (let n of t.issues) collect(n, `l`) || e.issues.push(n);
  for (let t of n.issues) collect(t, `r`) || e.issues.push(t);
  let o = [...r].filter(([, e]) => e.l && e.r).map(([e]) => e);
  if (o.length) {
    let t = i ? o.filter((e) => i.keys.includes(e)) : [];
    t.length && e.issues.push({ ...i, keys: t });
    for (let n of o) !t.includes(n) && a.has(n) && e.issues.push(a.get(n));
  }
  let s = mergeValues(t.value, n.value);
  if (!s.valid) {
    if (aborted(e)) return e;
    throw Error(
      `Unmergable intersection. Error path: ${JSON.stringify(s.mergeErrorPath)}`,
    );
  }
  return ((e.value = s.data), e);
}
var an = $constructor(`$ZodEnum`, (e, t) => {
    G.init(e, t);
    let n = getEnumValues(t.entries),
      r = new Set(n);
    ((e._zod.values = r),
      defineLazyInternal(e, `pattern`, (e) => {
        let t = getEnumValues(e.def.entries).filter((e) => ge.has(typeof e));
        return RegExp(
          t.length
            ? `^(${t.map((e) => escapeRegex(e.toString())).join(`|`)})$`
            : `^[^\\s\\S]$`,
        );
      }),
      (e._zod.parse = (t, i) => {
        let a = t.value;
        return (
          r.has(a) ||
            t.issues.push({
              code: `invalid_value`,
              values: n,
              input: a,
              inst: e,
            }),
          t
        );
      }));
  }),
  on = $constructor(`$ZodTransform`, (e, t) => {
    (G.init(e, t),
      (e._zod.optin = `optional`),
      U.memoizer?.guard(e),
      (e._zod.parse = (n, r) => {
        if (r.direction === `backward`)
          throw new $ZodEncodeError(e.constructor.name);
        let i = t.transform(n.value, n);
        if (r.async)
          return (i instanceof Promise ? i : Promise.resolve(i)).then(
            (e) => ((n.value = e), n),
          );
        if (i instanceof Promise) throw new $ZodAsyncError();
        return ((n.value = i), n);
      }));
  });
function handleOptionalResult(e, t) {
  return ((e.value = t.issues.length ? void 0 : t.value), e);
}
var sn = $constructor(`$ZodOptional`, (e, t) => {
    (G.init(e, t),
      defineLazyInternal(e, `optin`, (e) =>
        e.def.innerType._zod.optin === `defaulted` ? `defaulted` : `optional`,
      ),
      (e._zod.optout = `optional`),
      defineLazyInternal(e, `values`, (e) => {
        let t = e.def.innerType._zod.values;
        return t ? new Set([...t, void 0]) : void 0;
      }),
      defineLazyInternal(e, `pattern`, (e) => {
        let t = e.def.innerType._zod.pattern;
        return t ? RegExp(`^(${cleanRegex(t.source)})?$`) : void 0;
      }),
      (e._zod.parse = (e, n) => {
        if (e.value === void 0) {
          if (t.innerType._zod.optin !== `defaulted`) return e;
          let r = t.innerType._zod.run({ value: e.value, issues: [] }, n);
          return r instanceof Promise
            ? r.then((t) => handleOptionalResult(e, t))
            : handleOptionalResult(e, r);
        }
        return t.innerType._zod.run(e, n);
      }));
  }),
  cn = $constructor(`$ZodExactOptional`, (e, t) => {
    (sn.init(e, t),
      defineLazyInternal(e, `values`, (e) => e.def.innerType._zod.values),
      defineLazyInternal(e, `pattern`, (e) => e.def.innerType._zod.pattern),
      (e._zod.parse = (e, n) => t.innerType._zod.run(e, n)));
  }),
  ln = $constructor(`$ZodNullable`, (e, t) => {
    (G.init(e, t),
      defineLazyInternal(e, `optin`, (e) => e.def.innerType._zod.optin),
      defineLazyInternal(e, `optout`, (e) => e.def.innerType._zod.optout),
      defineLazyInternal(e, `pattern`, (e) => {
        let t = e.def.innerType._zod.pattern;
        return t ? RegExp(`^(${cleanRegex(t.source)}|null)$`) : void 0;
      }),
      defineLazyInternal(e, `values`, (e) =>
        e.def.innerType._zod.values
          ? new Set([...e.def.innerType._zod.values, null])
          : void 0,
      ),
      (e._zod.parse = (e, n) =>
        e.value === null ? e : t.innerType._zod.run(e, n)));
  }),
  un = $constructor(`$ZodDefault`, (e, t) => {
    (G.init(e, t),
      (e._zod.optin = `defaulted`),
      defineLazyInternal(e, `values`, (e) => e.def.innerType._zod.values),
      (e._zod.parse = (e, n) => {
        if (n.direction === `backward`) return t.innerType._zod.run(e, n);
        if (e.value === void 0) return ((e.value = t.defaultValue), e);
        let r = t.innerType._zod.run(e, n);
        return r instanceof Promise
          ? r.then((e) => handleDefaultResult(e, t))
          : handleDefaultResult(r, t);
      }));
  });
function handleDefaultResult(e, t) {
  return (e.value === void 0 && (e.value = t.defaultValue), e);
}
var dn = $constructor(`$ZodPrefault`, (e, t) => {
    (G.init(e, t),
      (e._zod.optin = `defaulted`),
      defineLazyInternal(e, `values`, (e) => e.def.innerType._zod.values),
      (e._zod.parse = (e, n) => (
        n.direction === `backward` ||
          (e.value === void 0 && (e.value = t.defaultValue)),
        t.innerType._zod.run(e, n)
      )));
  }),
  pn = $constructor(`$ZodNonOptional`, (e, t) => {
    (G.init(e, t),
      defineLazyInternal(e, `values`, (e) => {
        let t = e.def.innerType._zod.values;
        return t ? new Set([...t].filter((e) => e !== void 0)) : void 0;
      }),
      (e._zod.parse = (n, r) => {
        let i = t.innerType._zod.run(n, r);
        return i instanceof Promise
          ? i.then((t) => handleNonOptionalResult(t, e))
          : handleNonOptionalResult(i, e);
      }));
  });
function handleNonOptionalResult(e, t) {
  return (
    !e.issues.length &&
      e.value === void 0 &&
      e.issues.push({
        code: `invalid_type`,
        expected: `nonoptional`,
        input: e.value,
        inst: t,
      }),
    e
  );
}
function handleCatchResult(e, t, n, r) {
  return t.issues.length
    ? ((e.value = n.catchValue({
        ...t,
        value: e.value,
        error: { issues: t.issues.map((e) => finalizeIssue(e, r, config())) },
        input: e.value,
      })),
      e)
    : ((e.value = t.value), t.memo && (e.memo = !0), e);
}
var mn = $constructor(`$ZodCatch`, (e, t) => {
    (G.init(e, t),
      defineLazyInternal(e, `optin`, (e) =>
        e.def.innerType._zod.optin === `defaulted` ? `defaulted` : `optional`,
      ),
      defineLazyInternal(e, `optout`, (e) => e.def.innerType._zod.optout),
      defineLazyInternal(e, `values`, (e) => e.def.innerType._zod.values),
      (e._zod.parse = (e, n) => {
        if (n.direction === `backward`) return t.innerType._zod.run(e, n);
        let r = t.innerType._zod.run({ value: e.value, issues: [] }, n);
        return r instanceof Promise
          ? r.then((r) => handleCatchResult(e, r, t, n))
          : handleCatchResult(e, r, t, n);
      }));
  }),
  hn = $constructor(`$ZodPipe`, (e, t) => {
    (G.init(e, t),
      defineLazyInternal(e, `values`, (e) => e.def.in._zod.values),
      defineLazyInternal(e, `optin`, (e) => e.def.in._zod.optin),
      defineLazyInternal(e, `optout`, (e) => e.def.out._zod.optout),
      defineLazyInternal(e, `propValues`, (e) => e.def.in._zod.propValues),
      (e._zod.parse = (e, n) => {
        if (n.direction === `backward`) {
          let r = t.out._zod.run(e, n);
          return r instanceof Promise
            ? r.then((e) => handlePipeResult(e, t.in, n))
            : handlePipeResult(r, t.in, n);
        }
        let r = t.in._zod.run(e, n);
        return r instanceof Promise
          ? r.then((e) => handlePipeResult(e, t.out, n))
          : handlePipeResult(r, t.out, n);
      }));
  });
function handlePipeResult(e, t, n) {
  return e.issues.some((e) => e.code !== `unrecognized_keys`)
    ? ((e.aborted = !0), e)
    : t._zod.run({ value: e.value, issues: e.issues }, n);
}
var gn = $constructor(`$ZodReadonly`, (e, t) => {
  (G.init(e, t),
    defineLazyInternal(e, `propValues`, (e) => e.def.innerType._zod.propValues),
    defineLazyInternal(e, `values`, (e) => e.def.innerType._zod.values),
    defineLazyInternal(e, `optin`, (e) => e.def.innerType?._zod?.optin),
    defineLazyInternal(e, `optout`, (e) => e.def.innerType?._zod?.optout),
    (e._zod.parse = (e, n) => {
      if (n.direction === `backward`) return t.innerType._zod.run(e, n);
      let r = t.innerType._zod.run(e, n);
      return r instanceof Promise
        ? r.then(handleReadonlyResult)
        : handleReadonlyResult(r);
    }));
});
function handleReadonlyResult(e) {
  return (e.memo || (e.value = Object.freeze(e.value)), e);
}
var _n = $constructor(`$ZodCustom`, (e, t) => {
  (W.init(e, t),
    G.init(e, t),
    (e._zod.parse = (e, t) => e),
    (e._zod.check = (n) => {
      let r = n.value,
        i = t.fn(r);
      if (i instanceof Promise)
        return i.then((t) => handleRefineResult(t, n, r, e));
      handleRefineResult(i, n, r, e);
    }));
});
function handleRefineResult(e, t, n, r) {
  if (!e) {
    let e = {
      code: `custom`,
      input: n,
      inst: r,
      path: [...(r._zod.def.path ?? [])],
      continue: !r._zod.def.abort,
    };
    (r._zod.def.params && (e.params = r._zod.def.params),
      t.issues.push(issue(e)));
  }
}
var $ZodCyclicError = class extends Error {
    constructor() {
      (super(`Cannot parse a reference cycle that closes through a transform`),
        (this.name = `ZodCyclicError`));
    }
  },
  vn = `~memo`,
  yn = [];
function isRef(e) {
  return typeof e == `object` && !!e;
}
function cloneIssues(e) {
  return e.map((e) => (e.path ? { ...e, path: e.path.slice() } : { ...e }));
}
var bn = new WeakMap(),
  q = 0,
  xn = 1,
  J = 2;
function isRecursive(e, t, n) {
  let r = bn.get(e);
  if (r !== void 0) return r ? J : q;
  if (t.has(e)) return J;
  t.add(e);
  let i = q,
    check = (e) => {
      if (i !== J && e?._zod) {
        let r = isRecursive(e, t, n);
        r > i && (i = r);
      }
    },
    shape = (e, r) => {
      let i = q;
      for (let a of Reflect.ownKeys(e)) {
        let o = Object.getOwnPropertyDescriptor(e, a);
        if (r && !o.enumerable) continue;
        let s = o.get ? xn : o.value?._zod ? isRecursive(o.value, t, n) : q;
        s > i && (i = s);
      }
      return i;
    },
    merge = (e) => {
      e > i && (i = e);
    },
    a = e._zod.def;
  switch (a.type) {
    case `object`: {
      let e = rawShape(a);
      (merge(e ? shape(e, !0) : xn), check(a.catchall));
      break;
    }
    case `array`:
      check(a.element);
      break;
    case `tuple`:
      for (let e of a.items) check(e);
      check(a.rest);
      break;
    case `record`:
    case `map`:
      (check(a.keyType), check(a.valueType));
      break;
    case `set`:
      check(a.valueType);
      break;
    case `union`:
      for (let e of a.options) check(e);
      break;
    case `intersection`:
      (check(a.left), check(a.right));
      break;
    case `optional`:
    case `nullable`:
    case `default`:
    case `prefault`:
    case `catch`:
    case `readonly`:
    case `nonoptional`:
    case `promise`:
    case `success`:
      check(a.innerType);
      break;
    case `pipe`:
      (check(a.in), check(a.out));
      break;
    case `function`:
      (check(a.input), check(a.output));
      break;
    case `lazy`: {
      let r = a._cachedInner ?? (n ? e._zod.innerType : void 0);
      merge(r ? isRecursive(r, t, !1) : xn);
      break;
    }
    case `template_literal`:
    case `string`:
    case `number`:
    case `int`:
    case `boolean`:
    case `bigint`:
    case `symbol`:
    case `undefined`:
    case `null`:
    case `void`:
    case `never`:
    case `any`:
    case `unknown`:
    case `date`:
    case `nan`:
    case `enum`:
    case `literal`:
    case `file`:
    case `transform`:
    case `custom`:
      break;
    default:
      for (let e in a) {
        let t = Object.getOwnPropertyDescriptor(a, e);
        if (!t || t.get) continue;
        let n = t.value;
        if (n && typeof n == `object`) {
          if (n._zod) check(n);
          else if (Array.isArray(n)) for (let e of n) check(e);
        }
      }
  }
  return (t.delete(e), settle(e, i));
}
function settle(e, t) {
  return (t !== xn && bn.set(e, t === J), t);
}
function bucketFor(e, t) {
  let n = e.buckets.get(t);
  return (n || ((n = new WeakMap()), e.buckets.set(t, n)), n);
}
var Sn,
  Cn = [],
  wn = {
    alloc(e, t, n) {
      let r = Sn;
      if (!r) return n;
      Sn = void 0;
      let i = { value: n, issues: null };
      return (r.set(t.value, i), Cn.push(i), n);
    },
    guard(e) {
      var t;
      ((t = e._zod).deferred ?? (t.deferred = []),
        e._zod.deferred.push(() => {
          let t = e._zod.parse,
            wrapped = (e, n) => {
              if (n.direction !== `backward` && isBackEdge(n, e.value))
                throw new $ZodCyclicError();
              return t(e, n);
            };
          ((e._zod.parse = wrapped),
            e._zod.run === t && (e._zod.run = wrapped));
        }));
    },
    attach(e) {
      var t;
      let n,
        r = !1,
        i,
        a;
      ((t = e._zod).deferred ?? (t.deferred = []),
        e._zod.deferred.push(() => {
          let t = e._zod.parse,
            wrapped = (o, s) => {
              if (n === void 0) {
                let i = isRecursive(e, new Set(), !1);
                if (i === q)
                  return (
                    (e._zod.parse = t),
                    e._zod.run === wrapped && (e._zod.run = t),
                    t(o, s)
                  );
                i === J || r ? (n = !0) : (r = !0);
              }
              let c = o.value;
              if (!isRef(c)) return t(o, s);
              let l = s[vn];
              l ||
                ((l = { buckets: new WeakMap(), backEdges: void 0 }),
                (s[vn] = l));
              let u;
              i === s ? (u = a) : ((u = bucketFor(l, e)), (i = s), (a = u));
              let d = u.get(c);
              if (d)
                return (
                  (o.value = d.value),
                  d.issues
                    ? d.issues.length && o.issues.push(...cloneIssues(d.issues))
                    : ((o.memo = !0),
                      l.backEdges ?? (l.backEdges = new WeakSet()),
                      l.backEdges.add(d.value)),
                  o
                );
              Sn = u;
              let f = Cn.length,
                p = t(o, s);
              Sn = void 0;
              let m = Cn.length > f ? Cn.pop() : void 0;
              return p instanceof Promise
                ? p.then(
                    (e) => (
                      m &&
                        (m.issues = e.issues.length
                          ? cloneIssues(e.issues)
                          : yn),
                      e
                    ),
                  )
                : (m &&
                    (m.issues = p.issues.length ? cloneIssues(p.issues) : yn),
                  p);
            };
          ((e._zod.parse = wrapped),
            e._zod.run === t && (e._zod.run = wrapped));
        }));
    },
  };
function memoizer() {
  return wn;
}
function isBackEdge(e, t) {
  let n = e[vn]?.backEdges;
  return n !== void 0 && isRef(t) && n.has(t);
}
var error = () => {
  let e = {
    string: { unit: `characters`, verb: `to have` },
    file: { unit: `bytes`, verb: `to have` },
    array: { unit: `items`, verb: `to have` },
    set: { unit: `items`, verb: `to have` },
    map: { unit: `entries`, verb: `to have` },
  };
  function getSizing(t) {
    return e[t] ?? null;
  }
  let t = {
      regex: `input`,
      email: `email address`,
      url: `URL`,
      emoji: `emoji`,
      uuid: `UUID`,
      uuidv4: `UUIDv4`,
      uuidv6: `UUIDv6`,
      nanoid: `nanoid`,
      guid: `GUID`,
      cuid: `cuid`,
      cuid2: `cuid2`,
      ulid: `ULID`,
      xid: `XID`,
      ksuid: `KSUID`,
      datetime: `ISO datetime`,
      date: `ISO date`,
      time: `ISO time`,
      duration: `ISO duration`,
      ipv4: `IPv4 address`,
      ipv6: `IPv6 address`,
      mac: `MAC address`,
      cidrv4: `IPv4 range`,
      cidrv6: `IPv6 range`,
      base64: `base64-encoded string`,
      base64url: `base64url-encoded string`,
      json_string: `JSON string`,
      e164: `E.164 number`,
      currency_code: `currency code`,
      credit_card: `credit card number`,
      iban: `IBAN`,
      jwt: `JWT`,
      template_literal: `input`,
    },
    n = { nan: `NaN` };
  function getTypeName(e, t) {
    return e === `number` && typeof t == `number` && !Number.isFinite(t)
      ? String(t)
      : (n[e] ?? e);
  }
  return (e) => {
    switch (e.code) {
      case `invalid_type`:
        return `Invalid input: expected ${getTypeName(e.expected)}, received ${getTypeName(parsedType(e.input), e.input)}`;
      case `invalid_value`:
        return e.values.length === 1
          ? `Invalid input: expected ${stringifyPrimitive(e.values[0])}`
          : `Invalid option: expected one of ${joinValues(e.values, `|`)}`;
      case `too_big`: {
        let t = e.exact ? `exactly ` : e.inclusive ? `<=` : `<`,
          n = getSizing(e.origin);
        return n
          ? `Too big: expected ${e.origin ?? `value`} to have ${t}${e.maximum.toString()} ${n.unit ?? `elements`}`
          : `Too big: expected ${e.origin ?? `value`} to be ${t}${e.maximum.toString()}`;
      }
      case `too_small`: {
        let t = e.exact ? `exactly ` : e.inclusive ? `>=` : `>`,
          n = getSizing(e.origin);
        return n
          ? `Too small: expected ${e.origin} to have ${t}${e.minimum.toString()} ${n.unit}`
          : `Too small: expected ${e.origin} to be ${t}${e.minimum.toString()}`;
      }
      case `invalid_format`: {
        let n = e;
        return n.format === `starts_with`
          ? `Invalid string: must start with "${n.prefix}"`
          : n.format === `ends_with`
            ? `Invalid string: must end with "${n.suffix}"`
            : n.format === `includes`
              ? `Invalid string: must include "${n.includes}"`
              : n.format === `regex`
                ? `Invalid string: must match pattern ${n.pattern}`
                : `Invalid ${t[n.format] ?? e.format}`;
      }
      case `not_multiple_of`:
        return `Invalid number: must be a multiple of ${e.divisor}`;
      case `unrecognized_keys`:
        return `Unrecognized key${e.keys.length > 1 ? `s` : ``}: ${joinValues(e.keys, `, `)}`;
      case `invalid_key`:
        return `Invalid key in ${e.origin}`;
      case `invalid_union`:
        return e.options && Array.isArray(e.options) && e.options.length > 0
          ? `Invalid discriminator value. Expected ${e.options.map((e) => `'${e}'`).join(` | `)}`
          : e.inclusive === !1
            ? `Invalid input: more than one option matched`
            : `Invalid input`;
      case `invalid_element`:
        return `Invalid value in ${e.origin}`;
      default:
        return `Invalid input`;
    }
  };
};
function en_default() {
  return { localeError: error() };
}
t(en_default, `default`);
var Tn,
  $ZodRegistry = class {
    constructor() {
      ((this._map = new WeakMap()), (this._idmap = new Map()));
    }
    add(e, ...t) {
      let n = t[0];
      return (
        this._map.set(e, n),
        n && typeof n == `object` && `id` in n && this._idmap.set(n.id, e),
        this
      );
    }
    clear() {
      return ((this._map = new WeakMap()), (this._idmap = new Map()), this);
    }
    remove(e) {
      let t = this._map.get(e);
      return (
        t && typeof t == `object` && `id` in t && this._idmap.delete(t.id),
        this._map.delete(e),
        this
      );
    }
    get(e) {
      let t = e._zod.parent;
      if (t) {
        let n = { ...(this.get(t) ?? {}) };
        delete n.id;
        let r = { ...n, ...this._map.get(e) };
        return Object.keys(r).length ? r : void 0;
      }
      return this._map.get(e);
    }
    has(e) {
      return this._map.has(e);
    }
  };
function registry() {
  return new $ZodRegistry();
}
(Tn = globalThis).__zod_globalRegistry ??
  (Tn.__zod_globalRegistry = registry());
var En = globalThis.__zod_globalRegistry;
function snapshotChecks(e) {
  return ((e.checks &&= [...e.checks]), e);
}
function _string(e, t) {
  return new e(snapshotChecks({ type: `string`, ...normalizeParams(t) }));
}
function _email(e, t) {
  return new e({
    type: `string`,
    format: `email`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _guid(e, t) {
  return new e({
    type: `string`,
    format: `guid`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _uuid(e, t) {
  return new e({
    type: `string`,
    format: `uuid`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _uuidv4(e, t) {
  return new e({
    type: `string`,
    format: `uuid`,
    check: `string_format`,
    abort: !1,
    version: `v4`,
    ...normalizeParams(t),
  });
}
function _uuidv6(e, t) {
  return new e({
    type: `string`,
    format: `uuid`,
    check: `string_format`,
    abort: !1,
    version: `v6`,
    ...normalizeParams(t),
  });
}
function _uuidv7(e, t) {
  return new e({
    type: `string`,
    format: `uuid`,
    check: `string_format`,
    abort: !1,
    version: `v7`,
    ...normalizeParams(t),
  });
}
function _url(e, t) {
  return new e({
    type: `string`,
    format: `url`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _emoji(e, t) {
  return new e({
    type: `string`,
    format: `emoji`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _nanoid(e, t) {
  return new e({
    type: `string`,
    format: `nanoid`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _cuid(e, t) {
  return new e({
    type: `string`,
    format: `cuid`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _cuid2(e, t) {
  return new e({
    type: `string`,
    format: `cuid2`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _ulid(e, t) {
  return new e({
    type: `string`,
    format: `ulid`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _xid(e, t) {
  return new e({
    type: `string`,
    format: `xid`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _ksuid(e, t) {
  return new e({
    type: `string`,
    format: `ksuid`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _ipv4(e, t) {
  return new e({
    type: `string`,
    format: `ipv4`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _ipv6(e, t) {
  return new e({
    type: `string`,
    format: `ipv6`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _cidrv4(e, t) {
  return new e({
    type: `string`,
    format: `cidrv4`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _cidrv6(e, t) {
  return new e({
    type: `string`,
    format: `cidrv6`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _base64(e, t) {
  return new e({
    type: `string`,
    format: `base64`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _base64url(e, t) {
  return new e({
    type: `string`,
    format: `base64url`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _e164(e, t) {
  return new e({
    type: `string`,
    format: `e164`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _jwt(e, t) {
  return new e({
    type: `string`,
    format: `jwt`,
    check: `string_format`,
    abort: !1,
    ...normalizeParams(t),
  });
}
function _isoDateTime(e, t) {
  return new e({
    type: `string`,
    format: `datetime`,
    check: `string_format`,
    offset: !1,
    local: !1,
    precision: null,
    ...normalizeParams(t),
  });
}
function _isoDate(e, t) {
  return new e({
    type: `string`,
    format: `date`,
    check: `string_format`,
    ...normalizeParams(t),
  });
}
function _isoTime(e, t) {
  return new e({
    type: `string`,
    format: `time`,
    check: `string_format`,
    precision: null,
    ...normalizeParams(t),
  });
}
function _isoDuration(e, t) {
  return new e({
    type: `string`,
    format: `duration`,
    check: `string_format`,
    ...normalizeParams(t),
  });
}
function _number(e, t) {
  return new e(
    snapshotChecks({ type: `number`, checks: [], ...normalizeParams(t) }),
  );
}
function _int(e, t) {
  return new e({
    type: `number`,
    check: `number_format`,
    abort: !1,
    format: `safeint`,
    ...normalizeParams(t),
  });
}
function _unknown(e) {
  return new e({ type: `unknown` });
}
function _never(e, t) {
  return new e({ type: `never`, ...normalizeParams(t) });
}
function _lt(e, t) {
  return new it({
    check: `less_than`,
    ...normalizeParams(t),
    value: e,
    inclusive: !1,
  });
}
function _lte(e, t) {
  return new it({
    check: `less_than`,
    ...normalizeParams(t),
    value: e,
    inclusive: !0,
  });
}
function _gt(e, t) {
  return new at({
    check: `greater_than`,
    ...normalizeParams(t),
    value: e,
    inclusive: !1,
  });
}
function _gte(e, t) {
  return new at({
    check: `greater_than`,
    ...normalizeParams(t),
    value: e,
    inclusive: !0,
  });
}
function _multipleOf(e, t) {
  return new ot({ check: `multiple_of`, ...normalizeParams(t), value: e });
}
function _maxLength(e, t) {
  return new ct({ check: `max_length`, ...normalizeParams(t), maximum: e });
}
function _minLength(e, t) {
  return new lt({ check: `min_length`, ...normalizeParams(t), minimum: e });
}
function _length(e, t) {
  return new ut({ check: `length_equals`, ...normalizeParams(t), length: e });
}
function _regex(e, t) {
  return new ft({
    check: `string_format`,
    format: `regex`,
    ...normalizeParams(t),
    pattern: e,
  });
}
function _lowercase(e) {
  return new pt({
    check: `string_format`,
    format: `lowercase`,
    ...normalizeParams(e),
  });
}
function _uppercase(e) {
  return new mt({
    check: `string_format`,
    format: `uppercase`,
    ...normalizeParams(e),
  });
}
function _includes(e, t) {
  return new ht({
    check: `string_format`,
    format: `includes`,
    ...normalizeParams(t),
    includes: e,
  });
}
function _startsWith(e, t) {
  return new gt({
    check: `string_format`,
    format: `starts_with`,
    ...normalizeParams(t),
    prefix: e,
  });
}
function _endsWith(e, t) {
  return new _t({
    check: `string_format`,
    format: `ends_with`,
    ...normalizeParams(t),
    suffix: e,
  });
}
function _overwrite(e) {
  return new vt({ check: `overwrite`, tx: e });
}
function _normalize(e) {
  return _overwrite((t) => t.normalize(e));
}
function _trim() {
  return _overwrite((e) => e.trim());
}
function _toLowerCase() {
  return _overwrite((e) => e.toLowerCase());
}
function _toUpperCase() {
  return _overwrite((e) => e.toUpperCase());
}
function _slugify() {
  return _overwrite((e) => slugify(e));
}
function _array(e, t, n) {
  return new e({ type: `array`, element: t, ...normalizeParams(n) });
}
function _refine(e, t, n) {
  return new e({
    type: `custom`,
    check: `custom`,
    fn: t,
    ...normalizeParams(n),
  });
}
function _superRefine(e, t) {
  let n = _check(
    (t) => (
      (t.addIssue = (e) => {
        if (typeof e == `string`) t.issues.push(issue(e, t.value, n._zod.def));
        else {
          let r = e;
          (r.fatal && (r.continue = !1),
            (r.code ??= `custom`),
            `input` in r || (r.input = t.value),
            (r.inst ??= n),
            (r.continue ??= !n._zod.def.abort),
            t.issues.push(issue(r)));
        }
      }),
      e(t.value, t)
    ),
    t,
  );
  return n;
}
function _check(e, t) {
  let n = new W({ check: `custom`, ...normalizeParams(t) });
  return ((n._zod.check = e), n);
}
function assignProps(e, ...t) {
  for (let n of t)
    for (let t of Reflect.ownKeys(n))
      Object.prototype.propertyIsEnumerable.call(n, t) &&
        assignProp(e, t, n[t]);
  return e;
}
function initializeContext(e) {
  let t = e?.target ?? `draft-2020-12`;
  return (
    t === `draft-4` && (t = `draft-04`),
    t === `draft-7` && (t = `draft-07`),
    {
      processors: e.processors ?? {},
      metadataRegistry: e?.metadata ?? En,
      target: t,
      unrepresentable: e?.unrepresentable ?? `throw`,
      override: e?.override ?? (() => {}),
      io: e?.io ?? `output`,
      counter: 0,
      seen: new Map(),
      sharedDefsExtractedFor: void 0,
      sharedEmitDoneFor: void 0,
      cycles: e?.cycles ?? `ref`,
      reused: e?.reused ?? `inline`,
      intersections: [],
      deferred: [],
      external: e?.external ?? void 0,
    }
  );
}
function handleUnrepresentable(e, t, n, r, i) {
  let a =
    typeof t.unrepresentable == `function`
      ? t.unrepresentable({ zodSchema: e, path: r.path, message: i })
      : t.unrepresentable;
  if (a === `any`) return !1;
  if (a === void 0 || a === `throw`) throw Error(i);
  return (Object.assign(n, a), !0);
}
function processSchema(e, t, n = { path: [], schemaPath: [] }) {
  var r;
  let i = e._zod.def,
    a = t.seen.get(e);
  if (a)
    return (
      a.count++,
      n.schemaPath.includes(e) && (a.cycle = n.path),
      a.schema
    );
  let o = { schema: {}, count: 1, cycle: void 0, path: n.path };
  (t.seen.set(e, o),
    (t.sharedDefsExtractedFor = void 0),
    (t.sharedEmitDoneFor = void 0));
  let s = e._zod.toJSONSchema?.();
  if (s) o.schema = s;
  else {
    let r = { ...n, schemaPath: [...n.schemaPath, e], path: n.path };
    if (e._zod.processJSONSchema) e._zod.processJSONSchema(t, o.schema, r);
    else {
      let n = o.schema,
        a = t.processors[i.type];
      if (!a)
        throw Error(
          `[toJSONSchema]: Non-representable type encountered: ${i.type}`,
        );
      a(e, t, n, r);
    }
    let a = e._zod.parent;
    a && ((o.ref ||= a), processSchema(a, t, r), (t.seen.get(a).isParent = !0));
  }
  let c = t.metadataRegistry.get(e);
  return (
    c && assignProps(o.schema, c),
    t.io === `input` &&
      isTransforming(e) &&
      (delete o.schema.examples, delete o.schema.default),
    t.io === `input` &&
      `_prefault` in o.schema &&
      ((r = o.schema).default ?? (r.default = o.schema._prefault)),
    delete o.schema._prefault,
    t.seen.get(e).schema
  );
}
function encodeJSONPointerSegment(e) {
  return e.replace(/~/g, `~0`).replace(/\//g, `~1`);
}
function extractDefs(e, t) {
  let n = e.seen.get(t);
  if (!n) throw Error(`Unprocessed schema. This is a bug in Zod.`);
  if (e.external && e.sharedDefsExtractedFor === e.external) return;
  let r = new Map();
  for (let t of e.seen.entries()) {
    let n = e.metadataRegistry.get(t[0])?.id;
    if (n) {
      let e = r.get(n);
      if (e && e !== t[0])
        throw Error(
          `Duplicate schema id "${n}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`,
        );
      r.set(n, t[0]);
    }
  }
  let makeURI = (t) => {
      let r = e.target === `draft-2020-12` ? `$defs` : `definitions`;
      if (e.external) {
        let n = e.external.registry.get(t[0])?.id,
          i = e.external.uri ?? ((e) => e);
        if (n) return { ref: i(n) };
        let a = t[1].defId ?? t[1].schema.id ?? `schema${e.counter++}`;
        return (
          (t[1].defId = a),
          {
            defId: a,
            ref: `${i(`__shared`)}#/${r}/${encodeJSONPointerSegment(a)}`,
          }
        );
      }
      let i = `#/${r}/`;
      if (t[1] === n && !t[1].schema.id) return { ref: `#` };
      let a = t[1].schema.id ?? `__schema${e.counter++}`;
      return { defId: a, ref: i + encodeJSONPointerSegment(a) };
    },
    extractToDef = (e) => {
      if (e[1].schema.$ref) return;
      let t = e[1],
        { ref: n, defId: r } = makeURI(e);
      ((t.def = { ...t.schema }), r && (t.defId = r));
      let i = t.schema;
      for (let e in i) delete i[e];
      i.$ref = n;
    };
  if (e.cycles === `throw`)
    for (let t of e.seen.entries()) {
      let e = t[1];
      if (e.cycle)
        throw Error(`Cycle detected: #/${e.cycle?.join(`/`)}/<root>

Set the \`cycles\` parameter to \`"ref"\` to resolve cyclical schemas with defs.`);
    }
  for (let n of e.seen.entries()) {
    let r = n[1];
    if (t === n[0]) extractToDef(n);
    else {
      if (e.external) {
        let r = e.external.registry.get(n[0])?.id;
        if (t !== n[0] && r) {
          extractToDef(n);
          continue;
        }
      }
      (e.metadataRegistry.get(n[0])?.id ||
        r.cycle ||
        (r.count > 1 && e.reused === `ref`)) &&
        extractToDef(n);
    }
  }
  e.external && (e.sharedDefsExtractedFor = e.external);
}
function compactTypeUnion(e) {
  let t = e.anyOf;
  if (!Array.isArray(t) || t.length === 0 || e.type !== void 0) return;
  let n = [];
  for (let e of t) {
    if (!e || typeof e != `object`) return;
    compactTypeUnion(e);
    let t = Object.keys(e);
    if (t.length !== 1 || t[0] !== `type`) return;
    let r = e.type;
    for (let e of Array.isArray(r) ? r : [r]) {
      if (typeof e != `string`) return;
      n.includes(e) || n.push(e);
    }
  }
  (delete e.anyOf, (e.type = n.length === 1 ? n[0] : n));
}
var Dn = new Set([`type`, `properties`, `required`, `additionalProperties`]),
  On = [`oneOf`, `anyOf`];
function undeclaredConstraint(e) {
  let t = e.additionalProperties;
  return t === void 0 || t === !1 || typeof t != `object` || !t
    ? null
    : Object.keys(t).length
      ? t
      : null;
}
function foldObjects(e) {
  let t = [];
  for (let n of e) {
    if (typeof n != `object` || n.type !== `object`) return null;
    for (let e in n) if (!Dn.has(e)) return null;
    t.push(n);
  }
  let n = {},
    r = new Set();
  for (let e of t) {
    for (let r in e.properties) {
      if (Object.prototype.hasOwnProperty.call(n, r)) continue;
      let e = [];
      for (let n of t) {
        let t = n.properties?.[r] ?? undeclaredConstraint(n);
        t != null &&
          (e.some((e) => JSON.stringify(e) === JSON.stringify(t)) || e.push(t));
      }
      assignProp(
        n,
        r,
        e.length === 1 ? e[0] : (foldObjects(e) ?? { allOf: e }),
      );
    }
    for (let t of e.required ?? []) r.add(t);
  }
  let i = { type: `object`, properties: n };
  if (
    (r.size && (i.required = [...r]),
    t.every((e) => e.additionalProperties === !1))
  )
    i.additionalProperties = !1;
  else {
    let e = [];
    for (let n of t) {
      let t = undeclaredConstraint(n);
      t && !e.some((e) => JSON.stringify(e) === JSON.stringify(t)) && e.push(t);
    }
    e.length === 1
      ? (i.additionalProperties = e[0])
      : e.length > 1 && (i.additionalProperties = { allOf: e });
  }
  return i;
}
function foldIntersection(e) {
  let t = e.allOf;
  if (!Array.isArray(t) || t.length < 2) return;
  for (let t of Dn) if (t in e) return;
  let n = t.filter((e) => On.some((t) => Array.isArray(e[t]))),
    r = null;
  if (!n.length) r = foldObjects(t);
  else {
    let e = n[0],
      i = On.find((t) => Array.isArray(e[t]));
    if (Object.keys(e).length !== 1) return;
    let a = t.filter((t) => t !== e),
      o = e[i].map((e) => foldObjects([...a, e]));
    if (o.some((e) => !e)) return;
    r = { [i]: o };
  }
  r && (delete e.allOf, assignProps(e, r));
}
function finalize(e, t) {
  let n = e.seen.get(t);
  if (!n) throw Error(`Unprocessed schema. This is a bug in Zod.`);
  let flattenRef = (t) => {
    let n = e.seen.get(t);
    if (n.ref === null) return;
    let r = n.def ?? n.schema,
      i = { ...r },
      a = n.ref;
    if (((n.ref = null), a)) {
      flattenRef(a);
      let n = e.seen.get(a),
        o = n.schema;
      if (
        (o.$ref &&
        (e.target === `draft-07` ||
          e.target === `draft-04` ||
          e.target === `openapi-3.0`)
          ? ((r.allOf = r.allOf ?? []), r.allOf.push(o))
          : assignProps(r, o),
        assignProps(r, i),
        t._zod.parent === a)
      )
        for (let e in r)
          e !== `$ref` && e !== `allOf` && (e in i || delete r[e]);
      if (o.$ref && n.def)
        for (let e in r)
          e !== `$ref` &&
            e !== `allOf` &&
            e in n.def &&
            JSON.stringify(r[e]) === JSON.stringify(n.def[e]) &&
            delete r[e];
    }
    let o = t._zod.parent;
    if (o && o !== a) {
      flattenRef(o);
      let t = e.seen.get(o);
      if (t?.schema.$ref && ((r.$ref = t.schema.$ref), t.def))
        for (let e in r)
          e !== `$ref` &&
            e !== `allOf` &&
            e in t.def &&
            JSON.stringify(r[e]) === JSON.stringify(t.def[e]) &&
            delete r[e];
    }
    e.override({ zodSchema: t, jsonSchema: r, path: n.path ?? [] });
  };
  if (!e.external || e.sharedEmitDoneFor !== e.external) {
    for (let t of [...e.seen.entries()].reverse()) flattenRef(t[0]);
    if (e.target !== `openapi-3.0`)
      for (let t of e.seen.entries()) compactTypeUnion(t[1].def ?? t[1].schema);
    for (let t of e.deferred) t();
    if (e.intersections.length) {
      let t = new Map();
      for (let n of e.seen.values())
        for (let e of [n.schema, n.def]) {
          let n = e?.allOf;
          if (!Array.isArray(n)) continue;
          let r = t.get(n);
          r ? r.push(e) : t.set(n, [e]);
        }
      for (let n of e.intersections)
        for (let e of t.get(n) ?? []) foldIntersection(e);
    }
  }
  let r = {};
  if (
    (e.target === `draft-2020-12`
      ? (r.$schema = `https://json-schema.org/draft/2020-12/schema`)
      : e.target === `draft-07`
        ? (r.$schema = `http://json-schema.org/draft-07/schema#`)
        : e.target === `draft-04`
          ? (r.$schema = `http://json-schema.org/draft-04/schema#`)
          : e.target,
    e.external?.uri)
  ) {
    let n = e.external.registry.get(t)?.id;
    if (!n) throw Error("Schema is missing an `id` property");
    r.$id = e.external.uri(n);
  }
  assignProps(r, n.defId ? n.schema : (n.def ?? n.schema));
  let i = e.metadataRegistry.get(t)?.id;
  i !== void 0 && r.id === i && delete r.id;
  let a = e.external?.defs ?? {};
  if (!e.external || e.sharedEmitDoneFor !== e.external)
    for (let t of e.seen.entries()) {
      let e = t[1];
      e.def &&
        e.defId &&
        (e.def.id === e.defId && delete e.def.id,
        assignProp(a, e.defId, e.def));
    }
  (e.external && (e.sharedEmitDoneFor = e.external),
    e.external ||
      (Object.keys(a).length > 0 &&
        (e.target === `draft-2020-12` ? (r.$defs = a) : (r.definitions = a))));
  try {
    let n = JSON.parse(JSON.stringify(r));
    return (
      Object.defineProperty(n, "~standard", {
        value: {
          ...t[`~standard`],
          jsonSchema: {
            input: createStandardJSONSchemaMethod(t, `input`, e.processors),
            output: createStandardJSONSchemaMethod(t, `output`, e.processors),
          },
        },
        enumerable: !1,
        writable: !1,
      }),
      n
    );
  } catch {
    throw Error(`Error converting schema to JSON.`);
  }
}
function isTransforming(e, t) {
  let n = t ?? { seen: new Set() };
  if (n.seen.has(e)) return !1;
  n.seen.add(e);
  let r = e._zod.def;
  if (r.type === `transform`) return !0;
  if (r.type === `array`) return isTransforming(r.element, n);
  if (r.type === `set`) return isTransforming(r.valueType, n);
  if (r.type === `lazy`) return isTransforming(r.getter(), n);
  if (
    r.type === `promise` ||
    r.type === `optional` ||
    r.type === `nonoptional` ||
    r.type === `nullable` ||
    r.type === `readonly` ||
    r.type === "default" ||
    r.type === `prefault` ||
    r.type === `catch`
  )
    return isTransforming(r.innerType, n);
  if (r.type === `intersection`)
    return isTransforming(r.left, n) || isTransforming(r.right, n);
  if (r.type === `record` || r.type === `map`)
    return isTransforming(r.keyType, n) || isTransforming(r.valueType, n);
  if (r.type === `pipe`)
    return e._zod.traits.has(`$ZodCodec`)
      ? !0
      : isTransforming(r.in, n) || isTransforming(r.out, n);
  if (r.type === `object`) {
    for (let e in r.shape) if (isTransforming(r.shape[e], n)) return !0;
    return !1;
  }
  if (r.type === `union`) {
    for (let e of r.options) if (isTransforming(e, n)) return !0;
    return !1;
  }
  if (r.type === `tuple`) {
    for (let e of r.items) if (isTransforming(e, n)) return !0;
    return !!(r.rest && isTransforming(r.rest, n));
  }
  return !1;
}
var createToJSONSchemaMethod =
    (e, t = {}) =>
    (n) => {
      let r = initializeContext({ ...n, processors: t });
      return (processSchema(e, r), extractDefs(r, e), finalize(r, e));
    },
  createStandardJSONSchemaMethod =
    (e, t, n = {}) =>
    (r) => {
      let { libraryOptions: i, target: a } = r ?? {},
        o = initializeContext({
          ...(i ?? {}),
          target: a,
          io: t,
          processors: n,
        });
      return (processSchema(e, o), extractDefs(o, e), finalize(o, e));
    },
  narrowMin = (e, t, n) => {
    (e[t] === void 0 || n > e[t]) && (e[t] = n);
  },
  narrowMax = (e, t, n) => {
    (e[t] === void 0 || n < e[t]) && (e[t] = n);
  },
  narrowBoth = (e, t) => {
    (narrowMin(e, `minimum`, t), narrowMax(e, `maximum`, t));
  },
  addDivisor = (e, t) => {
    ((e.multipleOf ??= []), e.multipleOf.includes(t) || e.multipleOf.push(t));
  },
  addPattern = (e, t) => {
    ((e.patterns ??= new Set()), e.patterns.add(t));
  },
  intersectMime = (e, t) => {
    e.mime = e.mime ? e.mime.filter((e) => t.includes(e)) : [...t];
  },
  setFormat = (e, t) => {
    ((e.format = t), t.includes(`int`) && (e.isInt = !0));
  },
  minContributor = (e, t) => narrowMin(e, `minimum`, t.minimum),
  maxContributor = (e, t) => narrowMax(e, `maximum`, t.maximum),
  formatContributor = (e) => (t, n) => {
    setFormat(t, n.format);
    let [r, i] = e[n.format];
    (narrowMin(t, `minimum`, r), narrowMax(t, `maximum`, i));
  },
  kn = {
    greater_than: (e, t) =>
      narrowMin(e, t.inclusive ? `minimum` : `exclusiveMinimum`, t.value),
    less_than: (e, t) =>
      narrowMax(e, t.inclusive ? `maximum` : `exclusiveMaximum`, t.value),
    multiple_of: (e, t) => addDivisor(e, t.value),
    number_format: formatContributor(_e),
    bigint_format: formatContributor(ve),
    min_length: minContributor,
    max_length: maxContributor,
    length_equals: (e, t) => narrowBoth(e, t.length),
    min_size: minContributor,
    max_size: maxContributor,
    size_equals: (e, t) => narrowBoth(e, t.size),
    string_format: (e, t) => {
      (setFormat(e, t.format),
        t.pattern && addPattern(e, t.pattern),
        (t.format === `base64` || t.format === `base64url`) &&
          (e.contentEncoding = t.format),
        (t.local || t.precision === -1) && (e.laxFormat = !0));
    },
    mime_type: (e, t) => intersectMime(e, t.mime),
  };
function aggregateChecks(e) {
  let t = {},
    n = e._zod.def,
    r = e._zod.traits.has(`$ZodCheck`)
      ? [e, ...(n.checks ?? [])]
      : (n.checks ?? []);
  for (let e of r) kn[e._zod.def.check]?.(t, e._zod.def);
  let i = e._zod.bag;
  (i.minimum !== void 0 && narrowMin(t, `minimum`, i.minimum),
    i.exclusiveMinimum !== void 0 &&
      narrowMin(t, `exclusiveMinimum`, i.exclusiveMinimum),
    i.maximum !== void 0 && narrowMax(t, `maximum`, i.maximum),
    i.exclusiveMaximum !== void 0 &&
      narrowMax(t, `exclusiveMaximum`, i.exclusiveMaximum),
    i.multipleOf !== void 0 && addDivisor(t, i.multipleOf),
    i.format !== void 0 &&
      ((t.format ??= i.format), i.format.includes(`int`) && (t.isInt = !0)),
    i.mime && intersectMime(t, i.mime));
  for (let e of i.patterns ?? []) addPattern(t, e);
  return t;
}
var An = {
    guid: `uuid`,
    url: `uri`,
    datetime: `date-time`,
    json_string: `json-string`,
    regex: ``,
  },
  jn = new Map([
    [Ht, qe],
    [Wt, Je],
  ]),
  exactPattern = (e) => jn.get(e) ?? e,
  stringProcessor = (e, t, n, r) => {
    let i = n;
    i.type = `string`;
    let {
      minimum: a,
      maximum: o,
      format: s,
      patterns: c,
      contentEncoding: l,
      laxFormat: u,
    } = aggregateChecks(e);
    if (
      (typeof a == `number` && (i.minLength = a),
      typeof o == `number` && (i.maxLength = o),
      s &&
        ((i.format = An[s] ?? s),
        i.format === `` && delete i.format,
        (s === `time` || u) && delete i.format),
      l && (i.contentEncoding = l),
      c && c.size > 0)
    ) {
      let e = [...c].map(exactPattern);
      e.length === 1
        ? (i.pattern = e[0].source)
        : e.length > 1 &&
          (i.allOf = [
            ...e.map((e) => ({
              ...(t.target === `draft-07` ||
              t.target === `draft-04` ||
              t.target === `openapi-3.0`
                ? { type: `string` }
                : {}),
              pattern: e.source,
            })),
          ]);
    }
  },
  numberProcessor = (e, t, n, r) => {
    let i = n,
      {
        minimum: a,
        maximum: o,
        multipleOf: s,
        exclusiveMaximum: c,
        exclusiveMinimum: l,
        isInt: u,
      } = aggregateChecks(e);
    i.type = u ? `integer` : `number`;
    let d = typeof l == `number` && l >= (a ?? -1 / 0),
      f = typeof c == `number` && c <= (o ?? 1 / 0),
      p = t.target === `draft-04` || t.target === `openapi-3.0`;
    if (
      (d
        ? p
          ? ((i.minimum = l), (i.exclusiveMinimum = !0))
          : (i.exclusiveMinimum = l)
        : typeof a == `number` && (i.minimum = a),
      f
        ? p
          ? ((i.maximum = c), (i.exclusiveMaximum = !0))
          : (i.exclusiveMaximum = c)
        : typeof o == `number` && (i.maximum = o),
      s)
    ) {
      let n = new Set();
      for (let a of s)
        Number.isFinite(a) && a !== 0
          ? n.add(Math.abs(a))
          : handleUnrepresentable(
              e,
              t,
              i,
              r,
              `A multipleOf divisor of ${a} cannot be represented in JSON Schema`,
            );
      let [a, ...o] = n;
      (a !== void 0 && (i.multipleOf = a),
        o.length &&
          (i.allOf = [
            ...(i.allOf ?? []),
            ...o.map((e) => ({ multipleOf: e })),
          ]));
    }
  },
  neverProcessor = (e, t, n, r) => {
    n.not = {};
  },
  enumProcessor = (e, t, n, r) => {
    let i = e._zod.def,
      a = getEnumValues(i.entries);
    a.length === 0
      ? (n.not = {})
      : (a.every((e) => typeof e == `number`) && (n.type = `number`),
        a.every((e) => typeof e == `string`) && (n.type = `string`),
        (n.enum = a));
  },
  customProcessor = (e, t, n, r) => {
    handleUnrepresentable(
      e,
      t,
      n,
      r,
      `Custom types cannot be represented in JSON Schema`,
    );
  },
  transformProcessor = (e, t, n, r) => {
    handleUnrepresentable(
      e,
      t,
      n,
      r,
      `Transforms cannot be represented in JSON Schema`,
    );
  },
  arrayProcessor = (e, t, n, r) => {
    let i = n,
      a = e._zod.def,
      { minimum: o, maximum: s } = aggregateChecks(e);
    (typeof o == `number` && (i.minItems = o),
      typeof s == `number` && (i.maxItems = s),
      (i.type = `array`),
      (i.items = processSchema(a.element, t, {
        ...r,
        path: [...r.path, `items`],
      })));
  };
function inputOptin(e) {
  let t = e._zod.def;
  return t.type === `pipe` && t.in._zod.traits.has(`$ZodTransform`)
    ? inputOptin(t.out)
    : t.type === `catch`
      ? inputOptin(t.innerType)
      : e._zod.optin;
}
var objectProcessor = (e, t, n, r) => {
    let i = n,
      a = e._zod.def,
      o = a.shape;
    if (
      Object.getOwnPropertySymbols(o).length &&
      handleUnrepresentable(
        e,
        t,
        i,
        r,
        `Symbol keys cannot be represented in JSON Schema`,
      )
    )
      return;
    ((i.type = `object`), (i.properties = {}));
    for (let e in o)
      assignProp(
        i.properties,
        e,
        processSchema(o[e], t, { ...r, path: [...r.path, `properties`, e] }),
      );
    let s = [];
    for (let e of Object.keys(o)) {
      let n = a.shape[e];
      (t.io === `input`
        ? inputOptin(n) === void 0
        : n._zod.optout === void 0) && s.push(e);
    }
    (s.length > 0 && (i.required = s),
      a.catchall?._zod.def.type === `never`
        ? (i.additionalProperties = !1)
        : a.catchall
          ? a.catchall &&
            (i.additionalProperties = processSchema(a.catchall, t, {
              ...r,
              path: [...r.path, `additionalProperties`],
            }))
          : t.io === `output` && (i.additionalProperties = !1));
  },
  unionProcessor = (e, t, n, r) => {
    let i = e._zod.def,
      a = i.inclusive === !1,
      o = i.options.map((e, n) =>
        processSchema(e, t, {
          ...r,
          path: [...r.path, a ? `oneOf` : `anyOf`, n],
        }),
      );
    a ? (n.oneOf = o) : (n.anyOf = o);
  },
  intersectionProcessor = (e, t, n, r) => {
    let i = e._zod.def,
      a = processSchema(i.left, t, { ...r, path: [...r.path, `allOf`, 0] }),
      o = processSchema(i.right, t, { ...r, path: [...r.path, `allOf`, 1] }),
      isSimpleIntersection = (e) => `allOf` in e && Object.keys(e).length === 1,
      s = [
        ...(isSimpleIntersection(a) ? a.allOf : [a]),
        ...(isSimpleIntersection(o) ? o.allOf : [o]),
      ];
    ((n.allOf = s), t.intersections.push(s));
  },
  nullableProcessor = (e, t, n, r) => {
    let i = e._zod.def,
      a = processSchema(i.innerType, t, r),
      o = t.seen.get(e);
    t.target === `openapi-3.0`
      ? ((o.ref = i.innerType), (n.nullable = !0))
      : (n.anyOf = [a, { type: `null` }]);
  },
  nonoptionalProcessor = (e, t, n, r) => {
    let i = e._zod.def;
    processSchema(i.innerType, t, r);
    let a = t.seen.get(e);
    a.ref = i.innerType;
  },
  Mn = Symbol();
function serializeDefaultValue(e, t, n, r, i) {
  let a = !1,
    o = JSON.stringify(e, (e, t) =>
      typeof t == `bigint` ? ((a = !0), null) : t,
    );
  return a
    ? (handleUnrepresentable(
        t,
        n,
        r,
        i,
        `BigInt defaults cannot be represented in JSON Schema`,
      ),
      Mn)
    : JSON.parse(o);
}
var defaultProcessor = (e, t, n, r) => {
    let i = e._zod.def;
    processSchema(i.innerType, t, r);
    let a = t.seen.get(e);
    a.ref = i.innerType;
    let o = serializeDefaultValue(i.defaultValue, e, t, n, r);
    o !== Mn && (n.default = o);
  },
  prefaultProcessor = (e, t, n, r) => {
    let i = e._zod.def;
    processSchema(i.innerType, t, r);
    let a = t.seen.get(e);
    if (((a.ref = i.innerType), t.io !== `input`)) return;
    let o = serializeDefaultValue(i.defaultValue, e, t, n, r);
    o !== Mn && (n._prefault = o);
  },
  catchProcessor = (e, t, n, r) => {
    let i = e._zod.def;
    processSchema(i.innerType, t, r);
    let a = t.seen.get(e);
    a.ref = i.innerType;
    let o;
    try {
      o = i.catchValue(void 0);
    } catch {
      handleUnrepresentable(
        e,
        t,
        n,
        r,
        `Dynamic catch values are not supported in JSON Schema`,
      );
      return;
    }
    n.default = o;
  },
  pipeProcessor = (e, t, n, r) => {
    let i = e._zod.def,
      a = i.in._zod.traits.has(`$ZodTransform`),
      o = t.io === `input` ? (a ? i.out : i.in) : i.out;
    processSchema(o, t, r);
    let s = t.seen.get(e);
    s.ref = o;
  },
  readonlyProcessor = (e, t, n, r) => {
    let i = e._zod.def;
    processSchema(i.innerType, t, r);
    let a = t.seen.get(e);
    ((a.ref = i.innerType), (n.readOnly = !0));
  },
  optionalProcessor = (e, t, n, r) => {
    let i = e._zod.def;
    processSchema(i.innerType, t, r);
    let a = t.seen.get(e);
    a.ref = i.innerType;
  },
  Nn = new WeakSet([Object.prototype, Error.prototype]);
function _lazyMethod(e, t, n) {
  Object.defineProperty(e, t, {
    configurable: !0,
    enumerable: !1,
    get() {
      let e = n(this);
      return (
        Object.defineProperty(this, t, {
          value: e,
          configurable: !0,
          writable: !0,
        }),
        e
      );
    },
    set(e) {
      Object.defineProperty(this, t, {
        value: e,
        configurable: !0,
        writable: !0,
      });
    },
  });
}
var initializer = (e, t) => {
    (ke.init(e, t), (e.name = `ZodError`));
    let n = Object.getPrototypeOf(e);
    Nn.has(n) ||
      (Nn.add(n),
      _lazyMethod(n, `format`, (e) => (t) => formatError(e, t)),
      _lazyMethod(n, `flatten`, (e) => (t) => flattenError(e, t)),
      _lazyMethod(n, `addIssue`, (e) => (t) => {
        (e.issues.push(t),
          (e.message = JSON.stringify(e.issues, jsonStringifyReplacer, 2)));
      }),
      _lazyMethod(n, `addIssues`, (e) => (t) => {
        (e.issues.push(...t),
          (e.message = JSON.stringify(e.issues, jsonStringifyReplacer, 2)));
      }),
      Object.defineProperty(n, "isEmpty", {
        configurable: !0,
        enumerable: !1,
        get() {
          return this.issues.length === 0;
        },
      }));
  },
  Y = $constructor(`ZodError`, initializer, void 0, { Parent: Error }),
  Pn = _parse(Y),
  Fn = _parseAsync(Y),
  In = _safeParse(Y),
  Ln = _safeParseAsync(Y),
  Rn = _encode(Y),
  zn = _decode(Y),
  Bn = _encodeAsync(Y),
  Vn = _decodeAsync(Y),
  Hn = _safeEncode(Y),
  Un = _safeDecode(Y),
  Wn = _safeEncodeAsync(Y),
  Gn = _safeDecodeAsync(Y);
function _ensureDefaultLocale() {
  U.localeError || config(en_default());
}
function _ensureDefaultMemoizer() {
  U.memoizer || config({ memoizer: memoizer() });
}
var X = $constructor(
    `ZodType`,
    (e, t) => (
      _ensureDefaultLocale(),
      G.init(e, t),
      (e.def = t),
      (e.type = t.type),
      e
    ),
    {
      check(...e) {
        let t = this.def;
        return this.clone(
          mergeDefs(t, {
            checks: [
              ...(t.checks ?? []),
              ...e.map((e) =>
                typeof e == `function`
                  ? {
                      _zod: {
                        check: e,
                        def: { check: `custom` },
                        onattach: [],
                      },
                    }
                  : e,
              ),
            ],
          }),
          { parent: !0 },
        );
      },
      with(...e) {
        return this.check(...e);
      },
      clone(e, t) {
        return clone(this, e, t);
      },
      brand() {
        return this;
      },
      register(e, t) {
        return (e.add(this, t), this);
      },
      refine(e, t) {
        return this.check(refine(e, t));
      },
      superRefine(e, t) {
        return this.check(superRefine(e, t));
      },
      overwrite(e) {
        return this.check(_overwrite(e));
      },
      optional() {
        return optional(this);
      },
      exactOptional() {
        return exactOptional(this);
      },
      nullable() {
        return nullable(this);
      },
      nullish() {
        return optional(nullable(this));
      },
      nonoptional(e) {
        return nonoptional(this, e);
      },
      array() {
        return array(this);
      },
      or(e) {
        return union([this, e]);
      },
      and(e) {
        return intersection(this, e);
      },
      transform(e) {
        return pipe(this, transform(e));
      },
      default(e) {
        return _default(this, e);
      },
      prefault(e) {
        return prefault(this, e);
      },
      catch(e) {
        return _catch(this, e);
      },
      pipe(e) {
        return pipe(this, e);
      },
      readonly() {
        return readonly(this);
      },
      describe(e) {
        let t = this.clone();
        return (En.add(t, { description: e }), t);
      },
      meta(...e) {
        if (e.length === 0) return En.get(this);
        let t = this.clone();
        return (En.add(t, e[0]), t);
      },
      isOptional() {
        return this.safeParse(void 0).success;
      },
      isNullable() {
        return this.safeParse(null).success;
      },
      apply(e, ...t) {
        return t.length === 0 ? e(this) : e(this, ...t);
      },
      get "~standard"() {
        return hide(this, `~standard`, {
          ...standardProps(this),
          jsonSchema: {
            input: createStandardJSONSchemaMethod(this, `input`),
            output: createStandardJSONSchemaMethod(this, `output`),
          },
        });
      },
      set "~standard"(e) {
        own(this, `~standard`, e);
      },
      parse: function _parse(e, t) {
        return Pn(this, e, t, { callee: _parse });
      },
      parseAsync: async function _parseAsync(e, t) {
        return await Fn(this, e, t, { callee: _parseAsync });
      },
      safeParse(e, t) {
        return In(this, e, t);
      },
      async safeParseAsync(e, t) {
        return Ln(this, e, t);
      },
      get spa() {
        return this?.safeParseAsync;
      },
      set spa(e) {
        own(this, `spa`, e);
      },
      validate(e, t) {
        return validate(this, e, t);
      },
      validateAsync(e, t) {
        return Me(this, e, t);
      },
      encode: function _encode(e, t) {
        return Rn(this, e, t, { callee: _encode });
      },
      decode: function _decode(e, t) {
        return zn(this, e, t, { callee: _decode });
      },
      encodeAsync: async function _encodeAsync(e, t) {
        return await Bn(this, e, t, { callee: _encodeAsync });
      },
      decodeAsync: async function _decodeAsync(e, t) {
        return await Vn(this, e, t, { callee: _decodeAsync });
      },
      safeEncode(e, t) {
        return Hn(this, e, t);
      },
      safeDecode(e, t) {
        return Un(this, e, t);
      },
      async safeEncodeAsync(e, t) {
        return Wn(this, e, t);
      },
      async safeDecodeAsync(e, t) {
        return Gn(this, e, t);
      },
      toJSONSchema(e) {
        return createToJSONSchemaMethod(this, {})(e);
      },
      get description() {
        return En.get(this)?.description;
      },
      get _def() {
        return this._zod.def;
      },
    },
  ),
  Kn = $constructor(
    `_ZodString`,
    (e, t) => {
      (bt.init(e, t),
        X.init(e, t),
        (e._zod.processJSONSchema = (t, n, r) => stringProcessor(e, t, n, r)));
    },
    derived(
      {
        format: (e) => aggregateChecks(e).format ?? null,
        minLength: (e) => aggregateChecks(e).minimum ?? null,
        maxLength: (e) => aggregateChecks(e).maximum ?? null,
      },
      {
        regex(...e) {
          return this.check(_regex(...e));
        },
        includes(...e) {
          return this.check(_includes(...e));
        },
        startsWith(...e) {
          return this.check(_startsWith(...e));
        },
        endsWith(...e) {
          return this.check(_endsWith(...e));
        },
        min(...e) {
          return this.check(_minLength(...e));
        },
        max(...e) {
          return this.check(_maxLength(...e));
        },
        length(...e) {
          return this.check(_length(...e));
        },
        nonempty(...e) {
          return this.check(_minLength(1, ...e));
        },
        lowercase(e) {
          return this.check(_lowercase(e));
        },
        uppercase(e) {
          return this.check(_uppercase(e));
        },
        trim() {
          return this.check(_trim());
        },
        normalize(...e) {
          return this.check(_normalize(...e));
        },
        toLowerCase() {
          return this.check(_toLowerCase());
        },
        toUpperCase() {
          return this.check(_toUpperCase());
        },
        slugify() {
          return this.check(_slugify());
        },
      },
    ),
  ),
  qn = $constructor(
    `ZodString`,
    (e, t) => {
      (bt.init(e, t), Kn.init(e, t));
    },
    {
      email(e) {
        return this.check(_email(Qn, e));
      },
      url(e) {
        return this.check(_url(tr, e));
      },
      jwt(e) {
        return this.check(_jwt(gr, e));
      },
      emoji(e) {
        return this.check(_emoji(nr, e));
      },
      guid(e) {
        return this.check(_guid($n, e));
      },
      uuid(e) {
        return this.check(_uuid(er, e));
      },
      uuidv4(e) {
        return this.check(_uuidv4(er, e));
      },
      uuidv6(e) {
        return this.check(_uuidv6(er, e));
      },
      uuidv7(e) {
        return this.check(_uuidv7(er, e));
      },
      nanoid(e) {
        return this.check(_nanoid(rr, e));
      },
      cuid(e) {
        return this.check(_cuid(ir, e));
      },
      cuid2(e) {
        return this.check(_cuid2(ar, e));
      },
      ulid(e) {
        return this.check(_ulid(or, e));
      },
      base64(e) {
        return this.check(_base64(pr, e));
      },
      base64url(e) {
        return this.check(_base64url(mr, e));
      },
      xid(e) {
        return this.check(_xid(sr, e));
      },
      ksuid(e) {
        return this.check(_ksuid(cr, e));
      },
      ipv4(e) {
        return this.check(_ipv4(lr, e));
      },
      ipv6(e) {
        return this.check(_ipv6(ur, e));
      },
      cidrv4(e) {
        return this.check(_cidrv4(dr, e));
      },
      cidrv6(e) {
        return this.check(_cidrv6(fr, e));
      },
      e164(e) {
        return this.check(_e164(hr, e));
      },
      datetime(e) {
        return this.check(_isoDateTime(Jn, e));
      },
      date(e) {
        return this.check(_isoDate(Yn, e));
      },
      time(e) {
        return this.check(_isoTime(Xn, e));
      },
      duration(e) {
        return this.check(_isoDuration(Zn, e));
      },
    },
  );
function string(e) {
  return _string(qn, e);
}
var Z = $constructor(`ZodStringFormat`, (e, t) => {
    (K.init(e, t), Kn.init(e, t));
  }),
  Jn = $constructor(`ZodISODateTime`, (e, t) => {
    (Nt.init(e, t), Z.init(e, t));
  }),
  Yn = $constructor(`ZodISODate`, (e, t) => {
    (Pt.init(e, t), Z.init(e, t));
  }),
  Xn = $constructor(`ZodISOTime`, (e, t) => {
    (Ft.init(e, t), Z.init(e, t));
  }),
  Zn = $constructor(`ZodISODuration`, (e, t) => {
    (It.init(e, t), Z.init(e, t));
  }),
  Qn = $constructor(`ZodEmail`, (e, t) => {
    (Ct.init(e, t), Z.init(e, t));
  }),
  $n = $constructor(`ZodGUID`, (e, t) => {
    (xt.init(e, t), Z.init(e, t));
  }),
  er = $constructor(`ZodUUID`, (e, t) => {
    (St.init(e, t), Z.init(e, t));
  }),
  tr = $constructor(`ZodURL`, (e, t) => {
    (Tt.init(e, t), Z.init(e, t));
  }),
  nr = $constructor(`ZodEmoji`, (e, t) => {
    (Et.init(e, t), Z.init(e, t));
  }),
  rr = $constructor(`ZodNanoID`, (e, t) => {
    (Dt.init(e, t), Z.init(e, t));
  }),
  ir = $constructor(`ZodCUID`, (e, t) => {
    (Ot.init(e, t), Z.init(e, t));
  }),
  ar = $constructor(`ZodCUID2`, (e, t) => {
    (kt.init(e, t), Z.init(e, t));
  }),
  or = $constructor(`ZodULID`, (e, t) => {
    (At.init(e, t), Z.init(e, t));
  }),
  sr = $constructor(`ZodXID`, (e, t) => {
    (jt.init(e, t), Z.init(e, t));
  }),
  cr = $constructor(`ZodKSUID`, (e, t) => {
    (Mt.init(e, t), Z.init(e, t));
  }),
  lr = $constructor(`ZodIPv4`, (e, t) => {
    (Lt.init(e, t), Z.init(e, t));
  }),
  ur = $constructor(`ZodIPv6`, (e, t) => {
    (zt.init(e, t), Z.init(e, t));
  }),
  dr = $constructor(`ZodCIDRv4`, (e, t) => {
    (Bt.init(e, t), Z.init(e, t));
  }),
  fr = $constructor(`ZodCIDRv6`, (e, t) => {
    (Vt.init(e, t), Z.init(e, t));
  }),
  pr = $constructor(`ZodBase64`, (e, t) => {
    (Ut.init(e, t), Z.init(e, t));
  }),
  mr = $constructor(`ZodBase64URL`, (e, t) => {
    (Gt.init(e, t), Z.init(e, t));
  }),
  hr = $constructor(`ZodE164`, (e, t) => {
    (Kt.init(e, t), Z.init(e, t));
  }),
  gr = $constructor(`ZodJWT`, (e, t) => {
    (qt.init(e, t), Z.init(e, t));
  }),
  _r = $constructor(
    `ZodNumber`,
    (e, t) => {
      (Jt.init(e, t),
        X.init(e, t),
        (e._zod.processJSONSchema = (t, n, r) => numberProcessor(e, t, n, r)),
        (e.isFinite = !0));
    },
    derived(
      {
        minValue: (e) => {
          let { minimum: t, exclusiveMinimum: n } = aggregateChecks(e);
          return Math.max(t ?? -1 / 0, n ?? -1 / 0);
        },
        maxValue: (e) => {
          let { maximum: t, exclusiveMaximum: n } = aggregateChecks(e);
          return Math.min(t ?? 1 / 0, n ?? 1 / 0);
        },
        isInt: (e) => {
          let { isInt: t, multipleOf: n } = aggregateChecks(e);
          return !!t || !!n?.some(Number.isSafeInteger);
        },
        format: (e) => aggregateChecks(e).format ?? null,
      },
      {
        gt(e, t) {
          return this.check(_gt(e, t));
        },
        gte(e, t) {
          return this.check(_gte(e, t));
        },
        min(e, t) {
          return this.check(_gte(e, t));
        },
        lt(e, t) {
          return this.check(_lt(e, t));
        },
        lte(e, t) {
          return this.check(_lte(e, t));
        },
        max(e, t) {
          return this.check(_lte(e, t));
        },
        int(e) {
          return this.check(int(e));
        },
        safe(e) {
          return this.check(int(e));
        },
        positive(e) {
          return this.check(_gt(0, e));
        },
        nonnegative(e) {
          return this.check(_gte(0, e));
        },
        negative(e) {
          return this.check(_lt(0, e));
        },
        nonpositive(e) {
          return this.check(_lte(0, e));
        },
        multipleOf(e, t) {
          return this.check(_multipleOf(e, t));
        },
        step(e, t) {
          return this.check(_multipleOf(e, t));
        },
        finite() {
          return this;
        },
      },
    ),
  );
function number(e) {
  return _number(_r, e);
}
var vr = $constructor(`ZodNumberFormat`, (e, t) => {
  (Yt.init(e, t), _r.init(e, t));
});
function int(e) {
  return _int(vr, e);
}
var yr = $constructor(`ZodUnknown`, (e, t) => {
  (Xt.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (e, t, n) => void 0));
});
function unknown() {
  return _unknown(yr);
}
var br = $constructor(`ZodNever`, (e, t) => {
  (Zt.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => neverProcessor(e, t, n, r)));
});
function never(e) {
  return _never(br, e);
}
var xr = $constructor(
  `ZodArray`,
  (e, t) => {
    (_ensureDefaultMemoizer(),
      Qt.init(e, t),
      X.init(e, t),
      (e._zod.processJSONSchema = (t, n, r) => arrayProcessor(e, t, n, r)),
      (e.element = t.element));
  },
  {
    min(e, t) {
      return this.check(_minLength(e, t));
    },
    nonempty(e) {
      return this.check(_minLength(1, e));
    },
    max(e, t) {
      return this.check(_maxLength(e, t));
    },
    length(e, t) {
      return this.check(_length(e, t));
    },
    unwrap() {
      return this.element;
    },
  },
);
function array(e, t) {
  return _array(xr, e, t);
}
var Sr = $constructor(
  `ZodObject`,
  (e, t) => {
    (_ensureDefaultMemoizer(),
      tn.init(e, t),
      X.init(e, t),
      (e._zod.processJSONSchema = (t, n, r) => objectProcessor(e, t, n, r)),
      installLazyProp(e, `shape`, (e) => e._zod.def.shape, !1));
  },
  {
    keyof() {
      return _enum(Object.keys(this._zod.def.shape));
    },
    catchall(e) {
      return this.clone(mergeDefs(this._zod.def, { catchall: e }));
    },
    passthrough() {
      return this.clone(mergeDefs(this._zod.def, { catchall: unknown() }));
    },
    loose() {
      return this.clone(mergeDefs(this._zod.def, { catchall: unknown() }));
    },
    strict() {
      return this.clone(mergeDefs(this._zod.def, { catchall: never() }));
    },
    strip() {
      return this.clone(mergeDefs(this._zod.def, { catchall: void 0 }));
    },
    extend(e) {
      return extend(this, e);
    },
    safeExtend(e) {
      return safeExtend(this, e);
    },
    merge(e) {
      return merge(this, e);
    },
    pick(e) {
      return pick(this, e);
    },
    omit(e) {
      return omit(this, e);
    },
    partial(...e) {
      return partial(Dr, this, e[0]);
    },
    exactPartial(...e) {
      return partial(Or, this, e[0], `exactPartial`);
    },
    required(...e) {
      return required(Mr, this, e[0]);
    },
  },
);
function object(e, t) {
  return new Sr({ type: `object`, shape: e ?? {}, ...normalizeParams(t) });
}
var Cr = $constructor(`ZodUnion`, (e, t) => {
  (nn.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => unionProcessor(e, t, n, r)),
    (e.options = t.options));
});
function union(e, t) {
  return new Cr({ type: `union`, options: e, ...normalizeParams(t) });
}
var wr = $constructor(`ZodIntersection`, (e, t) => {
  (rn.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) =>
      intersectionProcessor(e, t, n, r)));
});
function intersection(e, t) {
  return new wr({ type: `intersection`, left: e, right: t });
}
var Tr = $constructor(`ZodEnum`, (e, t) => {
  (an.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => enumProcessor(e, t, n, r)),
    (e.enum = t.entries),
    (e.options = [...e._zod.values]));
  let n = new Set(Object.keys(t.entries));
  ((e.extract = (e, r) => {
    let i = {};
    for (let r of e)
      if (n.has(r)) i[r] = t.entries[r];
      else throw Error(`Key ${r} not found in enum`);
    return new Tr({ ...t, checks: [], ...normalizeParams(r), entries: i });
  }),
    (e.exclude = (e, r) => {
      let i = { ...t.entries };
      for (let t of e)
        if (n.has(t)) delete i[t];
        else throw Error(`Key ${t} not found in enum`);
      return new Tr({ ...t, checks: [], ...normalizeParams(r), entries: i });
    }));
});
function _enum(e, t) {
  return new Tr({
    type: `enum`,
    entries: Array.isArray(e) ? Object.fromEntries(e.map((e) => [e, e])) : e,
    ...normalizeParams(t),
  });
}
var Er = $constructor(`ZodTransform`, (e, t) => {
  (_ensureDefaultMemoizer(),
    on.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => transformProcessor(e, t, n, r)),
    (e._zod.parse = (n, r) => {
      if (r.direction === `backward`)
        throw new $ZodEncodeError(e.constructor.name);
      n.addIssue = (r) => {
        if (typeof r == `string`) n.issues.push(issue(r, n.value, t));
        else {
          let t = r;
          (t.fatal && (t.continue = !1),
            (t.code ??= `custom`),
            `input` in t || (t.input = n.value),
            (t.inst ??= e),
            n.issues.push(issue(t)));
        }
      };
      let i = t.transform(n.value, n);
      return i instanceof Promise
        ? i.then((e) => ((n.value = e), n))
        : ((n.value = i), n);
    }));
});
function transform(e) {
  return new Er({ type: `transform`, transform: e });
}
var Dr = $constructor(`ZodOptional`, (e, t) => {
  (sn.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => optionalProcessor(e, t, n, r)),
    (e.unwrap = () => e._zod.def.innerType));
});
function optional(e) {
  return new Dr({ type: `optional`, innerType: e });
}
var Or = $constructor(`ZodExactOptional`, (e, t) => {
  (cn.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => optionalProcessor(e, t, n, r)),
    (e.unwrap = () => e._zod.def.innerType));
});
function exactOptional(e) {
  return new Or({ type: `optional`, innerType: e });
}
var kr = $constructor(`ZodNullable`, (e, t) => {
  (ln.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => nullableProcessor(e, t, n, r)),
    (e.unwrap = () => e._zod.def.innerType));
});
function nullable(e) {
  return new kr({ type: `nullable`, innerType: e });
}
var Ar = $constructor(`ZodDefault`, (e, t) => {
  (un.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => defaultProcessor(e, t, n, r)),
    (e.unwrap = () => e._zod.def.innerType),
    (e.removeDefault = e.unwrap));
});
function _default(e, t) {
  return new Ar({
    type: `default`,
    innerType: e,
    get defaultValue() {
      return typeof t == `function` ? t() : shallowClone(t);
    },
  });
}
var jr = $constructor(`ZodPrefault`, (e, t) => {
  (dn.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => prefaultProcessor(e, t, n, r)),
    (e.unwrap = () => e._zod.def.innerType));
});
function prefault(e, t) {
  return new jr({
    type: `prefault`,
    innerType: e,
    get defaultValue() {
      return typeof t == `function` ? t() : shallowClone(t);
    },
  });
}
var Mr = $constructor(`ZodNonOptional`, (e, t) => {
  (pn.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => nonoptionalProcessor(e, t, n, r)),
    (e.unwrap = () => e._zod.def.innerType));
});
function nonoptional(e, t) {
  return new Mr({ type: `nonoptional`, innerType: e, ...normalizeParams(t) });
}
var Nr = $constructor(`ZodCatch`, (e, t) => {
  (mn.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => catchProcessor(e, t, n, r)),
    (e.unwrap = () => e._zod.def.innerType),
    (e.removeCatch = e.unwrap));
});
function _catch(e, t) {
  return new Nr({
    type: `catch`,
    innerType: e,
    catchValue: typeof t == `function` ? t : constantCatch(t),
  });
}
var Pr = $constructor(`ZodPipe`, (e, t) => {
  (hn.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => pipeProcessor(e, t, n, r)),
    (e.in = t.in),
    (e.out = t.out));
});
function pipe(e, t) {
  return new Pr({ type: `pipe`, in: e, out: t });
}
var Fr = $constructor(`ZodReadonly`, (e, t) => {
  (gn.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => readonlyProcessor(e, t, n, r)),
    (e.unwrap = () => e._zod.def.innerType));
});
function readonly(e) {
  return new Fr({ type: `readonly`, innerType: e });
}
var Ir = $constructor(`ZodCustom`, (e, t) => {
  (_n.init(e, t),
    X.init(e, t),
    (e._zod.processJSONSchema = (t, n, r) => customProcessor(e, t, n, r)));
});
function refine(e, t = {}) {
  return _refine(Ir, e, t);
}
function superRefine(e, t) {
  return _superRefine(e, t);
}
var Lr = new Intl.DateTimeFormat(`en-GB`, {
  timeZone: `Asia/Bangkok`,
  year: `numeric`,
  month: `2-digit`,
  day: `2-digit`,
});
function bangkokToday(e = new Date()) {
  let t = Object.fromEntries(
    Lr.formatToParts(e).map(({ type: e, value: t }) => [e, t]),
  );
  return [t.year, t.month, t.day].join(`-`);
}
var Rr = 864e5;
function utcDay(e) {
  return Date.parse(e + `T00:00:00.000Z`);
}
function isCalendarDate(e) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e)) return !1;
  let t = utcDay(e);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === e;
}
var Q = string().refine(
    isCalendarDate,
    `กรุณาระบุวันที่ที่มีอยู่จริง (YYYY-MM-DD)`,
  ),
  $ = string().trim().min(1, `กรุณากรอกข้อมูล`).max(160),
  zr = number()
    .nonnegative()
    .max(999999999)
    .refine(
      (e) => e === Number(e.toFixed(3)),
      `จำนวนรองรับทศนิยมสูงสุด 3 ตำแหน่ง`,
    ),
  Br = object({
    id: $,
    partNumber: $,
    unit: string().trim().min(1, `กรุณาระบุหน่วย`).max(40),
    orderedQty: zr.refine((e) => e > 0, `ยอดสั่งต้องมากกว่า 0`),
    prQty: zr.nullish(),
    allocatedQty: zr.nullable(),
    onHandQty: zr.nullable(),
    stockLocation: string().trim().max(160).nullish(),
    stockAsOf: Q.nullable(),
  }),
  Vr = object({
    id: $,
    lineId: $,
    reference: $,
    quantity: zr.refine((e) => e > 0, `จำนวนส่งต้องมากกว่า 0`),
    shippedDate: Q,
    receivedDate: Q.nullable(),
  }),
  Hr = object({
    contact: string().trim().max(160).optional(),
    deliveryRequest: string().trim().max(240).optional(),
    requirements: string().trim().max(1200).optional(),
    nextStep: string().trim().max(800).optional(),
    salesOrderNo: string().trim().max(160).optional(),
    customerPoNumber: string().trim().max(160).optional(),
  });
function isImportedOrder(e) {
  return /^LINE-/i.test(e.trim());
}
var Ur = object({
    orderNo: $,
    companyId: $,
    customerOrder: Hr.optional(),
    orderDate: Q,
    promisedDate: Q.nullable(),
    etaDate: Q.nullable().default(null),
    stage: _enum([`open`, `in_progress`, `on_hold`]),
    notes: string().trim().max(4e3),
    prNumber: string().trim().max(160),
    poNumber: string().trim().max(160).default(``),
    prStatus: _enum([
      `unassessed`,
      `not_required`,
      `draft`,
      `submitted`,
      `approved`,
      `rejected`,
      `ordered`,
      `received`,
    ]).default(`unassessed`),
    lines: array(Br).min(1, `กรุณาระบุสินค้าอย่างน้อยหนึ่งรายการ`).max(500),
    shipments: array(Vr).max(2e3),
  }),
  Wr = {
    unassessed: [`not_required`, `draft`],
    not_required: [`draft`],
    draft: [`not_required`, `submitted`],
    submitted: [`draft`, `approved`, `rejected`],
    rejected: [`draft`],
    approved: [`ordered`],
    ordered: [`received`],
    received: [],
  };
function validatePrTransition(e, t) {
  return e === t || Wr[e].includes(t);
}
function hasSubmittedPr(e) {
  return e !== `unassessed` && e !== `not_required` && e !== `draft`;
}
function thousandths(e) {
  return Math.round(e * 1e3);
}
function shipmentTotals(e) {
  let t = new Map();
  for (let n of e) {
    let e = t.get(n.lineId) ?? { shipped: 0, received: 0 },
      r = thousandths(n.quantity);
    ((e.shipped += r), n.receivedDate && (e.received += r), t.set(n.lineId, e));
  }
  return t;
}
function parseFulfillmentOrder(e, t = bangkokToday()) {
  let n = Ur.safeParse(e);
  if (!n.success) {
    let e = n.error.issues[0];
    throw Error([e.path.join(`.`), e.message].filter(Boolean).join(` — `));
  }
  let r = n.data;
  if (r.orderDate > t) throw Error(`วันที่รับ Order ต้องไม่เกินวันนี้`);
  if ([r.promisedDate, r.etaDate].some((e) => e && e < r.orderDate))
    throw Error(`กำหนดถึงลูกค้าต้องไม่ก่อนวันที่รับ Order`);
  let i = r.lines.some((e) => (e.prQty ?? 0) > 0);
  if (r.prStatus === `unassessed` && (r.prNumber || r.poNumber))
    throw Error(`กรุณาประเมินความจำเป็นต้องเปิด PR ก่อนระบุเลข PR หรือ PO`);
  if ((r.prStatus === `not_required` || r.prStatus === `unassessed`) && i)
    throw Error(`กรุณาเลือกสถานะร่าง PR เมื่อมีจำนวนขอซื้อ`);
  if (hasSubmittedPr(r.prStatus)) {
    if (!r.prNumber) throw Error(`กรุณาระบุเลข PR ก่อนส่งอนุมัติ`);
    if (!i)
      throw Error(`กรุณาระบุจำนวนขอซื้ออย่างน้อยหนึ่งรายการก่อนส่งอนุมัติ PR`);
  }
  if ([`ordered`, `received`].includes(r.prStatus) && !r.poNumber)
    throw Error(`กรุณาระบุเลข PO เพื่อยืนยันขั้นตอนจัดซื้อ`);
  let a = new Set(r.lines.map((e) => e.id));
  if (a.size !== r.lines.length) throw Error(`รหัสบรรทัดสินค้าซ้ำ`);
  let o = new Set();
  for (let e of r.shipments) {
    if (o.has(e.id)) throw Error(`รหัสรายการส่งสินค้าซ้ำ`);
    if ((o.add(e.id), !a.has(e.lineId)))
      throw Error(`รายการส่งต้องอ้างอิงบรรทัดสินค้าใน Order`);
    if (e.shippedDate < r.orderDate || e.shippedDate > t)
      throw Error(`วันที่ส่งจริงต้องอยู่ระหว่างวันที่รับ Order และวันนี้`);
    if (
      e.receivedDate &&
      (e.receivedDate < e.shippedDate || e.receivedDate > t)
    )
      throw Error(`วันที่ลูกค้ารับจริงต้องอยู่ระหว่างวันที่ส่งและวันนี้`);
  }
  let s = shipmentTotals(r.shipments);
  for (let e of r.lines) {
    if (((e.prQty ??= null), e.prQty !== null && e.prQty > e.orderedQty))
      throw Error(
        `${e.partNumber} — จำนวนที่ขอซื้อสำหรับงานนี้ต้องไม่เกินยอดสั่ง`,
      );
    let n = s.get(e.id)?.shipped ?? 0;
    if (n > thousandths(e.orderedQty))
      throw Error(`${e.partNumber} — จำนวนส่งรวมเกินยอดสั่ง`);
    if (
      e.allocatedQty !== null &&
      (e.allocatedQty > e.orderedQty || thousandths(e.allocatedQty) < n)
    )
      throw Error(
        `${e.partNumber} — ยอดจัดสรรสะสมต้องรวมจำนวนที่ส่งแล้วและไม่เกินยอดสั่ง`,
      );
    if ((e.onHandQty !== null || e.allocatedQty !== null) && !e.stockAsOf)
      throw Error(
        `${e.partNumber} — กรุณาระบุวันที่ยืนยันยอดสต็อกหรือยอดจัดสรร`,
      );
    if (e.stockAsOf && e.stockAsOf > t)
      throw Error(`${e.partNumber} — วันที่ยืนยันยอดสต็อกต้องไม่เกินวันนี้`);
  }
  return r;
}
function calendarDays(e, t) {
  return (utcDay(t) - utcDay(e)) / Rr;
}
function summarizeFulfillment(e, t = bangkokToday()) {
  let n = shipmentTotals(e.shipments),
    r = e.lines.map((e) => {
      let t = thousandths(e.orderedQty),
        { shipped: r, received: i } = n.get(e.id) ?? {
          shipped: 0,
          received: 0,
        },
        a = e.allocatedQty === null ? null : thousandths(e.allocatedQty);
      return {
        lineId: e.id,
        shippedQty: r / 1e3,
        receivedQty: i / 1e3,
        toShipQty: (t - r) / 1e3,
        toReceiveQty: (t - i) / 1e3,
        inTransitQty: (r - i) / 1e3,
        reservedRemainingQty: r === t ? 0 : a === null ? null : (a - r) / 1e3,
        shortageQty: r === t ? 0 : a === null ? null : (t - a) / 1e3,
      };
    }),
    i = `not_shipped`;
  r.length && r.every((e) => e.toReceiveQty === 0)
    ? (i = `delivered`)
    : r.some((e) => e.receivedQty > 0)
      ? (i = `partially_received`)
      : r.length && r.every((e) => e.toShipQty === 0)
        ? (i = `in_transit`)
        : r.some((e) => e.shippedQty > 0) && (i = `partially_shipped`);
  let a = null;
  if (i === `delivered`)
    for (let { receivedDate: t } of e.shipments) t && (!a || t > a) && (a = t);
  let o = a ?? t,
    s = e.stage;
  return (
    i === `delivered`
      ? (s = `delivered`)
      : s === `open` &&
        (e.shipments.length > 0 ||
          hasSubmittedPr(e.prStatus) ||
          e.lines.some((e) => (e.allocatedQty ?? 0) > 0)) &&
        (s = `in_progress`),
    {
      lines: r,
      deliveryStatus: i,
      jobStatus: s,
      finalReceiptDate: a,
      plannedLeadDays: e.promisedDate
        ? calendarDays(e.orderDate, e.promisedDate)
        : null,
      estimatedLeadDays: e.etaDate
        ? calendarDays(e.orderDate, e.etaDate)
        : null,
      actualLeadDays: a ? calendarDays(e.orderDate, a) : null,
      elapsedDays: calendarDays(e.orderDate, o),
      daysLate: e.promisedDate
        ? Math.max(0, calendarDays(e.promisedDate, o))
        : null,
    }
  );
}
function Field({ label: e, children: t }) {
  let n = (0, M.useId)(),
    r = t.props.id ?? n;
  return (0, R.jsxs)(`div`, {
    className: `grid min-w-0 content-start gap-1.5 text-sm`,
    children: [
      (0, R.jsx)(`label`, {
        className: `font-medium`,
        htmlFor: r,
        children: e,
      }),
      (0, M.cloneElement)(t, { id: r }),
    ],
  });
}
function Section({ title: e, children: t, aside: n }) {
  return (0, R.jsxs)(`section`, {
    className: `min-w-0 space-y-4 rounded-lg border bg-card p-4 sm:p-5`,
    children: [
      (0, R.jsxs)(`div`, {
        className: `flex flex-wrap items-baseline justify-between gap-2`,
        children: [
          (0, R.jsx)(`h2`, { className: `text-lg font-semibold`, children: e }),
          n,
        ],
      }),
      t,
    ],
  });
}
function Metric({ label: e, value: t }) {
  return (0, R.jsxs)(`div`, {
    className: `min-w-0`,
    children: [
      (0, R.jsx)(`dt`, {
        className: `text-xs text-muted-foreground`,
        children: e,
      }),
      (0, R.jsx)(`dd`, {
        className: `mt-1 break-words font-medium`,
        children: t,
      }),
    ],
  });
}
function useText() {
  let e = y();
  return (t, n) => (e === `th` ? t : n);
}
var Gr = {
  open: [`เปิดงาน`, `Open`],
  in_progress: [`กำลังดำเนินงาน`, `In progress`],
  on_hold: [`พักงาน`, `On hold`],
  delivered: [`ลูกค้ารับครบ`, `Delivered in full`],
  unassessed: [
    `ยังไม่ประเมินความจำเป็นต้องเปิด PR`,
    `PR need not yet assessed`,
  ],
  not_required: [`ไม่ต้องเปิด PR`, `PR not required`],
  draft: [`ร่าง PR`, `Draft PR`],
  submitted: [`รออนุมัติ PR`, `Awaiting PR approval`],
  approved: [`อนุมัติ PR แล้ว`, `PR approved`],
  rejected: [`ปฏิเสธ PR`, `PR rejected`],
  ordered: [`ออก PO แล้ว`, `PO issued`],
  received: [`รับของจากผู้ขายแล้ว`, `Supplier goods received`],
  not_shipped: [`รอจัดส่ง`, `Awaiting dispatch`],
  partially_shipped: [`ส่งออกบางส่วน`, `Partially dispatched`],
  in_transit: [`อยู่ระหว่างขนส่ง`, `In transit`],
  partially_received: [`ลูกค้ารับบางส่วน`, `Partially received`],
};
function statusText(e, t) {
  let [n, r] = Gr[e];
  return t(n, r);
}
function dateText(e, t, n = !1) {
  if (!e) return t(`ยังไม่ระบุ`, `Unknown`);
  let r = new Date(e.length === 10 ? e + `T00:00:00+07:00` : e);
  return Number.isFinite(r.valueOf())
    ? new Intl.DateTimeFormat(t(`th-TH`, `en-GB`), {
        timeZone: `Asia/Bangkok`,
        year: `numeric`,
        month: `short`,
        day: `numeric`,
        ...(n ? { hour: `2-digit`, minute: `2-digit` } : {}),
      }).format(r)
    : e;
}
function days(e, t) {
  return e === null
    ? t(`ยังไม่ทราบ`, `Unknown`)
    : `${e} ${t(`วัน`, e === 1 ? `day` : `days`)}`;
}
function errorText(e, t) {
  if (e instanceof RegisterError) {
    if (e.status === 401)
      return t(
        `เซสชันหมดอายุ กรุณาเข้าสู่ระบบ CRM อีกครั้ง`,
        `Your session expired. Sign in to CRM again.`,
      );
    if (e.status === 403)
      return t(
        `บัญชีนี้ไม่มีสิทธิ์ดำเนินการนี้`,
        `Your account lacks permission for this action.`,
      );
    if (e.code === `duplicate_order`)
      return t(
        `เลข Order นี้มีในทะเบียนแล้ว กรุณาตรวจเลขที่เอกสาร`,
        `This order number is already in the register. Check the document number.`,
      );
    if (e.status === 409)
      return t(
        `มีคนแก้ไขงานนี้แล้ว กรุณาเปิดข้อมูลล่าสุดก่อนบันทึกอีกครั้ง`,
        `Someone updated this order. Open the latest revision before saving again.`,
      );
  }
  return e.message;
}
var Kr = `h-9 w-full min-w-0 rounded-md border border-input bg-card px-2 text-sm disabled:opacity-65`;
function orderIdentity(e, t, n) {
  let r = isImportedOrder(e.orderNo),
    { contact: i, salesOrderNo: a } = e.customerOrder ?? {},
    o =
      a && !isImportedOrder(a)
        ? a
        : n(`สั่งเมื่อ`, `Ordered`) + ` ` + dateText(e.orderDate, n);
  return {
    title: r ? t : e.orderNo,
    subtitle: (r ? [i, o] : [t, i]).filter(Boolean).join(` · `),
  };
}
function matchesOrderReference(e, t, n) {
  let r = e.customerOrder;
  return [
    t,
    e.companyId,
    e.orderNo,
    e.orderDate,
    e.prNumber,
    e.poNumber,
    r?.contact,
    r?.salesOrderNo,
    r?.customerPoNumber,
    r?.deliveryRequest,
    r?.requirements,
    r?.nextStep,
    ...e.shipments.map((e) => e.reference),
  ].some((e) => e?.toLocaleLowerCase().includes(n));
}
function orderQuantityText(e, t) {
  let n = new Map();
  for (let t of e) {
    let e = lineItemUnit(t),
      r = /^sets?$/i.test(e) ? `set` : e;
    n.set(r, (n.get(r) ?? 0) + Math.round(t.orderedQty * 1e3));
  }
  return [...n]
    .map(([e, n]) => {
      let r = n / 1e3,
        i =
          e === `blade`
            ? t(`ใบ`, r === 1 ? `blade` : `blades`)
            : e === `pcs`
              ? t(`ชิ้น`, r === 1 ? `pc` : `pcs`)
              : e === `set`
                ? t(`ชุด`, r === 1 ? `set` : `sets`)
                : e;
      return (
        r.toLocaleString(t(`th-TH`, `en-GB`), { maximumFractionDigits: 3 }) +
        ` ` +
        i
      );
    })
    .join(` · `);
}
function orderRow(e) {
  let t = summarizeFulfillment(e.data);
  return {
    record: e,
    summary: t,
    short: t.lines.some((e) => (e.shortageQty ?? 0) > 0),
    unchecked: t.lines.some((e) => e.shortageQty === null),
  };
}
function matches(e, t) {
  switch (e) {
    case `open`:
      return t.summary.jobStatus !== `delivered`;
    case `stockMissing`:
      return t.record.data.lines.some(
        (e) => e.onHandQty == null || !e.stockAsOf,
      );
    case `promiseMissing`:
      return !t.record.data.promisedDate;
    case `allocationMissing`:
      return t.record.data.lines.some((e) => e.allocatedQty == null);
    case `prUnknown`:
      return t.record.data.prStatus === `unassessed`;
    case `etaMissing`:
      return !t.record.data.etaDate;
    case `approvalGranted`:
      return [`approved`, `ordered`, `received`].includes(
        t.record.data.prStatus,
      );
    case `dispatched`:
      return t.summary.lines.some((e) => e.shippedQty > 0);
    case `short`:
      return t.short;
    case `unchecked`:
      return t.unchecked;
    case `approval`:
      return t.record.data.prStatus === `submitted`;
    case `hold`:
      return t.summary.jobStatus === `on_hold`;
    case `approved`:
    case `rejected`:
    case `ordered`:
    case `received`:
      return t.record.data.prStatus === e;
    case `partialReceipt`:
      return t.summary.deliveryStatus === `partially_received`;
    case `atRisk`:
      return (
        t.summary.jobStatus !== `delivered` &&
        !!t.record.data.promisedDate &&
        !!t.record.data.etaDate &&
        t.record.data.etaDate > t.record.data.promisedDate
      );
    case `late`:
      return (
        (t.summary.daysLate ?? 0) > 0 && t.summary.jobStatus !== `delivered`
      );
    case `transit`:
      return t.summary.lines.some((e) => e.inTransitQty > 0);
    case `complete`:
      return t.summary.jobStatus === `delivered`;
    default:
      return !0;
  }
}
function compareOrders(e, t, n) {
  let r = t.record.data,
    i = n.record.data;
  if (e === `updated`) {
    let e = n.record.updatedAt.localeCompare(t.record.updatedAt);
    if (e) return e;
  }
  if (e === `due`) {
    if (!r.promisedDate && i.promisedDate) return 1;
    if (r.promisedDate && !i.promisedDate) return -1;
    let e = r.promisedDate?.localeCompare(i.promisedDate ?? ``);
    if (e) return e;
  }
  let a =
    r.orderDate.localeCompare(i.orderDate) ||
    r.orderNo.localeCompare(i.orderNo, `th`, { numeric: !0 });
  return e === `oldest` ? a : -a;
}
function nextAction({ record: e, summary: t, short: n, unchecked: r }, i) {
  return t.jobStatus === `delivered`
    ? { tab: `delivery`, label: i(`ดูการรับ`, `Receipt`) }
    : t.jobStatus === `on_hold`
      ? { tab: `history`, label: i(`ดูบันทึก`, `Notes`) }
      : t.lines.some((e) => e.inTransitQty > 0)
        ? { tab: `delivery`, label: i(`ติดตามส่ง`, `Track`) }
        : [`draft`, `submitted`, `approved`, `ordered`, `rejected`].includes(
              e.data.prStatus,
            )
          ? {
              tab: `procurement`,
              label:
                e.data.prStatus === `ordered`
                  ? i(`ติดตาม PO`, `View PO`)
                  : i(`ตรวจ PR`, `View PR`),
            }
          : n || r
            ? { tab: `stock`, label: i(`ตรวจยอด`, `Check stock`) }
            : { tab: `delivery`, label: i(`ดูการจัดส่ง`, `Delivery`) };
}
function pageNumbers(e, t) {
  let n = Math.min(5, t),
    r = Math.max(1, Math.min(e - 2, t - n + 1));
  return Array.from({ length: n }, (e, t) => r + t);
}
export {
  lineItemUnit as A,
  I as B,
  bangkokToday as C,
  union as D,
  string as E,
  de as F,
  P as H,
  le as I,
  z as L,
  fulfillmentRequest as M,
  readRegister as N,
  buildDashboardSalesTrend as O,
  fe as P,
  ae as R,
  validatePrTransition as S,
  object as T,
  N as U,
  F as V,
  useGetMany as W,
  Section as _,
  orderIdentity as a,
  parseFulfillmentOrder as b,
  pageNumbers as c,
  errorText as d,
  Kr as f,
  Metric as g,
  Field as h,
  nextAction as i,
  RegisterError as j,
  dashboardSalesExport as k,
  dateText as l,
  useText as m,
  matches as n,
  orderQuantityText as o,
  statusText as p,
  matchesOrderReference as r,
  orderRow as s,
  compareOrders as t,
  days as u,
  hasSubmittedPr as v,
  number as w,
  summarizeFulfillment as x,
  isImportedOrder as y,
  L as z,
};
