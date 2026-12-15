import { a as e, r as t, t as n } from "./rolldown-runtime-CWfV2p-C.js";
var i = n((e) => {
    var t = Symbol.for(`react.transitional.element`),
      n = Symbol.for(`react.portal`),
      i = Symbol.for(`react.fragment`),
      a = Symbol.for(`react.strict_mode`),
      o = Symbol.for(`react.profiler`),
      s = Symbol.for(`react.consumer`),
      c = Symbol.for(`react.context`),
      l = Symbol.for(`react.forward_ref`),
      u = Symbol.for(`react.suspense`),
      d = Symbol.for(`react.memo`),
      f = Symbol.for(`react.lazy`),
      p = Symbol.for(`react.activity`),
      m = Symbol.for(`react.view_transition`),
      h = Symbol.iterator;
    function getIteratorFn(e) {
      return typeof e != `object` || !e
        ? null
        : ((e = (h && e[h]) || e[`@@iterator`]),
          typeof e == `function` ? e : null);
    }
    var g = {
        isMounted: function () {
          return !1;
        },
        enqueueForceUpdate: function () {},
        enqueueReplaceState: function () {},
        enqueueSetState: function () {},
      },
      _ = Object.assign,
      v = {};
    function Component(e, t, n) {
      ((this.props = e),
        (this.context = t),
        (this.refs = v),
        (this.updater = n || g));
    }
    ((Component.prototype.isReactComponent = {}),
      (Component.prototype.setState = function (e, t) {
        if (typeof e != `object` && typeof e != `function` && e != null)
          throw Error(
            `takes an object of state variables to update or a function which returns an object of state variables.`,
          );
        this.updater.enqueueSetState(this, e, t, `setState`);
      }),
      (Component.prototype.forceUpdate = function (e) {
        this.updater.enqueueForceUpdate(this, e, `forceUpdate`);
      }));
    function ComponentDummy() {}
    ComponentDummy.prototype = Component.prototype;
    function PureComponent(e, t, n) {
      ((this.props = e),
        (this.context = t),
        (this.refs = v),
        (this.updater = n || g));
    }
    var y = (PureComponent.prototype = new ComponentDummy());
    ((y.constructor = PureComponent),
      _(y, Component.prototype),
      (y.isPureReactComponent = !0));
    var b = Array.isArray;
    function noop() {}
    var x = { H: null, A: null, T: null, S: null },
      S = Object.prototype.hasOwnProperty;
    function ReactElement(e, n, i) {
      var a = i.ref;
      return {
        $$typeof: t,
        type: e,
        key: n,
        ref: a === void 0 ? null : a,
        props: i,
      };
    }
    function cloneAndReplaceKey(e, t) {
      return ReactElement(e.type, t, e.props);
    }
    function isValidElement(e) {
      return typeof e == `object` && !!e && e.$$typeof === t;
    }
    function escape(e) {
      var t = { "=": `=0`, ":": `=2` };
      return (
        `$` +
        e.replace(/[=:]/g, function (e) {
          return t[e];
        })
      );
    }
    var C = /\/+/g;
    function getElementKey(e, t) {
      return typeof e == `object` && e && e.key != null
        ? escape(`` + e.key)
        : t.toString(36);
    }
    function resolveThenable(e) {
      switch (e.status) {
        case `fulfilled`:
          return e.value;
        case `rejected`:
          throw e.reason;
        default:
          switch (
            (typeof e.status == `string`
              ? e.then(noop, noop)
              : ((e.status = `pending`),
                e.then(
                  function (t) {
                    e.status === `pending` &&
                      ((e.status = `fulfilled`), (e.value = t));
                  },
                  function (t) {
                    e.status === `pending` &&
                      ((e.status = `rejected`), (e.reason = t));
                  },
                )),
            e.status)
          ) {
            case `fulfilled`:
              return e.value;
            case `rejected`:
              throw e.reason;
          }
      }
      throw e;
    }
    function mapIntoArray(e, i, a, o, s) {
      var c = typeof e;
      (c === `undefined` || c === `boolean`) && (e = null);
      var l = !1;
      if (e === null) l = !0;
      else
        switch (c) {
          case `bigint`:
          case `string`:
          case `number`:
            l = !0;
            break;
          case `object`:
            switch (e.$$typeof) {
              case t:
              case n:
                l = !0;
                break;
              case f:
                return ((l = e._init), mapIntoArray(l(e._payload), i, a, o, s));
            }
        }
      if (l)
        return (
          (s = s(e)),
          (l = o === `` ? `.` + getElementKey(e, 0) : o),
          b(s)
            ? ((a = ``),
              l != null && (a = l.replace(C, `$&/`) + `/`),
              mapIntoArray(s, i, a, ``, function (e) {
                return e;
              }))
            : s != null &&
              (isValidElement(s) &&
                (s = cloneAndReplaceKey(
                  s,
                  a +
                    (s.key == null || (e && e.key === s.key)
                      ? ``
                      : (`` + s.key).replace(C, `$&/`) + `/`) +
                    l,
                )),
              i.push(s)),
          1
        );
      l = 0;
      var u = o === `` ? `.` : o + `:`;
      if (b(e))
        for (var d = 0; d < e.length; d++)
          ((o = e[d]),
            (c = u + getElementKey(o, d)),
            (l += mapIntoArray(o, i, a, c, s)));
      else if (((d = getIteratorFn(e)), typeof d == `function`))
        for (e = d.call(e), d = 0; !(o = e.next()).done;)
          ((o = o.value),
            (c = u + getElementKey(o, d++)),
            (l += mapIntoArray(o, i, a, c, s)));
      else if (c === `object`) {
        if (typeof e.then == `function`)
          return mapIntoArray(resolveThenable(e), i, a, o, s);
        throw (
          (i = String(e)),
          Error(
            `Objects are not valid as a React child (found: ` +
              (i === `[object Object]`
                ? `object with keys {` + Object.keys(e).join(`, `) + `}`
                : i) +
              `). If you meant to render a collection of children, use an array instead.`,
          )
        );
      }
      return l;
    }
    function mapChildren(e, t, n) {
      if (e == null) return e;
      var i = [],
        a = 0;
      return (
        mapIntoArray(e, i, ``, ``, function (e) {
          return t.call(n, e, a++);
        }),
        i
      );
    }
    function lazyInitializer(e) {
      if (e._status === -1) {
        var t = e._result,
          n = t();
        (n.then(
          function (t) {
            (e._status === 0 || e._status === -1) &&
              ((e._status = 1),
              (e._result = t),
              n.status === void 0 && ((n.status = `fulfilled`), (n.value = t)));
          },
          function (t) {
            (e._status === 0 || e._status === -1) &&
              ((e._status = 2),
              (e._result = t),
              n.status === void 0 && ((n.status = `rejected`), (n.reason = t)));
          },
        ),
          e._status === -1 && ((e._status = 0), (e._result = n)));
      }
      if (e._status === 1) return e._result.default;
      throw e._result;
    }
    var w =
      typeof reportError == `function`
        ? reportError
        : function (e) {
            if (
              typeof window == `object` &&
              typeof window.ErrorEvent == `function`
            ) {
              var t = new window.ErrorEvent(`error`, {
                bubbles: !0,
                cancelable: !0,
                message:
                  typeof e == `object` && e && typeof e.message == `string`
                    ? String(e.message)
                    : String(e),
                error: e,
              });
              if (!window.dispatchEvent(t)) return;
            } else if (
              typeof process == `object` &&
              typeof process.emit == `function`
            ) {
              process.emit(`uncaughtException`, e);
              return;
            }
            console.error(e);
          };
    function startTransition(e) {
      var t = x.T,
        n = {};
      ((n.types = t === null ? null : t.types), (x.T = n));
      try {
        var i = e(),
          a = x.S;
        (a !== null && a(n, i),
          typeof i == `object` &&
            i &&
            typeof i.then == `function` &&
            i.then(noop, w));
      } catch (e) {
        w(e);
      } finally {
        (t !== null && n.types !== null && (t.types = n.types), (x.T = t));
      }
    }
    function addTransitionType(e) {
      var t = x.T;
      if (t !== null) {
        var n = t.types;
        n === null ? (t.types = [e]) : n.indexOf(e) === -1 && n.push(e);
      } else startTransition(addTransitionType.bind(null, e));
    }
    var T = {
      map: mapChildren,
      forEach: function (e, t, n) {
        mapChildren(
          e,
          function () {
            t.apply(this, arguments);
          },
          n,
        );
      },
      count: function (e) {
        var t = 0;
        return (
          mapChildren(e, function () {
            t++;
          }),
          t
        );
      },
      toArray: function (e) {
        return (
          mapChildren(e, function (e) {
            return e;
          }) || []
        );
      },
      only: function (e) {
        if (!isValidElement(e))
          throw Error(
            `React.Children.only expected to receive a single React element child.`,
          );
        return e;
      },
    };
    ((e.Activity = p),
      (e.Children = T),
      (e.Component = Component),
      (e.Fragment = i),
      (e.Profiler = o),
      (e.PureComponent = PureComponent),
      (e.StrictMode = a),
      (e.Suspense = u),
      (e.ViewTransition = m),
      (e.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = x),
      (e.__COMPILER_RUNTIME = {
        __proto__: null,
        c: function (e) {
          return x.H.useMemoCache(e);
        },
      }),
      (e.addTransitionType = addTransitionType),
      (e.cache = function (e) {
        return function () {
          return e.apply(null, arguments);
        };
      }),
      (e.cacheSignal = function () {
        return null;
      }),
      (e.cloneElement = function (e, t, n) {
        if (e == null)
          throw Error(
            `The argument must be a React element, but you passed ` + e + `.`,
          );
        var i = _({}, e.props),
          a = e.key;
        if (t != null)
          for (o in (t.key !== void 0 && (a = `` + t.key), t))
            !S.call(t, o) ||
              o === `key` ||
              o === `__self` ||
              o === `__source` ||
              (o === `ref` && t.ref === void 0) ||
              (i[o] = t[o]);
        var o = arguments.length - 2;
        if (o === 1) i.children = n;
        else if (1 < o) {
          for (var s = Array(o), c = 0; c < o; c++) s[c] = arguments[c + 2];
          i.children = s;
        }
        return ReactElement(e.type, a, i);
      }),
      (e.createContext = function (e) {
        return (
          (e = {
            $$typeof: c,
            _currentValue: e,
            _currentValue2: e,
            _threadCount: 0,
            Provider: null,
            Consumer: null,
          }),
          (e.Provider = e),
          (e.Consumer = { $$typeof: s, _context: e }),
          e
        );
      }),
      (e.createElement = function (e, t, n) {
        var i,
          a = {},
          o = null;
        if (t != null)
          for (i in (t.key !== void 0 && (o = `` + t.key), t))
            S.call(t, i) &&
              i !== `key` &&
              i !== `__self` &&
              i !== `__source` &&
              (a[i] = t[i]);
        var s = arguments.length - 2;
        if (s === 1) a.children = n;
        else if (1 < s) {
          for (var c = Array(s), l = 0; l < s; l++) c[l] = arguments[l + 2];
          a.children = c;
        }
        if (e && e.defaultProps)
          for (i in ((s = e.defaultProps), s)) a[i] === void 0 && (a[i] = s[i]);
        return ReactElement(e, o, a);
      }),
      (e.createRef = function () {
        return { current: null };
      }),
      (e.forwardRef = function (e) {
        return { $$typeof: l, render: e };
      }),
      (e.isValidElement = isValidElement),
      (e.lazy = function (e) {
        return {
          $$typeof: f,
          _payload: { _status: -1, _result: e },
          _init: lazyInitializer,
        };
      }),
      (e.memo = function (e, t) {
        return { $$typeof: d, type: e, compare: t === void 0 ? null : t };
      }),
      (e.startTransition = startTransition),
      (e.unstable_useCacheRefresh = function () {
        return x.H.useCacheRefresh();
      }),
      (e.use = function (e) {
        return x.H.use(e);
      }),
      (e.useActionState = function (e, t, n) {
        return x.H.useActionState(e, t, n);
      }),
      (e.useCallback = function (e, t) {
        return x.H.useCallback(e, t);
      }),
      (e.useContext = function (e) {
        return x.H.useContext(e);
      }),
      (e.useDebugValue = function () {}),
      (e.useDeferredValue = function (e, t) {
        return x.H.useDeferredValue(e, t);
      }),
      (e.useEffect = function (e, t) {
        return x.H.useEffect(e, t);
      }),
      (e.useEffectEvent = function (e) {
        return x.H.useEffectEvent(e);
      }),
      (e.useId = function () {
        return x.H.useId();
      }),
      (e.useImperativeHandle = function (e, t, n) {
        return x.H.useImperativeHandle(e, t, n);
      }),
      (e.useInsertionEffect = function (e, t) {
        return x.H.useInsertionEffect(e, t);
      }),
      (e.useLayoutEffect = function (e, t) {
        return x.H.useLayoutEffect(e, t);
      }),
      (e.useMemo = function (e, t) {
        return x.H.useMemo(e, t);
      }),
      (e.useOptimistic = function (e, t) {
        return x.H.useOptimistic(e, t);
      }),
      (e.useReducer = function (e, t, n) {
        return x.H.useReducer(e, t, n);
      }),
      (e.useRef = function (e) {
        return x.H.useRef(e);
      }),
      (e.useState = function (e) {
        return x.H.useState(e);
      }),
      (e.useSyncExternalStore = function (e, t, n) {
        return x.H.useSyncExternalStore(e, t, n);
      }),
      (e.useTransition = function () {
        return x.H.useTransition();
      }),
      (e.version = `19.3.1`));
  }),
  a = n((e, t) => {
    t.exports = i();
  }),
  o = n((e) => {
    var t = a();
    function formatProdErrorMessage(e) {
      var t = `https://react.dev/errors/` + e;
      if (1 < arguments.length) {
        t += `?args[]=` + encodeURIComponent(arguments[1]);
        for (var n = 2; n < arguments.length; n++)
          t += `&args[]=` + encodeURIComponent(arguments[n]);
      }
      return (
        `Minified React error #` +
        e +
        `; visit ` +
        t +
        ` for the full message or use the non-minified dev environment for full errors and additional helpful warnings.`
      );
    }
    function noop() {}
    var n = {
        d: {
          f: noop,
          r: function () {
            throw Error(formatProdErrorMessage(522));
          },
          D: noop,
          C: noop,
          L: noop,
          m: noop,
          X: noop,
          S: noop,
          M: noop,
        },
        p: 0,
        findDOMNode: null,
      },
      i = Symbol.for(`react.portal`),
      o = Symbol.for(`react.recoverable`),
      s = Symbol.for(`react.optimistic_key`);
    function createPortal$1(e, t, n) {
      var a =
        3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
      return {
        $$typeof: i,
        key: a == null ? null : a === s ? s : `` + a,
        children: e,
        containerInfo: t,
        implementation: n,
      };
    }
    var c = t.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
    function getCrossOriginStringAs(e, t) {
      if (e === `font`) return ``;
      if (typeof t == `string`) return t === `use-credentials` ? t : ``;
    }
    ((e.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = n),
      (e.browser = function (e) {
        return { $$typeof: o, _reason: e };
      }),
      (e.createPortal = function (e, t) {
        var n =
          2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
        if (!t || (t.nodeType !== 1 && t.nodeType !== 9 && t.nodeType !== 11))
          throw Error(formatProdErrorMessage(299));
        return createPortal$1(e, t, null, n);
      }),
      (e.flushSync = function (e) {
        var t = c.T,
          i = n.p;
        try {
          if (((c.T = null), (n.p = 2), e)) return e();
        } finally {
          ((c.T = t), (n.p = i), n.d.f());
        }
      }),
      (e.preconnect = function (e, t) {
        typeof e == `string` &&
          (t
            ? ((t = t.crossOrigin),
              (t =
                typeof t == `string`
                  ? t === `use-credentials`
                    ? t
                    : ``
                  : void 0))
            : (t = null),
          n.d.C(e, t));
      }),
      (e.prefetchDNS = function (e) {
        typeof e == `string` && n.d.D(e);
      }),
      (e.preinit = function (e, t) {
        if (typeof e == `string` && t && typeof t.as == `string`) {
          var i = t.as,
            a = getCrossOriginStringAs(i, t.crossOrigin),
            o = typeof t.integrity == `string` ? t.integrity : void 0,
            s = typeof t.fetchPriority == `string` ? t.fetchPriority : void 0;
          i === `style`
            ? n.d.S(
                e,
                typeof t.precedence == `string` ? t.precedence : void 0,
                { crossOrigin: a, integrity: o, fetchPriority: s },
              )
            : i === `script` &&
              n.d.X(e, {
                crossOrigin: a,
                integrity: o,
                fetchPriority: s,
                nonce: typeof t.nonce == `string` ? t.nonce : void 0,
              });
        }
      }),
      (e.preinitModule = function (e, t) {
        if (typeof e == `string`) {
          if (typeof t == `object` && t) {
            if (t.as == null || t.as === `script`) {
              var i = getCrossOriginStringAs(t.as, t.crossOrigin);
              n.d.M(e, {
                crossOrigin: i,
                integrity:
                  typeof t.integrity == `string` ? t.integrity : void 0,
                nonce: typeof t.nonce == `string` ? t.nonce : void 0,
                fetchPriority:
                  typeof t.fetchPriority == `string` ? t.fetchPriority : void 0,
              });
            }
          } else t ?? n.d.M(e);
        }
      }),
      (e.preload = function (e, t) {
        if (
          typeof e == `string` &&
          typeof t == `object` &&
          t &&
          typeof t.as == `string`
        ) {
          var i = t.as,
            a = getCrossOriginStringAs(i, t.crossOrigin);
          n.d.L(e, i, {
            crossOrigin: a,
            integrity: typeof t.integrity == `string` ? t.integrity : void 0,
            nonce: typeof t.nonce == `string` ? t.nonce : void 0,
            type: typeof t.type == `string` ? t.type : void 0,
            fetchPriority:
              typeof t.fetchPriority == `string` ? t.fetchPriority : void 0,
            referrerPolicy:
              typeof t.referrerPolicy == `string` ? t.referrerPolicy : void 0,
            imageSrcSet:
              typeof t.imageSrcSet == `string` ? t.imageSrcSet : void 0,
            imageSizes: typeof t.imageSizes == `string` ? t.imageSizes : void 0,
            media: typeof t.media == `string` ? t.media : void 0,
          });
        }
      }),
      (e.preloadModule = function (e, t) {
        if (typeof e == `string`) {
          if (t) {
            var i = getCrossOriginStringAs(t.as, t.crossOrigin);
            n.d.m(e, {
              as: typeof t.as == `string` && t.as !== `script` ? t.as : void 0,
              crossOrigin: i,
              integrity: typeof t.integrity == `string` ? t.integrity : void 0,
              nonce: typeof t.nonce == `string` ? t.nonce : void 0,
              fetchPriority:
                typeof t.fetchPriority == `string` ? t.fetchPriority : void 0,
            });
          } else n.d.m(e);
        }
      }),
      (e.requestFormReset = function (e) {
        n.d.r(e);
      }),
      (e.unstable_batchedUpdates = function (e, t) {
        return e(t);
      }),
      (e.useFormState = function (e, t, n) {
        return c.H.useFormState(e, t, n);
      }),
      (e.useFormStatus = function () {
        return c.H.useHostTransitionStatus();
      }),
      (e.version = `19.3.1`));
  }),
  s = n((e, t) => {
    function checkDCE() {
      if (
        typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < `u` &&
        typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == `function`
      )
        try {
          __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
        } catch (e) {
          console.error(e);
        }
    }
    (checkDCE(), (t.exports = o()));
  }),
  c = e(s(), 1),
  l = e(a(), 1),
  u = (0, l.createContext)(void 0);
u.displayName = `AuthContext`;
var d = { loginUrl: `/login`, afterLoginUrl: `/` },
  useAuthProvider = () => (0, l.useContext)(u),
  f = n((e) => {
    var t = Symbol.for(`react.transitional.element`),
      n = Symbol.for(`react.fragment`);
    function jsxProd(e, n, i) {
      var a = null;
      if (
        (i !== void 0 && (a = `` + i),
        n.key !== void 0 && (a = `` + n.key),
        `key` in n)
      )
        for (var o in ((i = {}), n)) o !== `key` && (i[o] = n[o]);
      else i = n;
      return (
        (n = i.ref),
        { $$typeof: t, type: e, key: a, ref: n === void 0 ? null : n, props: i }
      );
    }
    ((e.Fragment = n), (e.jsx = jsxProd), (e.jsxs = jsxProd));
  }),
  p = n((e, t) => {
    t.exports = f();
  }),
  m = p(),
  h = l.createContext(void 0),
  useQueryClient = (e) => {
    let t = l.useContext(h);
    if (e) return e;
    if (!t)
      throw Error(`No QueryClient set, use QueryClientProvider to set one`);
    return t;
  },
  QueryClientProvider = ({ client: e, children: t }) => (
    l.useEffect(
      () => (
        e.mount(),
        () => {
          e.unmount();
        }
      ),
      [e],
    ),
    (0, m.jsx)(h.Provider, { value: e, children: t })
  ),
  g = {
    setTimeout: (e, t) => setTimeout(e, t),
    clearTimeout: (e) => clearTimeout(e),
    setInterval: (e, t) => setInterval(e, t),
    clearInterval: (e) => clearInterval(e),
  },
  TimeoutManager = class {
    #e = g;
    setTimeoutProvider(e) {
      this.#e = e;
    }
    setTimeout(e, t) {
      return this.#e.setTimeout(e, t);
    }
    clearTimeout(e) {
      this.#e.clearTimeout(e);
    }
    setInterval(e, t) {
      return this.#e.setInterval(e, t);
    }
    clearInterval(e) {
      this.#e.clearInterval(e);
    }
  },
  _ = new TimeoutManager();
function systemSetTimeoutZero(e) {
  setTimeout(e, 0);
}
var v = typeof window > `u` || `Deno` in globalThis;
function noop$3() {}
t(noop$3, `noop`);
function functionalUpdate(e, t) {
  return typeof e == `function` ? e(t) : e;
}
function isValidTimeout(e) {
  return typeof e == `number` && e >= 0 && e !== 1 / 0;
}
function timeUntilStale(e, t) {
  return Math.max(e + (t || 0) - Date.now(), 0);
}
function resolveQueryValue(e, t) {
  return typeof e == `function` ? e(t) : e;
}
function matchQuery(e, t) {
  let {
    type: n = `all`,
    exact: i,
    fetchStatus: a,
    predicate: o,
    queryKey: s,
    stale: c,
  } = e;
  if (s) {
    if (i) {
      if (t.queryHash !== hashQueryKeyByOptions(s, t.options)) return !1;
    } else if (!partialMatchKey(t.queryKey, s)) return !1;
  }
  if (n !== `all`) {
    let e = t.isActive();
    if ((n === `active` && !e) || (n === `inactive` && e)) return !1;
  }
  return !(
    (typeof c == `boolean` && t.isStale() !== c) ||
    (a && a !== t.state.fetchStatus) ||
    (o && !o(t))
  );
}
function matchMutation(e, t) {
  let { exact: n, status: i, predicate: a, mutationKey: o } = e;
  if (o) {
    if (!t.options.mutationKey) return !1;
    if (n) {
      if (hashKey(t.options.mutationKey) !== hashKey(o)) return !1;
    } else if (!partialMatchKey(t.options.mutationKey, o)) return !1;
  }
  return !((i && t.state.status !== i) || (a && !a(t)));
}
function hashQueryKeyByOptions(e, t) {
  return (t?.queryKeyHashFn || hashKey)(e);
}
function hashKey(e) {
  return JSON.stringify(e, (e, t) =>
    isPlainObject$1(t)
      ? Object.keys(t)
          .sort()
          .reduce((e, n) => ((e[n] = t[n]), e), {})
      : t,
  );
}
function partialMatchKey(e, t) {
  if (e === t) return !0;
  if (typeof e != typeof t) return !1;
  if (e && t && typeof e == `object` && typeof t == `object`) {
    if (Array.isArray(e) && Array.isArray(t)) {
      if (t.length > e.length) return !1;
      for (let n = 0; n < t.length; n++)
        if (!partialMatchKey(e[n], t[n])) return !1;
      return !0;
    }
    let n = Object.keys(t);
    for (let i of n) if (!partialMatchKey(e[i], t[i])) return !1;
    return !0;
  }
  return !1;
}
var y = Object.prototype.hasOwnProperty;
function replaceEqualDeep(e, t, n = 0) {
  if (e === t) return e;
  if (n > 500) return t;
  let i = isPlainArray(e) && isPlainArray(t);
  if (!i && !(isPlainObject$1(e) && isPlainObject$1(t))) return t;
  let a = (i ? e : Object.keys(e)).length,
    o = i ? t : Object.keys(t),
    s = o.length,
    c = i ? Array(s) : {},
    l = 0;
  for (let u = 0; u < s; u++) {
    let s = i ? u : o[u],
      d = e[s],
      f = t[s];
    if (d === f) {
      ((c[s] = d), (i ? u < a : y.call(e, s)) && l++);
      continue;
    }
    if (
      d === null ||
      f === null ||
      typeof d != `object` ||
      typeof f != `object`
    ) {
      c[s] = f;
      continue;
    }
    let p = replaceEqualDeep(d, f, n + 1);
    ((c[s] = p), p === d && l++);
  }
  return a === s && l === a ? e : c;
}
function shallowEqualObjects(e, t) {
  if (!t || Object.keys(e).length !== Object.keys(t).length) return !1;
  for (let n in e) if (e[n] !== t[n]) return !1;
  return !0;
}
function isPlainArray(e) {
  return Array.isArray(e) && e.length === Object.keys(e).length;
}
function isPlainObject$1(e) {
  if (!hasObjectPrototype(e)) return !1;
  let t = Object.getPrototypeOf(e),
    n = t?.constructor;
  if (n === void 0) return !0;
  if (typeof n != `function`) return !1;
  let i = n.prototype;
  return !(
    !hasObjectPrototype(i) ||
    !i.hasOwnProperty(`isPrototypeOf`) ||
    t !== Object.prototype
  );
}
t(isPlainObject$1, `isPlainObject`);
function hasObjectPrototype(e) {
  return Object.prototype.toString.call(e) === `[object Object]`;
}
function sleep(e) {
  return new Promise((t) => {
    _.setTimeout(t, e);
  });
}
function replaceData(e, t, n) {
  return typeof n.structuralSharing == `function`
    ? n.structuralSharing(e, t)
    : n.structuralSharing === !1
      ? t
      : replaceEqualDeep(e, t);
}
function keepPreviousData(e) {
  return e;
}
function addToEnd(e, t, n = 0) {
  let i = [...e, t];
  return n && i.length > n ? i.slice(1) : i;
}
function addToStart(e, t, n = 0) {
  let i = [t, ...e];
  return n && i.length > n ? i.slice(0, -1) : i;
}
var b = Symbol();
function ensureQueryFn(e, t) {
  return !e.queryFn && t?.initialPromise
    ? () => t.initialPromise
    : !e.queryFn || e.queryFn === b
      ? () => Promise.reject(Error(`Missing queryFn: '${e.queryHash}'`))
      : e.queryFn;
}
function shouldThrowError(e, t) {
  return typeof e == `function` ? e(...t) : !!e;
}
function addConsumeAwareSignal(e, t, n) {
  let i = !1,
    a;
  return (
    Object.defineProperty(e, "signal", {
      enumerable: !0,
      get: () => (
        (a ??= t()),
        i ||
          ((i = !0),
          a.aborted ? n() : a.addEventListener(`abort`, n, { once: !0 })),
        a
      ),
    }),
    e
  );
}
var isServerFn = () => v,
  isServer = () => isServerFn(),
  Subscribable = class {
    constructor() {
      ((this.listeners = new Set()),
        (this.subscribe = this.subscribe.bind(this)));
    }
    subscribe(e) {
      return (
        this.listeners.add(e),
        this.onSubscribe(),
        () => {
          (this.listeners.delete(e), this.onUnsubscribe());
        }
      );
    }
    hasListeners() {
      return this.listeners.size > 0;
    }
    onSubscribe() {}
    onUnsubscribe() {}
  },
  FocusManager = class extends Subscribable {
    #e;
    #t;
    #n;
    constructor() {
      (super(),
        (this.#n = (e) => {
          if (typeof window < `u` && window.addEventListener) {
            let listener = () => e();
            return (
              window.addEventListener(`visibilitychange`, listener, !1),
              () => {
                window.removeEventListener(`visibilitychange`, listener);
              }
            );
          }
        }));
    }
    onSubscribe() {
      this.#t || this.setEventListener(this.#n);
    }
    onUnsubscribe() {
      this.hasListeners() || (this.#t?.(), (this.#t = void 0));
    }
    setEventListener(e) {
      ((this.#n = e),
        this.#t?.(),
        (this.#t = e((e) => {
          typeof e == `boolean` ? this.setFocused(e) : this.onFocus();
        })));
    }
    setFocused(e) {
      this.#e !== e && ((this.#e = e), this.onFocus());
    }
    onFocus() {
      let e = this.isFocused();
      this.listeners.forEach((t) => {
        t(e);
      });
    }
    isFocused() {
      return typeof this.#e == `boolean`
        ? this.#e
        : globalThis.document?.visibilityState !== `hidden`;
    }
  },
  x = new FocusManager(),
  S = systemSetTimeoutZero;
function createNotifyManager() {
  let e = [],
    t = 0,
    notifyFn = (e) => {
      e();
    },
    batchNotifyFn = (e) => {
      e();
    },
    n = S,
    schedule = (i) => {
      t
        ? e.push(i)
        : n(() => {
            notifyFn(i);
          });
    },
    flush = () => {
      let t = e;
      ((e = []),
        t.length &&
          n(() => {
            batchNotifyFn(() => {
              t.forEach((e) => {
                notifyFn(e);
              });
            });
          }));
    };
  return {
    batch: (e) => {
      let n;
      t++;
      try {
        n = e();
      } finally {
        (t--, t || flush());
      }
      return n;
    },
    batchCalls:
      (e) =>
      (...t) => {
        schedule(() => {
          e(...t);
        });
      },
    schedule,
    setNotifyFunction: (e) => {
      notifyFn = e;
    },
    setBatchNotifyFunction: (e) => {
      batchNotifyFn = e;
    },
    setScheduler: (e) => {
      n = e;
    },
  };
}
var C = createNotifyManager(),
  OnlineManager = class extends Subscribable {
    #e = !0;
    #t;
    #n;
    constructor() {
      (super(),
        (this.#n = (e) => {
          if (typeof window < `u` && window.addEventListener) {
            let onlineListener = () => e(!0),
              offlineListener = () => e(!1);
            return (
              window.addEventListener(`online`, onlineListener, !1),
              window.addEventListener(`offline`, offlineListener, !1),
              () => {
                (window.removeEventListener(`online`, onlineListener),
                  window.removeEventListener(`offline`, offlineListener));
              }
            );
          }
        }));
    }
    onSubscribe() {
      this.#t || this.setEventListener(this.#n);
    }
    onUnsubscribe() {
      this.hasListeners() || (this.#t?.(), (this.#t = void 0));
    }
    setEventListener(e) {
      ((this.#n = e), this.#t?.(), (this.#t = e(this.setOnline.bind(this))));
    }
    setOnline(e) {
      this.#e !== e &&
        ((this.#e = e),
        this.listeners.forEach((t) => {
          t(e);
        }));
    }
    isOnline() {
      return this.#e;
    }
  },
  w = new OnlineManager();
function defaultRetryDelay(e) {
  return Math.min(1e3 * 2 ** e, 3e4);
}
function canFetch(e) {
  return (e ?? `online`) !== `online` || w.isOnline();
}
var CancelledError = class extends Error {
  constructor(e) {
    (super(`CancelledError`),
      (this.revert = e?.revert),
      (this.silent = e?.silent));
  }
};
function createRetryer(e) {
  let t = !1,
    n = 0,
    continueFn,
    i = `pending`,
    a,
    o,
    s = new Promise((e, t) => {
      ((a = e), (o = t));
    });
  s.catch(noop$3);
  let isResolved = () => i !== `pending`,
    cancel = (t) => {
      if (!isResolved()) {
        let n = new CancelledError(t);
        (reject(n), e.onCancel?.(n));
      }
    },
    cancelRetry = () => {
      t = !0;
    },
    continueRetry = () => {
      t = !1;
    },
    canContinue = () =>
      x.isFocused() &&
      (e.networkMode === `always` || w.isOnline()) &&
      e.canRun(),
    canStart = () => canFetch(e.networkMode) && e.canRun(),
    resolve = (e) => {
      isResolved() || (continueFn?.(), (i = `resolved`), a(e));
    },
    reject = (e) => {
      isResolved() || (continueFn?.(), (i = `rejected`), o(e));
    },
    pause = (t) =>
      new Promise((n) => {
        ((continueFn = (e) => {
          (isResolved() || t()) && n(e);
        }),
          e.onPause?.());
      }).then(() => {
        ((continueFn = void 0), isResolved() || e.onContinue?.());
      }),
    run = () => {
      if (isResolved()) return;
      let i,
        a = n === 0 ? e.initialPromise : void 0;
      try {
        i = a ?? e.fn();
      } catch (e) {
        i = Promise.reject(e);
      }
      Promise.resolve(i)
        .then(resolve)
        .catch((i) => {
          if (isResolved()) return;
          let a = e.retry ?? (isServer() ? 0 : 3),
            o = e.retryDelay ?? defaultRetryDelay,
            s = typeof o == `function` ? o(n, i) : o,
            c =
              a === !0 ||
              (typeof a == `number` && n < a) ||
              (typeof a == `function` && a(n, i));
          t || !c
            ? reject(i)
            : (n++,
              e.onFail?.(n, i),
              sleep(s)
                .then(() => (canContinue() ? void 0 : pause(canContinue)))
                .then(() => {
                  t ? reject(i) : run();
                }));
        });
    };
  return {
    promise: s,
    status: () => i,
    cancel,
    continue: () => (continueFn?.(), s),
    cancelRetry,
    continueRetry,
    canStart,
    start: () => (canStart() ? run() : pause(canStart).then(run), s),
  };
}
var Removable = class {
  #e;
  destroy() {
    this.clearGcTimeout();
  }
  scheduleGc() {
    (this.clearGcTimeout(),
      isValidTimeout(this.gcTime) &&
        (this.#e = _.setTimeout(() => {
          this.optionalRemove();
        }, this.gcTime)));
  }
  updateGcTime(e) {
    this.gcTime = Math.max(this.gcTime || 0, e ?? (isServer() ? 1 / 0 : 3e5));
  }
  clearGcTimeout() {
    this.#e !== void 0 && (_.clearTimeout(this.#e), (this.#e = void 0));
  }
};
function infiniteQueryBehavior(e) {
  return {
    onFetch: (t, n) => {
      let i = t.options,
        a = t.fetchOptions?.meta?.fetchMore?.direction,
        o = t.state.data?.pages || [],
        s = t.state.data?.pageParams || [],
        c = { pages: [], pageParams: [] },
        l = 0,
        fetchFn = async () => {
          let n = !1,
            addSignalProperty = (e) => {
              addConsumeAwareSignal(
                e,
                () => t.signal,
                () => (n = !0),
              );
            },
            u = ensureQueryFn(t.options, t.fetchOptions),
            fetchPage = async (e, i, a) => {
              if (n) return Promise.reject(t.signal.reason);
              if (i == null && e.pages.length) return Promise.resolve(e);
              let createQueryFnContext = () => {
                  let e = {
                    client: t.client,
                    queryKey: t.queryKey,
                    pageParam: i,
                    direction: a ? `backward` : `forward`,
                    meta: t.options.meta,
                  };
                  return (addSignalProperty(e), e);
                },
                o = createQueryFnContext(),
                s = await u(o),
                { maxPages: c } = t.options,
                l = a ? addToStart : addToEnd;
              return {
                pages: l(e.pages, s, c),
                pageParams: l(e.pageParams, i, c),
              };
            };
          if (a && o.length) {
            let e = a === `backward`,
              t = e ? getPreviousPageParam : getNextPageParam,
              n = { pages: o, pageParams: s };
            c = await fetchPage(n, t(i, n), e);
          } else {
            let t = e ?? o.length;
            do {
              let e =
                l === 0
                  ? s[0] === void 0
                    ? i.initialPageParam
                    : s[0]
                  : getNextPageParam(i, c);
              if (l > 0 && e == null) break;
              ((c = await fetchPage(c, e)), l++);
            } while (l < t);
          }
          return c;
        };
      t.fetchFn = t.options.persister
        ? () =>
            t.options.persister?.(
              fetchFn,
              {
                client: t.client,
                queryKey: t.queryKey,
                meta: t.options.meta,
                signal: t.signal,
              },
              n,
            )
        : fetchFn;
    },
  };
}
function getNextPageParam(e, { pages: t, pageParams: n }) {
  let i = t.length - 1;
  return t.length > 0 ? e.getNextPageParam(t[i], t, n[i], n) : void 0;
}
function getPreviousPageParam(e, { pages: t, pageParams: n }) {
  return t.length > 0 ? e.getPreviousPageParam?.(t[0], t, n[0], n) : void 0;
}
function hasNextPage(e, t) {
  return t ? getNextPageParam(e, t) != null : !1;
}
function hasPreviousPage(e, t) {
  return !t || !e.getPreviousPageParam
    ? !1
    : getPreviousPageParam(e, t) != null;
}
var Query = class extends Removable {
  #e;
  #t;
  #n;
  #r;
  #i;
  #a;
  #o;
  #s;
  constructor(e) {
    (super(),
      (this.#s = !1),
      (this.#o = e.defaultOptions),
      this.setOptions(e.options),
      (this.observers = []),
      (this.#i = e.client),
      (this.#r = this.#i.getQueryCache()),
      (this.queryKey = e.queryKey),
      (this.queryHash = e.queryHash),
      (this.#t = getDefaultState(this.options)),
      (this.state = e.state ?? this.#t),
      this.scheduleGc());
  }
  get meta() {
    return this.options.meta;
  }
  get queryType() {
    return this.#e;
  }
  get promise() {
    return this.#a?.promise;
  }
  setOptions(e) {
    if (
      ((this.options = { ...this.#o, ...e }),
      e?._type && (this.#e = e._type),
      this.updateGcTime(this.options.gcTime),
      this.state && this.state.data === void 0)
    ) {
      let e = getDefaultState(this.options);
      e.data !== void 0 &&
        (this.setState(successState(e.data, e.dataUpdatedAt)), (this.#t = e));
    }
  }
  optionalRemove() {
    !this.observers.length &&
      this.state.fetchStatus === `idle` &&
      this.#r.remove(this);
  }
  setData(e, t) {
    let n = replaceData(this.state.data, e, this.options);
    return (
      this.#c({
        data: n,
        type: `success`,
        dataUpdatedAt: t?.updatedAt,
        manual: t?.manual,
      }),
      n
    );
  }
  setState(e) {
    this.#c({ type: `setState`, state: e });
  }
  cancel(e) {
    let t = this.#a?.promise;
    return (
      this.#a?.cancel(e),
      t ? t.then(noop$3).catch(noop$3) : Promise.resolve()
    );
  }
  destroy() {
    (super.destroy(), this.cancel({ silent: !0 }));
  }
  get resetState() {
    return this.#t;
  }
  reset() {
    (this.destroy(), this.setState(this.resetState));
  }
  isActive() {
    return this.observers.some(
      (e) => resolveQueryValue(e.options.enabled, this) !== !1,
    );
  }
  isDisabled() {
    return this.getObserversCount() > 0
      ? !this.isActive()
      : this.options.queryFn === b || !this.isFetched();
  }
  isFetched() {
    return this.state.dataUpdateCount + this.state.errorUpdateCount > 0;
  }
  isStatic() {
    return (
      this.getObserversCount() > 0 &&
      this.observers.some(
        (e) => resolveQueryValue(e.options.staleTime, this) === `static`,
      )
    );
  }
  isStale() {
    return this.getObserversCount() > 0
      ? this.observers.some((e) => e.getCurrentResult().isStale)
      : this.state.data === void 0 || this.state.isInvalidated;
  }
  isStaleByTime(e = 0) {
    return this.state.data === void 0
      ? !0
      : e === `static`
        ? !1
        : this.state.isInvalidated
          ? !0
          : !timeUntilStale(this.state.dataUpdatedAt, e);
  }
  onFocus() {
    (this.observers
      .find((e) => e.shouldFetchOnWindowFocus())
      ?.refetch({ cancelRefetch: !1 }),
      this.#a?.continue());
  }
  onOnline() {
    (this.observers
      .find((e) => e.shouldFetchOnReconnect())
      ?.refetch({ cancelRefetch: !1 }),
      this.#a?.continue());
  }
  addObserver(e) {
    this.observers.includes(e) ||
      (this.observers.push(e),
      this.clearGcTimeout(),
      this.#r.notify({ type: `observerAdded`, query: this, observer: e }));
  }
  removeObserver(e) {
    let t = this.observers.indexOf(e);
    t !== -1 &&
      (this.observers.splice(t, 1),
      this.observers.length ||
        (this.#a &&
          (this.#s ||
          (this.state.fetchStatus === `paused` &&
            this.state.status === `pending`)
            ? this.#a.cancel({ revert: !0 })
            : this.#a.cancelRetry()),
        this.scheduleGc()),
      this.#r.notify({ type: `observerRemoved`, query: this, observer: e }));
  }
  getObserversCount() {
    return this.observers.length;
  }
  invalidate() {
    this.state.isInvalidated || this.#c({ type: `invalidate` });
  }
  async fetch(e, t) {
    if (this.state.fetchStatus !== `idle` && this.#a?.status() !== `rejected`) {
      if (this.state.data !== void 0 && t?.cancelRefetch)
        this.cancel({ silent: !0 });
      else if (this.#a) return (this.#a.continueRetry(), this.#a.promise);
    }
    if ((e && this.setOptions(e), !this.options.queryFn)) {
      let e = this.observers.find((e) => e.options.queryFn);
      e && this.setOptions(e.options);
    }
    let n = new AbortController(),
      addSignalProperty = (e) => {
        Object.defineProperty(e, "signal", {
          enumerable: !0,
          get: () => ((this.#s = !0), n.signal),
        });
      },
      fetchFn = () => {
        let e = ensureQueryFn(this.options, t),
          createQueryFnContext = () => {
            let e = {
              client: this.#i,
              queryKey: this.queryKey,
              meta: this.meta,
            };
            return (addSignalProperty(e), e);
          },
          n = createQueryFnContext();
        return (
          (this.#s = !1),
          this.options.persister ? this.options.persister(e, n, this) : e(n)
        );
      },
      createFetchContext = () => {
        let e = {
          fetchOptions: t,
          options: this.options,
          queryKey: this.queryKey,
          client: this.#i,
          state: this.state,
          fetchFn,
        };
        return (addSignalProperty(e), e);
      },
      i = createFetchContext();
    ((this.#e === `infinite`
      ? infiniteQueryBehavior(this.options.pages)
      : this.options.behavior
    )?.onFetch(i, this),
      (this.#n = this.state),
      (this.state.fetchStatus === `idle` ||
        this.state.fetchMeta !== i.fetchOptions?.meta) &&
        this.#c({ type: `fetch`, meta: i.fetchOptions?.meta }));
    let a = (this.#a = createRetryer({
      initialPromise: t?.initialPromise,
      fn: i.fetchFn,
      onCancel: (e) => {
        (e instanceof CancelledError &&
          e.revert &&
          this.setState({ ...this.#n, fetchStatus: `idle` }),
          n.abort());
      },
      onFail: (e, t) => {
        this.#c({ type: `failed`, failureCount: e, error: t });
      },
      onPause: () => {
        this.#c({ type: `pause` });
      },
      onContinue: () => {
        this.#c({ type: `continue` });
      },
      retry: i.options.retry,
      retryDelay: i.options.retryDelay,
      networkMode: i.options.networkMode,
      canRun: () => !0,
    }));
    try {
      let e = await a.start();
      if (e === void 0) throw Error(`${this.queryHash} data is undefined`);
      return (
        this.setData(e),
        this.#r.config.onSuccess?.(e, this),
        this.#r.config.onSettled?.(e, this.state.error, this),
        e
      );
    } catch (e) {
      if (e instanceof CancelledError) {
        if (e.silent) return this.#a.promise;
        if (e.revert) {
          if (this.state.data === void 0) throw e;
          return this.state.data;
        }
      }
      throw (
        this.#c({ type: `error`, error: e }),
        this.#r.config.onError?.(e, this),
        this.#r.config.onSettled?.(this.state.data, e, this),
        e
      );
    } finally {
      (this.#a === a && (this.#a = void 0), this.scheduleGc());
    }
  }
  #c(e) {
    let reducer = (t) => {
      switch (e.type) {
        case `failed`:
          return {
            ...t,
            fetchFailureCount: e.failureCount,
            fetchFailureReason: e.error,
          };
        case `pause`:
          return { ...t, fetchStatus: `paused` };
        case `continue`:
          return { ...t, fetchStatus: `fetching` };
        case `fetch`:
          return {
            ...t,
            ...fetchState(t.data, this.options),
            fetchMeta: e.meta ?? null,
          };
        case `success`:
          let n = {
            ...t,
            ...successState(e.data, e.dataUpdatedAt),
            dataUpdateCount: t.dataUpdateCount + 1,
            ...(!e.manual && {
              fetchStatus: `idle`,
              fetchFailureCount: 0,
              fetchFailureReason: null,
            }),
          };
          return ((this.#n = e.manual ? n : void 0), n);
        case `error`:
          let i = e.error;
          return {
            ...t,
            error: i,
            errorUpdateCount: t.errorUpdateCount + 1,
            errorUpdatedAt: Date.now(),
            fetchFailureCount: t.fetchFailureCount + 1,
            fetchFailureReason: i,
            fetchStatus: `idle`,
            status: `error`,
            isInvalidated: !0,
          };
        case `invalidate`:
          return { ...t, isInvalidated: !0 };
        case `setState`:
          return { ...t, ...e.state };
      }
    };
    ((this.state = reducer(this.state)),
      C.batch(() => {
        (this.observers.slice().forEach((e) => {
          e.onQueryUpdate();
        }),
          this.#r.notify({ query: this, type: `updated`, action: e }));
      }));
  }
};
function fetchState(e, t) {
  return {
    fetchFailureCount: 0,
    fetchFailureReason: null,
    fetchStatus: canFetch(t.networkMode) ? `fetching` : `paused`,
    ...(e === void 0 && { error: null, status: `pending` }),
  };
}
function successState(e, t) {
  return {
    data: e,
    dataUpdatedAt: t ?? Date.now(),
    error: null,
    isInvalidated: !1,
    status: `success`,
  };
}
function getDefaultState(e) {
  let t = typeof e.initialData == `function` ? e.initialData() : e.initialData,
    n = t !== void 0,
    i = n
      ? typeof e.initialDataUpdatedAt == `function`
        ? e.initialDataUpdatedAt()
        : e.initialDataUpdatedAt
      : 0;
  return {
    data: t,
    dataUpdateCount: 0,
    dataUpdatedAt: n ? (i ?? Date.now()) : 0,
    error: null,
    errorUpdateCount: 0,
    errorUpdatedAt: 0,
    fetchFailureCount: 0,
    fetchFailureReason: null,
    fetchMeta: null,
    isInvalidated: !1,
    status: n ? `success` : `pending`,
    fetchStatus: `idle`,
  };
}
var QueryObserver = class extends Subscribable {
  #e;
  #t = void 0;
  #n = void 0;
  #r = void 0;
  #i;
  #a;
  #o;
  #s;
  #c;
  #l;
  #u;
  #d;
  #f;
  #p = new Set();
  constructor(e, t) {
    (super(),
      (this.options = t),
      (this.#e = e),
      (this.#o = null),
      this.bindMethods(),
      this.setOptions(t));
  }
  bindMethods() {
    this.refetch = this.refetch.bind(this);
  }
  onSubscribe() {
    this.listeners.size === 1 &&
      (this.#t.addObserver(this),
      shouldFetchOnMount(this.#t, this.options)
        ? this.#m()
        : this.updateResult(),
      this.#y());
  }
  onUnsubscribe() {
    this.hasListeners() || this.destroy();
  }
  shouldFetchOnReconnect() {
    return shouldFetchOn(
      this.#t,
      this.options,
      this.options.refetchOnReconnect,
    );
  }
  shouldFetchOnWindowFocus() {
    return shouldFetchOn(
      this.#t,
      this.options,
      this.options.refetchOnWindowFocus,
    );
  }
  destroy() {
    ((this.listeners = new Set()),
      this.#b(),
      this.#x(),
      this.#t.removeObserver(this));
  }
  setOptions(e) {
    let t = this.options,
      n = this.#t;
    if (
      ((this.options = this.#e.defaultQueryOptions(e)),
      this.options.enabled !== void 0 &&
        typeof this.options.enabled != `boolean` &&
        typeof this.options.enabled != `function` &&
        typeof resolveQueryValue(this.options.enabled, this.#t) != `boolean`)
    )
      throw Error(
        `Expected enabled to be a boolean or a callback that returns a boolean`,
      );
    (this.#S(),
      this.#t.setOptions(this.options),
      t._defaulted &&
        !shallowEqualObjects(this.options, t) &&
        this.#e
          .getQueryCache()
          .notify({
            type: `observerOptionsUpdated`,
            query: this.#t,
            observer: this,
          }));
    let i = this.hasListeners();
    (i && shouldFetchOptionally(this.#t, n, this.options, t) && this.#m(),
      this.updateResult(),
      i &&
        (this.#t !== n ||
          resolveQueryValue(this.options.enabled, this.#t) !==
            resolveQueryValue(t.enabled, this.#t) ||
          resolveQueryValue(this.options.staleTime, this.#t) !==
            resolveQueryValue(t.staleTime, this.#t)) &&
        this.#g());
    let a = this.#_();
    i &&
      (this.#t !== n ||
        resolveQueryValue(this.options.enabled, this.#t) !==
          resolveQueryValue(t.enabled, this.#t) ||
        a !== this.#f) &&
      this.#v(a);
  }
  getOptimisticResult(e) {
    let t = this.#e.getQueryCache().build(this.#e, e),
      n = this.createResult(t, e);
    return (
      shallowEqualObjects(this.getCurrentResult(), n) ||
        ((this.#r = n), (this.#a = this.options), (this.#i = this.#t.state)),
      n
    );
  }
  getCurrentResult() {
    return this.#r;
  }
  trackResult(e, t) {
    return new Proxy(e, {
      get: (e, n) => (this.trackProp(n), t?.(n), Reflect.get(e, n)),
    });
  }
  trackProp(e) {
    this.#p.add(e);
  }
  getCurrentQuery() {
    return this.#t;
  }
  refetch({ ...e } = {}) {
    return this.fetch({ ...e });
  }
  fetchOptimistic(e) {
    let t = this.#e.defaultQueryOptions(e),
      n = this.#e.getQueryCache().build(this.#e, t),
      unsubscribe = () => {},
      i,
      a = new Promise((e) => {
        ((i = e),
          (unsubscribe = this.#e.getQueryCache().subscribe((i) => {
            i.type === `updated` &&
              i.query.queryHash === n.queryHash &&
              n.state.data !== void 0 &&
              (unsubscribe(), e(this.createResult(n, t)));
          })));
      });
    return Promise.race([
      n
        .fetch(t)
        .then(() => {
          let e = this.createResult(n, t);
          return (i?.(e), e);
        })
        .finally(() => {
          unsubscribe();
        }),
      a,
    ]);
  }
  fetch(e) {
    return this.#m({ ...e, cancelRefetch: e.cancelRefetch ?? !0 }).then(
      () => (this.updateResult(), this.#r),
    );
  }
  #m(e) {
    this.#S();
    let t = this.#t.fetch(this.options, e);
    return (e?.throwOnError || (t = t.catch(noop$3)), t);
  }
  #h(e) {
    return (
      !isServer() &&
      resolveQueryValue(this.options.enabled, this.#t) !== !1 &&
      isValidTimeout(e)
    );
  }
  #g() {
    this.#b();
    let e = resolveQueryValue(this.options.staleTime, this.#t);
    if (this.#r.isStale || !this.#h(e)) return;
    let t = timeUntilStale(this.#r.dataUpdatedAt, e) + 1;
    this.#u = _.setTimeout(() => {
      this.#r.isStale || this.updateResult();
    }, t);
  }
  #_() {
    return resolveQueryValue(this.options.refetchInterval, this.#t) ?? !1;
  }
  #v(e) {
    (this.#x(),
      (this.#f = e),
      this.#f !== 0 &&
        this.#h(this.#f) &&
        (this.#d = _.setInterval(() => {
          (this.options.refetchIntervalInBackground || x.isFocused()) &&
            this.#m();
        }, this.#f)));
  }
  #y() {
    (this.#g(), this.#v(this.#_()));
  }
  #b() {
    this.#u !== void 0 && (_.clearTimeout(this.#u), (this.#u = void 0));
  }
  #x() {
    this.#d !== void 0 && (_.clearInterval(this.#d), (this.#d = void 0));
  }
  createResult(e, t) {
    let n = this.#t,
      i = this.options,
      a = this.#r,
      o = this.#i,
      s = this.#a,
      c = e === n ? this.#n : e.state,
      { state: l } = e,
      u = { ...l },
      d = !1,
      f;
    if (t._optimisticResults) {
      let a = this.hasListeners(),
        o = !a && shouldFetchOnMount(e, t),
        s = a && shouldFetchOptionally(e, n, t, i);
      ((o || s) && (u = { ...u, ...fetchState(l.data, e.options) }),
        t._optimisticResults === `isRestoring` && (u.fetchStatus = `idle`));
    }
    let { error: p, errorUpdatedAt: m, status: h } = u;
    f = u.data;
    let g = !1;
    if (t.placeholderData !== void 0 && f === void 0 && h === `pending`) {
      let e;
      (a?.isPlaceholderData && t.placeholderData === s?.placeholderData
        ? ((e = a.data), (g = !0))
        : (e =
            typeof t.placeholderData == `function`
              ? t.placeholderData(this.#l?.state.data, this.#l)
              : t.placeholderData),
        e !== void 0 &&
          ((h = `success`), (f = replaceData(a?.data, e, t)), (d = !0)));
    }
    if (t.select && f !== void 0 && !g) {
      if (a && f === o?.data && t.select === this.#s) f = this.#c;
      else
        try {
          ((this.#s = t.select),
            (f = t.select(f)),
            (f = replaceData(a?.data, f, t)),
            (this.#c = f),
            (this.#o = null));
        } catch (e) {
          this.#o = e;
        }
    } else f === void 0 && (this.#o = null);
    this.#o &&
      ((p = this.#o), (f = this.#c), (m = Date.now()), (h = `error`), (d = !1));
    let _ = u.fetchStatus === `fetching`,
      v = h === `pending`,
      y = h === `error`,
      b = v && _,
      x = f !== void 0;
    return {
      status: h,
      fetchStatus: u.fetchStatus,
      isPending: v,
      isSuccess: h === `success`,
      isError: y,
      isInitialLoading: b,
      isLoading: b,
      data: f,
      dataUpdatedAt: u.dataUpdatedAt,
      error: p,
      errorUpdatedAt: m,
      failureCount: u.fetchFailureCount,
      failureReason: u.fetchFailureReason,
      errorUpdateCount: u.errorUpdateCount,
      isFetched: e.isFetched(),
      isFetchedAfterMount:
        u.dataUpdateCount > c.dataUpdateCount ||
        u.errorUpdateCount > c.errorUpdateCount,
      isFetching: _,
      isRefetching: _ && !v,
      isLoadingError: y && !x,
      isPaused: u.fetchStatus === `paused`,
      isPlaceholderData: d,
      isRefetchError: y && x,
      isStale: isStale(e, t),
      refetch: this.refetch,
      isEnabled: resolveQueryValue(t.enabled, e) !== !1,
    };
  }
  updateResult() {
    let e = this.#r,
      t = this.createResult(this.#t, this.options);
    if (
      ((this.#i = this.#t.state),
      (this.#a = this.options),
      this.#i.data !== void 0 && (this.#l = this.#t),
      shallowEqualObjects(t, e))
    )
      return;
    this.#r = t;
    let shouldNotifyListeners = () => {
        if (!e) return !0;
        let { notifyOnChangeProps: t } = this.options,
          n = typeof t == `function` ? t() : t;
        if (n === `all` || (!n && !this.#p.size)) return !0;
        let i = new Set(n ?? this.#p);
        return (
          this.options.throwOnError && i.add(`error`),
          Object.keys(this.#r).some((t) => {
            let n = t;
            return this.#r[n] !== e[n] && i.has(n);
          })
        );
      },
      n = shouldNotifyListeners();
    C.batch(() => {
      (n &&
        this.listeners.forEach((e) => {
          e(this.#r);
        }),
        this.#e
          .getQueryCache()
          .notify({ query: this.#t, type: `observerResultsUpdated` }));
    });
  }
  #S() {
    let e = this.#e.getQueryCache().build(this.#e, this.options);
    if (e === this.#t) return;
    let t = this.#t;
    ((this.#t = e),
      (this.#n = e.state),
      this.hasListeners() && (t?.removeObserver(this), e.addObserver(this)));
  }
  onQueryUpdate() {
    (this.updateResult(), this.hasListeners() && this.#y());
  }
};
function shouldLoadOnMount(e, t) {
  return (
    resolveQueryValue(t.enabled, e) !== !1 &&
    e.state.data === void 0 &&
    (e.state.status !== `error` || resolveQueryValue(t.retryOnMount, e) !== !1)
  );
}
function shouldFetchOnMount(e, t) {
  return (
    shouldLoadOnMount(e, t) ||
    (e.state.data !== void 0 && shouldFetchOn(e, t, t.refetchOnMount))
  );
}
function shouldFetchOn(e, t, n) {
  if (
    resolveQueryValue(t.enabled, e) !== !1 &&
    resolveQueryValue(t.staleTime, e) !== `static`
  ) {
    let i = resolveQueryValue(n, e);
    return i === `always` || (i !== !1 && isStale(e, t));
  }
  return !1;
}
function shouldFetchOptionally(e, t, n, i) {
  return (
    (e !== t || resolveQueryValue(i.enabled, e) === !1) &&
    (!n.suspense || e.state.status !== `error`) &&
    isStale(e, n)
  );
}
function isStale(e, t) {
  return (
    resolveQueryValue(t.enabled, e) !== !1 &&
    e.isStaleByTime(resolveQueryValue(t.staleTime, e))
  );
}
var InfiniteQueryObserver = class extends QueryObserver {
    constructor(e, t) {
      super(e, t);
    }
    bindMethods() {
      (super.bindMethods(),
        (this.fetchNextPage = this.fetchNextPage.bind(this)),
        (this.fetchPreviousPage = this.fetchPreviousPage.bind(this)));
    }
    setOptions(e) {
      ((e._type = `infinite`), super.setOptions(e));
    }
    getOptimisticResult(e) {
      return ((e._type = `infinite`), super.getOptimisticResult(e));
    }
    fetchNextPage(e) {
      return this.fetch({
        ...e,
        meta: { fetchMore: { direction: `forward` } },
      });
    }
    fetchPreviousPage(e) {
      return this.fetch({
        ...e,
        meta: { fetchMore: { direction: `backward` } },
      });
    }
    createResult(e, t) {
      let { state: n } = e,
        i = super.createResult(e, t),
        { isFetching: a, isRefetching: o, isError: s, isRefetchError: c } = i,
        l = n.fetchMeta?.fetchMore?.direction,
        u = s && l === `forward`,
        d = a && l === `forward`,
        f = s && l === `backward`,
        p = a && l === `backward`;
      return {
        ...i,
        fetchNextPage: this.fetchNextPage,
        fetchPreviousPage: this.fetchPreviousPage,
        hasNextPage: hasNextPage(t, n.data),
        hasPreviousPage: hasPreviousPage(t, n.data),
        isFetchNextPageError: u,
        isFetchingNextPage: d,
        isFetchPreviousPageError: f,
        isFetchingPreviousPage: p,
        isRefetchError: c && !u && !f,
        isRefetching: o && !d && !p,
      };
    }
  },
  T = l.createContext(!1),
  useIsRestoring = () => l.useContext(T);
T.Provider;
function createValue() {
  let e = !1;
  return {
    clearReset: () => {
      e = !1;
    },
    reset: () => {
      e = !0;
    },
    isReset: () => e,
  };
}
var E = l.createContext(createValue()),
  useQueryErrorResetBoundary = () => l.useContext(E),
  ensurePreventErrorBoundaryRetry = (e, t, n) => {
    let i =
      n?.state.status === `error` && typeof e.throwOnError == `function`
        ? shouldThrowError(e.throwOnError, [n.state.error, n])
        : e.throwOnError;
    (e.suspense || i) && (t.isReset() || (e.retryOnMount = !1));
  },
  useClearResetErrorBoundary = (e) => {
    l.useEffect(() => {
      e.clearReset();
    }, [e]);
  },
  getHasError = ({
    result: e,
    errorResetBoundary: t,
    throwOnError: n,
    query: i,
    suspense: a,
  }) =>
    e.isError &&
    !t.isReset() &&
    !e.isFetching &&
    i &&
    ((a && e.data === void 0) || shouldThrowError(n, [e.error, i])),
  ensureSuspenseTimers = (e) => {
    if (e.suspense) {
      let t = 1e3,
        clamp = (e) => (e === `static` ? e : Math.max(e ?? t, t)),
        n = e.staleTime;
      ((e.staleTime =
        typeof n == `function` ? (...e) => clamp(n(...e)) : clamp(n)),
        typeof e.gcTime == `number` && (e.gcTime = Math.max(e.gcTime, t)));
    }
  },
  shouldSuspend = (e, t) => e?.suspense && t.isPending,
  fetchOptimistic = (e, t, n) =>
    t.fetchOptimistic(e).catch(() => {
      n.clearReset();
    });
function useBaseQuery(e, t, n) {
  let i = useIsRestoring(),
    a = useQueryErrorResetBoundary(),
    o = useQueryClient(n),
    s = o.defaultQueryOptions(e),
    c = o.getQueryCache().get(s.queryHash),
    u = e.subscribed !== !1;
  ((s._optimisticResults = i ? `isRestoring` : u ? `optimistic` : void 0),
    ensureSuspenseTimers(s),
    ensurePreventErrorBoundaryRetry(s, a, c),
    useClearResetErrorBoundary(a));
  let [d] = l.useState(() => new t(o, s)),
    f = d.getOptimisticResult(s),
    p = !i && u;
  if (
    (l.useSyncExternalStore(
      l.useCallback(
        (e) => {
          let t = p ? d.subscribe(C.batchCalls(e)) : noop$3;
          return (d.updateResult(), t);
        },
        [d, p],
      ),
      () => d.getCurrentResult(),
      () => d.getCurrentResult(),
    ),
    l.useEffect(() => {
      d.setOptions(s);
    }, [s, d]),
    shouldSuspend(s, f))
  )
    throw fetchOptimistic(s, d, a);
  if (
    getHasError({
      result: f,
      errorResetBoundary: a,
      throwOnError: s.throwOnError,
      query: c,
      suspense: s.suspense,
    })
  )
    throw f.error;
  return s.notifyOnChangeProps ? f : d.trackResult(f);
}
function useQuery(e, t) {
  return useBaseQuery(e, QueryObserver, t);
}
function useInfiniteQuery(e, t) {
  return useBaseQuery(e, InfiniteQueryObserver, t);
}
var memoryStore = (e = {}) => {
    let t = new Map(Object.entries(e ?? {})),
      n = {},
      i = !1,
      a = {},
      publish = (e, t) => {
        Object.keys(n).forEach((i) => {
          n[i] && n[i].key === e && n[i].callback(t);
        });
      };
    return {
      setup: () => {
        if (((t = new Map(Object.entries(e))), Object.keys(a).length > 0)) {
          let e = Object.entries(a);
          for (let [n, i] of e) (t.set(n, i), publish(n, i));
          a = {};
        }
        i = !0;
      },
      teardown: () => {
        t.clear();
      },
      getItem(e, n) {
        return t.has(e) ? t.get(e) : n;
      },
      setItem(e, n) {
        i ? (t.set(e, n), publish(e, n)) : (a[e] = n);
      },
      removeItem(e) {
        (t.delete(e), publish(e, void 0));
      },
      removeItems(e) {
        let n = [];
        (t.forEach((t, i) => {
          i.startsWith(e) && n.push(i);
        }),
          n.forEach((e) => {
            (t.delete(e), publish(e, void 0));
          }));
      },
      reset() {
        let e = [];
        (t.forEach((t, n) => {
          e.push(n);
        }),
          t.clear(),
          e.forEach((e) => {
            publish(e, void 0);
          }));
      },
      subscribe: (e, t) => {
        let i = Math.random().toString();
        return (
          (n[i] = { key: e, callback: t }),
          () => {
            delete n[i];
          }
        );
      },
      listItems: (e) =>
        Array.from(t.entries()).reduce(
          (t, [n, i]) => ((e != null && !n.startsWith(e)) || (t[n] = i), t),
          {},
        ),
    };
  },
  D = memoryStore(),
  O = (0, l.createContext)(D),
  useStoreContext = () => (0, l.useContext)(O),
  k = n((e, t) => {
    function listCacheClear() {
      ((this.__data__ = []), (this.size = 0));
    }
    t.exports = listCacheClear;
  }),
  A = n((e, t) => {
    function eq(e, t) {
      return e === t || (e !== e && t !== t);
    }
    t.exports = eq;
  }),
  j = n((e, t) => {
    var n = A();
    function assocIndexOf(e, t) {
      for (var i = e.length; i--;) if (n(e[i][0], t)) return i;
      return -1;
    }
    t.exports = assocIndexOf;
  }),
  M = n((e, t) => {
    var n = j(),
      i = Array.prototype.splice;
    function listCacheDelete(e) {
      var t = this.__data__,
        a = n(t, e);
      return a < 0
        ? !1
        : (a == t.length - 1 ? t.pop() : i.call(t, a, 1), --this.size, !0);
    }
    t.exports = listCacheDelete;
  }),
  N = n((e, t) => {
    var n = j();
    function listCacheGet(e) {
      var t = this.__data__,
        i = n(t, e);
      return i < 0 ? void 0 : t[i][1];
    }
    t.exports = listCacheGet;
  }),
  P = n((e, t) => {
    var n = j();
    function listCacheHas(e) {
      return n(this.__data__, e) > -1;
    }
    t.exports = listCacheHas;
  }),
  F = n((e, t) => {
    var n = j();
    function listCacheSet(e, t) {
      var i = this.__data__,
        a = n(i, e);
      return (a < 0 ? (++this.size, i.push([e, t])) : (i[a][1] = t), this);
    }
    t.exports = listCacheSet;
  }),
  I = n((e, t) => {
    var n = k(),
      i = M(),
      a = N(),
      o = P(),
      s = F();
    function ListCache(e) {
      var t = -1,
        n = e == null ? 0 : e.length;
      for (this.clear(); ++t < n;) {
        var i = e[t];
        this.set(i[0], i[1]);
      }
    }
    ((ListCache.prototype.clear = n),
      (ListCache.prototype.delete = i),
      (ListCache.prototype.get = a),
      (ListCache.prototype.has = o),
      (ListCache.prototype.set = s),
      (t.exports = ListCache));
  }),
  L = n((e, t) => {
    var n = I();
    function stackClear() {
      ((this.__data__ = new n()), (this.size = 0));
    }
    t.exports = stackClear;
  }),
  R = n((e, t) => {
    function stackDelete(e) {
      var t = this.__data__,
        n = t.delete(e);
      return ((this.size = t.size), n);
    }
    t.exports = stackDelete;
  }),
  z = n((e, t) => {
    function stackGet(e) {
      return this.__data__.get(e);
    }
    t.exports = stackGet;
  }),
  B = n((e, t) => {
    function stackHas(e) {
      return this.__data__.has(e);
    }
    t.exports = stackHas;
  }),
  V = n((e, t) => {
    t.exports =
      typeof global == `object` && global && global.Object === Object && global;
  }),
  H = n((e, t) => {
    var n = V(),
      i = typeof self == `object` && self && self.Object === Object && self;
    t.exports = n || i || Function(`return this`)();
  }),
  U = n((e, t) => {
    t.exports = H().Symbol;
  }),
  W = n((e, t) => {
    var n = U(),
      i = Object.prototype,
      a = i.hasOwnProperty,
      o = i.toString,
      s = n ? n.toStringTag : void 0;
    function getRawTag(e) {
      var t = a.call(e, s),
        n = e[s];
      try {
        e[s] = void 0;
        var i = !0;
      } catch {}
      var c = o.call(e);
      return (i && (t ? (e[s] = n) : delete e[s]), c);
    }
    t.exports = getRawTag;
  }),
  ee = n((e, t) => {
    var n = Object.prototype.toString;
    function objectToString(e) {
      return n.call(e);
    }
    t.exports = objectToString;
  }),
  G = n((e, t) => {
    var n = U(),
      i = W(),
      a = ee(),
      o = `[object Null]`,
      s = `[object Undefined]`,
      c = n ? n.toStringTag : void 0;
    function baseGetTag(e) {
      return e == null
        ? e === void 0
          ? s
          : o
        : c && c in Object(e)
          ? i(e)
          : a(e);
    }
    t.exports = baseGetTag;
  }),
  K = n((e, t) => {
    function isObject(e) {
      var t = typeof e;
      return e != null && (t == `object` || t == `function`);
    }
    t.exports = isObject;
  }),
  q = n((e, t) => {
    var n = G(),
      i = K(),
      a = `[object AsyncFunction]`,
      o = `[object Function]`,
      s = `[object GeneratorFunction]`,
      c = `[object Proxy]`;
    function isFunction(e) {
      if (!i(e)) return !1;
      var t = n(e);
      return t == o || t == s || t == a || t == c;
    }
    t.exports = isFunction;
  }),
  J = n((e, t) => {
    t.exports = H()[`__core-js_shared__`];
  }),
  Y = n((e, t) => {
    var n = J(),
      i = (function () {
        var e = /[^.]+$/.exec((n && n.keys && n.keys.IE_PROTO) || ``);
        return e ? `Symbol(src)_1.` + e : ``;
      })();
    function isMasked(e) {
      return !!i && i in e;
    }
    t.exports = isMasked;
  }),
  te = n((e, t) => {
    var n = Function.prototype.toString;
    function toSource(e) {
      if (e != null) {
        try {
          return n.call(e);
        } catch {}
        try {
          return e + ``;
        } catch {}
      }
      return ``;
    }
    t.exports = toSource;
  }),
  ne = n((e, t) => {
    var n = q(),
      i = Y(),
      a = K(),
      o = te(),
      s = /[\\^$.*+?()[\]{}|]/g,
      c = /^\[object .+?Constructor\]$/,
      l = Function.prototype,
      u = Object.prototype,
      d = l.toString,
      f = u.hasOwnProperty,
      p = RegExp(
        `^` +
          d
            .call(f)
            .replace(s, `\\$&`)
            .replace(
              /hasOwnProperty|(function).*?(?=\\\()| for .+?(?=\\\])/g,
              `$1.*?`,
            ) +
          `$`,
      );
    function baseIsNative(e) {
      return !a(e) || i(e) ? !1 : (n(e) ? p : c).test(o(e));
    }
    t.exports = baseIsNative;
  }),
  re = n((e, t) => {
    function getValue(e, t) {
      return e?.[t];
    }
    t.exports = getValue;
  }),
  ie = n((e, t) => {
    var n = ne(),
      i = re();
    function getNative(e, t) {
      var a = i(e, t);
      return n(a) ? a : void 0;
    }
    t.exports = getNative;
  }),
  ae = n((e, t) => {
    t.exports = ie()(H(), `Map`);
  }),
  oe = n((e, t) => {
    t.exports = ie()(Object, `create`);
  }),
  se = n((e, t) => {
    var n = oe();
    function hashClear() {
      ((this.__data__ = n ? n(null) : {}), (this.size = 0));
    }
    t.exports = hashClear;
  }),
  ce = n((e, t) => {
    function hashDelete(e) {
      var t = this.has(e) && delete this.__data__[e];
      return ((this.size -= +!!t), t);
    }
    t.exports = hashDelete;
  }),
  le = n((e, t) => {
    var n = oe(),
      i = `__lodash_hash_undefined__`,
      a = Object.prototype.hasOwnProperty;
    function hashGet(e) {
      var t = this.__data__;
      if (n) {
        var o = t[e];
        return o === i ? void 0 : o;
      }
      return a.call(t, e) ? t[e] : void 0;
    }
    t.exports = hashGet;
  }),
  ue = n((e, t) => {
    var n = oe(),
      i = Object.prototype.hasOwnProperty;
    function hashHas(e) {
      var t = this.__data__;
      return n ? t[e] !== void 0 : i.call(t, e);
    }
    t.exports = hashHas;
  }),
  de = n((e, t) => {
    var n = oe(),
      i = `__lodash_hash_undefined__`;
    function hashSet(e, t) {
      var a = this.__data__;
      return (
        (this.size += +!this.has(e)),
        (a[e] = n && t === void 0 ? i : t),
        this
      );
    }
    t.exports = hashSet;
  }),
  fe = n((e, t) => {
    var n = se(),
      i = ce(),
      a = le(),
      o = ue(),
      s = de();
    function Hash(e) {
      var t = -1,
        n = e == null ? 0 : e.length;
      for (this.clear(); ++t < n;) {
        var i = e[t];
        this.set(i[0], i[1]);
      }
    }
    ((Hash.prototype.clear = n),
      (Hash.prototype.delete = i),
      (Hash.prototype.get = a),
      (Hash.prototype.has = o),
      (Hash.prototype.set = s),
      (t.exports = Hash));
  }),
  pe = n((e, t) => {
    var n = fe(),
      i = I(),
      a = ae();
    function mapCacheClear() {
      ((this.size = 0),
        (this.__data__ = {
          hash: new n(),
          map: new (a || i)(),
          string: new n(),
        }));
    }
    t.exports = mapCacheClear;
  }),
  me = n((e, t) => {
    function isKeyable(e) {
      var t = typeof e;
      return t == `string` || t == `number` || t == `symbol` || t == `boolean`
        ? e !== `__proto__`
        : e === null;
    }
    t.exports = isKeyable;
  }),
  he = n((e, t) => {
    var n = me();
    function getMapData(e, t) {
      var i = e.__data__;
      return n(t) ? i[typeof t == `string` ? `string` : `hash`] : i.map;
    }
    t.exports = getMapData;
  }),
  ge = n((e, t) => {
    var n = he();
    function mapCacheDelete(e) {
      var t = n(this, e).delete(e);
      return ((this.size -= +!!t), t);
    }
    t.exports = mapCacheDelete;
  }),
  _e = n((e, t) => {
    var n = he();
    function mapCacheGet(e) {
      return n(this, e).get(e);
    }
    t.exports = mapCacheGet;
  }),
  ve = n((e, t) => {
    var n = he();
    function mapCacheHas(e) {
      return n(this, e).has(e);
    }
    t.exports = mapCacheHas;
  }),
  ye = n((e, t) => {
    var n = he();
    function mapCacheSet(e, t) {
      var i = n(this, e),
        a = i.size;
      return (i.set(e, t), (this.size += i.size == a ? 0 : 1), this);
    }
    t.exports = mapCacheSet;
  }),
  be = n((e, t) => {
    var n = pe(),
      i = ge(),
      a = _e(),
      o = ve(),
      s = ye();
    function MapCache(e) {
      var t = -1,
        n = e == null ? 0 : e.length;
      for (this.clear(); ++t < n;) {
        var i = e[t];
        this.set(i[0], i[1]);
      }
    }
    ((MapCache.prototype.clear = n),
      (MapCache.prototype.delete = i),
      (MapCache.prototype.get = a),
      (MapCache.prototype.has = o),
      (MapCache.prototype.set = s),
      (t.exports = MapCache));
  }),
  xe = n((e, t) => {
    var n = I(),
      i = ae(),
      a = be(),
      o = 200;
    function stackSet(e, t) {
      var s = this.__data__;
      if (s instanceof n) {
        var c = s.__data__;
        if (!i || c.length < o - 1)
          return (c.push([e, t]), (this.size = ++s.size), this);
        s = this.__data__ = new a(c);
      }
      return (s.set(e, t), (this.size = s.size), this);
    }
    t.exports = stackSet;
  }),
  Se = n((e, t) => {
    var n = I(),
      i = L(),
      a = R(),
      o = z(),
      s = B(),
      c = xe();
    function Stack(e) {
      var t = (this.__data__ = new n(e));
      this.size = t.size;
    }
    ((Stack.prototype.clear = i),
      (Stack.prototype.delete = a),
      (Stack.prototype.get = o),
      (Stack.prototype.has = s),
      (Stack.prototype.set = c),
      (t.exports = Stack));
  }),
  Ce = n((e, t) => {
    function setCacheAdd(e) {
      return (this.__data__.set(e, `__lodash_hash_undefined__`), this);
    }
    t.exports = setCacheAdd;
  }),
  we = n((e, t) => {
    function setCacheHas(e) {
      return this.__data__.has(e);
    }
    t.exports = setCacheHas;
  }),
  Te = n((e, t) => {
    var n = be(),
      i = Ce(),
      a = we();
    function SetCache(e) {
      var t = -1,
        i = e == null ? 0 : e.length;
      for (this.__data__ = new n(); ++t < i;) this.add(e[t]);
    }
    ((SetCache.prototype.add = SetCache.prototype.push = i),
      (SetCache.prototype.has = a),
      (t.exports = SetCache));
  }),
  Ee = n((e, t) => {
    function arraySome(e, t) {
      for (var n = -1, i = e == null ? 0 : e.length; ++n < i;)
        if (t(e[n], n, e)) return !0;
      return !1;
    }
    t.exports = arraySome;
  }),
  De = n((e, t) => {
    function cacheHas(e, t) {
      return e.has(t);
    }
    t.exports = cacheHas;
  }),
  Oe = n((e, t) => {
    var n = Te(),
      i = Ee(),
      a = De(),
      o = 1,
      s = 2;
    function equalArrays(e, t, c, l, u, d) {
      var f = c & o,
        p = e.length,
        m = t.length;
      if (p != m && !(f && m > p)) return !1;
      var h = d.get(e),
        g = d.get(t);
      if (h && g) return h == t && g == e;
      var _ = -1,
        v = !0,
        y = c & s ? new n() : void 0;
      for (d.set(e, t), d.set(t, e); ++_ < p;) {
        var b = e[_],
          x = t[_];
        if (l) var S = f ? l(x, b, _, t, e, d) : l(b, x, _, e, t, d);
        if (S !== void 0) {
          if (S) continue;
          v = !1;
          break;
        }
        if (y) {
          if (
            !i(t, function (e, t) {
              if (!a(y, t) && (b === e || u(b, e, c, l, d))) return y.push(t);
            })
          ) {
            v = !1;
            break;
          }
        } else if (!(b === x || u(b, x, c, l, d))) {
          v = !1;
          break;
        }
      }
      return (d.delete(e), d.delete(t), v);
    }
    t.exports = equalArrays;
  }),
  ke = n((e, t) => {
    t.exports = H().Uint8Array;
  }),
  Ae = n((e, t) => {
    function mapToArray(e) {
      var t = -1,
        n = Array(e.size);
      return (
        e.forEach(function (e, i) {
          n[++t] = [i, e];
        }),
        n
      );
    }
    t.exports = mapToArray;
  }),
  je = n((e, t) => {
    function setToArray(e) {
      var t = -1,
        n = Array(e.size);
      return (
        e.forEach(function (e) {
          n[++t] = e;
        }),
        n
      );
    }
    t.exports = setToArray;
  }),
  Me = n((e, t) => {
    var n = U(),
      i = ke(),
      a = A(),
      o = Oe(),
      s = Ae(),
      c = je(),
      l = 1,
      u = 2,
      d = `[object Boolean]`,
      f = `[object Date]`,
      p = `[object Error]`,
      m = `[object Map]`,
      h = `[object Number]`,
      g = `[object RegExp]`,
      _ = `[object Set]`,
      v = `[object String]`,
      y = `[object Symbol]`,
      b = `[object ArrayBuffer]`,
      x = `[object DataView]`,
      S = n ? n.prototype : void 0,
      C = S ? S.valueOf : void 0;
    function equalByTag(e, t, n, S, w, T, E) {
      switch (n) {
        case x:
          if (e.byteLength != t.byteLength || e.byteOffset != t.byteOffset)
            return !1;
          ((e = e.buffer), (t = t.buffer));
        case b:
          return !(e.byteLength != t.byteLength || !T(new i(e), new i(t)));
        case d:
        case f:
        case h:
          return a(+e, +t);
        case p:
          return e.name == t.name && e.message == t.message;
        case g:
        case v:
          return e == t + ``;
        case m:
          var D = s;
        case _:
          var O = S & l;
          if (((D ||= c), e.size != t.size && !O)) return !1;
          var k = E.get(e);
          if (k) return k == t;
          ((S |= u), E.set(e, t));
          var A = o(D(e), D(t), S, w, T, E);
          return (E.delete(e), A);
        case y:
          if (C) return C.call(e) == C.call(t);
      }
      return !1;
    }
    t.exports = equalByTag;
  }),
  Ne = n((e, t) => {
    function arrayPush(e, t) {
      for (var n = -1, i = t.length, a = e.length; ++n < i;) e[a + n] = t[n];
      return e;
    }
    t.exports = arrayPush;
  }),
  Pe = n((e, t) => {
    t.exports = Array.isArray;
  }),
  Fe = n((e, t) => {
    var n = Ne(),
      i = Pe();
    function baseGetAllKeys(e, t, a) {
      var o = t(e);
      return i(e) ? o : n(o, a(e));
    }
    t.exports = baseGetAllKeys;
  }),
  Ie = n((e, t) => {
    function arrayFilter(e, t) {
      for (var n = -1, i = e == null ? 0 : e.length, a = 0, o = []; ++n < i;) {
        var s = e[n];
        t(s, n, e) && (o[a++] = s);
      }
      return o;
    }
    t.exports = arrayFilter;
  }),
  Le = n((e, t) => {
    function stubArray() {
      return [];
    }
    t.exports = stubArray;
  }),
  Re = n((e, t) => {
    var n = Ie(),
      i = Le(),
      a = Object.prototype.propertyIsEnumerable,
      o = Object.getOwnPropertySymbols;
    t.exports = o
      ? function (e) {
          return e == null
            ? []
            : ((e = Object(e)),
              n(o(e), function (t) {
                return a.call(e, t);
              }));
        }
      : i;
  }),
  ze = n((e, t) => {
    function baseTimes(e, t) {
      for (var n = -1, i = Array(e); ++n < e;) i[n] = t(n);
      return i;
    }
    t.exports = baseTimes;
  }),
  Be = n((e, t) => {
    function isObjectLike(e) {
      return typeof e == `object` && !!e;
    }
    t.exports = isObjectLike;
  }),
  Ve = n((e, t) => {
    var n = G(),
      i = Be(),
      a = `[object Arguments]`;
    function baseIsArguments(e) {
      return i(e) && n(e) == a;
    }
    t.exports = baseIsArguments;
  }),
  He = n((e, t) => {
    var n = Ve(),
      i = Be(),
      a = Object.prototype,
      o = a.hasOwnProperty,
      s = a.propertyIsEnumerable;
    t.exports = n(
      (function () {
        return arguments;
      })(),
    )
      ? n
      : function (e) {
          return i(e) && o.call(e, `callee`) && !s.call(e, `callee`);
        };
  }),
  Ue = n((e, t) => {
    function stubFalse() {
      return !1;
    }
    t.exports = stubFalse;
  }),
  We = n((e, t) => {
    var n = H(),
      i = Ue(),
      a = typeof e == `object` && e && !e.nodeType && e,
      o = a && typeof t == `object` && t && !t.nodeType && t,
      s = o && o.exports === a ? n.Buffer : void 0;
    t.exports = (s ? s.isBuffer : void 0) || i;
  }),
  Ge = n((e, t) => {
    var n = /^(?:0|[1-9]\d*)$/;
    function isIndex(e, t) {
      var i = typeof e;
      return (
        (t ??= 9007199254740991),
        !!t &&
          (i == `number` || (i != `symbol` && n.test(e))) &&
          e > -1 &&
          e % 1 == 0 &&
          e < t
      );
    }
    t.exports = isIndex;
  }),
  Ke = n((e, t) => {
    function isLength(e) {
      return (
        typeof e == `number` && e > -1 && e % 1 == 0 && e <= 9007199254740991
      );
    }
    t.exports = isLength;
  }),
  qe = n((e, t) => {
    var n = G(),
      i = Ke(),
      a = Be(),
      o = `[object Arguments]`,
      s = `[object Array]`,
      c = `[object Boolean]`,
      l = `[object Date]`,
      u = `[object Error]`,
      d = `[object Function]`,
      f = `[object Map]`,
      p = `[object Number]`,
      m = `[object Object]`,
      h = `[object RegExp]`,
      g = `[object Set]`,
      _ = `[object String]`,
      v = `[object WeakMap]`,
      y = `[object ArrayBuffer]`,
      b = `[object DataView]`,
      x = `[object Float32Array]`,
      S = `[object Float64Array]`,
      C = `[object Int8Array]`,
      w = `[object Int16Array]`,
      T = `[object Int32Array]`,
      E = `[object Uint8Array]`,
      D = `[object Uint8ClampedArray]`,
      O = `[object Uint16Array]`,
      k = `[object Uint32Array]`,
      A = {};
    ((A[x] = A[S] = A[C] = A[w] = A[T] = A[E] = A[D] = A[O] = A[k] = !0),
      (A[o] =
        A[s] =
        A[y] =
        A[c] =
        A[b] =
        A[l] =
        A[u] =
        A[d] =
        A[f] =
        A[p] =
        A[m] =
        A[h] =
        A[g] =
        A[_] =
        A[v] =
          !1));
    function baseIsTypedArray(e) {
      return a(e) && i(e.length) && !!A[n(e)];
    }
    t.exports = baseIsTypedArray;
  }),
  Je = n((e, t) => {
    function baseUnary(e) {
      return function (t) {
        return e(t);
      };
    }
    t.exports = baseUnary;
  }),
  Ye = n((e, t) => {
    var n = V(),
      i = typeof e == `object` && e && !e.nodeType && e,
      a = i && typeof t == `object` && t && !t.nodeType && t,
      o = a && a.exports === i && n.process;
    t.exports = (function () {
      try {
        return (
          (a && a.require && a.require(`util`).types) ||
          (o && o.binding && o.binding(`util`))
        );
      } catch {}
    })();
  }),
  Xe = n((e, t) => {
    var n = qe(),
      i = Je(),
      a = Ye(),
      o = a && a.isTypedArray;
    t.exports = o ? i(o) : n;
  }),
  Ze = n((e, t) => {
    var n = ze(),
      i = He(),
      a = Pe(),
      o = We(),
      s = Ge(),
      c = Xe(),
      l = Object.prototype.hasOwnProperty;
    function arrayLikeKeys(e, t) {
      var u = a(e),
        d = !u && i(e),
        f = !u && !d && o(e),
        p = !u && !d && !f && c(e),
        m = u || d || f || p,
        h = m ? n(e.length, String) : [],
        g = h.length;
      for (var _ in e)
        (t || l.call(e, _)) &&
          !(
            m &&
            (_ == `length` ||
              (f && (_ == `offset` || _ == `parent`)) ||
              (p &&
                (_ == `buffer` || _ == `byteLength` || _ == `byteOffset`)) ||
              s(_, g))
          ) &&
          h.push(_);
      return h;
    }
    t.exports = arrayLikeKeys;
  }),
  Qe = n((e, t) => {
    var n = Object.prototype;
    function isPrototype(e) {
      var t = e && e.constructor;
      return e === ((typeof t == `function` && t.prototype) || n);
    }
    t.exports = isPrototype;
  }),
  $e = n((e, t) => {
    function overArg(e, t) {
      return function (n) {
        return e(t(n));
      };
    }
    t.exports = overArg;
  }),
  et = n((e, t) => {
    t.exports = $e()(Object.keys, Object);
  }),
  tt = n((e, t) => {
    var n = Qe(),
      i = et(),
      a = Object.prototype.hasOwnProperty;
    function baseKeys(e) {
      if (!n(e)) return i(e);
      var t = [];
      for (var o in Object(e)) a.call(e, o) && o != `constructor` && t.push(o);
      return t;
    }
    t.exports = baseKeys;
  }),
  nt = n((e, t) => {
    var n = q(),
      i = Ke();
    function isArrayLike(e) {
      return e != null && i(e.length) && !n(e);
    }
    t.exports = isArrayLike;
  }),
  rt = n((e, t) => {
    var n = Ze(),
      i = tt(),
      a = nt();
    function keys(e) {
      return a(e) ? n(e) : i(e);
    }
    t.exports = keys;
  }),
  it = n((e, t) => {
    var n = Fe(),
      i = Re(),
      a = rt();
    function getAllKeys(e) {
      return n(e, a, i);
    }
    t.exports = getAllKeys;
  }),
  at = n((e, t) => {
    var n = it(),
      i = 1,
      a = Object.prototype.hasOwnProperty;
    function equalObjects(e, t, o, s, c, l) {
      var u = o & i,
        d = n(e),
        f = d.length;
      if (f != n(t).length && !u) return !1;
      for (var p = f; p--;) {
        var m = d[p];
        if (!(u ? m in t : a.call(t, m))) return !1;
      }
      var h = l.get(e),
        g = l.get(t);
      if (h && g) return h == t && g == e;
      var _ = !0;
      (l.set(e, t), l.set(t, e));
      for (var v = u; ++p < f;) {
        m = d[p];
        var y = e[m],
          b = t[m];
        if (s) var x = u ? s(b, y, m, t, e, l) : s(y, b, m, e, t, l);
        if (!(x === void 0 ? y === b || c(y, b, o, s, l) : x)) {
          _ = !1;
          break;
        }
        v ||= m == `constructor`;
      }
      if (_ && !v) {
        var S = e.constructor,
          C = t.constructor;
        S != C &&
          `constructor` in e &&
          `constructor` in t &&
          !(
            typeof S == `function` &&
            S instanceof S &&
            typeof C == `function` &&
            C instanceof C
          ) &&
          (_ = !1);
      }
      return (l.delete(e), l.delete(t), _);
    }
    t.exports = equalObjects;
  }),
  ot = n((e, t) => {
    t.exports = ie()(H(), `DataView`);
  }),
  st = n((e, t) => {
    t.exports = ie()(H(), `Promise`);
  }),
  ct = n((e, t) => {
    t.exports = ie()(H(), `Set`);
  }),
  lt = n((e, t) => {
    t.exports = ie()(H(), `WeakMap`);
  }),
  ut = n((e, t) => {
    var n = ot(),
      i = ae(),
      a = st(),
      o = ct(),
      s = lt(),
      c = G(),
      l = te(),
      u = `[object Map]`,
      d = `[object Object]`,
      f = `[object Promise]`,
      p = `[object Set]`,
      m = `[object WeakMap]`,
      h = `[object DataView]`,
      g = l(n),
      _ = l(i),
      v = l(a),
      y = l(o),
      b = l(s),
      getTag = c;
    (((n && getTag(new n(new ArrayBuffer(1))) != h) ||
      (i && getTag(new i()) != u) ||
      (a && getTag(a.resolve()) != f) ||
      (o && getTag(new o()) != p) ||
      (s && getTag(new s()) != m)) &&
      (getTag = function (e) {
        var t = c(e),
          n = t == d ? e.constructor : void 0,
          i = n ? l(n) : ``;
        if (i)
          switch (i) {
            case g:
              return h;
            case _:
              return u;
            case v:
              return f;
            case y:
              return p;
            case b:
              return m;
          }
        return t;
      }),
      (t.exports = getTag));
  }),
  dt = n((e, t) => {
    var n = Se(),
      i = Oe(),
      a = Me(),
      o = at(),
      s = ut(),
      c = Pe(),
      l = We(),
      u = Xe(),
      d = 1,
      f = `[object Arguments]`,
      p = `[object Array]`,
      m = `[object Object]`,
      h = Object.prototype.hasOwnProperty;
    function baseIsEqualDeep(e, t, g, _, v, y) {
      var b = c(e),
        x = c(t),
        S = b ? p : s(e),
        C = x ? p : s(t);
      ((S = S == f ? m : S), (C = C == f ? m : C));
      var w = S == m,
        T = C == m,
        E = S == C;
      if (E && l(e)) {
        if (!l(t)) return !1;
        ((b = !0), (w = !1));
      }
      if (E && !w)
        return (
          (y ||= new n()),
          b || u(e) ? i(e, t, g, _, v, y) : a(e, t, S, g, _, v, y)
        );
      if (!(g & d)) {
        var D = w && h.call(e, `__wrapped__`),
          O = T && h.call(t, `__wrapped__`);
        if (D || O) {
          var k = D ? e.value() : e,
            A = O ? t.value() : t;
          return ((y ||= new n()), v(k, A, g, _, y));
        }
      }
      return E ? ((y ||= new n()), o(e, t, g, _, v, y)) : !1;
    }
    t.exports = baseIsEqualDeep;
  }),
  ft = n((e, t) => {
    var n = dt(),
      i = Be();
    function baseIsEqual(e, t, a, o, s) {
      return e === t
        ? !0
        : e == null || t == null || (!i(e) && !i(t))
          ? e !== e && t !== t
          : n(e, t, a, o, baseIsEqual, s);
    }
    t.exports = baseIsEqual;
  }),
  pt = n((e, t) => {
    var n = ft();
    function isEqual(e, t) {
      return n(e, t);
    }
    t.exports = isEqual;
  }),
  substituteTokens = (e, t) =>
    e && t
      ? String.prototype.replace.call(e, mt, function (e, n) {
          return !t.hasOwnProperty(n) || t[n] == null ? e : t[n];
        })
      : e,
  mt = /%\{(.*?)\}/g,
  ht = (0, l.createContext)({
    translate: (e, t) =>
      t?._ ? substituteTokens(t._, t) : substituteTokens(e, t),
    changeLocale: () => Promise.resolve(),
    getLocale: () => `en`,
  });
ht.displayName = `I18nContext`;
var gt = (0, l.createContext)(() => {}),
  useAddNotificationContext = () => (0, l.useContext)(gt),
  useNotify = () => {
    let e = useAddNotificationContext();
    return (0, l.useCallback)(
      (t, n = {}) => {
        let { type: i = `info`, ...a } = n;
        e({ message: t, type: i, notificationOptions: a });
      },
      [e],
    );
  },
  useI18nProvider = () => (0, l.useContext)(ht),
  useLocaleState = () => {
    let e = useI18nProvider();
    return useStore$1(
      `locale`,
      (0, l.useMemo)(() => e.getLocale(), [e]),
    );
  },
  _t = e(pt(), 1),
  vt = (0, l.createContext)(``),
  __typeError = (e) => {
    throw TypeError(e);
  },
  __accessCheck = (e, t, n) => t.has(e) || __typeError(`Cannot ` + n),
  __privateGet = (e, t, n) => (
    __accessCheck(e, t, `read from private field`),
    n ? n.call(e) : t.get(e)
  ),
  __privateAdd = (e, t, n) =>
    t.has(e)
      ? __typeError(`Cannot add the same private member more than once`)
      : t instanceof WeakSet
        ? t.add(e)
        : t.set(e, n),
  __privateSet = (e, t, n, i) => (
    __accessCheck(e, t, `write to private field`),
    i ? i.call(e, n) : t.set(e, n),
    n
  ),
  yt = /^(?:[a-z][a-z0-9+.-]*:|[\\/]{2})/i,
  bt = /^[\\/]{2}/;
function normalizeProtocolRelativeUrl(e, t) {
  return t + e.replace(/\\/g, `/`);
}
var xt = `popstate`;
function isLocation(e) {
  return (
    typeof e == `object` &&
    !!e &&
    `pathname` in e &&
    `search` in e &&
    `hash` in e &&
    `state` in e &&
    `key` in e
  );
}
function createHashHistory(e = {}) {
  function createHashLocation(e, t) {
    let {
      pathname: n = `/`,
      search: i = ``,
      hash: a = ``,
    } = parsePath(e.location.hash.substring(1));
    return (
      !n.startsWith(`/`) && !n.startsWith(`.`) && (n = `/` + n),
      createLocation(
        ``,
        { pathname: n, search: i, hash: a },
        (t.state && t.state.usr) || null,
        (t.state && t.state.key) || `default`,
      )
    );
  }
  function createHashHref(e, t) {
    let n = e.document.querySelector(`base`),
      i = ``;
    if (n && n.getAttribute(`href`)) {
      let t = e.location.href,
        n = t.indexOf(`#`);
      i = n === -1 ? t : t.slice(0, n);
    }
    return i + `#` + (typeof t == `string` ? t : createPath(t));
  }
  function validateHashLocation(e, t) {
    warning(
      e.pathname.charAt(0) === `/`,
      `relative pathnames are not supported in hash history.push(${JSON.stringify(t)})`,
    );
  }
  return getUrlBasedHistory(
    createHashLocation,
    createHashHref,
    validateHashLocation,
    e,
  );
}
function invariant(e, t) {
  if (e === !1 || e == null) throw Error(t);
}
function warning(e, t) {
  if (!e) {
    typeof console < `u` && console.warn(t);
    try {
      throw Error(t);
    } catch {}
  }
}
function createKey() {
  return Math.random().toString(36).substring(2, 10);
}
function getHistoryState(e, t) {
  return {
    usr: e.state,
    key: e.key,
    idx: t,
    masked: e.mask
      ? { pathname: e.pathname, search: e.search, hash: e.hash }
      : void 0,
  };
}
function createLocation(e, t, n = null, i, a) {
  return {
    pathname: typeof e == `string` ? e : e.pathname,
    search: ``,
    hash: ``,
    ...(typeof t == `string` ? parsePath(t) : t),
    state: n,
    key: (t && t.key) || i || createKey(),
    mask: a,
  };
}
function createPath({ pathname: e = `/`, search: t = ``, hash: n = `` }) {
  return (
    t && t !== `?` && (e += t.charAt(0) === `?` ? t : `?` + t),
    n && n !== `#` && (e += n.charAt(0) === `#` ? n : `#` + n),
    e
  );
}
function parsePath(e) {
  let t = {};
  if (e) {
    let n = e.indexOf(`#`);
    n >= 0 && ((t.hash = e.substring(n)), (e = e.substring(0, n)));
    let i = e.indexOf(`?`);
    (i >= 0 && ((t.search = e.substring(i)), (e = e.substring(0, i))),
      e && (t.pathname = e));
  }
  return t;
}
function getUrlBasedHistory(e, t, n, i = {}) {
  let { window: a = document.defaultView, v5Compat: o = !1 } = i,
    s = a.history,
    c = `POP`,
    l = null,
    u = getIndex();
  u ?? ((u = 0), s.replaceState({ ...s.state, idx: u }, ``));
  function getIndex() {
    return (s.state || { idx: null }).idx;
  }
  function handlePop() {
    c = `POP`;
    let e = getIndex(),
      t = e == null ? null : e - u;
    ((u = e), l && l({ action: c, location: d.location, delta: t }));
  }
  function push(e, t) {
    c = `PUSH`;
    let i = isLocation(e) ? e : createLocation(d.location, e, t);
    (n && n(i, e), (u = getIndex() + 1));
    let f = getHistoryState(i, u),
      p = d.createHref(i.mask || i);
    try {
      s.pushState(f, ``, p);
    } catch (e) {
      if (e instanceof DOMException && e.name === `DataCloneError`) throw e;
      a.location.assign(p);
    }
    o && l && l({ action: c, location: d.location, delta: 1 });
  }
  function replace2(e, t) {
    c = `REPLACE`;
    let i = isLocation(e) ? e : createLocation(d.location, e, t);
    (n && n(i, e), (u = getIndex()));
    let a = getHistoryState(i, u),
      f = d.createHref(i.mask || i);
    (s.replaceState(a, ``, f),
      o && l && l({ action: c, location: d.location, delta: 0 }));
  }
  function createURL(e) {
    return createBrowserURLImpl(a, e);
  }
  let d = {
    get action() {
      return c;
    },
    get location() {
      return e(a, s);
    },
    listen(e) {
      if (l) throw Error(`A history only accepts one active listener`);
      return (
        a.addEventListener(xt, handlePop),
        (l = e),
        () => {
          (a.removeEventListener(xt, handlePop), (l = null));
        }
      );
    },
    createHref(e) {
      return t(a, e);
    },
    createURL,
    encodeLocation(e) {
      let t = createURL(e);
      return { pathname: t.pathname, search: t.search, hash: t.hash };
    },
    push,
    replace: replace2,
    go(e) {
      return s.go(e);
    },
  };
  return d;
}
function createBrowserURLImpl(e, t, n = !1) {
  let i = `http://localhost`;
  (e &&
    (i = e.location.origin === `null` ? e.location.href : e.location.origin),
    invariant(i, `No window.location.(origin|href) available to create URL`));
  let a = typeof t == `string` ? t : createPath(t);
  return (
    (a = a.replace(/ $/, `%20`)),
    !n && bt.test(a) && (a = i + a),
    new URL(a, i)
  );
}
function createContext$2(e) {
  return { defaultValue: e };
}
t(createContext$2, `createContext`);
var St,
  RouterContextProvider = class {
    constructor(e) {
      if ((__privateAdd(this, St, new Map()), e))
        for (let [t, n] of e) this.set(t, n);
    }
    get(e) {
      if (__privateGet(this, St).has(e)) return __privateGet(this, St).get(e);
      if (e.defaultValue !== void 0) return e.defaultValue;
      throw Error(`No value found for context`);
    }
    set(e, t) {
      __privateGet(this, St).set(e, t);
    }
  };
St = new WeakMap();
var Ct = new Set([`lazy`, `caseSensitive`, `path`, `id`, `index`, `children`]);
function isUnsupportedLazyRouteObjectKey(e) {
  return Ct.has(e);
}
var wt = new Set([
  `lazy`,
  `caseSensitive`,
  `path`,
  `id`,
  `index`,
  `middleware`,
  `children`,
]);
function isUnsupportedLazyRouteFunctionKey(e) {
  return wt.has(e);
}
function isIndexRoute(e) {
  return e.index === !0;
}
function convertRoutesToDataRoutes(e, t, n = [], i = {}, a = !1) {
  return e.map((e, o) => {
    let s = [...n, String(o)],
      c = typeof e.id == `string` ? e.id : s.join(`-`);
    if (
      (invariant(
        e.index !== !0 || !e.children,
        `Cannot specify children on an index route`,
      ),
      invariant(
        a || !i[c],
        `Found a route id collision on id "${c}".  Route id's must be globally unique within Data Router usages`,
      ),
      isIndexRoute(e))
    ) {
      let n = { ...e, id: c };
      return ((i[c] = mergeRouteUpdates(n, t(n))), n);
    }
    {
      let n = { ...e, id: c, children: void 0 };
      return (
        (i[c] = mergeRouteUpdates(n, t(n))),
        e.children &&
          (n.children = convertRoutesToDataRoutes(e.children, t, s, i, a)),
        n
      );
    }
  });
}
function mergeRouteUpdates(e, t) {
  return Object.assign(e, {
    ...t,
    ...(typeof t.lazy == `object` && t.lazy != null
      ? { lazy: { ...e.lazy, ...t.lazy } }
      : {}),
  });
}
function matchRoutes(e, t, n = `/`) {
  return matchRoutesImpl(e, t, n, !1);
}
function matchRoutesImpl(e, t, n, i, a) {
  let o = stripBasename(
    (typeof t == `string` ? parsePath(t) : t).pathname || `/`,
    n,
  );
  if (o == null) return null;
  let s = a ?? flattenAndRankRoutes(e),
    c = null,
    l = decodePath(o);
  for (let e = 0; c == null && e < s.length; ++e)
    c = matchRouteBranch(s[e], l, i);
  return c;
}
function convertRouteMatchToUiMatch(e, t) {
  let { route: n, pathname: i, params: a } = e;
  return {
    id: n.id,
    pathname: i,
    params: a,
    data: t[n.id],
    loaderData: t[n.id],
    handle: n.handle,
  };
}
function flattenAndRankRoutes(e) {
  let t = flattenRoutes(e);
  return (rankRouteBranches(t), t);
}
function flattenRoutes(e, t = [], n = [], i = ``, a = !1) {
  let flattenRoute = (e, o, s = a, c) => {
    let l = {
      relativePath: c === void 0 ? e.path || `` : c,
      caseSensitive: e.caseSensitive === !0,
      childrenIndex: o,
      route: e,
    };
    if (l.relativePath.startsWith(`/`)) {
      if (!l.relativePath.startsWith(i) && s) return;
      (invariant(
        l.relativePath.startsWith(i),
        `Absolute route path "${l.relativePath}" nested under path "${i}" is not valid. An absolute child route path must start with the combined path of all its parent routes.`,
      ),
        (l.relativePath = l.relativePath.slice(i.length)));
    }
    let u = joinPaths([i, l.relativePath]),
      d = n.concat(l);
    (e.children &&
      e.children.length > 0 &&
      (invariant(
        e.index !== !0,
        `Index routes must not have child routes. Please remove all child routes from route path "${u}".`,
      ),
      flattenRoutes(e.children, t, d, u, s)),
      (e.path != null || e.index) &&
        t.push({
          path: u,
          score: computeScore(u, e.index),
          routesMeta: d.map((e, t) => {
            let [n, i] = compilePath(
              e.relativePath,
              e.caseSensitive,
              t === d.length - 1,
            );
            return { ...e, matcher: n, compiledParams: i };
          }),
        }));
  };
  return (
    e.forEach((e, t) => {
      if (e.path === `` || !e.path?.includes(`?`)) flattenRoute(e, t);
      else
        for (let n of explodeOptionalSegments(e.path))
          flattenRoute(e, t, !0, n);
    }),
    t
  );
}
function explodeOptionalSegments(e) {
  let t = e.split(`/`);
  if (t.length === 0) return [];
  let [n, ...i] = t,
    a = n.endsWith(`?`),
    o = n.replace(/\?$/, ``);
  if (i.length === 0) return a ? [o, ``] : [o];
  let s = explodeOptionalSegments(i.join(`/`)),
    c = [];
  return (
    c.push(...s.map((e) => (e === `` ? o : [o, e].join(`/`)))),
    a && c.push(...s),
    c.map((t) => (e.startsWith(`/`) && t === `` ? `/` : t))
  );
}
function rankRouteBranches(e) {
  e.sort((e, t) =>
    e.score === t.score
      ? compareIndexes(
          e.routesMeta.map((e) => e.childrenIndex),
          t.routesMeta.map((e) => e.childrenIndex),
        )
      : t.score - e.score,
  );
}
var Tt = /^:[\w-]+$/,
  Et = 3,
  Dt = 2,
  Ot = 1,
  kt = 10,
  At = -2,
  isSplat = (e) => e === `*`;
function computeScore(e, t) {
  let n = e.split(`/`),
    i = n.length;
  return (
    n.some(isSplat) && (i += At),
    t && (i += Dt),
    n
      .filter((e) => !isSplat(e))
      .reduce((e, t) => e + (Tt.test(t) ? Et : t === `` ? Ot : kt), i)
  );
}
function compareIndexes(e, t) {
  return e.length === t.length && e.slice(0, -1).every((e, n) => e === t[n])
    ? e[e.length - 1] - t[t.length - 1]
    : 0;
}
function matchRouteBranch(e, t, n = !1) {
  let { routesMeta: i } = e,
    a = {},
    o = `/`,
    s = [];
  for (let e = 0; e < i.length; ++e) {
    let c = i[e],
      l = e === i.length - 1,
      u = o === `/` ? t : t.slice(o.length) || `/`,
      d = { path: c.relativePath, caseSensitive: c.caseSensitive, end: l },
      f =
        c.matcher && c.compiledParams
          ? matchPathImpl(d, u, c.matcher, c.compiledParams)
          : matchPath(d, u),
      p = c.route;
    if (
      (!f &&
        l &&
        n &&
        !i[i.length - 1].route.index &&
        (f = matchPath(
          { path: c.relativePath, caseSensitive: c.caseSensitive, end: !1 },
          u,
        )),
      !f)
    )
      return null;
    (Object.assign(a, f.params),
      s.push({
        params: a,
        pathname: joinPaths([o, f.pathname]),
        pathnameBase: normalizePathname(joinPaths([o, f.pathnameBase])),
        route: p,
      }),
      f.pathnameBase !== `/` && (o = joinPaths([o, f.pathnameBase])));
  }
  return s;
}
function matchPath(e, t) {
  typeof e == `string` && (e = { path: e, caseSensitive: !1, end: !0 });
  let [n, i] = compilePath(e.path, e.caseSensitive, e.end);
  return matchPathImpl(e, t, n, i);
}
function matchPathImpl(e, t, n, i) {
  let a = t.match(n);
  if (!a) return null;
  let o = a[0],
    s = removeTrailingSlash(o, 1),
    c = a.slice(1);
  return {
    params: i.reduce((e, { paramName: t, isOptional: n }, i) => {
      if (t === `*`) {
        let e = c[i] || ``;
        s = removeTrailingSlash(o.slice(0, o.length - e.length), 1);
      }
      let a = c[i];
      return ((e[t] = n && !a ? void 0 : (a || ``).replace(/%2F/g, `/`)), e);
    }, {}),
    pathname: o,
    pathnameBase: s,
    pattern: e,
  };
}
function compilePath(e, t = !1, n = !0) {
  warning(
    e === `*` || !e.endsWith(`*`) || e.endsWith(`/*`),
    `Route path "${e}" will be treated as if it were "${e.replace(/\*$/, `/*`)}" because the \`*\` character must always follow a \`/\` in the pattern. To get rid of this warning, please change the route path to "${e.replace(/\*$/, `/*`)}".`,
  );
  let i = [],
    a =
      `^` +
      e
        .replace(/\/*\*?$/, ``)
        .replace(/^\/*/, `/`)
        .replace(/[\\.*+^${}|()[\]]/g, `\\$&`)
        .replace(/\/:([\w-]+)(\?)?/g, (e, t, n, a, o) => {
          if ((i.push({ paramName: t, isOptional: n != null }), n)) {
            let t = o.charAt(a + e.length);
            return t && t !== `/` ? `/([^\\/]*)` : `(?:/([^\\/]*))?`;
          }
          return `/([^\\/]+)`;
        })
        .replace(/\/([\w-]+)\?(\/|$)/g, `(/$1)?$2`);
  return (
    e.endsWith(`*`)
      ? (i.push({ paramName: `*` }),
        (a += e === `*` || e === `/*` ? `(.*)$` : `(?:\\/(.+)|\\/*)$`))
      : n
        ? (a += `\\/*$`)
        : e !== `` && e !== `/` && (a += `(?:(?=\\/|$))`),
    [new RegExp(a, t ? void 0 : `i`), i]
  );
}
function decodePath(e) {
  try {
    return e
      .split(`/`)
      .map((e) => decodeURIComponent(e).replace(/\//g, `%2F`))
      .join(`/`);
  } catch (t) {
    return (
      warning(
        !1,
        `The URL path "${e}" could not be decoded because it is a malformed URL segment. This is probably due to a bad percent encoding (${t}).`,
      ),
      e
    );
  }
}
function stripBasename(e, t) {
  if (t === `/`) return e;
  if (!e.toLowerCase().startsWith(t.toLowerCase())) return null;
  let n = t.endsWith(`/`) ? t.length - 1 : t.length,
    i = e.charAt(n);
  return i && i !== `/` ? null : e.slice(n) || `/`;
}
function prependBasename({ basename: e, pathname: t }) {
  return t === `/` ? e : joinPaths([e, t]);
}
var isAbsoluteUrl = (e) => yt.test(e);
function resolvePath(e, t = `/`) {
  let {
      pathname: n,
      search: i = ``,
      hash: a = ``,
    } = typeof e == `string` ? parsePath(e) : e,
    o;
  return (
    n
      ? ((n = jt(n)),
        (o =
          n.startsWith(`/`) || n.startsWith(`\\`)
            ? resolvePathname(n.substring(1), `/`)
            : resolvePathname(n, t)))
      : (o = t),
    { pathname: o, search: normalizeSearch(i), hash: normalizeHash(a) }
  );
}
function resolvePathname(e, t) {
  let n = removeTrailingSlash(t).split(`/`);
  return (
    e.split(`/`).forEach((e) => {
      e === `..` ? n.length > 1 && n.pop() : e !== `.` && n.push(e);
    }),
    n.length > 1 ? n.join(`/`) : `/`
  );
}
function getInvalidPathError(e, t, n, i) {
  return `Cannot include a '${e}' character in a manually specified \`to.${t}\` field [${JSON.stringify(i)}].  Please separate it out to the \`to.${n}\` field. Alternatively you may provide the full path as a string in <Link to="..."> and the router will parse it for you.`;
}
function getPathContributingMatches(e) {
  return e.filter(
    (e, t) => t === 0 || (e.route.path && e.route.path.length > 0),
  );
}
function getResolveToMatches(e) {
  let t = getPathContributingMatches(e);
  return t.map((e, n) => (n === t.length - 1 ? e.pathname : e.pathnameBase));
}
function resolveTo(e, t, n, i = !1) {
  let a;
  typeof e == `string`
    ? (a = parsePath(e))
    : ((a = { ...e }),
      invariant(
        !a.pathname || !a.pathname.includes(`?`),
        getInvalidPathError(`?`, `pathname`, `search`, a),
      ),
      invariant(
        !a.pathname || !a.pathname.includes(`#`),
        getInvalidPathError(`#`, `pathname`, `hash`, a),
      ),
      invariant(
        !a.search || !a.search.includes(`#`),
        getInvalidPathError(`#`, `search`, `hash`, a),
      ));
  let o = e === `` || a.pathname === ``,
    s = o ? `/` : a.pathname,
    c;
  if (s == null) c = n;
  else {
    let e = t.length - 1;
    if (!i && s.startsWith(`..`)) {
      let t = s.split(`/`);
      for (; t[0] === `..`;) (t.shift(), --e);
      a.pathname = t.join(`/`);
    }
    c = e >= 0 ? t[e] : `/`;
  }
  let l = resolvePath(a, c),
    u = s && s !== `/` && s.endsWith(`/`),
    d = (o || s === `.`) && n.endsWith(`/`);
  return (!l.pathname.endsWith(`/`) && (u || d) && (l.pathname += `/`), l);
}
var jt = t((e) => e.replace(/[\\/]{2,}/g, `/`), `removeDoubleSlashes`),
  joinPaths = (e) => jt(e.join(`/`));
function removeTrailingSlash(e, t = 0) {
  let n = e.length;
  for (; n > t && e.charCodeAt(n - 1) === 47;) n--;
  return n === e.length ? e : e.slice(0, n);
}
var normalizePathname = (e) => removeTrailingSlash(e).replace(/^\/*/, `/`),
  normalizeSearch = (e) =>
    !e || e === `?` ? `` : e.startsWith(`?`) ? e : `?` + e,
  normalizeHash = (e) =>
    !e || e === `#` ? `` : e.startsWith(`#`) ? e : `#` + e,
  Mt = [
    `EvalError`,
    `RangeError`,
    `ReferenceError`,
    `SyntaxError`,
    `TypeError`,
    `URIError`,
  ],
  ErrorResponseImpl = class {
    constructor(e, t, n, i = !1) {
      ((this.status = e),
        (this.statusText = t || ``),
        (this.internal = i),
        n instanceof Error
          ? ((this.data = n.toString()), (this.error = n))
          : (this.data = n));
    }
  };
function isRouteErrorResponse(e) {
  return (
    e != null &&
    typeof e.status == `number` &&
    typeof e.statusText == `string` &&
    typeof e.internal == `boolean` &&
    `data` in e
  );
}
function getRoutePattern(e) {
  return joinPaths(e.map((e) => e.route.path).filter(Boolean)) || `/`;
}
var Nt =
  typeof window < `u` &&
  window.document !== void 0 &&
  window.document.createElement !== void 0;
function parseToInfo(e, t) {
  let n = e;
  if (typeof n != `string` || !yt.test(n))
    return { absoluteURL: void 0, isExternal: !1, to: n };
  let i = n,
    a = !1;
  if (Nt)
    try {
      let e = new URL(window.location.href),
        i = bt.test(n)
          ? new URL(normalizeProtocolRelativeUrl(n, e.protocol))
          : new URL(n),
        o = stripBasename(i.pathname, t);
      i.origin === e.origin && o != null
        ? (n = o + i.search + i.hash)
        : (a = !0);
    } catch {
      warning(
        !1,
        `<Link to="${n}"> contains an invalid URL which will probably break when clicked - please update to a valid URL path.`,
      );
    }
  return { absoluteURL: i, isExternal: a, to: n };
}
var Pt = Symbol(`Uninstrumented`);
function getRouteInstrumentationUpdates(e, t) {
  let n = {
    lazy: [],
    "lazy.loader": [],
    "lazy.action": [],
    "lazy.middleware": [],
    middleware: [],
    loader: [],
    action: [],
  };
  e.forEach((e) =>
    e({
      id: t.id,
      index: t.index,
      path: t.path,
      instrument(e) {
        let t = Object.keys(n);
        for (let i of t) e[i] && n[i].push(e[i]);
      },
    }),
  );
  let i = {};
  if (typeof t.lazy == `function` && n.lazy.length > 0) {
    let e = wrapImpl(n.lazy, t.lazy, () => void 0);
    e && (i.lazy = e);
  }
  if (typeof t.lazy == `object`) {
    let e = t.lazy;
    [`middleware`, `loader`, `action`].forEach((t) => {
      let a = e[t],
        o = n[`lazy.${t}`];
      if (typeof a == `function` && o.length > 0) {
        let e = wrapImpl(o, a, () => void 0);
        e && (i.lazy = Object.assign(i.lazy || {}, { [t]: e }));
      }
    });
  }
  return (
    [`loader`, `action`].forEach((e) => {
      let a = t[e];
      if (typeof a == `function` && n[e].length > 0) {
        let t = a[Pt] ?? a,
          o = wrapImpl(n[e], t, (...e) => getHandlerInfo(e[0]));
        o &&
          (e === `loader` && t.hydrate === !0 && (o.hydrate = !0),
          (o[Pt] = t),
          (i[e] = o));
      }
    }),
    t.middleware &&
      t.middleware.length > 0 &&
      n.middleware.length > 0 &&
      (i.middleware = t.middleware.map((e) => {
        let t = e[Pt] ?? e,
          i = wrapImpl(n.middleware, t, (...e) => getHandlerInfo(e[0]));
        return i ? ((i[Pt] = t), i) : e;
      })),
    i
  );
}
function instrumentClientSideRouter(e, t) {
  let n = { navigate: [], fetch: [] };
  if (
    (t.forEach((e) =>
      e({
        instrument(e) {
          let t = Object.keys(e);
          for (let i of t) e[i] && n[i].push(e[i]);
        },
      }),
    ),
    n.navigate.length > 0)
  ) {
    let t = e.navigate[Pt] ?? e.navigate,
      i = wrapImpl(n.navigate, t, (...t) => {
        let [n, i] = t;
        return {
          to:
            typeof n == `number` || typeof n == `string`
              ? n
              : n
                ? createPath(n)
                : `.`,
          ...getRouterInfo(e, i ?? {}),
        };
      });
    i && ((i[Pt] = t), (e.navigate = i));
  }
  if (n.fetch.length > 0) {
    let t = e.fetch[Pt] ?? e.fetch,
      i = wrapImpl(n.fetch, t, (...t) => {
        let [n, , i, a] = t;
        return { href: i ?? `.`, fetcherKey: n, ...getRouterInfo(e, a ?? {}) };
      });
    i && ((i[Pt] = t), (e.fetch = i));
  }
  return e;
}
function wrapImpl(e, t, n) {
  return e.length === 0
    ? null
    : async (...i) => {
        let a = await recurseRight(e, n(...i), () => t(...i), e.length - 1);
        if (a.type === `error`) throw a.value;
        return a.value;
      };
}
async function recurseRight(e, t, n, i) {
  let a = e[i],
    o;
  if (a) {
    let s,
      callHandler = async () => (
        s
          ? console.error(
              `You cannot call instrumented handlers more than once`,
            )
          : (s = recurseRight(e, t, n, i - 1)),
        (o = await s),
        invariant(o, `Expected a result`),
        o.type === `error` && o.value instanceof Error
          ? { status: `error`, error: o.value }
          : { status: `success`, error: void 0 }
      );
    try {
      await a(callHandler, t);
    } catch (e) {
      console.error(`An instrumentation function threw an error:`, e);
    }
    (s || (await callHandler()), await s);
  } else
    try {
      o = { type: `success`, value: await n() };
    } catch (e) {
      o = { type: `error`, value: e };
    }
  return (
    o || {
      type: `error`,
      value: Error(`No result assigned in instrumentation chain.`),
    }
  );
}
function getHandlerInfo(e) {
  let { request: t, context: n, params: i, pattern: a } = e;
  return {
    request: getReadonlyRequest(t),
    params: { ...i },
    pattern: a,
    context: getReadonlyContext(n),
  };
}
function getRouterInfo(e, t) {
  return {
    currentUrl: createPath(e.state.location),
    ...(`formMethod` in t ? { formMethod: t.formMethod } : {}),
    ...(`formEncType` in t ? { formEncType: t.formEncType } : {}),
    ...(`formData` in t ? { formData: t.formData } : {}),
    ...(`body` in t ? { body: t.body } : {}),
  };
}
function getReadonlyRequest(e) {
  return {
    method: e.method,
    url: e.url,
    headers: { get: (...t) => e.headers.get(...t) },
  };
}
function getReadonlyContext(e) {
  if (isPlainObject(e)) {
    let t = { ...e };
    return (Object.freeze(t), t);
  }
  return { get: (t) => e.get(t) };
}
var Ft = Object.getOwnPropertyNames(Object.prototype).sort().join(`\0`);
function isPlainObject(e) {
  if (typeof e != `object` || !e) return !1;
  let t = Object.getPrototypeOf(e);
  return (
    t === Object.prototype ||
    t === null ||
    Object.getOwnPropertyNames(t).sort().join(`\0`) === Ft
  );
}
var It = new URL(`http://localhost`);
function getNavigatorCurrentUrl(e) {
  if (e.createURL) return e.createURL(`/`);
  try {
    return new URL(e.createHref(`/`), It);
  } catch {
    return It;
  }
}
function isSameOrigin(e, t) {
  return (
    e.origin === t.origin &&
    (e.origin !== `null` || (e.protocol === t.protocol && e.host === t.host))
  );
}
function isExplicitUrl(e, t) {
  if (e.startsWith(`//`)) return !0;
  let n = t.protocol.toLowerCase();
  return e.toLowerCase().startsWith(n)
    ? t.host === `` || e.slice(n.length).startsWith(`//`)
    : !1;
}
function validateNavigationTarget(e, t, n, i) {
  let a = null;
  try {
    a = e == null ? null : new URL(e, n);
  } catch {}
  let o = new URL(t, n),
    s = a != null && !isSameOrigin(a, n),
    c = !isSameOrigin(o, n);
  if (i === `reject`) {
    if (s || c) throw Error(`External navigation is not allowed`);
  } else if (c && (a == null || !isExplicitUrl(e, a) || !isSameOrigin(a, o)))
    throw Error(`External navigation is not allowed`);
}
var Lt = [`POST`, `PUT`, `PATCH`, `DELETE`],
  Rt = new Set(Lt),
  zt = [`GET`, ...Lt],
  Bt = new Set(zt),
  Vt = new Set([301, 302, 303, 307, 308]),
  Ht = new Set([307, 308]),
  Ut = {
    state: `idle`,
    location: void 0,
    matches: void 0,
    historyAction: void 0,
    formMethod: void 0,
    formAction: void 0,
    formEncType: void 0,
    formData: void 0,
    json: void 0,
    text: void 0,
  },
  Wt = {
    state: `idle`,
    data: void 0,
    formMethod: void 0,
    formAction: void 0,
    formEncType: void 0,
    formData: void 0,
    json: void 0,
    text: void 0,
  },
  Gt = { state: `unblocked`, proceed: void 0, reset: void 0, location: void 0 },
  defaultMapRouteProperties = (e) => ({
    hasErrorBoundary: !!e.hasErrorBoundary,
  }),
  Kt = `remix-router-transitions`,
  qt = Symbol(`ResetLoaderData`),
  Jt,
  Yt,
  Xt,
  Zt,
  DataRoutes = class {
    constructor(e) {
      (__privateAdd(this, Jt),
        __privateAdd(this, Yt),
        __privateAdd(this, Xt),
        __privateAdd(this, Zt),
        __privateSet(this, Jt, e),
        __privateSet(this, Yt, flattenAndRankRoutes(e)));
    }
    get stableRoutes() {
      return __privateGet(this, Jt);
    }
    get activeRoutes() {
      return __privateGet(this, Xt) ?? __privateGet(this, Jt);
    }
    get branches() {
      return __privateGet(this, Zt) ?? __privateGet(this, Yt);
    }
    get hasHMRRoutes() {
      return __privateGet(this, Xt) != null;
    }
    setRoutes(e) {
      (__privateSet(this, Jt, e),
        __privateSet(this, Yt, flattenAndRankRoutes(e)));
    }
    setHmrRoutes(e) {
      (__privateSet(this, Xt, e),
        __privateSet(this, Zt, flattenAndRankRoutes(e)));
    }
    commitHmrRoutes() {
      __privateGet(this, Xt) &&
        (__privateSet(this, Jt, __privateGet(this, Xt)),
        __privateSet(this, Yt, __privateGet(this, Zt)),
        __privateSet(this, Xt, void 0),
        __privateSet(this, Zt, void 0));
    }
  };
((Jt = new WeakMap()),
  (Yt = new WeakMap()),
  (Xt = new WeakMap()),
  (Zt = new WeakMap()));
function createRouter(e) {
  let t = e.window ? e.window : typeof window < `u` ? window : void 0,
    n =
      t !== void 0 &&
      t.document !== void 0 &&
      t.document.createElement !== void 0;
  invariant(
    e.routes.length > 0,
    `You must provide a non-empty routes array to createRouter`,
  );
  let i = e.hydrationRouteProperties || [],
    a = e.mapRouteProperties || defaultMapRouteProperties,
    mapRouteProperties2 = a;
  if (e.instrumentations) {
    let t = e.instrumentations;
    mapRouteProperties2 = (e) => ({
      ...a(e),
      ...getRouteInstrumentationUpdates(
        t.map((e) => e.route).filter(Boolean),
        e,
      ),
    });
  }
  let o = {},
    s = new DataRoutes(
      convertRoutesToDataRoutes(e.routes, mapRouteProperties2, void 0, o),
    ),
    c = e.basename || `/`;
  c.startsWith(`/`) || (c = `/${c}`);
  let l = e.dataStrategy || defaultDataStrategyWithMiddleware,
    u = { ...e.future },
    d = null,
    f = new Set(),
    p = null,
    m = null,
    h = null,
    g = null,
    _ = e.hydrationData != null,
    v = matchRoutesImpl(s.activeRoutes, e.history.location, c, !1, s.branches),
    y = !1,
    b = null,
    x,
    S;
  if (v == null && !e.patchRoutesOnNavigation) {
    let t = getInternalRouterError(404, {
        pathname: e.history.location.pathname,
      }),
      { matches: n, route: i } = getShortCircuitMatches(s.activeRoutes);
    ((x = !0), (S = !x), (v = n), (b = { [i.id]: t }));
  } else if (
    (v &&
      !e.hydrationData &&
      checkFogOfWar(v, s.activeRoutes, e.history.location.pathname).active &&
      (v = null),
    !v)
  ) {
    ((x = !1), (S = !x), (v = []));
    let t = checkFogOfWar(null, s.activeRoutes, e.history.location.pathname);
    t.active && t.matches && ((y = !0), (v = t.matches));
  } else if (v.some((e) => e.route.lazy)) ((x = !1), (S = !x));
  else if (!v.some((e) => routeHasLoaderOrMiddleware(e.route)))
    ((x = !0), (S = !x));
  else {
    let t = e.hydrationData ? e.hydrationData.loaderData : null,
      n = e.hydrationData ? e.hydrationData.errors : null,
      i = v;
    if (n) {
      let e = v.findIndex((e) => n[e.route.id] !== void 0);
      i = i.slice(0, e + 1);
    }
    ((S = !1),
      (x = !0),
      i.forEach((e) => {
        let i = getRouteHydrationStatus(e.route, t, n);
        ((S ||= i.renderFallback), (x &&= !i.shouldLoad));
      }));
  }
  let C,
    w = {
      historyAction: e.history.action,
      location: e.history.location,
      matches: v,
      initialized: x,
      renderFallback: S,
      navigation: Ut,
      restoreScrollPosition: e.hydrationData == null && null,
      preventScrollReset: !1,
      revalidation: `idle`,
      loaderData: (e.hydrationData && e.hydrationData.loaderData) || {},
      actionData: (e.hydrationData && e.hydrationData.actionData) || null,
      errors: (e.hydrationData && e.hydrationData.errors) || b,
      fetchers: new Map(),
      blockers: new Map(),
    },
    T = `POP`,
    E = null,
    D = !1,
    O,
    k = !1,
    A = new Map(),
    removePageHideEventListener = null,
    j = !1,
    M = !1,
    N = new Set(),
    P = new Map(),
    F = 0,
    I = -1,
    L = new Map(),
    R = new Set(),
    z = new Map(),
    B = new Map(),
    V = new Set(),
    H = new Map(),
    U,
    W = null;
  function initialize() {
    if (
      ((d = e.history.listen(({ action: t, location: n, delta: i }) => {
        if (U) {
          (U(), (U = void 0));
          return;
        }
        warning(
          H.size === 0 || i != null,
          "You are trying to use a blocker on a POP navigation to a location that was not created by @remix-run/router. This will fail silently in production. This can happen if you are navigating outside the router via `window.history.pushState`/`window.location.hash` instead of using router navigation APIs.  This can also happen if you are using createHashRouter and the user manually changes the URL.",
        );
        let a = shouldBlockNavigation({
          currentLocation: w.location,
          nextLocation: n,
          historyAction: t,
        });
        if (a && i != null) {
          let t = new Promise((e) => {
            U = e;
          });
          (e.history.go(i * -1),
            updateBlocker(a, {
              state: `blocked`,
              location: n,
              proceed() {
                (updateBlocker(a, {
                  state: `proceeding`,
                  proceed: void 0,
                  reset: void 0,
                  location: n,
                }),
                  t.then(() => e.history.go(i)));
              },
              reset() {
                let e = new Map(w.blockers);
                (e.set(a, Gt), updateState({ blockers: e }));
              },
            }),
            E?.resolve(),
            (E = null));
        } else return startNavigation(t, n);
      })),
      n)
    ) {
      restoreAppliedTransitions(t, A);
      let _saveAppliedTransitions = () => persistAppliedTransitions(t, A);
      (t.addEventListener(`pagehide`, _saveAppliedTransitions),
        (removePageHideEventListener = () =>
          t.removeEventListener(`pagehide`, _saveAppliedTransitions)));
    }
    return (
      w.initialized ||
        startNavigation(`POP`, w.location, { initialHydration: !0 }),
      C
    );
  }
  function dispose() {
    (d && d(),
      removePageHideEventListener && removePageHideEventListener(),
      f.clear(),
      O && O.abort(),
      w.fetchers.forEach((e, t) => deleteFetcher(w.fetchers, t)),
      w.blockers.forEach((e, t) => deleteBlocker(t)));
  }
  function subscribe(e) {
    if ((f.add(e), p)) {
      let { newErrors: t } = p;
      ((p = null),
        e(w, {
          deletedFetchers: [],
          newErrors: t,
          viewTransitionOpts: void 0,
          flushSync: !1,
        }));
    }
    return () => f.delete(e);
  }
  function updateState(e, t = {}) {
    ((e.matches &&= e.matches.map((e) => {
      let t = o[e.route.id],
        n = e.route;
      return n.element !== t.element ||
        n.errorElement !== t.errorElement ||
        n.hydrateFallbackElement !== t.hydrateFallbackElement
        ? { ...e, route: t }
        : e;
    })),
      (w = { ...w, ...e }));
    let n = [],
      i = [];
    (w.fetchers.forEach((e, t) => {
      e.state === `idle` && (V.has(t) ? n.push(t) : i.push(t));
    }),
      V.forEach((e) => {
        !w.fetchers.has(e) && !P.has(e) && n.push(e);
      }),
      f.size === 0 && (p = { newErrors: e.errors ?? null }),
      [...f].forEach((i) =>
        i(w, {
          deletedFetchers: n,
          newErrors: e.errors ?? null,
          viewTransitionOpts: t.viewTransitionOpts,
          flushSync: t.flushSync === !0,
        }),
      ),
      n.forEach((e) => deleteFetcher(w.fetchers, e)),
      i.forEach((e) => w.fetchers.delete(e)));
  }
  function completeNavigation(t, n, { flushSync: i } = {}) {
    let a =
        w.actionData != null &&
        w.navigation.formMethod != null &&
        isMutationMethod(w.navigation.formMethod) &&
        w.navigation.state === `loading` &&
        t.state?._isRedirect !== !0,
      o;
    o = n.actionData
      ? Object.keys(n.actionData).length > 0
        ? n.actionData
        : null
      : a
        ? w.actionData
        : null;
    let c = n.loaderData
        ? mergeLoaderData(w.loaderData, n.loaderData, n.matches || [], n.errors)
        : w.loaderData,
      l = w.blockers;
    l.size > 0 && ((l = new Map(l)), l.forEach((e, t) => l.set(t, Gt)));
    let u = !j && getSavedScrollPosition(t, n.matches || w.matches),
      d =
        D === !0 ||
        (w.navigation.formMethod != null &&
          isMutationMethod(w.navigation.formMethod) &&
          t.state?._isRedirect !== !0);
    (s.commitHmrRoutes(),
      j ||
        T === `POP` ||
        (T === `PUSH`
          ? e.history.push(t, t.state)
          : T === `REPLACE` && e.history.replace(t, t.state)));
    let f;
    if (T === `POP` && !j && t !== w.location) {
      let e = A.get(w.location.pathname);
      e && e.has(t.pathname)
        ? (f = { currentLocation: w.location, nextLocation: t })
        : A.has(t.pathname) &&
          (f = { currentLocation: t, nextLocation: w.location });
    } else if (k) {
      let e = A.get(w.location.pathname);
      (e
        ? e.add(t.pathname)
        : ((e = new Set([t.pathname])), A.set(w.location.pathname, e)),
        (f = { currentLocation: w.location, nextLocation: t }));
    }
    (updateState(
      {
        ...n,
        actionData: o,
        loaderData: c,
        historyAction: T,
        location: t,
        initialized: !0,
        renderFallback: !1,
        navigation: Ut,
        revalidation: `idle`,
        restoreScrollPosition: u,
        preventScrollReset: d,
        blockers: l,
      },
      { viewTransitionOpts: f, flushSync: i === !0 },
    ),
      (T = `POP`),
      (D = !1),
      (k = !1),
      (j = !1),
      (M = !1),
      E?.resolve(),
      (E = null),
      W?.resolve(),
      (W = null));
  }
  async function navigate(t, n) {
    if ((E?.resolve(), (E = null), typeof t == `number`)) {
      E ||= createDeferred();
      let n = E.promise;
      return (e.history.go(t), n);
    }
    let {
        path: i,
        submission: a,
        error: o,
      } = normalizeNavigateOptions(
        !1,
        normalizeTo(w.location, w.matches, c, t, n?.fromRouteId, n?.relative),
        n,
      ),
      s;
    if (n?.mask) {
      let t =
        typeof n.mask == `string`
          ? parsePath(n.mask)
          : { ...w.location.mask, ...n.mask };
      if (
        ((s = {
          pathname: t.pathname ?? ``,
          search: t.search ?? ``,
          hash: t.hash ?? ``,
        }),
        bt.test(s.pathname))
      )
        throw Error(`External navigation is not allowed`);
      (s.pathname.startsWith(`\\`) &&
        (s.pathname = s.pathname.replace(/^\\+/, `/`)),
        validateNavigationTarget(
          typeof n.mask == `string` ? n.mask : createPath(n.mask),
          createPath(s),
          e.history.createURL(`/`),
          `reject`,
        ));
    }
    let l = w.location,
      u = createLocation(l, i, n && n.state, void 0, s);
    ((u = { ...u, ...e.history.encodeLocation(u) }),
      validateNavigationTarget(
        t == null
          ? e.history.createHref(w.location)
          : typeof t == `string`
            ? t
            : createPath(t),
        e.history.createHref(u.mask || u),
        e.history.createURL(`/`),
        `reject`,
      ));
    let d = n && n.replace != null ? n.replace : void 0,
      f = `PUSH`;
    d === !0
      ? (f = `REPLACE`)
      : d === !1 ||
        (a != null &&
          isMutationMethod(a.formMethod) &&
          a.formAction === w.location.pathname + w.location.search &&
          (f = `REPLACE`));
    let p =
        n && `preventScrollReset` in n ? n.preventScrollReset === !0 : void 0,
      m = (n && n.flushSync) === !0,
      h = shouldBlockNavigation({
        currentLocation: l,
        nextLocation: u,
        historyAction: f,
      });
    h
      ? updateBlocker(h, {
          state: `blocked`,
          location: u,
          proceed() {
            (updateBlocker(h, {
              state: `proceeding`,
              proceed: void 0,
              reset: void 0,
              location: u,
            }),
              navigate(t, n));
          },
          reset() {
            let e = new Map(w.blockers);
            (e.set(h, Gt), updateState({ blockers: e }));
          },
        })
      : await startNavigation(f, u, {
          submission: a,
          pendingError: o,
          preventScrollReset: p,
          replace: n && n.replace,
          enableViewTransition: n && n.viewTransition,
          flushSync: m,
          callSiteDefaultShouldRevalidate: n && n.defaultShouldRevalidate,
        });
  }
  function revalidate() {
    ((W ||= createDeferred()),
      interruptActiveLoads(),
      updateState({ revalidation: `loading` }));
    let e = W.promise;
    return w.navigation.state === `submitting`
      ? e
      : w.navigation.state === `idle`
        ? (startNavigation(w.historyAction, w.location, {
            startUninterruptedRevalidation: !0,
          }),
          e)
        : (startNavigation(T || w.historyAction, w.navigation.location, {
            overrideNavigation: w.navigation,
            enableViewTransition: k === !0,
          }),
          e);
  }
  async function startNavigation(t, n, i) {
    (O && O.abort(),
      (O = null),
      (T = t),
      (j = (i && i.startUninterruptedRevalidation) === !0),
      saveScrollPosition(w.location, w.matches),
      (D = (i && i.preventScrollReset) === !0),
      (k = (i && i.enableViewTransition) === !0));
    let a = s.activeRoutes,
      o =
        i?.initialHydration && w.matches && w.matches.length > 0 && !y
          ? w.matches
          : matchRoutesImpl(a, n, c, !1, s.branches),
      l = (i && i.flushSync) === !0;
    if (
      o &&
      w.initialized &&
      !M &&
      isHashChangeOnly(w.location, n) &&
      !(i && i.submission && isMutationMethod(i.submission.formMethod))
    ) {
      completeNavigation(n, { matches: o }, { flushSync: l });
      return;
    }
    let u = checkFogOfWar(o, a, n.pathname);
    if ((u.active && u.matches && (o = u.matches), !o)) {
      let {
        error: e,
        notFoundMatches: t,
        route: i,
      } = handleNavigational404(n.pathname);
      completeNavigation(
        n,
        { matches: t, loaderData: {}, errors: { [i.id]: e } },
        { flushSync: l },
      );
      return;
    }
    let d =
      i && i.overrideNavigation
        ? { ...i.overrideNavigation, matches: o, historyAction: t }
        : void 0;
    O = new AbortController();
    let f = createClientSideRequest(e.history, n, O.signal, i && i.submission),
      p = e.getContext ? await e.getContext() : new RouterContextProvider(),
      m;
    if (i && i.pendingError)
      m = [
        findNearestBoundary(o).route.id,
        { type: `error`, error: i.pendingError },
      ];
    else if (i && i.submission && isMutationMethod(i.submission.formMethod)) {
      let a = await handleAction(
        f,
        n,
        i.submission,
        o,
        t,
        p,
        u.active,
        i && i.initialHydration === !0,
        { replace: i.replace, flushSync: l },
      );
      if (a.shortCircuited) return;
      if (a.pendingActionResult) {
        let [e, t] = a.pendingActionResult;
        if (
          isErrorResult(t) &&
          isRouteErrorResponse(t.error) &&
          t.error.status === 404
        ) {
          ((O = null),
            completeNavigation(n, {
              matches: a.matches,
              loaderData: {},
              errors: { [e]: t.error },
            }));
          return;
        }
      }
      ((o = a.matches || o),
        (m = a.pendingActionResult),
        (d = getLoadingNavigation(n, o, t, i.submission)),
        (l = !1),
        (u.active = !1),
        (f = createClientSideRequest(e.history, f.url, f.signal)));
    }
    let {
      shortCircuited: h,
      matches: g,
      loaderData: _,
      errors: v,
      workingFetchers: b,
    } = await handleLoaders(
      f,
      n,
      o,
      t,
      p,
      u.active,
      d,
      i && i.submission,
      i && i.fetcherSubmission,
      i && i.replace,
      i && i.initialHydration === !0,
      l,
      m,
      i && i.callSiteDefaultShouldRevalidate,
    );
    h ||
      ((O = null),
      completeNavigation(n, {
        matches: g || o,
        ...getActionDataForCommit(m),
        loaderData: _,
        errors: v,
        ...(b ? { fetchers: b } : {}),
      }));
  }
  async function handleAction(t, n, a, l, u, d, f, p, m = {}) {
    if (
      (interruptActiveLoads(),
      updateState(
        { navigation: getSubmittingNavigation(n, l, u, a) },
        { flushSync: m.flushSync === !0 },
      ),
      f)
    ) {
      let e = await discoverRoutes(l, n.pathname, t.signal);
      if (e.type === `aborted`) return { shortCircuited: !0 };
      if (e.type === `error`) {
        if (e.partialMatches.length === 0) {
          let { matches: t, route: n } = getShortCircuitMatches(s.activeRoutes);
          return {
            matches: t,
            pendingActionResult: [n.id, { type: `error`, error: e.error }],
          };
        }
        let t = findNearestBoundary(e.partialMatches).route.id;
        return {
          matches: e.partialMatches,
          pendingActionResult: [t, { type: `error`, error: e.error }],
        };
      }
      if (e.matches) l = e.matches;
      else {
        let {
          notFoundMatches: e,
          error: t,
          route: i,
        } = handleNavigational404(n.pathname);
        return {
          matches: e,
          pendingActionResult: [i.id, { type: `error`, error: t }],
        };
      }
    }
    let h,
      g = getTargetMatch(l, n);
    if (!g.route.action && !g.route.lazy)
      h = {
        type: `error`,
        error: getInternalRouterError(405, {
          method: t.method,
          pathname: n.pathname,
          routeId: g.route.id,
        }),
      };
    else {
      let e = await callDataStrategy(
        t,
        n,
        getTargetedDataStrategyMatches(
          mapRouteProperties2,
          o,
          t,
          n,
          l,
          g,
          p ? [] : i,
          d,
        ),
        d,
        null,
      );
      if (((h = e[g.route.id]), !h)) {
        for (let t of l)
          if (e[t.route.id]) {
            h = e[t.route.id];
            break;
          }
      }
      if (t.signal.aborted) return { shortCircuited: !0 };
    }
    if (isRedirectResult(h)) {
      let n;
      return (
        (n =
          m && m.replace != null
            ? m.replace
            : normalizeRedirectLocation(
                h.response.headers.get(`Location`),
                new URL(t.url),
                c,
                e.history,
              ) ===
              w.location.pathname + w.location.search),
        await startRedirectNavigation(t, h, !0, { submission: a, replace: n }),
        { shortCircuited: !0 }
      );
    }
    if (isErrorResult(h)) {
      let e = findNearestBoundary(l, g.route.id);
      return (
        (m && m.replace) !== !0 && (T = `PUSH`),
        { matches: l, pendingActionResult: [e.route.id, h, g.route.id] }
      );
    }
    return { matches: l, pendingActionResult: [g.route.id, h] };
  }
  async function handleLoaders(t, n, a, l, u, d, f, p, m, h, g, _, v, y) {
    let b = f || getLoadingNavigation(n, a, l, p),
      x = p || m || getSubmissionFromNavigation(b),
      S = !j && !g;
    if (d) {
      if (S) {
        let e = getUpdatedActionData(v);
        updateState(
          { navigation: b, ...(e === void 0 ? {} : { actionData: e }) },
          { flushSync: _ },
        );
      }
      let e = await discoverRoutes(a, n.pathname, t.signal);
      if (e.type === `aborted`) return { shortCircuited: !0 };
      if (e.type === `error`) {
        if (e.partialMatches.length === 0) {
          let { matches: t, route: n } = getShortCircuitMatches(s.activeRoutes);
          return { matches: t, loaderData: {}, errors: { [n.id]: e.error } };
        }
        let t = findNearestBoundary(e.partialMatches).route.id;
        return {
          matches: e.partialMatches,
          loaderData: {},
          errors: { [t]: e.error },
        };
      }
      if (e.matches) a = e.matches;
      else {
        let {
          error: e,
          notFoundMatches: t,
          route: i,
        } = handleNavigational404(n.pathname);
        return { matches: t, loaderData: {}, errors: { [i.id]: e } };
      }
    }
    let C = s.activeRoutes,
      { dsMatches: T, revalidatingFetchers: E } = getMatchesToLoad(
        t,
        u,
        mapRouteProperties2,
        o,
        e.history,
        w,
        a,
        x,
        n,
        g ? [] : i,
        g === !0,
        M,
        N,
        V,
        z,
        R,
        C,
        c,
        e.patchRoutesOnNavigation != null,
        s.branches,
        v,
        y,
      );
    if (
      ((I = ++F),
      !e.dataStrategy &&
        !T.some((e) => e.shouldLoad) &&
        !T.some((e) => e.route.middleware && e.route.middleware.length > 0) &&
        E.length === 0)
    ) {
      let e = new Map(w.fetchers),
        t = markFetchRedirectsDone(e);
      return (
        completeNavigation(
          n,
          {
            matches: a,
            loaderData: {},
            errors: v && isErrorResult(v[1]) ? { [v[0]]: v[1].error } : null,
            ...getActionDataForCommit(v),
            ...(t ? { fetchers: e } : {}),
          },
          { flushSync: _ },
        ),
        { shortCircuited: !0 }
      );
    }
    if (S) {
      let e = {};
      if (!d) {
        e.navigation = b;
        let t = getUpdatedActionData(v);
        t !== void 0 && (e.actionData = t);
      }
      (E.length > 0 && (e.fetchers = getUpdatedRevalidatingFetchers(E)),
        updateState(e, { flushSync: _ }));
    }
    E.forEach((e) => {
      (abortFetcher(e.key), e.controller && P.set(e.key, e.controller));
    });
    let abortPendingFetchRevalidations = () =>
      E.forEach((e) => abortFetcher(e.key));
    O && O.signal.addEventListener(`abort`, abortPendingFetchRevalidations);
    let { loaderResults: D, fetcherResults: k } =
      await callLoadersAndMaybeResolveData(T, E, t, n, u);
    if (t.signal.aborted) return { shortCircuited: !0 };
    (O && O.signal.removeEventListener(`abort`, abortPendingFetchRevalidations),
      E.forEach((e) => P.delete(e.key)));
    let A = findRedirect(D);
    if (A)
      return (
        await startRedirectNavigation(t, A.result, !0, { replace: h }),
        { shortCircuited: !0 }
      );
    if (((A = findRedirect(k)), A))
      return (
        R.add(A.key),
        await startRedirectNavigation(t, A.result, !0, { replace: h }),
        { shortCircuited: !0 }
      );
    let L = new Map(w.fetchers),
      { loaderData: B, errors: H } = processLoaderData(w, a, D, v, E, k, L);
    g && w.errors && (H = { ...w.errors, ...H });
    let U = markFetchRedirectsDone(L),
      W = abortStaleFetchLoads(I, L),
      ee = U || W || E.length > 0;
    return {
      matches: a,
      loaderData: B,
      errors: H,
      ...(ee ? { workingFetchers: L } : {}),
    };
  }
  function getUpdatedActionData(e) {
    if (e && !isErrorResult(e[1])) return { [e[0]]: e[1].data };
    if (w.actionData)
      return Object.keys(w.actionData).length === 0 ? null : w.actionData;
  }
  function getUpdatedRevalidatingFetchers(e) {
    let t = new Map(w.fetchers);
    return (
      e.forEach((e) => {
        let n = t.get(e.key),
          i = getLoadingFetcher(void 0, n ? n.data : void 0);
        t.set(e.key, i);
      }),
      t
    );
  }
  async function fetch2(t, n, i, a) {
    abortFetcher(t);
    let o = (a && a.flushSync) === !0,
      l = s.activeRoutes,
      u = normalizeTo(w.location, w.matches, c, i, n, a?.relative),
      d = matchRoutesImpl(l, u, c, !1, s.branches),
      f = checkFogOfWar(d, l, u);
    if ((f.active && f.matches && (d = f.matches), !d)) {
      setFetcherError(t, n, getInternalRouterError(404, { pathname: u }), {
        flushSync: o,
      });
      return;
    }
    let {
      path: p,
      submission: m,
      error: h,
    } = normalizeNavigateOptions(!0, u, a);
    if (h) {
      setFetcherError(t, n, h, { flushSync: o });
      return;
    }
    let g = e.getContext ? await e.getContext() : new RouterContextProvider(),
      _ = (a && a.preventScrollReset) === !0;
    m && isMutationMethod(m.formMethod)
      ? await handleFetcherAction(
          t,
          n,
          p,
          d,
          g,
          f.active,
          o,
          _,
          m,
          a && a.defaultShouldRevalidate,
        )
      : (z.set(t, { routeId: n, path: p }),
        await handleFetcherLoader(t, n, p, d, g, f.active, o, _, m));
  }
  async function handleFetcherAction(t, n, a, l, u, d, f, p, m, h) {
    (interruptActiveLoads(),
      z.delete(t),
      updateFetcherState(t, getSubmittingFetcher(m, w.fetchers.get(t)), {
        flushSync: f,
      }));
    let g = new AbortController(),
      _ = createClientSideRequest(e.history, a, g.signal, m);
    if (d) {
      let e = await discoverRoutes(l, new URL(_.url).pathname, _.signal, t);
      if (e.type === `aborted`) return;
      if (e.type === `error`) {
        setFetcherError(t, n, e.error, { flushSync: f });
        return;
      }
      if (e.matches) l = e.matches;
      else {
        setFetcherError(t, n, getInternalRouterError(404, { pathname: a }), {
          flushSync: f,
        });
        return;
      }
    }
    let v = getTargetMatch(l, a);
    if (!v.route.action && !v.route.lazy) {
      setFetcherError(
        t,
        n,
        getInternalRouterError(405, {
          method: m.formMethod,
          pathname: a,
          routeId: n,
        }),
        { flushSync: f },
      );
      return;
    }
    P.set(t, g);
    let y = F,
      b = getTargetedDataStrategyMatches(
        mapRouteProperties2,
        o,
        _,
        a,
        l,
        v,
        i,
        u,
      ),
      x = await callDataStrategy(_, a, b, u, t),
      S = x[v.route.id];
    if (!S) {
      for (let e of b)
        if (x[e.route.id]) {
          S = x[e.route.id];
          break;
        }
    }
    if (_.signal.aborted) {
      P.get(t) === g && P.delete(t);
      return;
    }
    if (V.has(t)) {
      if (isRedirectResult(S) || isErrorResult(S)) {
        updateFetcherState(t, getDoneFetcher(void 0));
        return;
      }
    } else {
      if (isRedirectResult(S)) {
        if ((P.delete(t), I > y)) {
          updateFetcherState(t, getDoneFetcher(void 0));
          return;
        }
        return (
          R.add(t),
          updateFetcherState(t, getLoadingFetcher(m)),
          startRedirectNavigation(_, S, !1, {
            fetcherSubmission: m,
            preventScrollReset: p,
          })
        );
      }
      if (isErrorResult(S)) {
        setFetcherError(t, n, S.error);
        return;
      }
    }
    let C = w.navigation.location || w.location,
      E = createClientSideRequest(e.history, C, g.signal),
      D = s.activeRoutes,
      k =
        w.navigation.state === `idle`
          ? w.matches
          : matchRoutesImpl(D, w.navigation.location, c, !1, s.branches);
    invariant(k, `Didn't find any matches after fetcher action`);
    let A = ++F;
    L.set(t, A);
    let { dsMatches: j, revalidatingFetchers: B } = getMatchesToLoad(
        E,
        u,
        mapRouteProperties2,
        o,
        e.history,
        w,
        k,
        m,
        C,
        i,
        !1,
        M,
        N,
        V,
        z,
        R,
        D,
        c,
        e.patchRoutesOnNavigation != null,
        s.branches,
        [v.route.id, S],
        h,
      ),
      H = getLoadingFetcher(m, S.data),
      U = new Map(w.fetchers);
    (U.set(t, H),
      B.filter((e) => e.key !== t).forEach((e) => {
        let t = e.key,
          n = U.get(t),
          i = getLoadingFetcher(void 0, n ? n.data : void 0);
        (U.set(t, i), abortFetcher(t), e.controller && P.set(t, e.controller));
      }),
      updateState({ fetchers: U }));
    let abortPendingFetchRevalidations = () =>
      B.forEach((e) => abortFetcher(e.key));
    g.signal.addEventListener(`abort`, abortPendingFetchRevalidations);
    let { loaderResults: W, fetcherResults: ee } =
      await callLoadersAndMaybeResolveData(j, B, E, C, u);
    if (g.signal.aborted) return;
    (g.signal.removeEventListener(`abort`, abortPendingFetchRevalidations),
      L.delete(t),
      P.delete(t),
      B.forEach((e) => P.delete(e.key)));
    let G = w.fetchers.has(t),
      getRedirectStateWithDoneFetcher = (e) => {
        if (!G) return e;
        let n = new Map(e.fetchers);
        return (n.set(t, getDoneFetcher(S.data)), { ...e, fetchers: n });
      },
      K = findRedirect(W);
    if (K)
      return (
        (w = getRedirectStateWithDoneFetcher(w)),
        startRedirectNavigation(E, K.result, !1, { preventScrollReset: p })
      );
    if (((K = findRedirect(ee)), K))
      return (
        R.add(K.key),
        (w = getRedirectStateWithDoneFetcher(w)),
        startRedirectNavigation(E, K.result, !1, { preventScrollReset: p })
      );
    let q = new Map(w.fetchers);
    G && q.set(t, getDoneFetcher(S.data));
    let { loaderData: J, errors: Y } = processLoaderData(
      w,
      k,
      W,
      void 0,
      B,
      ee,
      q,
    );
    (abortStaleFetchLoads(A, q),
      w.navigation.state === `loading` && A > I
        ? (invariant(T, `Expected pending action`),
          O && O.abort(),
          completeNavigation(w.navigation.location, {
            matches: k,
            loaderData: J,
            errors: Y,
            fetchers: q,
          }))
        : (updateState({
            errors: Y,
            loaderData: mergeLoaderData(w.loaderData, J, k, Y),
            fetchers: q,
          }),
          (M = !1)));
  }
  async function handleFetcherLoader(t, n, a, s, c, l, u, d, f) {
    let p = w.fetchers.get(t);
    updateFetcherState(t, getLoadingFetcher(f, p ? p.data : void 0), {
      flushSync: u,
    });
    let m = new AbortController(),
      h = createClientSideRequest(e.history, a, m.signal);
    if (l) {
      let e = await discoverRoutes(s, new URL(h.url).pathname, h.signal, t);
      if (e.type === `aborted`) return;
      if (e.type === `error`) {
        setFetcherError(t, n, e.error, { flushSync: u });
        return;
      }
      if (e.matches) s = e.matches;
      else {
        setFetcherError(t, n, getInternalRouterError(404, { pathname: a }), {
          flushSync: u,
        });
        return;
      }
    }
    let g = getTargetMatch(s, a);
    P.set(t, m);
    let _ = F,
      v = await callDataStrategy(
        h,
        a,
        getTargetedDataStrategyMatches(
          mapRouteProperties2,
          o,
          h,
          a,
          s,
          g,
          i,
          c,
        ),
        c,
        t,
      ),
      y = v[g.route.id];
    if (!y) {
      for (let e of s)
        if (v[e.route.id]) {
          y = v[e.route.id];
          break;
        }
    }
    if ((P.get(t) === m && P.delete(t), !h.signal.aborted)) {
      if (V.has(t)) updateFetcherState(t, getDoneFetcher(void 0));
      else if (isRedirectResult(y)) {
        if (I > _) {
          updateFetcherState(t, getDoneFetcher(void 0));
          return;
        }
        (R.add(t),
          await startRedirectNavigation(h, y, !1, { preventScrollReset: d }));
      } else
        isErrorResult(y)
          ? setFetcherError(t, n, y.error)
          : updateFetcherState(t, getDoneFetcher(y.data));
    }
  }
  async function startRedirectNavigation(
    i,
    a,
    o,
    {
      submission: s,
      fetcherSubmission: l,
      preventScrollReset: u,
      replace: d,
    } = {},
  ) {
    (o || (E?.resolve(), (E = null)),
      a.response.headers.has(`X-Remix-Revalidate`) && (M = !0));
    let f = a.response.headers.get(`Location`);
    invariant(f, `Expected a Location header on the redirect Response`);
    let p = f,
      m = new URL(i.url);
    ((f = normalizeRedirectLocation(f, m, c, e.history)),
      validateNavigationTarget(p, f, m, `allow-explicit`));
    let h = createLocation(w.location, f, { _isRedirect: !0 });
    if (n) {
      let e = !1;
      if (a.response.headers.has(`X-Remix-Reload-Document`)) e = !0;
      else if (isAbsoluteUrl(f)) {
        let n = createBrowserURLImpl(t, f, !0);
        e =
          n.origin !== t.location.origin ||
          stripBasename(n.pathname, c) == null;
      }
      if (e) {
        d ? t.location.replace(f) : t.location.assign(f);
        return;
      }
    }
    O = null;
    let g =
        d === !0 || a.response.headers.has(`X-Remix-Replace`)
          ? `REPLACE`
          : `PUSH`,
      { formMethod: _, formAction: v, formEncType: y } = w.navigation;
    !s && !l && _ && v && y && (s = getSubmissionFromNavigation(w.navigation));
    let b = s || l;
    Ht.has(a.response.status) && b && isMutationMethod(b.formMethod)
      ? await startNavigation(g, h, {
          submission: { ...b, formAction: f },
          preventScrollReset: u || D,
          enableViewTransition: o ? k : void 0,
        })
      : await startNavigation(g, h, {
          overrideNavigation: getLoadingNavigation(h, [], g, s),
          fetcherSubmission: l,
          preventScrollReset: u || D,
          enableViewTransition: o ? k : void 0,
        });
  }
  async function callDataStrategy(e, t, n, i, a) {
    let o,
      s = {};
    try {
      o = await callDataStrategyImpl(l, e, t, n, a, i, !1);
    } catch (e) {
      return (
        n
          .filter((e) => e.shouldLoad)
          .forEach((t) => {
            s[t.route.id] = { type: `error`, error: e };
          }),
        s
      );
    }
    if (e.signal.aborted) return s;
    if (!isMutationMethod(e.method))
      for (let e of n) {
        if (o[e.route.id]?.type === `error`) break;
        o.hasOwnProperty(e.route.id) ||
          w.loaderData.hasOwnProperty(e.route.id) ||
          (w.errors && w.errors.hasOwnProperty(e.route.id)) ||
          !e.shouldCallHandler() ||
          (o[e.route.id] = {
            type: `error`,
            result: Error(
              `No result returned from dataStrategy for route ${e.route.id}`,
            ),
          });
      }
    for (let [t, i] of Object.entries(o))
      if (isRedirectDataStrategyResult(i)) {
        let a = i.result;
        s[t] = {
          type: `redirect`,
          response: normalizeRelativeRoutingRedirectResponse(a, e, t, n, c),
        };
      } else s[t] = await convertDataStrategyResultToDataResult(i);
    return s;
  }
  async function callLoadersAndMaybeResolveData(e, t, n, i, a) {
    let o = callDataStrategy(n, i, e, a, null),
      s = Promise.all(
        t.map(async (e) => {
          if (e.matches && e.match && e.request && e.controller) {
            let t = (
              await callDataStrategy(e.request, e.path, e.matches, a, e.key)
            )[e.match.route.id];
            return { [e.key]: t };
          }
          return Promise.resolve({
            [e.key]: {
              type: `error`,
              error: getInternalRouterError(404, { pathname: e.path }),
            },
          });
        }),
      );
    return {
      loaderResults: await o,
      fetcherResults: (await s).reduce((e, t) => Object.assign(e, t), {}),
    };
  }
  function interruptActiveLoads() {
    ((M = !0),
      z.forEach((e, t) => {
        (P.has(t) && N.add(t), abortFetcher(t));
      }));
  }
  function updateFetcherState(e, t, n = {}) {
    let i = new Map(w.fetchers);
    (i.set(e, t),
      updateState({ fetchers: i }, { flushSync: (n && n.flushSync) === !0 }));
  }
  function setFetcherError(e, t, n, i = {}) {
    let a = findNearestBoundary(w.matches, t),
      o = new Map(w.fetchers);
    (deleteFetcher(o, e),
      updateState(
        { errors: { [a.route.id]: n }, fetchers: o },
        { flushSync: (i && i.flushSync) === !0 },
      ));
  }
  function getFetcher(e) {
    return (
      B.set(e, (B.get(e) || 0) + 1),
      V.has(e) && V.delete(e),
      w.fetchers.get(e) || Wt
    );
  }
  function resetFetcher(e, t) {
    (abortFetcher(e, t?.reason), updateFetcherState(e, getDoneFetcher(null)));
  }
  function deleteFetcher(e, t) {
    let n = w.fetchers.get(t);
    (P.has(t) && !(n && n.state === `loading` && L.has(t)) && abortFetcher(t),
      z.delete(t),
      L.delete(t),
      R.delete(t),
      V.delete(t),
      N.delete(t),
      e.delete(t));
  }
  function queueFetcherForDeletion(e) {
    let t = (B.get(e) || 0) - 1;
    (t <= 0 ? (B.delete(e), V.add(e)) : B.set(e, t),
      updateState({ fetchers: new Map(w.fetchers) }));
  }
  function abortFetcher(e, t) {
    let n = P.get(e);
    n && (n.abort(t), P.delete(e));
  }
  function markFetchersDone(e, t) {
    for (let n of e) {
      let e = t.get(n);
      invariant(e, `Expected fetcher: ${n}`);
      let i = getDoneFetcher(e.data);
      t.set(n, i);
    }
  }
  function markFetchRedirectsDone(e) {
    let t = [],
      n = !1;
    for (let i of R) {
      let a = e.get(i);
      (invariant(a, `Expected fetcher: ${i}`),
        a.state === `loading` && (R.delete(i), t.push(i), (n = !0)));
    }
    return (markFetchersDone(t, e), n);
  }
  function abortStaleFetchLoads(e, t) {
    let n = [];
    for (let [i, a] of L)
      if (a < e) {
        let e = t.get(i);
        (invariant(e, `Expected fetcher: ${i}`),
          e.state === `loading` && (abortFetcher(i), L.delete(i), n.push(i)));
      }
    return (markFetchersDone(n, t), n.length > 0);
  }
  function getBlocker(e, t) {
    let n = w.blockers.get(e) || Gt;
    return (H.get(e) !== t && H.set(e, t), n);
  }
  function deleteBlocker(e) {
    (w.blockers.delete(e), H.delete(e));
  }
  function updateBlocker(e, t) {
    let n = w.blockers.get(e) || Gt;
    invariant(
      (n.state === `unblocked` && t.state === `blocked`) ||
        (n.state === `blocked` && t.state === `blocked`) ||
        (n.state === `blocked` && t.state === `proceeding`) ||
        (n.state === `blocked` && t.state === `unblocked`) ||
        (n.state === `proceeding` && t.state === `unblocked`),
      `Invalid blocker state transition: ${n.state} -> ${t.state}`,
    );
    let i = new Map(w.blockers);
    (i.set(e, t), updateState({ blockers: i }));
  }
  function shouldBlockNavigation({
    currentLocation: e,
    nextLocation: t,
    historyAction: n,
  }) {
    if (H.size === 0) return;
    H.size > 1 && warning(!1, `A router only supports one blocker at a time`);
    let i = Array.from(H.entries()),
      [a, o] = i[i.length - 1],
      s = w.blockers.get(a);
    if (
      !(s && s.state === `proceeding`) &&
      o({ currentLocation: e, nextLocation: t, historyAction: n })
    )
      return a;
  }
  function handleNavigational404(e) {
    let t = getInternalRouterError(404, { pathname: e }),
      n = s.activeRoutes,
      { matches: i, route: a } = getShortCircuitMatches(n);
    return { notFoundMatches: i, route: a, error: t };
  }
  function enableScrollRestoration(e, t, n) {
    if (((m = e), (g = t), (h = n || null), !_ && w.navigation === Ut)) {
      _ = !0;
      let e = getSavedScrollPosition(w.location, w.matches);
      e != null && updateState({ restoreScrollPosition: e });
    }
    return () => {
      ((m = null), (g = null), (h = null));
    };
  }
  function getScrollKey(e, t) {
    return (
      (h &&
        h(
          e,
          t.map((e) => convertRouteMatchToUiMatch(e, w.loaderData)),
        )) ||
      e.key
    );
  }
  function saveScrollPosition(e, t) {
    if (m && g) {
      let n = getScrollKey(e, t);
      m[n] = g();
    }
  }
  function getSavedScrollPosition(e, t) {
    if (m) {
      let n = getScrollKey(e, t),
        i = m[n];
      if (typeof i == `number`) return i;
    }
    return null;
  }
  function checkFogOfWar(t, n, i) {
    if (e.patchRoutesOnNavigation) {
      let e = s.branches;
      if (!t)
        return { active: !0, matches: matchRoutesImpl(n, i, c, !0, e) || [] };
      if (Object.keys(t[0].params).length > 0)
        return { active: !0, matches: matchRoutesImpl(n, i, c, !0, e) };
    }
    return { active: !1, matches: null };
  }
  async function discoverRoutes(t, n, i, a) {
    if (!e.patchRoutesOnNavigation) return { type: `success`, matches: t };
    let l = t;
    for (;;) {
      let t = o;
      try {
        await e.patchRoutesOnNavigation({
          signal: i,
          path: n,
          matches: l,
          fetcherKey: a,
          patch: (e, n) => {
            i.aborted || patchRoutesImpl(e, n, s, t, mapRouteProperties2, !1);
          },
        });
      } catch (e) {
        return { type: `error`, error: e, partialMatches: l };
      }
      if (i.aborted) return { type: `aborted` };
      let u = s.branches,
        d = matchRoutesImpl(s.activeRoutes, n, c, !1, u),
        f = null;
      if (
        d &&
        (Object.keys(d[0].params).length === 0 ||
          ((f = matchRoutesImpl(s.activeRoutes, n, c, !0, u)),
          !(
            f &&
            l.length < f.length &&
            compareMatches(l, f.slice(0, l.length))
          )))
      )
        return { type: `success`, matches: d };
      if (
        ((f ||= matchRoutesImpl(s.activeRoutes, n, c, !0, u)),
        !f || compareMatches(l, f))
      )
        return { type: `success`, matches: null };
      l = f;
    }
  }
  function compareMatches(e, t) {
    return (
      e.length === t.length && e.every((e, n) => e.route.id === t[n].route.id)
    );
  }
  function _internalSetRoutes(e) {
    ((o = {}),
      s.setHmrRoutes(
        convertRoutesToDataRoutes(e, mapRouteProperties2, void 0, o),
      ));
  }
  function patchRoutes(e, t, n = !1) {
    (patchRoutesImpl(e, t, s, o, mapRouteProperties2, n),
      s.hasHMRRoutes || updateState({}));
  }
  return (
    (C = {
      get basename() {
        return c;
      },
      get future() {
        return u;
      },
      get state() {
        return w;
      },
      get routes() {
        return s.stableRoutes;
      },
      get branches() {
        return s.branches;
      },
      get manifest() {
        return o;
      },
      get window() {
        return t;
      },
      initialize,
      subscribe,
      enableScrollRestoration,
      navigate,
      fetch: fetch2,
      revalidate,
      createHref: (t) => e.history.createHref(t),
      createURL: (t) => e.history.createURL(t),
      encodeLocation: (t) => e.history.encodeLocation(t),
      getFetcher,
      resetFetcher,
      deleteFetcher: queueFetcherForDeletion,
      dispose,
      getBlocker,
      deleteBlocker,
      patchRoutes,
      _internalFetchControllers: P,
      _internalSetRoutes,
      _internalSetStateDoNotUseOrYouWillBreakYourApp(e) {
        updateState(e);
      },
    }),
    e.instrumentations &&
      (C = instrumentClientSideRouter(
        C,
        e.instrumentations.map((e) => e.router).filter(Boolean),
      )),
    C
  );
}
function isSubmissionNavigation(e) {
  return (
    e != null &&
    ((`formData` in e && e.formData != null) ||
      (`body` in e && e.body !== void 0))
  );
}
function normalizeTo(e, t, n, i, a, o) {
  let s, c;
  if (a) {
    s = [];
    for (let e of t)
      if ((s.push(e), e.route.id === a)) {
        c = e;
        break;
      }
  } else ((s = t), (c = t[t.length - 1]));
  let l = resolveTo(
    i || `.`,
    getResolveToMatches(s),
    stripBasename(e.pathname, n) || e.pathname,
    o === `path`,
  );
  if (
    (i ?? ((l.search = e.search), (l.hash = e.hash)),
    (i == null || i === `` || i === `.`) && c)
  ) {
    let e = hasNakedIndexQuery(l.search);
    if (c.route.index && !e)
      l.search = l.search ? l.search.replace(/^\?/, `?index&`) : `?index`;
    else if (!c.route.index && e) {
      let e = new URLSearchParams(l.search),
        t = e.getAll(`index`);
      (e.delete(`index`),
        t.filter((e) => e).forEach((t) => e.append(`index`, t)));
      let n = e.toString();
      l.search = n ? `?${n}` : ``;
    }
  }
  return (
    n !== `/` &&
      (l.pathname = prependBasename({ basename: n, pathname: l.pathname })),
    createPath(l)
  );
}
function normalizeNavigateOptions(e, t, n) {
  if (!n || !isSubmissionNavigation(n)) return { path: t };
  if (n.formMethod && !isValidMethod(n.formMethod))
    return {
      path: t,
      error: getInternalRouterError(405, { method: n.formMethod }),
    };
  let getInvalidBodyError = () => ({
      path: t,
      error: getInternalRouterError(400, { type: `invalid-body` }),
    }),
    i = (n.formMethod || `get`).toUpperCase(),
    a = stripHashFromPath(t);
  if (n.body !== void 0) {
    if (n.formEncType === `text/plain`) {
      if (!isMutationMethod(i)) return getInvalidBodyError();
      let e =
        typeof n.body == `string`
          ? n.body
          : n.body instanceof FormData || n.body instanceof URLSearchParams
            ? Array.from(n.body.entries()).reduce(
                (e, [t, n]) => `${e}${t}=${n}
`,
                ``,
              )
            : String(n.body);
      return {
        path: t,
        submission: {
          formMethod: i,
          formAction: a,
          formEncType: n.formEncType,
          formData: void 0,
          json: void 0,
          text: e,
        },
      };
    }
    if (n.formEncType === `application/json`) {
      if (!isMutationMethod(i)) return getInvalidBodyError();
      try {
        let e = typeof n.body == `string` ? JSON.parse(n.body) : n.body;
        return {
          path: t,
          submission: {
            formMethod: i,
            formAction: a,
            formEncType: n.formEncType,
            formData: void 0,
            json: e,
            text: void 0,
          },
        };
      } catch {
        return getInvalidBodyError();
      }
    }
  }
  invariant(
    typeof FormData == `function`,
    `FormData is not available in this environment`,
  );
  let o, s;
  if (n.formData)
    ((o = convertFormDataToSearchParams(n.formData)), (s = n.formData));
  else if (n.body instanceof FormData)
    ((o = convertFormDataToSearchParams(n.body)), (s = n.body));
  else if (n.body instanceof URLSearchParams)
    ((o = n.body), (s = convertSearchParamsToFormData(o)));
  else if (n.body == null) ((o = new URLSearchParams()), (s = new FormData()));
  else
    try {
      ((o = new URLSearchParams(n.body)),
        (s = convertSearchParamsToFormData(o)));
    } catch {
      return getInvalidBodyError();
    }
  let c = {
    formMethod: i,
    formAction: a,
    formEncType: (n && n.formEncType) || `application/x-www-form-urlencoded`,
    formData: s,
    json: void 0,
    text: void 0,
  };
  if (isMutationMethod(c.formMethod)) return { path: t, submission: c };
  let l = parsePath(t);
  return (
    e && l.search && hasNakedIndexQuery(l.search) && o.append(`index`, ``),
    (l.search = `?${o}`),
    { path: createPath(l), submission: c }
  );
}
function getMatchesToLoad(
  e,
  t,
  n,
  i,
  a,
  o,
  s,
  c,
  l,
  u,
  d,
  f,
  p,
  m,
  h,
  g,
  _,
  v,
  y,
  b,
  x,
  S,
) {
  let C = x ? (isErrorResult(x[1]) ? x[1].error : x[1].data) : void 0,
    w = a.createURL(o.location),
    T = a.createURL(l),
    E;
  if (d && o.errors) {
    let e = Object.keys(o.errors)[0];
    E = s.findIndex((t) => t.route.id === e);
  } else if (x && isErrorResult(x[1])) {
    let e = x[0];
    E = s.findIndex((t) => t.route.id === e) - 1;
  }
  let D = x ? x[1].statusCode : void 0,
    O = D && D >= 400,
    k = {
      currentUrl: w,
      currentParams: o.matches[0]?.params || {},
      nextUrl: T,
      nextParams: s[0].params,
      ...c,
      actionResult: C,
      actionStatus: D,
    },
    A = getRoutePattern(s),
    j = s.map((a, s) => {
      let { route: c } = a,
        p = null;
      if (E != null && s > E) p = !1;
      else if (c.lazy) p = !0;
      else if (!routeHasLoaderOrMiddleware(c)) p = !1;
      else if (d) {
        let { shouldLoad: e } = getRouteHydrationStatus(
          c,
          o.loaderData,
          o.errors,
        );
        p = e;
      } else isNewLoader(o.loaderData, o.matches[s], a) && (p = !0);
      if (p !== null) return getDataStrategyMatch(n, i, e, l, A, a, u, t, p);
      let m = !1;
      typeof S == `boolean`
        ? (m = S)
        : O
          ? (m = !1)
          : f || w.pathname + w.search === T.pathname + T.search
            ? (m = !0)
            : w.search === T.search
              ? isNewRouteInstance(o.matches[s], a) && (m = !0)
              : (m = !0);
      let h = { ...k, defaultShouldRevalidate: m },
        g = shouldRevalidateLoader(a, h);
      return getDataStrategyMatch(n, i, e, l, A, a, u, t, g, h, S);
    }),
    M = [];
  return (
    h.forEach((e, c) => {
      if (d || !s.some((t) => t.route.id === e.routeId) || m.has(c)) return;
      let l = o.fetchers.get(c),
        h = l && l.state !== `idle` && l.data === void 0,
        x = matchRoutesImpl(_, e.path, v ?? `/`, !1, b);
      if (!x) {
        if (y && h) return;
        M.push({
          key: c,
          routeId: e.routeId,
          path: e.path,
          matches: null,
          match: null,
          request: null,
          controller: null,
        });
        return;
      }
      if (g.has(c)) return;
      let C = getTargetMatch(x, e.path),
        w = new AbortController(),
        T = createClientSideRequest(a, e.path, w.signal),
        E = null;
      if (p.has(c))
        (p.delete(c),
          (E = getTargetedDataStrategyMatches(n, i, T, e.path, x, C, u, t)));
      else if (h)
        f && (E = getTargetedDataStrategyMatches(n, i, T, e.path, x, C, u, t));
      else {
        let a;
        a = typeof S == `boolean` ? S : !O && f;
        let o = { ...k, defaultShouldRevalidate: a };
        shouldRevalidateLoader(C, o) &&
          (E = getTargetedDataStrategyMatches(n, i, T, e.path, x, C, u, t, o));
      }
      E &&
        M.push({
          key: c,
          routeId: e.routeId,
          path: e.path,
          matches: E,
          match: C,
          request: T,
          controller: w,
        });
    }),
    { dsMatches: j, revalidatingFetchers: M }
  );
}
function routeHasLoaderOrMiddleware(e) {
  return e.loader != null || (e.middleware != null && e.middleware.length > 0);
}
function getRouteHydrationStatus(e, t, n) {
  if (e.lazy) return { shouldLoad: !0, renderFallback: !0 };
  if (!routeHasLoaderOrMiddleware(e))
    return { shouldLoad: !1, renderFallback: !1 };
  let i = t != null && e.id in t,
    a = n != null && n[e.id] !== void 0;
  if (!i && a) return { shouldLoad: !1, renderFallback: !1 };
  if (typeof e.loader == `function` && e.loader.hydrate === !0)
    return { shouldLoad: !0, renderFallback: !i };
  let o = !i && !a;
  return { shouldLoad: o, renderFallback: o };
}
function isNewLoader(e, t, n) {
  let i = !t || n.route.id !== t.route.id,
    a = !e.hasOwnProperty(n.route.id);
  return i || a;
}
function isNewRouteInstance(e, t) {
  let n = e.route.path;
  return (
    e.pathname !== t.pathname ||
    (n != null && n.endsWith(`*`) && e.params[`*`] !== t.params[`*`])
  );
}
function shouldRevalidateLoader(e, t) {
  if (e.route.shouldRevalidate) {
    let n = e.route.shouldRevalidate(t);
    if (typeof n == `boolean`) return n;
  }
  return t.defaultShouldRevalidate;
}
function patchRoutesImpl(e, t, n, i, a, o) {
  let s;
  if (e) {
    let t = i[e];
    (invariant(t, `No route found to patch children into: routeId = ${e}`),
      (t.children ||= []),
      (s = t.children));
  } else s = n.activeRoutes;
  let c = [],
    l = [];
  if (
    (t.forEach((e) => {
      let t = s.find((t) => isSameRoute(e, t));
      t ? l.push({ existingRoute: t, newRoute: e }) : c.push(e);
    }),
    c.length > 0)
  ) {
    let t = convertRoutesToDataRoutes(
      c,
      a,
      [e || `_`, `patch`, String(s?.length || `0`)],
      i,
    );
    s.push(...t);
  }
  if (o && l.length > 0)
    for (let e = 0; e < l.length; e++) {
      let { existingRoute: t, newRoute: n } = l[e],
        i = t,
        [o] = convertRoutesToDataRoutes([n], a, [], {}, !0);
      Object.assign(i, {
        element: o.element ? o.element : i.element,
        errorElement: o.errorElement ? o.errorElement : i.errorElement,
        hydrateFallbackElement: o.hydrateFallbackElement
          ? o.hydrateFallbackElement
          : i.hydrateFallbackElement,
      });
    }
  n.hasHMRRoutes || n.setRoutes([...n.activeRoutes]);
}
function isSameRoute(e, t) {
  return `id` in e && `id` in t && e.id === t.id
    ? !0
    : e.index !== t.index ||
        e.path !== t.path ||
        e.caseSensitive !== t.caseSensitive
      ? !1
      : (!e.children || e.children.length === 0) &&
          (!t.children || t.children.length === 0)
        ? !0
        : (e.children?.every((e, n) =>
            t.children?.some((t) => isSameRoute(e, t)),
          ) ?? !1);
}
var Qt = new WeakMap(),
  loadLazyRouteProperty = ({
    key: e,
    route: t,
    manifest: n,
    mapRouteProperties: i,
  }) => {
    let a = n[t.id];
    if (
      (invariant(a, `No route found in manifest`),
      !a.lazy || typeof a.lazy != `object`)
    )
      return;
    let o = a.lazy[e];
    if (!o) return;
    let s = Qt.get(a);
    s || ((s = {}), Qt.set(a, s));
    let c = s[e];
    if (c) return c;
    let l = (async () => {
      let t = isUnsupportedLazyRouteObjectKey(e),
        n = a[e] !== void 0 && e !== `hasErrorBoundary`;
      if (t)
        (warning(
          !t,
          `Route property ` +
            e +
            ` is not a supported lazy route property. This property will be ignored.`,
        ),
          (s[e] = Promise.resolve()));
      else if (n)
        warning(
          !1,
          `Route "${a.id}" has a static property "${e}" defined. The lazy property will be ignored.`,
        );
      else {
        let t = await o();
        t != null && (Object.assign(a, { [e]: t }), Object.assign(a, i(a)));
      }
      typeof a.lazy == `object` &&
        ((a.lazy[e] = void 0),
        Object.values(a.lazy).every((e) => e === void 0) && (a.lazy = void 0));
    })();
    return ((s[e] = l), l);
  },
  $t = new WeakMap();
function loadLazyRoute(e, t, n, i, a) {
  let o = n[e.id];
  if ((invariant(o, `No route found in manifest`), !e.lazy))
    return { lazyRoutePromise: void 0, lazyHandlerPromise: void 0 };
  if (typeof e.lazy == `function`) {
    let t = $t.get(o);
    if (t) return { lazyRoutePromise: t, lazyHandlerPromise: t };
    let n = (async () => {
      invariant(typeof e.lazy == `function`, `No lazy route function found`);
      let t = await e.lazy(),
        n = {};
      for (let e in t) {
        let i = t[e];
        if (i === void 0) continue;
        let a = isUnsupportedLazyRouteFunctionKey(e),
          s = o[e] !== void 0 && e !== `hasErrorBoundary`;
        a
          ? warning(
              !a,
              `Route property ` +
                e +
                ` is not a supported property to be returned from a lazy route function. This property will be ignored.`,
            )
          : s
            ? warning(
                !s,
                `Route "${o.id}" has a static property "${e}" defined but its lazy function is also returning a value for this property. The lazy route property "${e}" will be ignored.`,
              )
            : (n[e] = i);
      }
      (Object.assign(o, n), Object.assign(o, { ...i(o), lazy: void 0 }));
    })();
    return (
      $t.set(o, n),
      n.catch(() => {}),
      { lazyRoutePromise: n, lazyHandlerPromise: n }
    );
  }
  let s = Object.keys(e.lazy),
    c = [],
    l;
  for (let o of s) {
    if (a && a.includes(o)) continue;
    let s = loadLazyRouteProperty({
      key: o,
      route: e,
      manifest: n,
      mapRouteProperties: i,
    });
    s && (c.push(s), o === t && (l = s));
  }
  let u = c.length > 0 ? Promise.all(c).then(() => {}) : void 0;
  return (
    u?.catch(() => {}),
    l?.catch(() => {}),
    { lazyRoutePromise: u, lazyHandlerPromise: l }
  );
}
async function defaultDataStrategy(e) {
  let t = e.matches.filter((e) => e.shouldLoad),
    n = {};
  return (
    (await Promise.all(t.map((e) => e.resolve()))).forEach((e, i) => {
      n[t[i].route.id] = e;
    }),
    n
  );
}
async function defaultDataStrategyWithMiddleware(e) {
  return e.matches.some((e) => e.route.middleware)
    ? runClientMiddlewarePipeline(e, () => defaultDataStrategy(e))
    : defaultDataStrategy(e);
}
function runClientMiddlewarePipeline(e, t) {
  return runMiddlewarePipeline(
    e,
    t,
    (e) => {
      if (isRedirectResponse(e)) throw e;
      return e;
    },
    isDataStrategyResults,
    errorHandler,
  );
  function errorHandler(t, n, i) {
    if (i)
      return Promise.resolve(
        Object.assign(i.value, { [n]: { type: `error`, result: t } }),
      );
    {
      let { matches: i } = e,
        a = findNearestBoundary(
          i,
          i[
            Math.min(
              Math.max(
                i.findIndex((e) => e.route.id === n),
                0,
              ),
              Math.max(
                i.findIndex((e) => e.shouldCallHandler()),
                0,
              ),
            )
          ].route.id,
        ).route.id;
      return Promise.resolve({ [a]: { type: `error`, result: t } });
    }
  }
}
async function runMiddlewarePipeline(e, t, n, i, a) {
  let { matches: o, ...s } = e;
  return await callRouteMiddleware(
    s,
    o.flatMap((e) =>
      e.route.middleware ? e.route.middleware.map((t) => [e.route.id, t]) : [],
    ),
    t,
    n,
    i,
    a,
  );
}
async function callRouteMiddleware(e, t, n, i, a, o, s = 0) {
  let { request: c } = e;
  if (c.signal.aborted)
    throw c.signal.reason ?? Error(`Request aborted: ${c.method} ${c.url}`);
  let l = t[s];
  if (!l) return await n();
  let [u, d] = l,
    f,
    next = async () => {
      if (f) throw Error("You may only call `next()` once per middleware");
      try {
        return (
          (f = { value: await callRouteMiddleware(e, t, n, i, a, o, s + 1) }),
          f.value
        );
      } catch (e) {
        return ((f = { value: await o(e, u, f) }), f.value);
      }
    };
  try {
    let t = await d(e, next),
      n = t == null ? void 0 : i(t);
    return a(n)
      ? n
      : f
        ? (n ?? f.value)
        : ((f = { value: await next() }), f.value);
  } catch (e) {
    return await o(e, u, f);
  }
}
function getDataStrategyMatchLazyPromises(e, t, n, i, a) {
  let o = loadLazyRouteProperty({
      key: `middleware`,
      route: i.route,
      manifest: t,
      mapRouteProperties: e,
    }),
    s = loadLazyRoute(
      i.route,
      isMutationMethod(n.method) ? `action` : `loader`,
      t,
      e,
      a,
    );
  return {
    middleware: o,
    route: s.lazyRoutePromise,
    handler: s.lazyHandlerPromise,
  };
}
function getDataStrategyMatch(e, t, n, i, a, o, s, c, l, u = null, d) {
  let f = !1,
    p = getDataStrategyMatchLazyPromises(e, t, n, o, s);
  return {
    ...o,
    _lazyPromises: p,
    shouldLoad: l,
    shouldRevalidateArgs: u,
    shouldCallHandler(e) {
      return (
        (f = !0),
        u
          ? typeof d == `boolean`
            ? shouldRevalidateLoader(o, { ...u, defaultShouldRevalidate: d })
            : typeof e == `boolean`
              ? shouldRevalidateLoader(o, { ...u, defaultShouldRevalidate: e })
              : shouldRevalidateLoader(o, u)
          : l
      );
    },
    resolve(e) {
      let { lazy: t, loader: s, middleware: u } = o.route,
        d = f || l || (e && !isMutationMethod(n.method) && (t || s)),
        m = u && u.length > 0 && !s && !t;
      return d && (isMutationMethod(n.method) || !m)
        ? callLoaderOrAction({
            request: n,
            path: i,
            pattern: a,
            match: o,
            lazyHandlerPromise: p?.handler,
            lazyRoutePromise: p?.route,
            handlerOverride: e,
            scopedContext: c,
          })
        : Promise.resolve({ type: `data`, result: void 0 });
    },
  };
}
function getTargetedDataStrategyMatches(e, t, n, i, a, o, s, c, l = null) {
  return a.map((u) =>
    u.route.id === o.route.id
      ? getDataStrategyMatch(e, t, n, i, getRoutePattern(a), u, s, c, !0, l)
      : {
          ...u,
          shouldLoad: !1,
          shouldRevalidateArgs: l,
          shouldCallHandler: () => !1,
          _lazyPromises: getDataStrategyMatchLazyPromises(e, t, n, u, s),
          resolve: () => Promise.resolve({ type: `data`, result: void 0 }),
        },
  );
}
async function callDataStrategyImpl(e, t, n, i, a, o, s) {
  i.some((e) => e._lazyPromises?.middleware) &&
    (await Promise.all(i.map((e) => e._lazyPromises?.middleware)));
  let c = {
      request: t,
      url: createDataFunctionUrl(t, n),
      pattern: getRoutePattern(i),
      params: i[0].params,
      context: o,
      matches: i,
    },
    l = s
      ? () => {
          throw Error(
            "You cannot call `runClientMiddleware()` from a static handler `dataStrategy`. Middleware is run outside of `dataStrategy` during SSR in order to bubble up the Response.  You can enable middleware via the `respond` API in `query`/`queryRoute`",
          );
        }
      : (e) => {
          let t = c;
          return runClientMiddlewarePipeline(t, () =>
            e({
              ...t,
              fetcherKey: a,
              runClientMiddleware: () => {
                throw Error(
                  "Cannot call `runClientMiddleware()` from within an `runClientMiddleware` handler",
                );
              },
            }),
          );
        },
    u = await e({ ...c, fetcherKey: a, runClientMiddleware: l });
  try {
    await Promise.all(
      i.flatMap((e) => [e._lazyPromises?.handler, e._lazyPromises?.route]),
    );
  } catch {}
  return u;
}
async function callLoaderOrAction({
  request: e,
  path: t,
  pattern: n,
  match: i,
  lazyHandlerPromise: a,
  lazyRoutePromise: o,
  handlerOverride: s,
  scopedContext: c,
}) {
  let l,
    onReject,
    u = isMutationMethod(e.method),
    d = u ? `action` : `loader`,
    runHandler = (a) => {
      let o,
        l = new Promise((e, t) => (o = t));
      ((onReject = () => o()), e.signal.addEventListener(`abort`, onReject));
      let actualHandler = (o) =>
          typeof a == `function`
            ? a(
                {
                  request: e,
                  url: createDataFunctionUrl(e, t),
                  pattern: n,
                  params: i.params,
                  context: c,
                },
                ...(o === void 0 ? [] : [o]),
              )
            : Promise.reject(
                Error(
                  `You cannot call the handler for a route which defines a boolean "${d}" [routeId: ${i.route.id}]`,
                ),
              ),
        u = (async () => {
          try {
            return {
              type: `data`,
              result: await (s ? s((e) => actualHandler(e)) : actualHandler()),
            };
          } catch (e) {
            return { type: `error`, result: e };
          }
        })();
      return Promise.race([u, l]);
    };
  try {
    let t = u ? i.route.action : i.route.loader;
    if (a || o) {
      if (t) {
        let e,
          [n] = await Promise.all([
            runHandler(t).catch((t) => {
              e = t;
            }),
            a,
            o,
          ]);
        if (e !== void 0) throw e;
        l = n;
      } else {
        await a;
        let t = u ? i.route.action : i.route.loader;
        if (t) [l] = await Promise.all([runHandler(t), o]);
        else if (d === `action`) {
          let t = new URL(e.url),
            n = t.pathname + t.search;
          throw getInternalRouterError(405, {
            method: e.method,
            pathname: n,
            routeId: i.route.id,
          });
        } else return { type: `data`, result: void 0 };
      }
    } else if (t) l = await runHandler(t);
    else {
      let t = new URL(e.url);
      throw getInternalRouterError(404, { pathname: t.pathname + t.search });
    }
  } catch (e) {
    return { type: `error`, result: e };
  } finally {
    onReject && e.signal.removeEventListener(`abort`, onReject);
  }
  return l;
}
async function parseResponseBody(e) {
  let t = e.headers.get(`Content-Type`);
  return t && /\bapplication\/json\b/.test(t)
    ? e.body == null
      ? null
      : e.json()
    : e.text();
}
async function convertDataStrategyResultToDataResult(e) {
  let { result: t, type: n } = e;
  if (isResponse(t)) {
    let e;
    try {
      e = await parseResponseBody(t);
    } catch (e) {
      return { type: `error`, error: e };
    }
    return n === `error`
      ? {
          type: `error`,
          error: new ErrorResponseImpl(t.status, t.statusText, e),
          statusCode: t.status,
          headers: t.headers,
        }
      : { type: `data`, data: e, statusCode: t.status, headers: t.headers };
  }
  return n === `error`
    ? isDataWithResponseInit(t)
      ? t.data instanceof Error
        ? {
            type: `error`,
            error: t.data,
            statusCode: t.init?.status,
            headers: t.init?.headers ? new Headers(t.init.headers) : void 0,
          }
        : {
            type: `error`,
            error: dataWithResponseInitToErrorResponse(t),
            statusCode: isRouteErrorResponse(t) ? t.status : void 0,
            headers: t.init?.headers ? new Headers(t.init.headers) : void 0,
          }
      : {
          type: `error`,
          error: t,
          statusCode: isRouteErrorResponse(t) ? t.status : void 0,
        }
    : isDataWithResponseInit(t)
      ? {
          type: `data`,
          data: t.data,
          statusCode: t.init?.status,
          headers: t.init?.headers ? new Headers(t.init.headers) : void 0,
        }
      : { type: `data`, data: t };
}
function normalizeRelativeRoutingRedirectResponse(e, t, n, i, a) {
  let o = e.headers.get(`Location`);
  if (
    (invariant(
      o,
      `Redirects returned/thrown from loaders/actions must have a Location header`,
    ),
    !isAbsoluteUrl(o))
  ) {
    let s = i.slice(0, i.findIndex((e) => e.route.id === n) + 1);
    ((o = normalizeTo(new URL(t.url), s, a, o)), e.headers.set(`Location`, o));
  }
  return e;
}
var en = [
  `about:`,
  `blob:`,
  `chrome:`,
  `chrome-untrusted:`,
  `content:`,
  `data:`,
  `devtools:`,
  `file:`,
  `filesystem:`,
  `javascript:`,
];
function hasInvalidProtocol(e) {
  try {
    return en.includes(new URL(e).protocol);
  } catch {
    return !1;
  }
}
function normalizeRedirectLocation(e, t, n, i) {
  if (isAbsoluteUrl(e)) {
    let i = e,
      a = bt.test(i)
        ? new URL(normalizeProtocolRelativeUrl(i, t.protocol))
        : new URL(i);
    if (hasInvalidProtocol(a.toString()))
      throw Error(`Invalid redirect location`);
    let o = stripBasename(a.pathname, n) != null;
    if (a.origin === t.origin && o) return jt(a.pathname) + a.search + a.hash;
  }
  try {
    if (hasInvalidProtocol(i.createURL(e).toString()))
      throw Error(`Invalid redirect location`);
  } catch {}
  return e;
}
function createClientSideRequest(e, t, n, i) {
  let a = e.createURL(stripHashFromPath(t)).toString(),
    o = { signal: n };
  if (i && isMutationMethod(i.formMethod)) {
    let { formMethod: e, formEncType: t } = i;
    ((o.method = e.toUpperCase()),
      t === `application/json`
        ? ((o.headers = new Headers({ "Content-Type": t })),
          (o.body = JSON.stringify(i.json)))
        : (o.body =
            t === `text/plain`
              ? i.text
              : t === `application/x-www-form-urlencoded` && i.formData
                ? convertFormDataToSearchParams(i.formData)
                : i.formData));
  }
  return new Request(a, o);
}
function createDataFunctionUrl(e, t) {
  let n = new URL(e.url),
    i = typeof t == `string` ? parsePath(t) : t;
  if (((n.pathname = i.pathname || `/`), i.search)) {
    let e = new URLSearchParams(i.search),
      t = e.getAll(`index`);
    e.delete(`index`);
    for (let n of t.filter(Boolean)) e.append(`index`, n);
    n.search = e.size ? `?${e.toString()}` : ``;
  } else n.search = ``;
  return ((n.hash = i.hash || ``), n);
}
function convertFormDataToSearchParams(e) {
  let t = new URLSearchParams();
  for (let [n, i] of e.entries())
    t.append(n, typeof i == `string` ? i : i.name);
  return t;
}
function convertSearchParamsToFormData(e) {
  let t = new FormData();
  for (let [n, i] of e.entries()) t.append(n, i);
  return t;
}
function processRouteLoaderData(e, t, n, i = !1, a = !1) {
  let o = {},
    s = null,
    c,
    l = !1,
    u = {},
    d = n && isErrorResult(n[1]) ? n[1].error : void 0;
  return (
    e.forEach((n) => {
      if (!(n.route.id in t)) return;
      let f = n.route.id,
        p = t[f];
      if (
        (invariant(
          !isRedirectResult(p),
          `Cannot handle redirect results in processLoaderData`,
        ),
        isErrorResult(p))
      ) {
        let t = p.error;
        if ((d !== void 0 && ((t = d), (d = void 0)), (s ||= {}), a)) s[f] = t;
        else {
          let n = findNearestBoundary(e, f);
          s[n.route.id] ?? (s[n.route.id] = t);
        }
        (i || (o[f] = qt),
          l ||
            ((l = !0),
            (c = isRouteErrorResponse(p.error) ? p.error.status : 500)),
          p.headers && (u[f] = p.headers));
      } else
        ((o[f] = p.data),
          p.statusCode && p.statusCode !== 200 && !l && (c = p.statusCode),
          p.headers && (u[f] = p.headers));
    }),
    d !== void 0 && n && ((s = { [n[0]]: d }), n[2] && (o[n[2]] = void 0)),
    { loaderData: o, errors: s, statusCode: c || 200, loaderHeaders: u }
  );
}
function processLoaderData(e, t, n, i, a, o, s) {
  let { loaderData: c, errors: l } = processRouteLoaderData(t, n, i);
  return (
    a
      .filter((e) => !e.matches || e.matches.some((e) => e.shouldLoad))
      .forEach((t) => {
        let { key: n, match: i, controller: a } = t;
        if (a && a.signal.aborted) return;
        let c = o[n];
        if (
          (invariant(c, `Did not find corresponding fetcher result`),
          isErrorResult(c))
        ) {
          let t = findNearestBoundary(e.matches, i?.route.id);
          ((l && l[t.route.id]) || (l = { ...l, [t.route.id]: c.error }),
            s.delete(n));
        } else if (isRedirectResult(c))
          invariant(!1, `Unhandled fetcher revalidation redirect`);
        else {
          let e = getDoneFetcher(c.data);
          s.set(n, e);
        }
      }),
    { loaderData: c, errors: l }
  );
}
function mergeLoaderData(e, t, n, i) {
  let a = Object.entries(t)
    .filter(([, e]) => e !== qt)
    .reduce((e, [t, n]) => ((e[t] = n), e), {});
  for (let o of n) {
    let n = o.route.id;
    if (
      (!t.hasOwnProperty(n) &&
        e.hasOwnProperty(n) &&
        o.route.loader &&
        (a[n] = e[n]),
      i && i.hasOwnProperty(n))
    )
      break;
  }
  return a;
}
function getActionDataForCommit(e) {
  return e
    ? isErrorResult(e[1])
      ? { actionData: {} }
      : { actionData: { [e[0]]: e[1].data } }
    : {};
}
function findNearestBoundary(e, t) {
  return (
    (t ? e.slice(0, e.findIndex((e) => e.route.id === t) + 1) : [...e])
      .reverse()
      .find((e) => e.route.hasErrorBoundary === !0) || e[0]
  );
}
function getShortCircuitMatches(e) {
  let t =
    e.length === 1
      ? e[0]
      : e.find((e) => e.index || !e.path || e.path === `/`) || {
          id: `__shim-error-route__`,
        };
  return {
    matches: [{ params: {}, pathname: ``, pathnameBase: ``, route: t }],
    route: t,
  };
}
function getInternalRouterError(
  e,
  { pathname: t, routeId: n, method: i, type: a, message: o } = {},
) {
  let s = `Unknown Server Error`,
    c = `Unknown @remix-run/router error`;
  return (
    e === 400
      ? ((s = `Bad Request`),
        i && t && n
          ? (c = `You made a ${i} request to "${t}" but did not provide a \`loader\` for route "${n}", so there is no way to handle the request.`)
          : a === `invalid-body` && (c = `Unable to encode submission body`))
      : e === 403
        ? ((s = `Forbidden`), (c = `Route "${n}" does not match URL "${t}"`))
        : e === 404
          ? ((s = `Not Found`), (c = `No route matches URL "${t}"`))
          : e === 405 &&
            ((s = `Method Not Allowed`),
            i && t && n
              ? (c = `You made a ${i.toUpperCase()} request to "${t}" but did not provide an \`action\` for route "${n}", so there is no way to handle the request.`)
              : i && (c = `Invalid request method "${i.toUpperCase()}"`)),
    new ErrorResponseImpl(e || 500, s, Error(c), !0)
  );
}
function findRedirect(e) {
  let t = Object.entries(e);
  for (let e = t.length - 1; e >= 0; e--) {
    let [n, i] = t[e];
    if (isRedirectResult(i)) return { key: n, result: i };
  }
}
function stripHashFromPath(e) {
  return createPath({ ...(typeof e == `string` ? parsePath(e) : e), hash: `` });
}
function isHashChangeOnly(e, t) {
  return e.pathname !== t.pathname || e.search !== t.search
    ? !1
    : e.hash === ``
      ? t.hash !== ``
      : e.hash === t.hash || t.hash !== ``;
}
function dataWithResponseInitToErrorResponse(e) {
  return new ErrorResponseImpl(
    e.init?.status ?? 500,
    e.init?.statusText ?? `Internal Server Error`,
    e.data,
  );
}
function isDataStrategyResults(e) {
  return (
    typeof e == `object` &&
    !!e &&
    Object.entries(e).every(
      ([e, t]) => typeof e == `string` && isDataStrategyResult(t),
    )
  );
}
function isDataStrategyResult(e) {
  return (
    typeof e == `object` &&
    !!e &&
    `type` in e &&
    `result` in e &&
    (e.type === `data` || e.type === `error`)
  );
}
function isRedirectDataStrategyResult(e) {
  return isResponse(e.result) && Vt.has(e.result.status);
}
function isErrorResult(e) {
  return e.type === `error`;
}
function isRedirectResult(e) {
  return (e && e.type) === `redirect`;
}
function isDataWithResponseInit(e) {
  return (
    typeof e == `object` &&
    !!e &&
    `type` in e &&
    `data` in e &&
    `init` in e &&
    e.type === `DataWithResponseInit`
  );
}
function isResponse(e) {
  return (
    e != null &&
    typeof e.status == `number` &&
    typeof e.statusText == `string` &&
    typeof e.headers == `object` &&
    e.body !== void 0
  );
}
function isRedirectStatusCode(e) {
  return Vt.has(e);
}
function isRedirectResponse(e) {
  return (
    isResponse(e) && isRedirectStatusCode(e.status) && e.headers.has(`Location`)
  );
}
function isValidMethod(e) {
  return Bt.has(e.toUpperCase());
}
function isMutationMethod(e) {
  return Rt.has(e.toUpperCase());
}
function hasNakedIndexQuery(e) {
  return new URLSearchParams(e).getAll(`index`).some((e) => e === ``);
}
function getTargetMatch(e, t) {
  let n = typeof t == `string` ? parsePath(t).search : t.search;
  if (e[e.length - 1].route.index && hasNakedIndexQuery(n || ``))
    return e[e.length - 1];
  let i = getPathContributingMatches(e);
  return i[i.length - 1];
}
function getSubmissionFromNavigation(e) {
  let {
    formMethod: t,
    formAction: n,
    formEncType: i,
    text: a,
    formData: o,
    json: s,
  } = e;
  if (t && n && i) {
    if (a != null)
      return {
        formMethod: t,
        formAction: n,
        formEncType: i,
        formData: void 0,
        json: void 0,
        text: a,
      };
    if (o != null)
      return {
        formMethod: t,
        formAction: n,
        formEncType: i,
        formData: o,
        json: void 0,
        text: void 0,
      };
    if (s !== void 0)
      return {
        formMethod: t,
        formAction: n,
        formEncType: i,
        formData: void 0,
        json: s,
        text: void 0,
      };
  }
}
function getLoadingNavigation(e, t, n, i) {
  return i
    ? {
        state: `loading`,
        location: e,
        matches: t,
        historyAction: n,
        formMethod: i.formMethod,
        formAction: i.formAction,
        formEncType: i.formEncType,
        formData: i.formData,
        json: i.json,
        text: i.text,
      }
    : {
        state: `loading`,
        location: e,
        matches: t,
        historyAction: n,
        formMethod: void 0,
        formAction: void 0,
        formEncType: void 0,
        formData: void 0,
        json: void 0,
        text: void 0,
      };
}
function getSubmittingNavigation(e, t, n, i) {
  return {
    state: `submitting`,
    location: e,
    matches: t,
    historyAction: n,
    formMethod: i.formMethod,
    formAction: i.formAction,
    formEncType: i.formEncType,
    formData: i.formData,
    json: i.json,
    text: i.text,
  };
}
function getLoadingFetcher(e, t) {
  return e
    ? {
        state: `loading`,
        formMethod: e.formMethod,
        formAction: e.formAction,
        formEncType: e.formEncType,
        formData: e.formData,
        json: e.json,
        text: e.text,
        data: t,
      }
    : {
        state: `loading`,
        formMethod: void 0,
        formAction: void 0,
        formEncType: void 0,
        formData: void 0,
        json: void 0,
        text: void 0,
        data: t,
      };
}
function getSubmittingFetcher(e, t) {
  return {
    state: `submitting`,
    formMethod: e.formMethod,
    formAction: e.formAction,
    formEncType: e.formEncType,
    formData: e.formData,
    json: e.json,
    text: e.text,
    data: t ? t.data : void 0,
  };
}
function getDoneFetcher(e) {
  return {
    state: `idle`,
    formMethod: void 0,
    formAction: void 0,
    formEncType: void 0,
    formData: void 0,
    json: void 0,
    text: void 0,
    data: e,
  };
}
function restoreAppliedTransitions(e, t) {
  try {
    let n = e.sessionStorage.getItem(Kt);
    if (n) {
      let e = JSON.parse(n);
      for (let [n, i] of Object.entries(e || {}))
        i && Array.isArray(i) && t.set(n, new Set(i || []));
    }
  } catch {}
}
function persistAppliedTransitions(e, t) {
  if (t.size > 0) {
    let n = {};
    for (let [e, i] of t) n[e] = [...i];
    try {
      e.sessionStorage.setItem(Kt, JSON.stringify(n));
    } catch (e) {
      warning(
        !1,
        `Failed to save applied view transitions in sessionStorage (${e}).`,
      );
    }
  }
}
function createDeferred() {
  let resolve,
    reject,
    e = new Promise((t, n) => {
      ((resolve = async (n) => {
        t(n);
        try {
          await e;
        } catch {}
      }),
        (reject = async (t) => {
          n(t);
          try {
            await e;
          } catch {}
        }));
    });
  return { promise: e, resolve, reject };
}
var tn = l.createContext(null);
tn.displayName = `DataRouter`;
var nn = l.createContext(null);
nn.displayName = `DataRouterState`;
var rn = l.createContext(!1);
function useIsRSCRouterContext() {
  return l.useContext(rn);
}
var an = l.createContext({ isTransitioning: !1 });
an.displayName = `ViewTransition`;
var on = l.createContext(new Map());
on.displayName = `Fetchers`;
var sn = l.createContext(null);
sn.displayName = `Await`;
var X = l.createContext(null);
X.displayName = `Navigation`;
var ln = l.createContext(null);
ln.displayName = `Location`;
var Z = l.createContext({ outlet: null, matches: [], isDataRoute: !1 });
Z.displayName = `Route`;
var un = l.createContext(null);
un.displayName = `RouteError`;
var dn = `REACT_ROUTER_ERROR`,
  fn = `REDIRECT`,
  pn = `ROUTE_ERROR_RESPONSE`;
function decodeRedirectErrorDigest(e) {
  if (e.startsWith(`${dn}:${fn}:{`))
    try {
      let t = JSON.parse(e.slice(28));
      if (
        typeof t == `object` &&
        t &&
        typeof t.status == `number` &&
        typeof t.statusText == `string` &&
        typeof t.location == `string` &&
        typeof t.reloadDocument == `boolean` &&
        typeof t.replace == `boolean`
      )
        return t;
    } catch {}
}
function decodeRouteErrorResponseDigest(e) {
  if (e.startsWith(`${dn}:${pn}:{`))
    try {
      let t = JSON.parse(e.slice(40));
      if (
        typeof t == `object` &&
        t &&
        typeof t.status == `number` &&
        typeof t.statusText == `string`
      )
        return new ErrorResponseImpl(t.status, t.statusText, t.data);
    } catch {}
}
function useHref(e, { relative: t } = {}) {
  invariant(
    useInRouterContext(),
    `useHref() may be used only in the context of a <Router> component.`,
  );
  let { basename: n, navigator: i } = l.useContext(X),
    { hash: a, pathname: o, search: s } = useResolvedPath(e, { relative: t }),
    c = o;
  return (
    n !== `/` && (c = o === `/` ? n : joinPaths([n, o])),
    i.createHref({ pathname: c, search: s, hash: a })
  );
}
function useInRouterContext() {
  return l.useContext(ln) != null;
}
function useLocation$1() {
  return (
    invariant(
      useInRouterContext(),
      `useLocation() may be used only in the context of a <Router> component.`,
    ),
    l.useContext(ln).location
  );
}
t(useLocation$1, `useLocation`);
function useMatch(e) {
  invariant(
    useInRouterContext(),
    `useMatch() may be used only in the context of a <Router> component.`,
  );
  let { pathname: t } = useLocation$1();
  return l.useMemo(() => matchPath(e, decodePath(t)), [t, e]);
}
var mn = `You should call navigate() in a React.useEffect(), not when your component is first rendered.`;
function useIsomorphicLayoutEffect(e) {
  l.useContext(X).static || l.useLayoutEffect(e);
}
function useNavigate$2() {
  let { isDataRoute: e } = l.useContext(Z);
  return e ? useNavigateStable() : useNavigateUnstable();
}
t(useNavigate$2, `useNavigate`);
function useNavigateUnstable() {
  invariant(
    useInRouterContext(),
    `useNavigate() may be used only in the context of a <Router> component.`,
  );
  let e = l.useContext(tn),
    { basename: t, navigator: n } = l.useContext(X),
    { matches: i } = l.useContext(Z),
    { pathname: a } = useLocation$1(),
    o = JSON.stringify(getResolveToMatches(i)),
    s = l.useRef(!1);
  return (
    useIsomorphicLayoutEffect(() => {
      s.current = !0;
    }),
    l.useCallback(
      (i, c = {}) => {
        if ((warning(s.current, mn), !s.current)) return;
        if (typeof i == `number`) {
          n.go(i);
          return;
        }
        let l = resolveTo(i, JSON.parse(o), a, c.relative === `path`);
        (e == null &&
          t !== `/` &&
          (l.pathname = l.pathname === `/` ? t : joinPaths([t, l.pathname])),
          validateNavigationTarget(
            typeof i == `string` ? i : createPath(i),
            n.createHref(l),
            getNavigatorCurrentUrl(n),
            `reject`,
          ),
          (c.replace ? n.replace : n.push)(l, c.state, c));
      },
      [t, n, o, a, e],
    )
  );
}
var hn = l.createContext(null);
function useOutlet(e) {
  let t = l.useContext(Z).outlet;
  return l.useMemo(
    () => t && l.createElement(hn.Provider, { value: e }, t),
    [t, e],
  );
}
function useParams() {
  let { matches: e } = l.useContext(Z);
  return e[e.length - 1]?.params ?? {};
}
function useResolvedPath(e, { relative: t } = {}) {
  let { matches: n } = l.useContext(Z),
    { pathname: i } = useLocation$1(),
    a = JSON.stringify(getResolveToMatches(n));
  return l.useMemo(
    () => resolveTo(e, JSON.parse(a), i, t === `path`),
    [e, a, i, t],
  );
}
function useRoutes(e, t) {
  return useRoutesImpl(e, t);
}
function useRoutesImpl(e, t, n) {
  invariant(
    useInRouterContext(),
    `useRoutes() may be used only in the context of a <Router> component.`,
  );
  let { navigator: i } = l.useContext(X),
    { matches: a } = l.useContext(Z),
    o = a[a.length - 1],
    s = o ? o.params : {},
    c = o ? o.pathname : `/`,
    u = o ? o.pathnameBase : `/`,
    d = o && o.route;
  {
    let e = (d && d.path) || ``;
    warningOnce(
      c,
      !d || e.endsWith(`*`) || e.endsWith(`*?`),
      `You rendered descendant <Routes> (or called \`useRoutes()\`) at "${c}" (under <Route path="${e}">) but the parent route path has no trailing "*". This means if you navigate deeper, the parent won't match anymore and therefore the child routes will never render.

Please change the parent <Route path="${e}"> to <Route path="${e === `/` ? `*` : `${e}/*`}">.`,
    );
  }
  let f = useLocation$1(),
    p;
  if (t) {
    let e = typeof t == `string` ? parsePath(t) : t;
    (invariant(
      u === `/` || e.pathname?.startsWith(u),
      `When overriding the location using \`<Routes location>\` or \`useRoutes(routes, location)\`, the location pathname must begin with the portion of the URL pathname that was matched by all parent routes. The current pathname base is "${u}" but pathname "${e.pathname}" was given in the \`location\` prop.`,
    ),
      (p = e));
  } else p = f;
  let m = p.pathname || `/`,
    h = m;
  if (u !== `/`) {
    let e = u.replace(/^\//, ``).split(`/`);
    h = `/` + m.replace(/^\//, ``).split(`/`).slice(e.length).join(`/`);
  }
  let g =
    n && n.state.matches.length
      ? n.state.matches.map((e) =>
          Object.assign(e, { route: n.manifest[e.route.id] || e.route }),
        )
      : matchRoutes(e, { pathname: h });
  (warning(
    d || g != null,
    `No routes matched location "${p.pathname}${p.search}${p.hash}" `,
  ),
    warning(
      g == null ||
        g[g.length - 1].route.element !== void 0 ||
        g[g.length - 1].route.Component !== void 0 ||
        g[g.length - 1].route.lazy !== void 0,
      `Matched leaf route at location "${p.pathname}${p.search}${p.hash}" does not have an element or Component. This means it will render an <Outlet /> with a null value by default resulting in an "empty" page.`,
    ));
  let _ = _renderMatches(
    g &&
      g.map((e) =>
        Object.assign({}, e, {
          params: Object.assign({}, s, e.params),
          pathname: joinPaths([
            u,
            i.encodeLocation
              ? i.encodeLocation(
                  e.pathname
                    .replace(/%/g, `%25`)
                    .replace(/\?/g, `%3F`)
                    .replace(/#/g, `%23`),
                ).pathname
              : e.pathname,
          ]),
          pathnameBase:
            e.pathnameBase === `/`
              ? u
              : joinPaths([
                  u,
                  i.encodeLocation
                    ? i.encodeLocation(
                        e.pathnameBase
                          .replace(/%/g, `%25`)
                          .replace(/\?/g, `%3F`)
                          .replace(/#/g, `%23`),
                      ).pathname
                    : e.pathnameBase,
                ]),
        }),
      ),
    a,
    n,
  );
  return t && _
    ? l.createElement(
        ln.Provider,
        {
          value: {
            location: {
              pathname: `/`,
              search: ``,
              hash: ``,
              state: null,
              key: `default`,
              mask: void 0,
              ...p,
            },
            navigationType: `POP`,
          },
        },
        _,
      )
    : _;
}
function DefaultErrorComponent() {
  let e = useRouteError(),
    t = isRouteErrorResponse(e)
      ? `${e.status} ${e.statusText}`
      : e instanceof Error
        ? e.message
        : JSON.stringify(e),
    n = e instanceof Error ? e.stack : null,
    i = `rgba(200,200,200, 0.5)`,
    a = { padding: `0.5rem`, backgroundColor: i },
    o = { padding: `2px 4px`, backgroundColor: i },
    s = null;
  return (
    console.error(`Error handled by React Router default ErrorBoundary:`, e),
    (s = l.createElement(
      l.Fragment,
      null,
      l.createElement(`p`, null, `💿 Hey developer 👋`),
      l.createElement(
        `p`,
        null,
        `You can provide a way better UX than this when your app throws errors by providing your own `,
        l.createElement(`code`, { style: o }, `ErrorBoundary`),
        ` or`,
        ` `,
        l.createElement(`code`, { style: o }, `errorElement`),
        ` prop on your route.`,
      ),
    )),
    l.createElement(
      l.Fragment,
      null,
      l.createElement(`h2`, null, `Unexpected Application Error!`),
      l.createElement(`h3`, { style: { fontStyle: `italic` } }, t),
      n ? l.createElement(`pre`, { style: a }, n) : null,
      s,
    )
  );
}
var gn = l.createElement(DefaultErrorComponent, null),
  RenderErrorBoundary = class extends l.Component {
    constructor(e) {
      (super(e),
        (this.state = {
          location: e.location,
          revalidation: e.revalidation,
          error: e.error,
        }));
    }
    static getDerivedStateFromError(e) {
      return { error: e };
    }
    static getDerivedStateFromProps(e, t) {
      return t.location !== e.location ||
        (t.revalidation !== `idle` && e.revalidation === `idle`)
        ? { error: e.error, location: e.location, revalidation: e.revalidation }
        : {
            error: e.error === void 0 ? t.error : e.error,
            location: t.location,
            revalidation: e.revalidation || t.revalidation,
          };
    }
    componentDidCatch(e, t) {
      this.props.onError
        ? this.props.onError(e, t)
        : console.error(
            `React Router caught the following error during render`,
            e,
          );
    }
    render() {
      let e = this.state.error;
      if (
        this.context &&
        typeof e == `object` &&
        e &&
        `digest` in e &&
        typeof e.digest == `string`
      ) {
        let t = decodeRouteErrorResponseDigest(e.digest);
        t && (e = t);
      }
      let t =
        e === void 0
          ? this.props.children
          : l.createElement(
              Z.Provider,
              { value: this.props.routeContext },
              l.createElement(un.Provider, {
                value: e,
                children: this.props.component,
              }),
            );
      return this.context
        ? l.createElement(RSCErrorHandler, { error: e }, t)
        : t;
    }
  };
RenderErrorBoundary.contextType = rn;
var _n = new WeakMap();
function RSCErrorHandler({ children: e, error: t }) {
  let { basename: n, navigator: i } = l.useContext(X);
  if (
    typeof t == `object` &&
    t &&
    `digest` in t &&
    typeof t.digest == `string`
  ) {
    let e = decodeRedirectErrorDigest(t.digest);
    if (e) {
      let a = _n.get(t);
      if (a) throw a;
      let o = parseToInfo(e.location, n),
        s = o.absoluteURL || o.to;
      if (
        (validateNavigationTarget(
          e.location,
          s,
          getNavigatorCurrentUrl(i),
          `allow-explicit`,
        ),
        hasInvalidProtocol(s))
      )
        throw Error(`Invalid redirect location`);
      if (Nt && !_n.get(t)) {
        if (o.isExternal || e.reloadDocument) window.location.href = s;
        else {
          let n = Promise.resolve().then(() =>
            window.__reactRouterDataRouter.navigate(o.to, {
              replace: e.replace,
            }),
          );
          throw (_n.set(t, n), n);
        }
      }
      return l.createElement(`meta`, {
        httpEquiv: `refresh`,
        content: `0;url=${s}`,
      });
    }
  }
  return e;
}
function RenderedRoute({ routeContext: e, match: t, children: n }) {
  let i = l.useContext(tn);
  return (
    i &&
      i.static &&
      i.staticContext &&
      (t.route.errorElement || t.route.ErrorBoundary) &&
      (i.staticContext._deepestRenderedBoundaryId = t.route.id),
    l.createElement(Z.Provider, { value: e }, n)
  );
}
function _renderMatches(e, t = [], n) {
  let i = n?.state;
  if (e == null) {
    if (!i) return null;
    if (i.errors) e = i.matches;
    else if (t.length === 0 && !i.initialized && i.matches.length > 0)
      e = i.matches;
    else return null;
  }
  let a = e,
    o = i?.errors;
  if (o != null) {
    let e = a.findIndex((e) => e.route.id && o?.[e.route.id] !== void 0);
    (invariant(
      e >= 0,
      `Could not find a matching route for errors on route IDs: ${Object.keys(o).join(`,`)}`,
    ),
      (a = a.slice(0, Math.min(a.length, e + 1))));
  }
  let s = !1,
    c = -1;
  if (n && i) {
    s = i.renderFallback;
    for (let e = 0; e < a.length; e++) {
      let t = a[e];
      if (
        ((t.route.HydrateFallback || t.route.hydrateFallbackElement) && (c = e),
        t.route.id)
      ) {
        let { loaderData: e, errors: o } = i,
          l =
            t.route.loader &&
            !e.hasOwnProperty(t.route.id) &&
            (!o || o[t.route.id] === void 0);
        if (t.route.lazy || l) {
          (n.isStatic && (s = !0), (a = c >= 0 ? a.slice(0, c + 1) : [a[0]]));
          break;
        }
      }
    }
  }
  let u = n?.onError,
    d =
      i && u
        ? (e, t) => {
            u(e, {
              location: i.location,
              params: i.matches?.[0]?.params ?? {},
              pattern: getRoutePattern(i.matches),
              errorInfo: t,
            });
          }
        : void 0;
  return a.reduceRight((e, n, u) => {
    let f,
      p = !1,
      m = null,
      h = null;
    i &&
      ((f = o && n.route.id ? o[n.route.id] : void 0),
      (m = n.route.errorElement || gn),
      s &&
        (c < 0 && u === 0
          ? (warningOnce(
              `route-fallback`,
              !1,
              "No `HydrateFallback` element provided to render during initial hydration",
            ),
            (p = !0),
            (h = null))
          : c === u &&
            ((p = !0), (h = n.route.hydrateFallbackElement || null))));
    let g = t.concat(a.slice(0, u + 1)),
      getChildren = () => {
        let t;
        return (
          (t = f
            ? m
            : p
              ? h
              : n.route.Component
                ? l.createElement(n.route.Component, null)
                : n.route.element
                  ? n.route.element
                  : e),
          l.createElement(RenderedRoute, {
            match: n,
            routeContext: { outlet: e, matches: g, isDataRoute: i != null },
            children: t,
          })
        );
      };
    return i && (n.route.ErrorBoundary || n.route.errorElement || u === 0)
      ? l.createElement(RenderErrorBoundary, {
          location: i.location,
          revalidation: i.revalidation,
          component: m,
          error: f,
          children: getChildren(),
          routeContext: { outlet: null, matches: g, isDataRoute: !0 },
          onError: d,
        })
      : getChildren();
  }, null);
}
function getDataRouterConsoleError(e) {
  return `${e} must be used within a data router.  See https://reactrouter.com/en/main/routers/picking-a-router.`;
}
function useDataRouterContext(e) {
  let t = l.useContext(tn);
  return (invariant(t, getDataRouterConsoleError(e)), t);
}
function useDataRouterState(e) {
  let t = l.useContext(nn);
  return (invariant(t, getDataRouterConsoleError(e)), t);
}
function useRouteContext(e) {
  let t = l.useContext(Z);
  return (invariant(t, getDataRouterConsoleError(e)), t);
}
function useCurrentRouteId(e) {
  let t = useRouteContext(e),
    n = t.matches[t.matches.length - 1];
  return (
    invariant(
      n.route.id,
      `${e} can only be used on routes that contain a unique "id"`,
    ),
    n.route.id
  );
}
function useRouteId() {
  return useCurrentRouteId(`useRouteId`);
}
function useRouteError() {
  let e = l.useContext(un),
    t = useDataRouterState(`useRouteError`),
    n = useCurrentRouteId(`useRouteError`);
  return e === void 0 ? t.errors?.[n] : e;
}
var vn = 0;
function useBlocker(e) {
  let { router: t, basename: n } = useDataRouterContext(`useBlocker`),
    i = useDataRouterState(`useBlocker`),
    [a, o] = l.useState(``),
    s = l.useCallback(
      (t) => {
        if (typeof e != `function`) return !!e;
        if (n === `/`) return e(t);
        let { currentLocation: i, nextLocation: a, historyAction: o } = t;
        return e({
          currentLocation: {
            ...i,
            pathname: stripBasename(i.pathname, n) || i.pathname,
          },
          nextLocation: {
            ...a,
            pathname: stripBasename(a.pathname, n) || a.pathname,
          },
          historyAction: o,
        });
      },
      [n, e],
    );
  return (
    l.useEffect(() => {
      let e = String(++vn);
      return (o(e), () => t.deleteBlocker(e));
    }, [t]),
    l.useEffect(() => {
      a !== `` && t.getBlocker(a, s);
    }, [t, a, s]),
    a && i.blockers.has(a) ? i.blockers.get(a) : Gt
  );
}
function useNavigateStable() {
  let { router: e } = useDataRouterContext(`useNavigate`),
    t = useCurrentRouteId(`useNavigate`),
    n = l.useRef(!1);
  return (
    useIsomorphicLayoutEffect(() => {
      n.current = !0;
    }),
    l.useCallback(
      async (i, a = {}) => {
        (warning(n.current, mn),
          n.current &&
            (typeof i == `number`
              ? await e.navigate(i)
              : await e.navigate(i, { fromRouteId: t, ...a })));
      },
      [e, t],
    )
  );
}
var yn = {};
function warningOnce(e, t, n) {
  !t && !yn[e] && ((yn[e] = !0), warning(!1, n));
}
var bn = {};
function warnOnce(e, t) {
  !e && !bn[t] && ((bn[t] = !0), console.warn(t));
}
var xn = l.useOptimistic,
  stableUseOptimisticSetter = () => void 0;
function useOptimisticSafe(e) {
  return xn ? xn(e) : [e, stableUseOptimisticSetter];
}
function mapRouteProperties(e) {
  let t = {
    hasErrorBoundary:
      e.hasErrorBoundary || e.ErrorBoundary != null || e.errorElement != null,
  };
  return (
    e.Component &&
      (e.element &&
        warning(
          !1,
          "You should not include both `Component` and `element` on your route - `Component` will be used.",
        ),
      Object.assign(t, {
        element: l.createElement(e.Component),
        Component: void 0,
      })),
    e.HydrateFallback &&
      (e.hydrateFallbackElement &&
        warning(
          !1,
          "You should not include both `HydrateFallback` and `hydrateFallbackElement` on your route - `HydrateFallback` will be used.",
        ),
      Object.assign(t, {
        hydrateFallbackElement: l.createElement(e.HydrateFallback),
        HydrateFallback: void 0,
      })),
    e.ErrorBoundary &&
      (e.errorElement &&
        warning(
          !1,
          "You should not include both `ErrorBoundary` and `errorElement` on your route - `ErrorBoundary` will be used.",
        ),
      Object.assign(t, {
        errorElement: l.createElement(e.ErrorBoundary),
        ErrorBoundary: void 0,
      })),
    t
  );
}
var Sn = [`HydrateFallback`, `hydrateFallbackElement`],
  Deferred = class {
    constructor() {
      ((this.status = `pending`),
        (this.promise = new Promise((e, t) => {
          ((this.resolve = (t) => {
            this.status === `pending` && ((this.status = `resolved`), e(t));
          }),
            (this.reject = (e) => {
              this.status === `pending` && ((this.status = `rejected`), t(e));
            }));
        })));
    }
  };
function RouterProvider({
  router: e,
  flushSync: t,
  onError: n,
  useTransitions: i,
}) {
  i = useIsRSCRouterContext() || i;
  let [a, o] = l.useState(e.state),
    [s, c] = useOptimisticSafe(a),
    [u, d] = l.useState(),
    [f, p] = l.useState({ isTransitioning: !1 }),
    [m, h] = l.useState(),
    [g, _] = l.useState(),
    [v, y] = l.useState(),
    b = l.useRef(new Map()),
    x = l.useCallback(
      (
        a,
        {
          deletedFetchers: s,
          newErrors: u,
          flushSync: f,
          viewTransitionOpts: v,
        },
      ) => {
        (u &&
          n &&
          Object.values(u).forEach((e) =>
            n(e, {
              location: a.location,
              params: a.matches[0]?.params ?? {},
              pattern: getRoutePattern(a.matches),
            }),
          ),
          a.fetchers.forEach((e, t) => {
            e.data !== void 0 && b.current.set(t, e.data);
          }),
          s.forEach((e) => b.current.delete(e)),
          warnOnce(
            f === !1 || t != null,
            'You provided the `flushSync` option to a router update, but you are not using the `<RouterProvider>` from `react-router/dom` so `ReactDOM.flushSync()` is unavailable.  Please update your app to `import { RouterProvider } from "react-router/dom"` and ensure you have `react-dom` installed as a dependency to use the `flushSync` option.',
          ));
        let x =
          e.window != null &&
          e.window.document != null &&
          typeof e.window.document.startViewTransition == `function`;
        if (
          (warnOnce(
            v == null || x,
            "You provided the `viewTransition` option to a router update, but you do not appear to be running in a DOM environment as `window.startViewTransition` is not available.",
          ),
          !v || !x)
        )
          t && f
            ? t(() => o(a))
            : i === !1
              ? o(a)
              : l.startTransition(() => {
                  (i === !0 && c((e) => getOptimisticRouterState(e, a)), o(a));
                });
        else if (t && f) {
          t(() => {
            (g && (m?.resolve(), g.skipTransition()),
              p({
                isTransitioning: !0,
                flushSync: !0,
                currentLocation: v.currentLocation,
                nextLocation: v.nextLocation,
              }));
          });
          let n = e.window.document.startViewTransition(() => {
            t(() => o(a));
          });
          (n.finished.finally(() => {
            t(() => {
              (h(void 0), _(void 0), d(void 0), p({ isTransitioning: !1 }));
            });
          }),
            t(() => _(n)));
        } else
          g
            ? (m?.resolve(),
              g.skipTransition(),
              y({
                state: a,
                currentLocation: v.currentLocation,
                nextLocation: v.nextLocation,
              }))
            : (d(a),
              p({
                isTransitioning: !0,
                flushSync: !1,
                currentLocation: v.currentLocation,
                nextLocation: v.nextLocation,
              }));
      },
      [e.window, t, g, m, i, c, n],
    );
  (l.useLayoutEffect(() => e.subscribe(x), [e, x]),
    l.useEffect(() => {
      f.isTransitioning && !f.flushSync && h(new Deferred());
    }, [f]),
    l.useEffect(() => {
      if (m && u && e.window) {
        let t = u,
          n = m.promise,
          a = e.window.document.startViewTransition(async () => {
            (i === !1
              ? o(t)
              : l.startTransition(() => {
                  (i === !0 && c((e) => getOptimisticRouterState(e, t)), o(t));
                }),
              await n);
          });
        (a.finished.finally(() => {
          (h(void 0), _(void 0), d(void 0), p({ isTransitioning: !1 }));
        }),
          _(a));
      }
    }, [u, m, e.window, i, c]),
    l.useEffect(() => {
      m && u && s.location.key === u.location.key && m.resolve();
    }, [m, g, s.location, u]),
    l.useEffect(() => {
      !f.isTransitioning &&
        v &&
        (d(v.state),
        p({
          isTransitioning: !0,
          flushSync: !1,
          currentLocation: v.currentLocation,
          nextLocation: v.nextLocation,
        }),
        y(void 0));
    }, [f.isTransitioning, v]));
  let S = l.useMemo(
      () => ({
        createHref: e.createHref,
        createURL: e.createURL,
        encodeLocation: e.encodeLocation,
        go: (t) => e.navigate(t),
        push: (t, n, i) =>
          e.navigate(t, {
            state: n,
            preventScrollReset: i?.preventScrollReset,
          }),
        replace: (t, n, i) =>
          e.navigate(t, {
            replace: !0,
            state: n,
            preventScrollReset: i?.preventScrollReset,
          }),
      }),
      [e],
    ),
    C = e.basename || `/`,
    w = l.useMemo(
      () => ({ router: e, navigator: S, static: !1, basename: C, onError: n }),
      [e, S, C, n],
    );
  return l.createElement(
    l.Fragment,
    null,
    l.createElement(
      tn.Provider,
      { value: w },
      l.createElement(
        nn.Provider,
        { value: s },
        l.createElement(
          on.Provider,
          { value: b.current },
          l.createElement(
            an.Provider,
            { value: f },
            l.createElement(
              Router,
              {
                basename: C,
                location: s.location,
                navigationType: s.historyAction,
                navigator: S,
                useTransitions: i,
              },
              l.createElement(Cn, {
                routes: e.routes,
                manifest: e.manifest,
                future: e.future,
                state: s,
                isStatic: !1,
                onError: n,
              }),
            ),
          ),
        ),
      ),
    ),
    null,
  );
}
function getOptimisticRouterState(e, t) {
  return {
    ...e,
    navigation: t.navigation.state === `idle` ? e.navigation : t.navigation,
    revalidation: t.revalidation === `idle` ? e.revalidation : t.revalidation,
    actionData:
      t.navigation.state === `submitting` ? e.actionData : t.actionData,
    fetchers: t.fetchers,
  };
}
var Cn = l.memo(DataRoutes2);
function DataRoutes2({
  routes: e,
  manifest: t,
  future: n,
  state: i,
  isStatic: a,
  onError: o,
}) {
  return useRoutesImpl(e, void 0, {
    manifest: t,
    state: i,
    isStatic: a,
    onError: o,
    future: n,
  });
}
function Navigate({ to: e, replace: t, state: n, relative: i }) {
  invariant(
    useInRouterContext(),
    `<Navigate> may be used only in the context of a <Router> component.`,
  );
  let { static: a, navigator: o } = l.useContext(X);
  warning(
    !a,
    `<Navigate> must not be used on the initial render in a <StaticRouter>. This is a no-op, but you should modify your code so the <Navigate> is only ever rendered in response to some user interaction or state change.`,
  );
  let { matches: s } = l.useContext(Z),
    { pathname: c } = useLocation$1(),
    u = useNavigate$2(),
    d = resolveTo(e, getResolveToMatches(s), c, i === `path`);
  validateNavigationTarget(
    typeof e == `string` ? e : createPath(e),
    o.createHref(d),
    getNavigatorCurrentUrl(o),
    `reject`,
  );
  let f = JSON.stringify(d);
  return (
    l.useEffect(() => {
      u(JSON.parse(f), { replace: t, state: n, relative: i });
    }, [u, f, i, t, n]),
    null
  );
}
function Outlet(e) {
  return useOutlet(e.context);
}
function Route(e) {
  invariant(
    !1,
    `A <Route> is only ever to be used as the child of <Routes> element, never rendered directly. Please wrap your <Route> in a <Routes>.`,
  );
}
function Router({
  basename: e = `/`,
  children: t = null,
  location: n,
  navigationType: i = `POP`,
  navigator: a,
  static: o = !1,
  useTransitions: s,
}) {
  invariant(
    !useInRouterContext(),
    `You cannot render a <Router> inside another <Router>. You should never have more than one in your app.`,
  );
  let c = e.replace(/^\/*/, `/`),
    u = l.useMemo(
      () => ({
        basename: c,
        navigator: a,
        static: o,
        useTransitions: s,
        future: {},
      }),
      [c, a, o, s],
    );
  typeof n == `string` && (n = parsePath(n));
  let {
      pathname: d = `/`,
      search: f = ``,
      hash: p = ``,
      state: m = null,
      key: h = `default`,
      mask: g,
    } = n,
    _ = l.useMemo(() => {
      let e = stripBasename(d, c);
      return e == null
        ? null
        : {
            location: {
              pathname: e,
              search: f,
              hash: p,
              state: m,
              key: h,
              mask: g,
            },
            navigationType: i,
          };
    }, [c, d, f, p, m, h, i, g]);
  return (
    warning(
      _ != null,
      `<Router basename="${c}"> is not able to match the URL "${d}${f}${p}" because it does not start with the basename, so the <Router> won't render anything.`,
    ),
    _ == null
      ? null
      : l.createElement(
          X.Provider,
          { value: u },
          l.createElement(ln.Provider, { children: t, value: _ }),
        )
  );
}
function Routes({ children: e, location: t }) {
  return useRoutes(createRoutesFromChildren(e), t);
}
l.Component;
function createRoutesFromChildren(e, t = []) {
  let n = [];
  return (
    l.Children.forEach(e, (e, i) => {
      if (!l.isValidElement(e)) return;
      let a = [...t, i];
      if (e.type === l.Fragment) {
        n.push.apply(n, createRoutesFromChildren(e.props.children, a));
        return;
      }
      (invariant(
        e.type === Route,
        `[${typeof e.type == `string` ? e.type : e.type.name}] is not a <Route> component. All component children of <Routes> must be a <Route> or <React.Fragment>`,
      ),
        invariant(
          !e.props.index || !e.props.children,
          `An index route cannot have child routes.`,
        ));
      let o = {
        id: e.props.id || a.join(`-`),
        caseSensitive: e.props.caseSensitive,
        element: e.props.element,
        Component: e.props.Component,
        index: e.props.index,
        path: e.props.path,
        middleware: e.props.middleware,
        loader: e.props.loader,
        action: e.props.action,
        hydrateFallbackElement: e.props.hydrateFallbackElement,
        HydrateFallback: e.props.HydrateFallback,
        errorElement: e.props.errorElement,
        ErrorBoundary: e.props.ErrorBoundary,
        hasErrorBoundary:
          e.props.hasErrorBoundary === !0 ||
          e.props.ErrorBoundary != null ||
          e.props.errorElement != null,
        shouldRevalidate: e.props.shouldRevalidate,
        handle: e.props.handle,
        lazy: e.props.lazy,
      };
      (e.props.children &&
        (o.children = createRoutesFromChildren(e.props.children, a)),
        n.push(o));
    }),
    n
  );
}
var wn = `get`,
  Tn = `application/x-www-form-urlencoded`;
function isHtmlElement(e) {
  return typeof HTMLElement < `u` && e instanceof HTMLElement;
}
function isButtonElement$1(e) {
  return isHtmlElement(e) && e.tagName.toLowerCase() === `button`;
}
t(isButtonElement$1, `isButtonElement`);
function isFormElement(e) {
  return isHtmlElement(e) && e.tagName.toLowerCase() === `form`;
}
function isInputElement$1(e) {
  return isHtmlElement(e) && e.tagName.toLowerCase() === `input`;
}
t(isInputElement$1, `isInputElement`);
function isModifiedEvent(e) {
  return !!(e.metaKey || e.altKey || e.ctrlKey || e.shiftKey);
}
function shouldProcessLinkClick(e, t) {
  return e.button === 0 && (!t || t === `_self`) && !isModifiedEvent(e);
}
function createSearchParams(e = ``) {
  return new URLSearchParams(
    typeof e == `string` || Array.isArray(e) || e instanceof URLSearchParams
      ? e
      : Object.keys(e).reduce((t, n) => {
          let i = e[n];
          return t.concat(Array.isArray(i) ? i.map((e) => [n, e]) : [[n, i]]);
        }, []),
  );
}
function getSearchParamsForLocation(e, t) {
  let n = createSearchParams(e);
  return (
    t &&
      t.forEach((e, i) => {
        n.has(i) ||
          t.getAll(i).forEach((e) => {
            n.append(i, e);
          });
      }),
    n
  );
}
var En = null;
function isFormDataSubmitterSupported() {
  if (En === null)
    try {
      (new FormData(document.createElement(`form`), 0), (En = !1));
    } catch {
      En = !0;
    }
  return En;
}
var Dn = new Set([
  `application/x-www-form-urlencoded`,
  `multipart/form-data`,
  `text/plain`,
]);
function getFormEncType(e) {
  return e != null && !Dn.has(e)
    ? (warning(
        !1,
        `"${e}" is not a valid \`encType\` for \`<Form>\`/\`<fetcher.Form>\` and will default to "${Tn}"`,
      ),
      null)
    : e;
}
function getFormSubmissionInfo(e, t) {
  let n, i, a, o, s;
  if (isFormElement(e)) {
    let s = e.getAttribute(`action`);
    ((i = s ? stripBasename(s, t) : null),
      (n = e.getAttribute(`method`) || wn),
      (a = getFormEncType(e.getAttribute(`enctype`)) || Tn),
      (o = new FormData(e)));
  } else if (
    isButtonElement$1(e) ||
    (isInputElement$1(e) && (e.type === `submit` || e.type === `image`))
  ) {
    let s = e.form;
    if (s == null)
      throw Error(
        `Cannot submit a <button> or <input type="submit"> without a <form>`,
      );
    let c = e.getAttribute(`formaction`) || s.getAttribute(`action`);
    if (
      ((i = c ? stripBasename(c, t) : null),
      (n = e.getAttribute(`formmethod`) || s.getAttribute(`method`) || wn),
      (a =
        getFormEncType(e.getAttribute(`formenctype`)) ||
        getFormEncType(s.getAttribute(`enctype`)) ||
        Tn),
      (o = new FormData(s, e)),
      !isFormDataSubmitterSupported())
    ) {
      let { name: t, type: n, value: i } = e;
      if (n === `image`) {
        let e = t ? `${t}.` : ``;
        (o.append(`${e}x`, `0`), o.append(`${e}y`, `0`));
      } else t && o.append(t, i);
    }
  } else if (isHtmlElement(e))
    throw Error(
      `Cannot submit element that is not <form>, <button>, or <input type="submit|image">`,
    );
  else ((n = wn), (i = null), (a = Tn), (s = e));
  return (
    o && a === `text/plain` && ((s = o), (o = void 0)),
    { action: i, method: n.toLowerCase(), encType: a, formData: o, body: s }
  );
}
Object.getOwnPropertyNames(Object.prototype).sort().join(`\0`);
function invariant2(e, t) {
  if (e === !1 || e == null) throw Error(t);
}
function singleFetchUrl(e, t, n, i) {
  let a =
    typeof e == `string`
      ? new URL(
          e,
          typeof window > `u`
            ? `server://singlefetch/`
            : window.location.origin,
        )
      : e;
  return (
    (a.pathname = n
      ? a.pathname.endsWith(`/`)
        ? `${a.pathname}_.${i}`
        : `${a.pathname}.${i}`
      : a.pathname === `/`
        ? `_root.${i}`
        : t && stripBasename(a.pathname, t) === `/`
          ? `${removeTrailingSlash(t)}/_root.${i}`
          : `${removeTrailingSlash(a.pathname)}.${i}`),
    a
  );
}
async function loadRouteModule(e, t) {
  if (e.id in t) return t[e.id];
  try {
    let n = await import(e.module);
    return ((t[e.id] = n), n);
  } catch (t) {
    return (
      console.error(
        `Error loading route module \`${e.module}\`, reloading page...`,
      ),
      console.error(t),
      window.__reactRouterContext && window.__reactRouterContext.isSpaMode,
      window.location.reload(),
      new Promise(() => {})
    );
  }
}
function isPageLinkDescriptor(e) {
  return e != null && typeof e.page == `string`;
}
function isHtmlLinkDescriptor(e) {
  return e == null
    ? !1
    : e.href == null
      ? e.rel === `preload` &&
        typeof e.imageSrcSet == `string` &&
        typeof e.imageSizes == `string`
      : typeof e.rel == `string` && typeof e.href == `string`;
}
async function getKeyedPrefetchLinks(e, t, n) {
  return dedupeLinkDescriptors(
    (
      await Promise.all(
        e.map(async (e) => {
          let i = t.routes[e.route.id];
          if (i) {
            let e = await loadRouteModule(i, n);
            return e.links ? e.links() : [];
          }
          return [];
        }),
      )
    )
      .flat(1)
      .filter(isHtmlLinkDescriptor)
      .filter((e) => e.rel === `stylesheet` || e.rel === `preload`)
      .map((e) =>
        e.rel === `stylesheet`
          ? { ...e, rel: `prefetch`, as: `style` }
          : { ...e, rel: `prefetch` },
      ),
  );
}
function getNewMatchesForLinks(e, t, n, i, a, o) {
  let isNew = (e, t) => !n[t] || e.route.id !== n[t].route.id,
    matchPathChanged = (e, t) =>
      n[t].pathname !== e.pathname ||
      (n[t].route.path?.endsWith(`*`) && n[t].params[`*`] !== e.params[`*`]);
  return o === `assets`
    ? t.filter((e, t) => isNew(e, t) || matchPathChanged(e, t))
    : o === `data`
      ? t.filter((t, o) => {
          let s = i.routes[t.route.id];
          if (!s || !s.hasLoader) return !1;
          if (isNew(t, o) || matchPathChanged(t, o)) return !0;
          if (t.route.shouldRevalidate) {
            let i = t.route.shouldRevalidate({
              currentUrl: new URL(
                a.pathname + a.search + a.hash,
                window.origin,
              ),
              currentParams: n[0]?.params || {},
              nextUrl: new URL(e, window.origin),
              nextParams: t.params,
              defaultShouldRevalidate: !0,
            });
            if (typeof i == `boolean`) return i;
          }
          return !0;
        })
      : [];
}
function getModuleLinkHrefs(e, t, { includeHydrateFallback: n } = {}) {
  return dedupeHrefs(
    e
      .map((e) => {
        let i = t.routes[e.route.id];
        if (!i) return [];
        let a = [i.module];
        return (
          i.clientActionModule && (a = a.concat(i.clientActionModule)),
          i.clientLoaderModule && (a = a.concat(i.clientLoaderModule)),
          n &&
            i.hydrateFallbackModule &&
            (a = a.concat(i.hydrateFallbackModule)),
          i.imports && (a = a.concat(i.imports)),
          a
        );
      })
      .flat(1),
  );
}
function dedupeHrefs(e) {
  return [...new Set(e)];
}
function sortKeys(e) {
  let t = {},
    n = Object.keys(e).sort();
  for (let i of n) t[i] = e[i];
  return t;
}
function dedupeLinkDescriptors(e, t) {
  let n = new Set(),
    i = new Set(t);
  return e.reduce((e, a) => {
    if (
      t &&
      !isPageLinkDescriptor(a) &&
      a.as === `script` &&
      a.href &&
      i.has(a.href)
    )
      return e;
    let o = JSON.stringify(sortKeys(a));
    return (n.has(o) || (n.add(o), e.push({ key: o, link: a })), e);
  }, []);
}
function useDataRouterContext2() {
  let e = l.useContext(tn);
  return (
    invariant2(
      e,
      `You must render this element inside a <DataRouterContext.Provider> element`,
    ),
    e
  );
}
function useDataRouterStateContext() {
  let e = l.useContext(nn);
  return (
    invariant2(
      e,
      `You must render this element inside a <DataRouterStateContext.Provider> element`,
    ),
    e
  );
}
var On = l.createContext(void 0);
On.displayName = `FrameworkContext`;
function useFrameworkContext() {
  let e = l.useContext(On);
  return (
    invariant2(
      e,
      `You must render this element inside a <HydratedRouter> element`,
    ),
    e
  );
}
function usePrefetchBehavior(e, t) {
  let n = l.useContext(On),
    [i, a] = l.useState(!1),
    [o, s] = l.useState(!1),
    {
      onFocus: c,
      onBlur: u,
      onMouseEnter: d,
      onMouseLeave: f,
      onTouchStart: p,
    } = t,
    m = l.useRef(null);
  (l.useEffect(() => {
    if ((e === `render` && s(!0), e === `viewport`)) {
      let callback = (e) => {
          e.forEach((e) => {
            s(e.isIntersecting);
          });
        },
        e = new IntersectionObserver(callback, { threshold: 0.5 });
      return (
        m.current && e.observe(m.current),
        () => {
          e.disconnect();
        }
      );
    }
  }, [e]),
    l.useEffect(() => {
      if (i) {
        let e = setTimeout(() => {
          s(!0);
        }, 100);
        return () => {
          clearTimeout(e);
        };
      }
    }, [i]));
  let setIntent = () => {
      a(!0);
    },
    cancelIntent = () => {
      (a(!1), s(!1));
    };
  return n
    ? e === `intent`
      ? [
          o,
          m,
          {
            onFocus: composeEventHandlers(c, setIntent),
            onBlur: composeEventHandlers(u, cancelIntent),
            onMouseEnter: composeEventHandlers(d, setIntent),
            onMouseLeave: composeEventHandlers(f, cancelIntent),
            onTouchStart: composeEventHandlers(p, setIntent),
          },
        ]
      : [o, m, {}]
    : [!1, m, {}];
}
function composeEventHandlers(e, t) {
  return (n) => {
    (e && e(n), n.defaultPrevented || t(n));
  };
}
function PrefetchPageLinks({ page: e, ...t }) {
  let n = useIsRSCRouterContext(),
    { nonce: i } = useFrameworkContext(),
    { router: a } = useDataRouterContext2(),
    o = l.useMemo(
      () => matchRoutes(a.routes, e, a.basename),
      [a.routes, e, a.basename],
    );
  return o
    ? (t.nonce == null && i && (t = { ...t, nonce: i }),
      n
        ? l.createElement(RSCPrefetchPageLinksImpl, {
            page: e,
            matches: o,
            ...t,
          })
        : l.createElement(PrefetchPageLinksImpl, { page: e, matches: o, ...t }))
    : null;
}
function useKeyedPrefetchLinks(e) {
  let { manifest: t, routeModules: n } = useFrameworkContext(),
    [i, a] = l.useState([]);
  return (
    l.useEffect(() => {
      let i = !1;
      return (
        getKeyedPrefetchLinks(e, t, n).then((e) => {
          i || a(e);
        }),
        () => {
          i = !0;
        }
      );
    }, [e, t, n]),
    i
  );
}
function RSCPrefetchPageLinksImpl({ page: e, matches: t, ...n }) {
  let i = useLocation$1(),
    { future: a } = useFrameworkContext(),
    { basename: o } = useDataRouterContext2(),
    s = l.useMemo(() => {
      if (e === i.pathname + i.search + i.hash) return [];
      let n = singleFetchUrl(e, o, a.v8_trailingSlashAwareDataRequests, `rsc`),
        s = !1,
        c = [];
      for (let e of t)
        typeof e.route.shouldRevalidate == `function`
          ? (s = !0)
          : c.push(e.route.id);
      return (
        s && c.length > 0 && n.searchParams.set(`_routes`, c.join(`,`)),
        [n.pathname + n.search]
      );
    }, [o, a.v8_trailingSlashAwareDataRequests, e, i, t]);
  return l.createElement(
    l.Fragment,
    null,
    s.map((e) =>
      l.createElement(`link`, {
        key: e,
        rel: `prefetch`,
        as: `fetch`,
        href: e,
        ...n,
      }),
    ),
  );
}
function PrefetchPageLinksImpl({ page: e, matches: t, ...n }) {
  let i = useLocation$1(),
    { future: a, manifest: o, routeModules: s } = useFrameworkContext(),
    { basename: c } = useDataRouterContext2(),
    { loaderData: u, matches: d } = useDataRouterStateContext(),
    f = l.useMemo(
      () => getNewMatchesForLinks(e, t, d, o, i, `data`),
      [e, t, d, o, i],
    ),
    p = l.useMemo(
      () => getNewMatchesForLinks(e, t, d, o, i, `assets`),
      [e, t, d, o, i],
    ),
    m = l.useMemo(() => {
      if (e === i.pathname + i.search + i.hash) return [];
      let n = new Set(),
        l = !1;
      if (
        (t.forEach((e) => {
          let t = o.routes[e.route.id];
          t &&
            t.hasLoader &&
            ((!f.some((t) => t.route.id === e.route.id) &&
              e.route.id in u &&
              s[e.route.id]?.shouldRevalidate) ||
            t.hasClientLoader
              ? (l = !0)
              : n.add(e.route.id));
        }),
        n.size === 0)
      )
        return [];
      let d = singleFetchUrl(e, c, a.v8_trailingSlashAwareDataRequests, `data`);
      return (
        l &&
          n.size > 0 &&
          d.searchParams.set(
            `_routes`,
            t
              .filter((e) => n.has(e.route.id))
              .map((e) => e.route.id)
              .join(`,`),
          ),
        [d.pathname + d.search]
      );
    }, [c, a.v8_trailingSlashAwareDataRequests, u, i, o, f, t, e, s]),
    h = l.useMemo(() => getModuleLinkHrefs(p, o), [p, o]),
    g = useKeyedPrefetchLinks(p);
  return l.createElement(
    l.Fragment,
    null,
    m.map((e) =>
      l.createElement(`link`, {
        key: e,
        rel: `prefetch`,
        as: `fetch`,
        href: e,
        ...n,
      }),
    ),
    h.map((e) =>
      l.createElement(`link`, { key: e, rel: `modulepreload`, href: e, ...n }),
    ),
    g.map(({ key: e, link: t }) =>
      l.createElement(`link`, {
        key: e,
        nonce: n.nonce,
        ...t,
        crossOrigin: t.crossOrigin ?? n.crossOrigin,
      }),
    ),
  );
}
function mergeRefs(...e) {
  return (t) => {
    e.forEach((e) => {
      typeof e == `function` ? e(t) : e != null && (e.current = t);
    });
  };
}
l.Component;
var kn =
  typeof window < `u` &&
  window.document !== void 0 &&
  window.document.createElement !== void 0;
try {
  kn && (window.__reactRouterVersion = `7.18.4`);
} catch {}
function createHashRouter(e, t) {
  return createRouter({
    basename: t?.basename,
    getContext: t?.getContext,
    future: t?.future,
    history: createHashHistory({ window: t?.window }),
    hydrationData: t?.hydrationData || parseHydrationData(),
    routes: e,
    mapRouteProperties,
    hydrationRouteProperties: Sn,
    dataStrategy: t?.dataStrategy,
    patchRoutesOnNavigation: t?.patchRoutesOnNavigation,
    window: t?.window,
    instrumentations: t?.instrumentations,
  }).initialize();
}
function parseHydrationData() {
  let e = window?.__staticRouterHydrationData;
  return (
    e && e.errors && (e = { ...e, errors: deserializeErrors(e.errors) }),
    e
  );
}
function deserializeErrors(e) {
  if (!e) return null;
  let t = Object.entries(e),
    n = {};
  for (let [e, i] of t)
    if (i && i.__type === `RouteErrorResponse`)
      n[e] = new ErrorResponseImpl(
        i.status,
        i.statusText,
        i.data,
        i.internal === !0,
      );
    else if (i && i.__type === `Error`) {
      if (typeof i.__subType == `string` && Mt.includes(i.__subType)) {
        let t = window[i.__subType];
        if (typeof t == `function`)
          try {
            let a = new t(i.message);
            ((a.stack = ``), (n[e] = a));
          } catch {}
      }
      if (n[e] == null) {
        let t = Error(i.message);
        ((t.stack = ``), (n[e] = t));
      }
    } else n[e] = i;
  return n;
}
var An = l.forwardRef(function LinkWithRef(
  {
    onClick: e,
    discover: t = `render`,
    prefetch: n = `none`,
    relative: i,
    reloadDocument: a,
    replace: o,
    mask: s,
    state: c,
    target: u,
    to: d,
    preventScrollReset: f,
    viewTransition: p,
    defaultShouldRevalidate: m,
    ...h
  },
  g,
) {
  let { basename: _, navigator: v, useTransitions: y } = l.useContext(X),
    b = typeof d == `string` && yt.test(d),
    x = parseToInfo(d, _);
  d = x.to;
  let S = useHref(d, { relative: i }),
    C = useLocation$1(),
    w = null;
  if (s) {
    let e = resolveTo(s, [], C.mask ? C.mask.pathname : `/`, !0);
    (_ !== `/` &&
      (e.pathname = e.pathname === `/` ? _ : joinPaths([_, e.pathname])),
      (w = v.createHref(e)));
  }
  let [T, E, D] = usePrefetchBehavior(n, h),
    O = useLinkClickHandler(d, {
      replace: o,
      mask: s,
      state: c,
      target: u,
      preventScrollReset: f,
      relative: i,
      viewTransition: p,
      defaultShouldRevalidate: m,
      useTransitions: y,
    });
  function handleClick(t) {
    (e && e(t), t.defaultPrevented || O(t));
  }
  let k = !(x.isExternal || a),
    A = l.createElement(`a`, {
      ...h,
      ...D,
      href: (k ? w : void 0) || x.absoluteURL || S,
      onClick: k ? handleClick : e,
      ref: mergeRefs(g, E),
      target: u,
      "data-discover": !b && t === `render` ? `true` : void 0,
    });
  return T && !b
    ? l.createElement(
        l.Fragment,
        null,
        A,
        l.createElement(PrefetchPageLinks, { page: S }),
      )
    : A;
});
An.displayName = `Link`;
var jn = l.forwardRef(function NavLinkWithRef(
  {
    "aria-current": e = `page`,
    caseSensitive: t = !1,
    className: n = ``,
    end: i = !1,
    style: a,
    to: o,
    viewTransition: s,
    children: c,
    ...u
  },
  d,
) {
  let f = useResolvedPath(o, { relative: u.relative }),
    p = useLocation$1(),
    m = l.useContext(nn),
    { navigator: h, basename: g } = l.useContext(X),
    _ = m != null && useViewTransitionState(f) && s === !0,
    v = h.encodeLocation ? h.encodeLocation(f).pathname : f.pathname,
    y = p.pathname,
    b =
      m && m.navigation && m.navigation.location
        ? m.navigation.location.pathname
        : null;
  (t ||
    ((y = y.toLowerCase()),
    (b = b ? b.toLowerCase() : null),
    (v = v.toLowerCase())),
    b && g && (b = stripBasename(b, g) || b));
  let x = v !== `/` && v.endsWith(`/`) ? v.length - 1 : v.length,
    S = y === v || (!i && y.startsWith(v) && y.charAt(x) === `/`),
    C =
      b != null &&
      (b === v || (!i && b.startsWith(v) && b.charAt(v.length) === `/`)),
    w = { isActive: S, isPending: C, isTransitioning: _ },
    T = S ? e : void 0,
    E;
  E =
    typeof n == `function`
      ? n(w)
      : [
          n,
          S ? `active` : null,
          C ? `pending` : null,
          _ ? `transitioning` : null,
        ]
          .filter(Boolean)
          .join(` `);
  let D = typeof a == `function` ? a(w) : a;
  return l.createElement(
    An,
    {
      ...u,
      "aria-current": T,
      className: E,
      ref: d,
      style: D,
      to: o,
      viewTransition: s,
    },
    typeof c == `function` ? c(w) : c,
  );
});
jn.displayName = `NavLink`;
var Mn = l.forwardRef(
  (
    {
      discover: e = `render`,
      fetcherKey: t,
      navigate: n,
      reloadDocument: i,
      replace: a,
      state: o,
      method: s = wn,
      action: c,
      onSubmit: u,
      relative: d,
      preventScrollReset: f,
      viewTransition: p,
      defaultShouldRevalidate: m,
      ...h
    },
    g,
  ) => {
    let { useTransitions: _ } = l.useContext(X),
      v = useSubmit(),
      y = useFormAction(c, { relative: d }),
      b = s.toLowerCase() === `get` ? `get` : `post`,
      x = typeof c == `string` && yt.test(c),
      submitHandler = (e) => {
        if ((u && u(e), e.defaultPrevented)) return;
        e.preventDefault();
        let i = e.nativeEvent.submitter,
          c = i?.getAttribute(`formmethod`) || s,
          doSubmit = () =>
            v(i || e.currentTarget, {
              fetcherKey: t,
              method: c,
              navigate: n,
              replace: a,
              state: o,
              relative: d,
              preventScrollReset: f,
              viewTransition: p,
              defaultShouldRevalidate: m,
            });
        _ && n !== !1 ? l.startTransition(() => doSubmit()) : doSubmit();
      };
    return l.createElement(`form`, {
      ref: g,
      method: b,
      action: y,
      onSubmit: i ? u : submitHandler,
      ...h,
      "data-discover": !x && e === `render` ? `true` : void 0,
    });
  },
);
Mn.displayName = `Form`;
function getDataRouterConsoleError2(e) {
  return `${e} must be used within a data router.  See https://reactrouter.com/en/main/routers/picking-a-router.`;
}
function useDataRouterContext3(e) {
  let t = l.useContext(tn);
  return (invariant(t, getDataRouterConsoleError2(e)), t);
}
function useLinkClickHandler(
  e,
  {
    target: t,
    replace: n,
    mask: i,
    state: a,
    preventScrollReset: o,
    relative: s,
    viewTransition: c,
    defaultShouldRevalidate: u,
    useTransitions: d,
  } = {},
) {
  let f = useNavigate$2(),
    p = useLocation$1(),
    m = useResolvedPath(e, { relative: s });
  return l.useCallback(
    (h) => {
      if (shouldProcessLinkClick(h, t)) {
        h.preventDefault();
        let t = n === void 0 ? createPath(p) === createPath(m) : n,
          doNavigate = () =>
            f(e, {
              replace: t,
              mask: i,
              state: a,
              preventScrollReset: o,
              relative: s,
              viewTransition: c,
              defaultShouldRevalidate: u,
            });
        d ? l.startTransition(() => doNavigate()) : doNavigate();
      }
    },
    [p, f, m, n, i, a, t, e, o, s, c, u, d],
  );
}
function useSearchParams(e) {
  warning(
    typeof URLSearchParams < `u`,
    "You cannot use the `useSearchParams` hook in a browser that does not support the URLSearchParams API. If you need to support Internet Explorer 11, we recommend you load a polyfill such as https://github.com/ungap/url-search-params.",
  );
  let t = l.useRef(createSearchParams(e)),
    n = l.useRef(!1),
    i = useLocation$1(),
    a = l.useMemo(
      () => getSearchParamsForLocation(i.search, n.current ? null : t.current),
      [i.search],
    ),
    o = useNavigate$2();
  return [
    a,
    l.useCallback(
      (e, t) => {
        let i = createSearchParams(
          typeof e == `function` ? e(new URLSearchParams(a)) : e,
        );
        ((n.current = !0), o(`?` + i, t));
      },
      [o, a],
    ),
  ];
}
var Nn = 0,
  getUniqueFetcherId = () => `__${String(++Nn)}__`;
function useSubmit() {
  let { router: e } = useDataRouterContext3(`useSubmit`),
    { basename: t } = l.useContext(X),
    n = useRouteId(),
    i = e.fetch,
    a = e.navigate;
  return l.useCallback(
    async (e, o = {}) => {
      let {
        action: s,
        method: c,
        encType: l,
        formData: u,
        body: d,
      } = getFormSubmissionInfo(e, t);
      if (o.navigate === !1) {
        let e = o.fetcherKey || getUniqueFetcherId();
        await i(e, n, o.action || s, {
          defaultShouldRevalidate: o.defaultShouldRevalidate,
          preventScrollReset: o.preventScrollReset,
          formData: u,
          body: d,
          formMethod: o.method || c,
          formEncType: o.encType || l,
          flushSync: o.flushSync,
        });
      } else
        await a(o.action || s, {
          defaultShouldRevalidate: o.defaultShouldRevalidate,
          preventScrollReset: o.preventScrollReset,
          formData: u,
          body: d,
          formMethod: o.method || c,
          formEncType: o.encType || l,
          replace: o.replace,
          state: o.state,
          fromRouteId: n,
          flushSync: o.flushSync,
          viewTransition: o.viewTransition,
        });
    },
    [i, a, t, n],
  );
}
function useFormAction(e, { relative: t } = {}) {
  let { basename: n } = l.useContext(X),
    i = l.useContext(Z);
  invariant(i, `useFormAction must be used inside a RouteContext`);
  let [a] = i.matches.slice(-1),
    o = { ...useResolvedPath(e || `.`, { relative: t }) },
    s = useLocation$1();
  if (e == null) {
    o.search = s.search;
    let e = new URLSearchParams(o.search),
      t = e.getAll(`index`);
    if (t.some((e) => e === ``)) {
      (e.delete(`index`),
        t.filter((e) => e).forEach((t) => e.append(`index`, t)));
      let n = e.toString();
      o.search = n ? `?${n}` : ``;
    }
  }
  return (
    (!e || e === `.`) &&
      a.route.index &&
      (o.search = o.search ? o.search.replace(/^\?/, `?index&`) : `?index`),
    n !== `/` &&
      (o.pathname = o.pathname === `/` ? n : joinPaths([n, o.pathname])),
    createPath(o)
  );
}
function useViewTransitionState(e, { relative: t } = {}) {
  let n = l.useContext(an);
  invariant(
    n != null,
    "`useViewTransitionState` must be used within `react-router-dom`'s `RouterProvider`.  Did you accidentally import `RouterProvider` from `react-router`?",
  );
  let { basename: i } = useDataRouterContext3(`useViewTransitionState`),
    a = useResolvedPath(e, { relative: t });
  if (!n.isTransitioning) return !1;
  let o =
      stripBasename(n.currentLocation.pathname, i) ||
      n.currentLocation.pathname,
    s = stripBasename(n.nextLocation.pathname, i) || n.nextLocation.pathname;
  return matchPath(a.pathname, s) != null || matchPath(a.pathname, o) != null;
}
function RouterProvider2(e) {
  return l.createElement(RouterProvider, { flushSync: c.flushSync, ...e });
}
var Pn = { v7_startTransition: !1, v7_relativeSplatPath: !1 },
  useCanBlock = () => {
    let e = (0, l.useContext)(tn),
      t = (0, l.useContext)(nn);
    return !!(e && t);
  },
  Fn = t(() => {
    let e = useNavigate$2(),
      t = (0, l.useRef)(e);
    return (
      (0, l.useEffect)(() => {
        t.current = e;
      }, [e]),
      l.useCallback((...e) => t.current(...e), [])
    );
  }, `useNavigate`),
  InternalRouter = ({ children: e, basename: t }) => {
    let n = createHashRouter(
      [{ path: `*`, element: l.createElement(l.Fragment, null, e) }],
      {
        basename: t,
        future: {
          v7_fetcherPersist: !1,
          v7_normalizeFormMethod: !1,
          v7_partialHydration: !1,
          v7_relativeSplatPath: !1,
          v7_skipActionErrorRevalidation: !1,
        },
      },
    );
    return l.createElement(RouterProvider2, { router: n, future: Pn });
  },
  RouterWrapper = ({ basename: e, children: t }) =>
    useInRouterContext()
      ? l.createElement(l.Fragment, null, t)
      : l.createElement(InternalRouter, { basename: e }, t),
  In = {
    useNavigate: Fn,
    useLocation: useLocation$1,
    useParams,
    useBlocker,
    useMatch,
    useInRouterContext,
    useCanBlock,
    Link: An,
    Navigate,
    Route,
    Routes,
    Outlet,
    RouterWrapper,
    matchPath,
  },
  Ln = (0, l.createContext)(In);
Ln.displayName = `RouterProviderContext`;
var useRouterProvider = () => (0, l.useContext)(Ln),
  useLocation = () => useRouterProvider().useLocation(),
  useBasename = () => (0, l.useContext)(vt),
  useCreatePath = () => {
    let e = useBasename();
    return (0, l.useCallback)(
      ({ resource: t, id: n, type: i }) => {
        if ([`list`, `create`, `edit`, `show`].includes(i) && !t)
          throw Error(
            `Cannot create a link without a resource. You must provide the resource name.`,
          );
        switch (i) {
          case `list`:
            return removeDoubleSlashes(`${e}/${t}`);
          case `create`:
            return removeDoubleSlashes(`${e}/${t}/create`);
          case `edit`:
            return removeDoubleSlashes(
              n == null ? `${e}/${t}` : `${e}/${t}/${encodeURIComponent(n)}`,
            );
          case `show`:
            return removeDoubleSlashes(
              n == null
                ? `${e}/${t}`
                : `${e}/${t}/${encodeURIComponent(n)}/show`,
            );
          default:
            return i;
        }
      },
      [e],
    );
  },
  removeDoubleSlashes = (e) => e.replace(`//`, `/`),
  useNavigate = () => useRouterProvider().useNavigate(),
  Rn = {
    create: () => Promise.resolve({ data: null }),
    delete: () => Promise.resolve({ data: null }),
    deleteMany: () => Promise.resolve({ data: [] }),
    getList: () => Promise.resolve({ data: [], total: 0 }),
    getMany: () => Promise.resolve({ data: [] }),
    getManyReference: () => Promise.resolve({ data: [], total: 0 }),
    getOne: () => Promise.resolve({ data: null }),
    update: () => Promise.resolve({ data: null }),
    updateMany: () => Promise.resolve({ data: [] }),
  },
  zn = (0, l.createContext)(null);
zn.displayName = `DataProviderContext`;
var Bn,
  useLogoutIfAccessDenied = () => {
    let e = useAuthProvider(),
      t = useLogout(),
      n = useNotify(),
      i = useNavigate(),
      a = (0, l.useCallback)(
        (e) => {
          e.startsWith(`http`) ? (window.location.href = e) : i(e);
        },
        [i],
      );
    return (0, l.useCallback)(
      async (i) => {
        if (!e) return logoutIfAccessDeniedWithoutProvider();
        try {
          return (await e.checkError(i), !1);
        } catch (o) {
          let s = o?.logoutUser ?? !0;
          if (Bn) return !0;
          Bn = setTimeout(() => {
            Bn = void 0;
          }, 0);
          let c =
            o && o.redirectTo != null
              ? o.redirectTo
              : i && i.redirectTo
                ? i.redirectTo
                : void 0;
          if (!(
            (o && o.message === !1) ||
            (i && i.message === !1) ||
            c?.startsWith(`http`)
          ))
            try {
              (await e.checkAuth({}),
                n(
                  s
                    ? getErrorMessage(o, `ra.notification.logged_out`)
                    : getErrorMessage(o, `ra.notification.not_authorized`),
                  { type: `error` },
                ));
            } catch {}
          return (s ? t({}, c) : c && a(c), !0);
        }
      },
      [e, t, n, a],
    );
  },
  logoutIfAccessDeniedWithoutProvider = async () => !1,
  getErrorMessage = (e, t) =>
    typeof e == `string` ? e : e === void 0 || !e.message ? t : e.message,
  populateQueryCache = ({ data: e, queryClient: t, staleTime: n = 1e3 }) => {
    let i = Date.now() + n;
    Object.keys(e).forEach((n) => {
      e[n].forEach((e) => {
        e &&
          e.id != null &&
          t.setQueryData([n, `getOne`, { id: String(e.id) }], e, {
            updatedAt: i,
          });
      });
      let a = e[n].map((e) => String(e.id));
      t.setQueryData([n, `getMany`, { ids: a }], e[n], { updatedAt: i });
    });
  },
  Vn = [`getList`, `getMany`, `getManyReference`],
  useDataProvider = () => {
    let e = (0, l.useContext)(zn) || Rn,
      t = useQueryClient(),
      n = useLogoutIfAccessDenied();
    return (0, l.useMemo)(
      () =>
        new Proxy(e, {
          get: (i, a) => {
            if (typeof a != `symbol` && a !== `then`)
              return a === `supportAbortSignal`
                ? e.supportAbortSignal
                : (...i) => {
                    let o = a.toString();
                    if (typeof e[o] != `function`)
                      throw Error(`Unknown dataProvider function: ${o}`);
                    try {
                      return e[o]
                        .apply(e, i)
                        .then(
                          (e) => (
                            e?.meta?.prefetched &&
                              populateQueryCache({
                                data: e?.meta.prefetched,
                                queryClient: t,
                              }),
                            e
                          ),
                        )
                        .catch((e) =>
                          n(e).then((t) => {
                            if (t) return { data: Vn.includes(o) ? [] : {} };
                            throw e;
                          }),
                        );
                    } catch {
                      throw Error(
                        `The dataProvider threw an error. It should return a rejected Promise instead.`,
                      );
                    }
                  };
          },
        }),
      [e, n, t],
    );
  },
  Hn = 100,
  useGetList = (e, t = {}, n = {}) => {
    let {
        pagination: i = { page: 1, perPage: 25 },
        sort: a = { field: `id`, order: `DESC` },
        filter: o = {},
        meta: s,
      } = t,
      c = useDataProvider(),
      u = useQueryClient(),
      { onError: d = Un, onSuccess: f = Un, onSettled: p = Un, ...m } = n,
      h = useEvent(f),
      g = useEvent(d),
      _ = useEvent(p),
      v = useQuery({
        queryKey: [
          e,
          `getList`,
          { pagination: i, sort: a, filter: o, meta: s },
        ],
        queryFn: (t) =>
          c
            .getList(e, {
              pagination: i,
              sort: a,
              filter: o,
              meta: s,
              signal: c.supportAbortSignal === !0 ? t.signal : void 0,
            })
            .then(({ data: e, total: t, pageInfo: n, meta: i }) => ({
              data: e,
              total: t,
              pageInfo: n,
              meta: i,
            })),
        ...m,
      }),
      y = (0, l.useRef)(s),
      b = (0, l.useRef)(e);
    return (
      (0, l.useEffect)(() => {
        y.current = s;
      }, [s]),
      (0, l.useEffect)(() => {
        b.current = e;
      }, [e]),
      (0, l.useEffect)(() => {
        v.data === void 0 ||
          v.error != null ||
          v.isFetching ||
          (v.data?.data &&
            v.data.data.length <= Hn &&
            v.data.data.forEach((e) => {
              u.setQueryData(
                [b.current, `getOne`, { id: String(e.id), meta: y.current }],
                (t) => t ?? e,
              );
            }),
          h(v.data));
      }, [h, u, v.data, v.error, v.isFetching]),
      (0, l.useEffect)(() => {
        v.error == null || v.isFetching || g(v.error);
      }, [g, v.error, v.isFetching]),
      (0, l.useEffect)(() => {
        v.status === `pending` || v.isFetching || _(v.data, v.error);
      }, [_, v.data, v.error, v.status, v.isFetching]),
      (0, l.useMemo)(() => (v.data ? { ...v, ...v.data } : v), [v])
    );
  },
  Un = t(() => void 0, `noop`),
  Wn = typeof window < `u` ? l.useLayoutEffect : l.useEffect,
  useEvent = (e) => {
    let t = l.useRef(() => {
      throw Error(`Cannot call an event handler while rendering.`);
    });
    return (
      Wn(() => {
        t.current = e;
      }),
      (0, l.useCallback)((...e) => t.current(...e), [])
    );
  };
function useStore$1(e, t) {
  let { getItem: n, setItem: i, subscribe: a } = useStoreContext(),
    [o, s] = (0, l.useState)(() => n(e, t));
  return (
    (0, l.useEffect)(() => {
      let i = n(e, t);
      (0, _t.default)(o, i) || s(i);
      let c = a(e, (e) => {
        s(e === void 0 ? t : e);
      });
      return () => c();
    }, [e, a, t, n, o]),
    [
      o,
      useEvent((n, a) => {
        let s = typeof n == `function` ? n(o) : n;
        i(e, s === void 0 ? (a === void 0 ? t : a) : s);
      }),
    ]
  );
}
t(useStore$1, `useStore`);
var useResetStore = () => {
    let { reset: e } = useStoreContext();
    return e;
  },
  useLogout = () => {
    let e = useAuthProvider(),
      t = useQueryClient(),
      n = useResetStore(),
      i = useNavigate(),
      a = useLocation(),
      o = (0, l.useRef)(a),
      s = removeDoubleSlashes(`${useBasename()}/${d.loginUrl}`);
    return (
      (0, l.useEffect)(() => {
        o.current = a;
      }, [a]),
      (0, l.useCallback)(
        (a = {}, c, l = !0) =>
          e
            ? e.logout(a).then((e) => {
                if (e === !1 || c === !1) {
                  (n(), t.clear());
                  return;
                }
                let a = c || e || s;
                if (a?.startsWith(`http`))
                  return (n(), t.clear(), (window.location.href = a), a);
                let u = a.split(`?`),
                  d = { pathname: u[0] },
                  f = {};
                return (
                  l &&
                    o.current &&
                    o.current.pathname &&
                    (f = {
                      state: {
                        nextPathname: o.current.pathname,
                        nextSearch: o.current.search,
                      },
                    }),
                  u[1] && (d.search = u[1]),
                  setTimeout(() => {
                    (i(d, f), n(), t.clear());
                  }, 0),
                  e
                );
              })
            : (i(
                { pathname: s },
                { state: { nextPathname: o.current && o.current.pathname } },
              ),
              n(),
              t.clear(),
              Promise.resolve()),
        [e, n, s, t, i],
      )
    );
  },
  Gn = { id: `` },
  Kn = { staleTime: 3e5 },
  useGetIdentity = (e = Kn) => {
    let t = useAuthProvider(),
      { onSuccess: n, onError: i, onSettled: a, ...o } = e,
      s = useQuery({
        queryKey: [`auth`, `getIdentity`],
        queryFn: async ({ signal: e }) =>
          t && typeof t.getIdentity == `function`
            ? t.getIdentity({ signal: e })
            : Gn,
        ...o,
      }),
      c = useEvent(n ?? qn),
      u = useEvent(i ?? qn),
      d = useEvent(a ?? qn);
    return (
      (0, l.useEffect)(() => {
        s.data === void 0 || s.isFetching || c(s.data);
      }, [c, s.data, s.isFetching]),
      (0, l.useEffect)(() => {
        s.error == null || s.isFetching || u(s.error);
      }, [u, s.error, s.isFetching]),
      (0, l.useEffect)(() => {
        s.status === `pending` || s.isFetching || d(s.data, s.error);
      }, [d, s.data, s.error, s.status, s.isFetching]),
      (0, l.useMemo)(() => ({ ...s, identity: s.data }), [s])
    );
  },
  qn = t(() => {}, `noop`),
  toKebabCase = (e) => e.replace(/([a-z0-9])([A-Z])/g, `$1-$2`).toLowerCase(),
  toCamelCase = (e) =>
    e.replace(/^([A-Z])|[\s-_]+(\w)/g, (e, t, n) =>
      n ? n.toUpperCase() : t.toLowerCase(),
    ),
  toPascalCase = (e) => {
    let t = toCamelCase(e);
    return t.charAt(0).toUpperCase() + t.slice(1);
  },
  mergeClasses = (...e) =>
    e
      .filter((e, t, n) => !!e && e.trim() !== `` && n.indexOf(e) === t)
      .join(` `)
      .trim(),
  hasA11yProp = (e) => {
    for (let t in e)
      if (t.startsWith(`aria-`) || t === `role` || t === `title`) return !0;
  },
  Jn = {
    xmlns: `http://www.w3.org/2000/svg`,
    width: 24,
    height: 24,
    viewBox: `0 0 24 24`,
    fill: `none`,
    stroke: `currentColor`,
    strokeWidth: 2,
    strokeLinecap: `round`,
    strokeLinejoin: `round`,
  },
  Yn = (0, l.forwardRef)(
    (
      {
        color: e = `currentColor`,
        size: t = 24,
        strokeWidth: n = 2,
        absoluteStrokeWidth: i,
        className: a = ``,
        children: o,
        iconNode: s,
        ...c
      },
      u,
    ) =>
      (0, l.createElement)(
        `svg`,
        {
          ref: u,
          ...Jn,
          width: t,
          height: t,
          stroke: e,
          strokeWidth: i ? (Number(n) * 24) / Number(t) : n,
          className: mergeClasses(`lucide`, a),
          ...(!o && !hasA11yProp(c) && { "aria-hidden": `true` }),
          ...c,
        },
        [
          ...s.map(([e, t]) => (0, l.createElement)(e, t)),
          ...(Array.isArray(o) ? o : [o]),
        ],
      ),
  ),
  createLucideIcon = (e, t) => {
    let n = (0, l.forwardRef)(({ className: n, ...i }, a) =>
      (0, l.createElement)(Yn, {
        ref: a,
        iconNode: t,
        className: mergeClasses(
          `lucide-${toKebabCase(toPascalCase(e))}`,
          `lucide-${e}`,
          n,
        ),
        ...i,
      }),
    );
    return ((n.displayName = toPascalCase(e)), n);
  },
  Xn = createLucideIcon(`check`, [
    [`path`, { d: `M20 6 9 17l-5-5`, key: `1gmf2c` }],
  ]),
  Zn = createLucideIcon(`chevron-down`, [
    [`path`, { d: `m6 9 6 6 6-6`, key: `qrunsl` }],
  ]),
  Qn = createLucideIcon(`chevron-left`, [
    [`path`, { d: `m15 18-6-6 6-6`, key: `1wnfg3` }],
  ]),
  $n = createLucideIcon(`chevron-right`, [
    [`path`, { d: `m9 18 6-6-6-6`, key: `mthhwq` }],
  ]),
  er = createLucideIcon(`circle-alert`, [
    [`circle`, { cx: `12`, cy: `12`, r: `10`, key: `1mglay` }],
    [`line`, { x1: `12`, x2: `12`, y1: `8`, y2: `12`, key: `1pkeuh` }],
    [`line`, { x1: `12`, x2: `12.01`, y1: `16`, y2: `16`, key: `4dfq90` }],
  ]),
  tr = createLucideIcon(`clipboard-list`, [
    [
      `rect`,
      {
        width: `8`,
        height: `4`,
        x: `8`,
        y: `2`,
        rx: `1`,
        ry: `1`,
        key: `tgr4d6`,
      },
    ],
    [
      `path`,
      {
        d: `M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2`,
        key: `116196`,
      },
    ],
    [`path`, { d: `M12 11h4`, key: `1jrz19` }],
    [`path`, { d: `M12 16h4`, key: `n85exb` }],
    [`path`, { d: `M8 11h.01`, key: `1dfujw` }],
    [`path`, { d: `M8 16h.01`, key: `18s6g9` }],
  ]),
  nr = createLucideIcon(`file-text`, [
    [
      `path`,
      {
        d: `M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z`,
        key: `1rqfz7`,
      },
    ],
    [`path`, { d: `M14 2v4a2 2 0 0 0 2 2h4`, key: `tnqrlb` }],
    [`path`, { d: `M10 9H8`, key: `b1mrlr` }],
    [`path`, { d: `M16 13H8`, key: `t4e002` }],
    [`path`, { d: `M16 17H8`, key: `z1uh3a` }],
  ]),
  rr = createLucideIcon(`package`, [
    [
      `path`,
      {
        d: `M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z`,
        key: `1a0edw`,
      },
    ],
    [`path`, { d: `M12 22V12`, key: `d0xqtd` }],
    [`polyline`, { points: `3.29 7 12 12 20.71 7`, key: `ousv84` }],
    [`path`, { d: `m7.5 4.27 9 5.15`, key: `1c824w` }],
  ]),
  ir = createLucideIcon(`pencil`, [
    [
      `path`,
      {
        d: `M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z`,
        key: `1a8usu`,
      },
    ],
    [`path`, { d: `m15 5 4 4`, key: `1mk7zo` }],
  ]),
  ar = createLucideIcon(`plus`, [
    [`path`, { d: `M5 12h14`, key: `1ays0h` }],
    [`path`, { d: `M12 5v14`, key: `s699le` }],
  ]),
  or = createLucideIcon(`search`, [
    [`path`, { d: `m21 21-4.34-4.34`, key: `14j7rj` }],
    [`circle`, { cx: `11`, cy: `11`, r: `8`, key: `4ej97u` }],
  ]),
  sr = createLucideIcon(`trash-2`, [
    [`path`, { d: `M10 11v6`, key: `nco0om` }],
    [`path`, { d: `M14 11v6`, key: `outv1u` }],
    [`path`, { d: `M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6`, key: `miytrc` }],
    [`path`, { d: `M3 6h18`, key: `d0wm0j` }],
    [`path`, { d: `M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2`, key: `e791ji` }],
  ]),
  cr = createLucideIcon(`truck`, [
    [
      `path`,
      {
        d: `M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2`,
        key: `wrbu53`,
      },
    ],
    [`path`, { d: `M15 18H9`, key: `1lyqi6` }],
    [
      `path`,
      {
        d: `M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14`,
        key: `lysw3i`,
      },
    ],
    [`circle`, { cx: `17`, cy: `18`, r: `2`, key: `332jqn` }],
    [`circle`, { cx: `7`, cy: `18`, r: `2`, key: `19iecd` }],
  ]),
  lr = createLucideIcon(`x`, [
    [`path`, { d: `M18 6 6 18`, key: `1bl5f8` }],
    [`path`, { d: `m6 6 12 12`, key: `d8bk6v` }],
  ]);
function r(e) {
  var t,
    n,
    i = ``;
  if (typeof e == `string` || typeof e == `number`) i += e;
  else if (typeof e == `object`) {
    if (Array.isArray(e)) {
      var a = e.length;
      for (t = 0; t < a; t++)
        e[t] && (n = r(e[t])) && (i && (i += ` `), (i += n));
    } else for (n in e) e[n] && (i && (i += ` `), (i += n));
  }
  return i;
}
function clsx() {
  for (var e, t, n = 0, i = ``, a = arguments.length; n < a; n++)
    (e = arguments[n]) && (t = r(e)) && (i && (i += ` `), (i += t));
  return i;
}
var concatArrays = (e, t) => {
    let n = Array(e.length + t.length);
    for (let t = 0; t < e.length; t++) n[t] = e[t];
    for (let i = 0; i < t.length; i++) n[e.length + i] = t[i];
    return n;
  },
  createClassValidatorObject = (e, t) => ({ classGroupId: e, validator: t }),
  createClassPartObject = (e = new Map(), t = null, n) => ({
    nextPart: e,
    validators: t,
    classGroupId: n,
  }),
  ur = `-`,
  dr = [],
  fr = `arbitrary..`,
  createClassGroupUtils = (e) => {
    let t = createClassMap(e),
      { conflictingClassGroups: n, conflictingClassGroupModifiers: i } = e,
      getClassGroupId = (e) => {
        if (e.startsWith(`[`) && e.endsWith(`]`))
          return getGroupIdForArbitraryProperty(e);
        let n = e.split(ur);
        return getGroupRecursive(n, +(n[0] === `` && n.length > 1), t);
      },
      getConflictingClassGroupIds = (e, t) => {
        if (t) {
          let t = i[e],
            a = n[e];
          return t ? (a ? concatArrays(a, t) : t) : a || dr;
        }
        return n[e] || dr;
      };
    return { getClassGroupId, getConflictingClassGroupIds };
  },
  getGroupRecursive = (e, t, n) => {
    if (e.length - t === 0) return n.classGroupId;
    let i = e[t],
      a = n.nextPart.get(i);
    if (a) {
      let n = getGroupRecursive(e, t + 1, a);
      if (n) return n;
    }
    let o = n.validators;
    if (o === null) return;
    let s = t === 0 ? e.join(ur) : e.slice(t).join(ur),
      c = o.length;
    for (let e = 0; e < c; e++) {
      let t = o[e];
      if (t.validator(s)) return t.classGroupId;
    }
  },
  getGroupIdForArbitraryProperty = (e) =>
    e.slice(1, -1).indexOf(`:`) === -1
      ? void 0
      : (() => {
          let t = e.slice(1, -1),
            n = t.indexOf(`:`),
            i = t.slice(0, n);
          return i ? fr + i : void 0;
        })(),
  createClassMap = (e) => {
    let { theme: t, classGroups: n } = e;
    return processClassGroups(n, t);
  },
  processClassGroups = (e, t) => {
    let n = createClassPartObject();
    for (let i in e) {
      let a = e[i];
      processClassesRecursively(a, n, i, t);
    }
    return n;
  },
  processClassesRecursively = (e, t, n, i) => {
    let a = e.length;
    for (let o = 0; o < a; o++) {
      let a = e[o];
      processClassDefinition(a, t, n, i);
    }
  },
  processClassDefinition = (e, t, n, i) => {
    typeof e == `string`
      ? processStringDefinition(e, t, n)
      : typeof e == `function`
        ? processFunctionDefinition(e, t, n, i)
        : processObjectDefinition(e, t, n, i);
  },
  processStringDefinition = (e, t, n) => {
    let i = e === `` ? t : getPart(t, e);
    i.classGroupId = n;
  },
  processFunctionDefinition = (e, t, n, i) => {
    isThemeGetter(e)
      ? processClassesRecursively(e(i), t, n, i)
      : (t.validators === null && (t.validators = []),
        t.validators.push(createClassValidatorObject(n, e)));
  },
  processObjectDefinition = (e, t, n, i) => {
    let a = Object.entries(e),
      o = a.length;
    for (let e = 0; e < o; e++) {
      let [o, s] = a[e];
      processClassesRecursively(s, getPart(t, o), n, i);
    }
  },
  getPart = (e, t) => {
    let n = e,
      i = t.split(ur),
      a = i.length;
    for (let e = 0; e < a; e++) {
      let t = i[e],
        a = n.nextPart.get(t);
      (a || ((a = createClassPartObject()), n.nextPart.set(t, a)), (n = a));
    }
    return n;
  },
  isThemeGetter = (e) => `isThemeGetter` in e && e.isThemeGetter === !0,
  createLruCache = (e) => {
    if (e < 1) return { get: () => void 0, set: () => {} };
    let t = 0,
      n = Object.create(null),
      i = Object.create(null),
      update = (a, o) => {
        ((n[a] = o),
          t++,
          t > e && ((t = 0), (i = n), (n = Object.create(null))));
      };
    return {
      get(e) {
        let t = n[e];
        if (t !== void 0) return t;
        if ((t = i[e]) !== void 0) return (update(e, t), t);
      },
      set(e, t) {
        e in n ? (n[e] = t) : update(e, t);
      },
    };
  },
  pr = `!`,
  mr = `:`,
  hr = [],
  createResultObject = (e, t, n, i, a) => ({
    modifiers: e,
    hasImportantModifier: t,
    baseClassName: n,
    maybePostfixModifierPosition: i,
    isExternal: a,
  }),
  createParseClassName = (e) => {
    let { prefix: t, experimentalParseClassName: n } = e,
      parseClassName = (e) => {
        let t = [],
          n = 0,
          i = 0,
          a = 0,
          o,
          s = e.length;
        for (let c = 0; c < s; c++) {
          let s = e[c];
          if (n === 0 && i === 0) {
            if (s === mr) {
              (t.push(e.slice(a, c)), (a = c + 1));
              continue;
            }
            if (s === `/`) {
              o = c;
              continue;
            }
          }
          s === `[`
            ? n++
            : s === `]`
              ? n--
              : s === `(`
                ? i++
                : s === `)` && i--;
        }
        let c = t.length === 0 ? e : e.slice(a),
          l = c,
          u = !1;
        c.endsWith(pr)
          ? ((l = c.slice(0, -1)), (u = !0))
          : c.startsWith(pr) && ((l = c.slice(1)), (u = !0));
        let d = o && o > a ? o - a : void 0;
        return createResultObject(t, u, l, d);
      };
    if (t) {
      let e = t + mr,
        n = parseClassName;
      parseClassName = (t) =>
        t.startsWith(e)
          ? n(t.slice(e.length))
          : createResultObject(hr, !1, t, void 0, !0);
    }
    if (n) {
      let e = parseClassName;
      parseClassName = (t) => n({ className: t, parseClassName: e });
    }
    return parseClassName;
  },
  createSortModifiers = (e) => {
    let t = new Map();
    return (
      e.orderSensitiveModifiers.forEach((e, n) => {
        t.set(e, 1e6 + n);
      }),
      (e) => {
        let n = [],
          i = [];
        for (let a = 0; a < e.length; a++) {
          let o = e[a],
            s = o[0] === `[`,
            c = t.has(o);
          s || c
            ? (i.length > 0 && (i.sort(), n.push(...i), (i = [])), n.push(o))
            : i.push(o);
        }
        return (i.length > 0 && (i.sort(), n.push(...i)), n);
      }
    );
  },
  createConfigUtils = (e) => ({
    cache: createLruCache(e.cacheSize),
    parseClassName: createParseClassName(e),
    sortModifiers: createSortModifiers(e),
    postfixLookupClassGroupIds: createPostfixLookupClassGroupIds(e),
    ...createClassGroupUtils(e),
  }),
  createPostfixLookupClassGroupIds = (e) => {
    let t = Object.create(null),
      n = e.postfixLookupClassGroups;
    if (n) for (let e = 0; e < n.length; e++) t[n[e]] = !0;
    return t;
  },
  gr = /\s+/,
  mergeClassList = (e, t) => {
    let {
        parseClassName: n,
        getClassGroupId: i,
        getConflictingClassGroupIds: a,
        sortModifiers: o,
        postfixLookupClassGroupIds: s,
      } = t,
      c = [],
      l = e.trim().split(gr),
      u = ``;
    for (let e = l.length - 1; e >= 0; --e) {
      let t = l[e],
        {
          isExternal: d,
          modifiers: f,
          hasImportantModifier: p,
          baseClassName: m,
          maybePostfixModifierPosition: h,
        } = n(t);
      if (d) {
        u = t + (u.length > 0 ? ` ` + u : u);
        continue;
      }
      let g = !!h,
        _;
      if (g) {
        _ = i(m.substring(0, h));
        let e = _ && s[_] ? i(m) : void 0;
        e && e !== _ && ((_ = e), (g = !1));
      } else _ = i(m);
      if (!_) {
        if (!g || ((_ = i(m)), !_)) {
          u = t + (u.length > 0 ? ` ` + u : u);
          continue;
        }
        g = !1;
      }
      let v = f.length === 0 ? `` : f.length === 1 ? f[0] : o(f).join(`:`),
        y = p ? v + pr : v,
        b = y + _;
      if (c.indexOf(b) > -1) continue;
      c.push(b);
      let x = a(_, g);
      for (let e = 0; e < x.length; ++e) {
        let t = x[e];
        c.push(y + t);
      }
      u = t + (u.length > 0 ? ` ` + u : u);
    }
    return u;
  },
  twJoin = (...e) => {
    let t = 0,
      n,
      i,
      a = ``;
    for (; t < e.length;)
      (n = e[t++]) && (i = toValue(n)) && (a && (a += ` `), (a += i));
    return a;
  },
  toValue = (e) => {
    if (typeof e == `string`) return e;
    let t,
      n = ``;
    for (let i = 0; i < e.length; i++)
      e[i] && (t = toValue(e[i])) && (n && (n += ` `), (n += t));
    return n;
  },
  createTailwindMerge = (e, ...t) => {
    let n,
      i,
      a,
      o,
      initTailwindMerge = (s) => (
        (n = createConfigUtils(t.reduce((e, t) => t(e), e()))),
        (i = n.cache.get),
        (a = n.cache.set),
        (o = tailwindMerge),
        tailwindMerge(s)
      ),
      tailwindMerge = (e) => {
        let t = i(e);
        if (t) return t;
        let o = mergeClassList(e, n);
        return (a(e, o), o);
      };
    return ((o = initTailwindMerge), (...e) => o(twJoin(...e)));
  },
  _r = [],
  fromTheme = (e) => {
    let themeGetter = (t) => t[e] || _r;
    return (
      (themeGetter.isThemeGetter = !0),
      (themeGetter.themeKey = e),
      themeGetter
    );
  },
  vr = /^\[(?:(\w[\w-]*):)?(.+)\]$/i,
  yr = /^\((?:(\w[\w-]*):)?(.+)\)$/i,
  br = /^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/,
  xr = /^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/,
  Sr =
    /\d+(%|px|r?em|[sdl]?v([hwib]|min|max)|pt|pc|in|cm|mm|cap|ch|ex|r?lh|cq(w|h|i|b|min|max))|\b(calc|min|max|clamp)\(.+\)|^0$/,
  Cr = /^(rgba?|hsla?|hwb|(ok)?(lab|lch)|color-mix|color|light-dark)\(.+\)$/,
  wr = /^(inset_)?-?((\d+)?\.?(\d+)[a-z]+|0)_-?((\d+)?\.?(\d+)[a-z]+|0)/,
  Tr =
    /^(url|image|image-set|cross-fade|element|(repeating-)?(linear|radial|conic)-gradient)\(.+\)$/,
  isFraction = (e) => br.test(e),
  isNumber = (e) => !!e && !Number.isNaN(Number(e)),
  isInteger = (e) => !!e && Number.isInteger(Number(e)),
  isPercent = (e) => e.endsWith(`%`) && isNumber(e.slice(0, -1)),
  isTshirtSize = (e) => xr.test(e),
  isAny = () => !0,
  isLengthOnly = (e) => Sr.test(e) && !Cr.test(e),
  isNever = () => !1,
  isShadow = (e) => wr.test(e),
  isImage = (e) => Tr.test(e),
  isAnyNonArbitrary = (e) => !isArbitraryValue(e) && !isArbitraryVariable(e),
  isNamedContainerQuery = (e) =>
    e.startsWith(`@container`) &&
    ((e[10] === `/` && e[11] !== void 0) ||
      (e[11] === `s` && e[16] !== void 0 && e.startsWith(`-size/`, 10)) ||
      (e[11] === `n` && e[18] !== void 0 && e.startsWith(`-normal/`, 10))),
  isArbitrarySize = (e) => getIsArbitraryValue(e, isLabelSize, isNever),
  isArbitraryValue = (e) => vr.test(e),
  isArbitraryLength = (e) =>
    getIsArbitraryValue(e, isLabelLength, isLengthOnly),
  isArbitraryNumber = (e) => getIsArbitraryValue(e, isLabelNumber, isNumber),
  isArbitraryWeight = (e) => getIsArbitraryValue(e, isLabelWeight, isAny),
  isArbitraryFamilyName = (e) =>
    getIsArbitraryValue(e, isLabelFamilyName, isNever),
  isArbitraryPosition = (e) => getIsArbitraryValue(e, isLabelPosition, isNever),
  isArbitraryImage = (e) => getIsArbitraryValue(e, isLabelImage, isImage),
  isArbitraryShadow = (e) => getIsArbitraryValue(e, isLabelShadow, isShadow),
  isArbitraryVariable = (e) => yr.test(e),
  isArbitraryVariableLength = (e) => getIsArbitraryVariable(e, isLabelLength),
  isArbitraryVariableFamilyName = (e) =>
    getIsArbitraryVariable(e, isLabelFamilyName),
  isArbitraryVariablePosition = (e) =>
    getIsArbitraryVariable(e, isLabelPosition),
  isArbitraryVariableSize = (e) => getIsArbitraryVariable(e, isLabelSize),
  isArbitraryVariableImage = (e) => getIsArbitraryVariable(e, isLabelImage),
  isArbitraryVariableShadow = (e) =>
    getIsArbitraryVariable(e, isLabelShadow, !0),
  isArbitraryVariableWeight = (e) =>
    getIsArbitraryVariable(e, isLabelWeight, !0),
  getIsArbitraryValue = (e, t, n) => {
    let i = vr.exec(e);
    return i ? (i[1] ? t(i[1]) : n(i[2])) : !1;
  },
  getIsArbitraryVariable = (e, t, n = !1) => {
    let i = yr.exec(e);
    return i ? (i[1] ? t(i[1]) : n) : !1;
  },
  isLabelPosition = (e) => e === `position` || e === `percentage`,
  isLabelImage = (e) => e === `image` || e === `url`,
  isLabelSize = (e) => e === `length` || e === `size` || e === `bg-size`,
  isLabelLength = (e) => e === `length`,
  isLabelNumber = (e) => e === `number`,
  isLabelFamilyName = (e) => e === `family-name`,
  isLabelWeight = (e) => e === `number` || e === `weight`,
  isLabelShadow = (e) => e === `shadow`,
  getDefaultConfig = () => {
    let e = fromTheme(`color`),
      t = fromTheme(`font`),
      n = fromTheme(`text`),
      i = fromTheme(`font-weight`),
      a = fromTheme(`tracking`),
      o = fromTheme(`leading`),
      s = fromTheme(`breakpoint`),
      c = fromTheme(`container`),
      l = fromTheme(`spacing`),
      u = fromTheme(`radius`),
      d = fromTheme(`shadow`),
      f = fromTheme(`inset-shadow`),
      p = fromTheme(`text-shadow`),
      m = fromTheme(`drop-shadow`),
      h = fromTheme(`blur`),
      g = fromTheme(`perspective`),
      _ = fromTheme(`aspect`),
      v = fromTheme(`ease`),
      y = fromTheme(`animate`),
      scaleBreak = () => [
        `auto`,
        `avoid`,
        `all`,
        `avoid-page`,
        `page`,
        `left`,
        `right`,
        `column`,
      ],
      scalePosition = () => [
        `center`,
        `top`,
        `bottom`,
        `left`,
        `right`,
        `top-left`,
        `left-top`,
        `top-right`,
        `right-top`,
        `bottom-right`,
        `right-bottom`,
        `bottom-left`,
        `left-bottom`,
      ],
      scalePositionWithArbitrary = () => [
        ...scalePosition(),
        isArbitraryVariable,
        isArbitraryValue,
      ],
      scaleOverflow = () => [`auto`, `hidden`, `clip`, `visible`, `scroll`],
      scaleOverscroll = () => [`auto`, `contain`, `none`],
      scaleUnambiguousSpacing = () => [
        isArbitraryVariable,
        isArbitraryValue,
        l,
      ],
      scaleInset = () => [
        isFraction,
        `full`,
        `auto`,
        ...scaleUnambiguousSpacing(),
      ],
      scaleGridTemplateColsRows = () => [
        isInteger,
        `none`,
        `subgrid`,
        isArbitraryVariable,
        isArbitraryValue,
      ],
      scaleGridColRowStartAndEnd = () => [
        `auto`,
        { span: [`full`, isInteger, isArbitraryVariable, isArbitraryValue] },
        isInteger,
        isArbitraryVariable,
        isArbitraryValue,
      ],
      scaleGridColRowStartOrEnd = () => [
        isInteger,
        `auto`,
        isArbitraryVariable,
        isArbitraryValue,
      ],
      scaleGridAutoColsRows = () => [
        `auto`,
        `min`,
        `max`,
        `fr`,
        isArbitraryVariable,
        isArbitraryValue,
      ],
      scaleAlignPrimaryAxis = () => [
        `start`,
        `end`,
        `center`,
        `between`,
        `around`,
        `evenly`,
        `stretch`,
        `baseline`,
        `center-safe`,
        `end-safe`,
      ],
      scaleAlignSecondaryAxis = () => [
        `start`,
        `end`,
        `center`,
        `stretch`,
        `center-safe`,
        `end-safe`,
      ],
      scaleMargin = () => [`auto`, ...scaleUnambiguousSpacing()],
      scaleSizing = () => [
        isFraction,
        `auto`,
        `full`,
        `dvw`,
        `dvh`,
        `lvw`,
        `lvh`,
        `svw`,
        `svh`,
        `min`,
        `max`,
        `fit`,
        ...scaleUnambiguousSpacing(),
      ],
      scaleSizingInline = () => [
        c,
        isFraction,
        `screen`,
        `full`,
        `dvw`,
        `lvw`,
        `svw`,
        `min`,
        `max`,
        `fit`,
        ...scaleUnambiguousSpacing(),
      ],
      scaleSizingBlock = () => [
        isFraction,
        `screen`,
        `full`,
        `lh`,
        `dvh`,
        `lvh`,
        `svh`,
        `min`,
        `max`,
        `fit`,
        ...scaleUnambiguousSpacing(),
      ],
      scaleColor = () => [e, isArbitraryVariable, isArbitraryValue],
      scaleBgPosition = () => [
        ...scalePosition(),
        isArbitraryVariablePosition,
        isArbitraryPosition,
        { position: [isArbitraryVariable, isArbitraryValue] },
      ],
      scaleBgRepeat = () => [
        `no-repeat`,
        { repeat: [``, `x`, `y`, `space`, `round`] },
      ],
      scaleBgSize = () => [
        `auto`,
        `cover`,
        `contain`,
        isArbitraryVariableSize,
        isArbitrarySize,
        { size: [isArbitraryVariable, isArbitraryValue] },
      ],
      scaleGradientStopPosition = () => [
        isPercent,
        isArbitraryVariableLength,
        isArbitraryLength,
      ],
      scaleRadius = () => [
        ``,
        `none`,
        `full`,
        u,
        isArbitraryVariable,
        isArbitraryValue,
      ],
      scaleBorderWidth = () => [
        ``,
        isNumber,
        isArbitraryVariableLength,
        isArbitraryLength,
      ],
      scaleLineStyle = () => [`solid`, `dashed`, `dotted`, `double`],
      scaleBlendMode = () => [
        `normal`,
        `multiply`,
        `screen`,
        `overlay`,
        `darken`,
        `lighten`,
        `color-dodge`,
        `color-burn`,
        `hard-light`,
        `soft-light`,
        `difference`,
        `exclusion`,
        `hue`,
        `saturation`,
        `color`,
        `luminosity`,
      ],
      scaleMaskImagePosition = () => [
        isNumber,
        isPercent,
        isArbitraryVariablePosition,
        isArbitraryPosition,
      ],
      scaleBlur = () => [``, `none`, h, isArbitraryVariable, isArbitraryValue],
      scaleRotate = () => [
        `none`,
        isNumber,
        isArbitraryVariable,
        isArbitraryValue,
      ],
      scaleScale = () => [
        `none`,
        isNumber,
        isArbitraryVariable,
        isArbitraryValue,
      ],
      scaleSkew = () => [isNumber, isArbitraryVariable, isArbitraryValue],
      scaleTranslate = () => [isFraction, `full`, ...scaleUnambiguousSpacing()];
    return {
      cacheSize: 500,
      theme: {
        animate: [`spin`, `ping`, `pulse`, `bounce`],
        aspect: [`video`],
        blur: [isTshirtSize],
        breakpoint: [isTshirtSize],
        color: [isAny],
        container: [isTshirtSize],
        "drop-shadow": [isTshirtSize],
        ease: [`in`, `out`, `in-out`],
        font: [isAnyNonArbitrary],
        "font-weight": [
          `thin`,
          `extralight`,
          `light`,
          `normal`,
          `medium`,
          `semibold`,
          `bold`,
          `extrabold`,
          `black`,
        ],
        "inset-shadow": [isTshirtSize],
        leading: [`none`, `tight`, `snug`, `normal`, `relaxed`, `loose`],
        perspective: [
          `dramatic`,
          `near`,
          `normal`,
          `midrange`,
          `distant`,
          `none`,
        ],
        radius: [isTshirtSize],
        shadow: [isTshirtSize],
        spacing: [`px`, isNumber],
        text: [isTshirtSize],
        "text-shadow": [isTshirtSize],
        tracking: [`tighter`, `tight`, `normal`, `wide`, `wider`, `widest`],
      },
      classGroups: {
        aspect: [
          {
            aspect: [
              `auto`,
              `square`,
              isFraction,
              isArbitraryValue,
              isArbitraryVariable,
              _,
            ],
          },
        ],
        container: [`container`],
        "container-type": [
          {
            "@container": [
              ``,
              `normal`,
              `size`,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "container-named": [isNamedContainerQuery],
        columns: [
          {
            columns: [
              isNumber,
              `auto`,
              isArbitraryValue,
              isArbitraryVariable,
              c,
            ],
          },
        ],
        "break-after": [{ "break-after": scaleBreak() }],
        "break-before": [{ "break-before": scaleBreak() }],
        "break-inside": [
          { "break-inside": [`auto`, `avoid`, `avoid-page`, `avoid-column`] },
        ],
        "box-decoration": [{ "box-decoration": [`slice`, `clone`] }],
        box: [{ box: [`border`, `content`] }],
        display: [
          `block`,
          `inline-block`,
          `inline`,
          `flex`,
          `inline-flex`,
          `table`,
          `inline-table`,
          `table-caption`,
          `table-cell`,
          `table-column`,
          `table-column-group`,
          `table-footer-group`,
          `table-header-group`,
          `table-row-group`,
          `table-row`,
          `flow-root`,
          `grid`,
          `inline-grid`,
          `contents`,
          `list-item`,
          `hidden`,
        ],
        sr: [`sr-only`, `not-sr-only`],
        float: [{ float: [`right`, `left`, `none`, `start`, `end`] }],
        clear: [{ clear: [`left`, `right`, `both`, `none`, `start`, `end`] }],
        isolation: [`isolate`, `isolation-auto`],
        "object-fit": [
          { object: [`contain`, `cover`, `fill`, `none`, `scale-down`] },
        ],
        "object-position": [{ object: scalePositionWithArbitrary() }],
        overflow: [{ overflow: scaleOverflow() }],
        "overflow-x": [{ "overflow-x": scaleOverflow() }],
        "overflow-y": [{ "overflow-y": scaleOverflow() }],
        overscroll: [{ overscroll: scaleOverscroll() }],
        "overscroll-x": [{ "overscroll-x": scaleOverscroll() }],
        "overscroll-y": [{ "overscroll-y": scaleOverscroll() }],
        position: [`static`, `fixed`, `absolute`, `relative`, `sticky`],
        inset: [{ inset: scaleInset() }],
        "inset-x": [{ "inset-x": scaleInset() }],
        "inset-y": [{ "inset-y": scaleInset() }],
        start: [{ "inset-s": scaleInset(), start: scaleInset() }],
        end: [{ "inset-e": scaleInset(), end: scaleInset() }],
        "inset-bs": [{ "inset-bs": scaleInset() }],
        "inset-be": [{ "inset-be": scaleInset() }],
        top: [{ top: scaleInset() }],
        right: [{ right: scaleInset() }],
        bottom: [{ bottom: scaleInset() }],
        left: [{ left: scaleInset() }],
        visibility: [`visible`, `invisible`, `collapse`],
        z: [{ z: [isInteger, `auto`, isArbitraryVariable, isArbitraryValue] }],
        basis: [
          {
            basis: [
              isFraction,
              `full`,
              `auto`,
              c,
              ...scaleUnambiguousSpacing(),
            ],
          },
        ],
        "flex-direction": [
          { flex: [`row`, `row-reverse`, `col`, `col-reverse`] },
        ],
        "flex-wrap": [{ flex: [`nowrap`, `wrap`, `wrap-reverse`] }],
        flex: [
          {
            flex: [
              isNumber,
              isFraction,
              `auto`,
              `initial`,
              `none`,
              isArbitraryValue,
            ],
          },
        ],
        grow: [{ grow: [``, isNumber, isArbitraryVariable, isArbitraryValue] }],
        shrink: [
          { shrink: [``, isNumber, isArbitraryVariable, isArbitraryValue] },
        ],
        order: [
          {
            order: [
              isInteger,
              `first`,
              `last`,
              `none`,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "grid-cols": [{ "grid-cols": scaleGridTemplateColsRows() }],
        "col-start-end": [{ col: scaleGridColRowStartAndEnd() }],
        "col-start": [{ "col-start": scaleGridColRowStartOrEnd() }],
        "col-end": [{ "col-end": scaleGridColRowStartOrEnd() }],
        "grid-rows": [{ "grid-rows": scaleGridTemplateColsRows() }],
        "row-start-end": [{ row: scaleGridColRowStartAndEnd() }],
        "row-start": [{ "row-start": scaleGridColRowStartOrEnd() }],
        "row-end": [{ "row-end": scaleGridColRowStartOrEnd() }],
        "grid-flow": [
          { "grid-flow": [`row`, `col`, `dense`, `row-dense`, `col-dense`] },
        ],
        "auto-cols": [{ "auto-cols": scaleGridAutoColsRows() }],
        "auto-rows": [{ "auto-rows": scaleGridAutoColsRows() }],
        gap: [{ gap: scaleUnambiguousSpacing() }],
        "gap-x": [{ "gap-x": scaleUnambiguousSpacing() }],
        "gap-y": [{ "gap-y": scaleUnambiguousSpacing() }],
        "justify-content": [
          { justify: [...scaleAlignPrimaryAxis(), `normal`] },
        ],
        "justify-items": [
          { "justify-items": [...scaleAlignSecondaryAxis(), `normal`] },
        ],
        "justify-self": [
          { "justify-self": [`auto`, ...scaleAlignSecondaryAxis()] },
        ],
        "align-content": [{ content: [`normal`, ...scaleAlignPrimaryAxis()] }],
        "align-items": [
          { items: [...scaleAlignSecondaryAxis(), { baseline: [``, `last`] }] },
        ],
        "align-self": [
          {
            self: [
              `auto`,
              ...scaleAlignSecondaryAxis(),
              { baseline: [``, `last`] },
            ],
          },
        ],
        "place-content": [{ "place-content": scaleAlignPrimaryAxis() }],
        "place-items": [
          { "place-items": [...scaleAlignSecondaryAxis(), `baseline`] },
        ],
        "place-self": [
          { "place-self": [`auto`, ...scaleAlignSecondaryAxis()] },
        ],
        p: [{ p: scaleUnambiguousSpacing() }],
        px: [{ px: scaleUnambiguousSpacing() }],
        py: [{ py: scaleUnambiguousSpacing() }],
        ps: [{ ps: scaleUnambiguousSpacing() }],
        pe: [{ pe: scaleUnambiguousSpacing() }],
        pbs: [{ pbs: scaleUnambiguousSpacing() }],
        pbe: [{ pbe: scaleUnambiguousSpacing() }],
        pt: [{ pt: scaleUnambiguousSpacing() }],
        pr: [{ pr: scaleUnambiguousSpacing() }],
        pb: [{ pb: scaleUnambiguousSpacing() }],
        pl: [{ pl: scaleUnambiguousSpacing() }],
        m: [{ m: scaleMargin() }],
        mx: [{ mx: scaleMargin() }],
        my: [{ my: scaleMargin() }],
        ms: [{ ms: scaleMargin() }],
        me: [{ me: scaleMargin() }],
        mbs: [{ mbs: scaleMargin() }],
        mbe: [{ mbe: scaleMargin() }],
        mt: [{ mt: scaleMargin() }],
        mr: [{ mr: scaleMargin() }],
        mb: [{ mb: scaleMargin() }],
        ml: [{ ml: scaleMargin() }],
        "space-x": [{ "space-x": scaleUnambiguousSpacing() }],
        "space-x-reverse": [`space-x-reverse`],
        "space-y": [{ "space-y": scaleUnambiguousSpacing() }],
        "space-y-reverse": [`space-y-reverse`],
        size: [{ size: scaleSizing() }],
        "inline-size": [{ inline: [`auto`, ...scaleSizingInline()] }],
        "min-inline-size": [{ "min-inline": [`auto`, ...scaleSizingInline()] }],
        "max-inline-size": [{ "max-inline": [`none`, ...scaleSizingInline()] }],
        "block-size": [{ block: [`auto`, ...scaleSizingBlock()] }],
        "min-block-size": [{ "min-block": [`auto`, ...scaleSizingBlock()] }],
        "max-block-size": [{ "max-block": [`none`, ...scaleSizingBlock()] }],
        w: [{ w: [c, `screen`, ...scaleSizing()] }],
        "min-w": [{ "min-w": [c, `screen`, `none`, ...scaleSizing()] }],
        "max-w": [
          {
            "max-w": [
              c,
              `screen`,
              `none`,
              `prose`,
              { screen: [s] },
              ...scaleSizing(),
            ],
          },
        ],
        h: [{ h: [`screen`, `lh`, ...scaleSizing()] }],
        "min-h": [{ "min-h": [`screen`, `lh`, `none`, ...scaleSizing()] }],
        "max-h": [{ "max-h": [`screen`, `lh`, `none`, ...scaleSizing()] }],
        "font-size": [
          { text: [`base`, n, isArbitraryVariableLength, isArbitraryLength] },
        ],
        "font-smoothing": [`antialiased`, `subpixel-antialiased`],
        "font-style": [`italic`, `not-italic`],
        "font-weight": [
          { font: [i, isArbitraryVariableWeight, isArbitraryWeight] },
        ],
        "font-stretch": [
          {
            "font-stretch": [
              `ultra-condensed`,
              `extra-condensed`,
              `condensed`,
              `semi-condensed`,
              `normal`,
              `semi-expanded`,
              `expanded`,
              `extra-expanded`,
              `ultra-expanded`,
              isPercent,
              isArbitraryValue,
            ],
          },
        ],
        "font-family": [
          { font: [isArbitraryVariableFamilyName, isArbitraryFamilyName, t] },
        ],
        "font-features": [{ "font-features": [isArbitraryValue] }],
        "fvn-normal": [`normal-nums`],
        "fvn-ordinal": [`ordinal`],
        "fvn-slashed-zero": [`slashed-zero`],
        "fvn-figure": [`lining-nums`, `oldstyle-nums`],
        "fvn-spacing": [`proportional-nums`, `tabular-nums`],
        "fvn-fraction": [`diagonal-fractions`, `stacked-fractions`],
        tracking: [{ tracking: [a, isArbitraryVariable, isArbitraryValue] }],
        "line-clamp": [
          {
            "line-clamp": [
              isNumber,
              `none`,
              isArbitraryVariable,
              isArbitraryNumber,
            ],
          },
        ],
        leading: [{ leading: [`none`, o, ...scaleUnambiguousSpacing()] }],
        "list-image": [
          { "list-image": [`none`, isArbitraryVariable, isArbitraryValue] },
        ],
        "list-style-position": [{ list: [`inside`, `outside`] }],
        "list-style-type": [
          {
            list: [
              `disc`,
              `decimal`,
              `none`,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "text-alignment": [
          { text: [`left`, `center`, `right`, `justify`, `start`, `end`] },
        ],
        "placeholder-color": [{ placeholder: scaleColor() }],
        "text-color": [{ text: scaleColor() }],
        "text-decoration": [
          `underline`,
          `overline`,
          `line-through`,
          `no-underline`,
        ],
        "text-decoration-style": [
          { decoration: [...scaleLineStyle(), `wavy`] },
        ],
        "text-decoration-thickness": [
          {
            decoration: [
              isNumber,
              `from-font`,
              `auto`,
              isArbitraryVariable,
              isArbitraryLength,
            ],
          },
        ],
        "text-decoration-color": [{ decoration: scaleColor() }],
        "underline-offset": [
          {
            "underline-offset": [
              isNumber,
              `auto`,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "text-transform": [
          `uppercase`,
          `lowercase`,
          `capitalize`,
          `normal-case`,
        ],
        "text-overflow": [`truncate`, `text-ellipsis`, `text-clip`],
        "text-wrap": [{ text: [`wrap`, `nowrap`, `balance`, `pretty`] }],
        indent: [{ indent: scaleUnambiguousSpacing() }],
        "tab-size": [
          { tab: [isInteger, isArbitraryVariable, isArbitraryValue] },
        ],
        "vertical-align": [
          {
            align: [
              `baseline`,
              `top`,
              `middle`,
              `bottom`,
              `text-top`,
              `text-bottom`,
              `sub`,
              `super`,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        whitespace: [
          {
            whitespace: [
              `normal`,
              `nowrap`,
              `pre`,
              `pre-line`,
              `pre-wrap`,
              `break-spaces`,
            ],
          },
        ],
        break: [{ break: [`normal`, `words`, `all`, `keep`] }],
        wrap: [{ wrap: [`break-word`, `anywhere`, `normal`] }],
        hyphens: [{ hyphens: [`none`, `manual`, `auto`] }],
        content: [{ content: [`none`, isArbitraryVariable, isArbitraryValue] }],
        "bg-attachment": [{ bg: [`fixed`, `local`, `scroll`] }],
        "bg-clip": [{ "bg-clip": [`border`, `padding`, `content`, `text`] }],
        "bg-origin": [{ "bg-origin": [`border`, `padding`, `content`] }],
        "bg-position": [{ bg: scaleBgPosition() }],
        "bg-repeat": [{ bg: scaleBgRepeat() }],
        "bg-size": [{ bg: scaleBgSize() }],
        "bg-image": [
          {
            bg: [
              `none`,
              {
                linear: [
                  { to: [`t`, `tr`, `r`, `br`, `b`, `bl`, `l`, `tl`] },
                  isInteger,
                  isArbitraryVariable,
                  isArbitraryValue,
                ],
                radial: [``, isArbitraryVariable, isArbitraryValue],
                conic: [``, isInteger, isArbitraryVariable, isArbitraryValue],
              },
              isArbitraryVariableImage,
              isArbitraryImage,
            ],
          },
        ],
        "bg-color": [{ bg: scaleColor() }],
        "gradient-from-pos": [{ from: scaleGradientStopPosition() }],
        "gradient-via-pos": [{ via: scaleGradientStopPosition() }],
        "gradient-to-pos": [{ to: scaleGradientStopPosition() }],
        "gradient-from": [{ from: scaleColor() }],
        "gradient-via": [{ via: scaleColor() }],
        "gradient-to": [{ to: scaleColor() }],
        rounded: [{ rounded: scaleRadius() }],
        "rounded-s": [{ "rounded-s": scaleRadius() }],
        "rounded-e": [{ "rounded-e": scaleRadius() }],
        "rounded-t": [{ "rounded-t": scaleRadius() }],
        "rounded-r": [{ "rounded-r": scaleRadius() }],
        "rounded-b": [{ "rounded-b": scaleRadius() }],
        "rounded-l": [{ "rounded-l": scaleRadius() }],
        "rounded-ss": [{ "rounded-ss": scaleRadius() }],
        "rounded-se": [{ "rounded-se": scaleRadius() }],
        "rounded-ee": [{ "rounded-ee": scaleRadius() }],
        "rounded-es": [{ "rounded-es": scaleRadius() }],
        "rounded-tl": [{ "rounded-tl": scaleRadius() }],
        "rounded-tr": [{ "rounded-tr": scaleRadius() }],
        "rounded-br": [{ "rounded-br": scaleRadius() }],
        "rounded-bl": [{ "rounded-bl": scaleRadius() }],
        "border-w": [{ border: scaleBorderWidth() }],
        "border-w-x": [{ "border-x": scaleBorderWidth() }],
        "border-w-y": [{ "border-y": scaleBorderWidth() }],
        "border-w-s": [{ "border-s": scaleBorderWidth() }],
        "border-w-e": [{ "border-e": scaleBorderWidth() }],
        "border-w-bs": [{ "border-bs": scaleBorderWidth() }],
        "border-w-be": [{ "border-be": scaleBorderWidth() }],
        "border-w-t": [{ "border-t": scaleBorderWidth() }],
        "border-w-r": [{ "border-r": scaleBorderWidth() }],
        "border-w-b": [{ "border-b": scaleBorderWidth() }],
        "border-w-l": [{ "border-l": scaleBorderWidth() }],
        "divide-x": [{ "divide-x": scaleBorderWidth() }],
        "divide-x-reverse": [`divide-x-reverse`],
        "divide-y": [{ "divide-y": scaleBorderWidth() }],
        "divide-y-reverse": [`divide-y-reverse`],
        "border-style": [{ border: [...scaleLineStyle(), `hidden`, `none`] }],
        "divide-style": [{ divide: [...scaleLineStyle(), `hidden`, `none`] }],
        "border-color": [{ border: scaleColor() }],
        "border-color-x": [{ "border-x": scaleColor() }],
        "border-color-y": [{ "border-y": scaleColor() }],
        "border-color-s": [{ "border-s": scaleColor() }],
        "border-color-e": [{ "border-e": scaleColor() }],
        "border-color-bs": [{ "border-bs": scaleColor() }],
        "border-color-be": [{ "border-be": scaleColor() }],
        "border-color-t": [{ "border-t": scaleColor() }],
        "border-color-r": [{ "border-r": scaleColor() }],
        "border-color-b": [{ "border-b": scaleColor() }],
        "border-color-l": [{ "border-l": scaleColor() }],
        "divide-color": [{ divide: scaleColor() }],
        "outline-style": [{ outline: [...scaleLineStyle(), `none`, `hidden`] }],
        "outline-offset": [
          {
            "outline-offset": [isNumber, isArbitraryVariable, isArbitraryValue],
          },
        ],
        "outline-w": [
          {
            outline: [
              ``,
              isNumber,
              isArbitraryVariableLength,
              isArbitraryLength,
            ],
          },
        ],
        "outline-color": [{ outline: scaleColor() }],
        shadow: [
          {
            shadow: [
              ``,
              `inner`,
              `none`,
              d,
              isArbitraryVariableShadow,
              isArbitraryShadow,
            ],
          },
        ],
        "shadow-color": [{ shadow: scaleColor() }],
        "inset-shadow": [
          {
            "inset-shadow": [
              `none`,
              f,
              isArbitraryVariableShadow,
              isArbitraryShadow,
            ],
          },
        ],
        "inset-shadow-color": [{ "inset-shadow": scaleColor() }],
        "ring-w": [{ ring: scaleBorderWidth() }],
        "ring-w-inset": [`ring-inset`],
        "ring-color": [{ ring: scaleColor() }],
        "ring-offset-w": [{ "ring-offset": [isNumber, isArbitraryLength] }],
        "ring-offset-color": [{ "ring-offset": scaleColor() }],
        "inset-ring-w": [{ "inset-ring": scaleBorderWidth() }],
        "inset-ring-color": [{ "inset-ring": scaleColor() }],
        "text-shadow": [
          {
            "text-shadow": [
              `none`,
              p,
              isArbitraryVariableShadow,
              isArbitraryShadow,
            ],
          },
        ],
        "text-shadow-color": [{ "text-shadow": scaleColor() }],
        opacity: [
          { opacity: [isNumber, isArbitraryVariable, isArbitraryValue] },
        ],
        "mix-blend": [
          { "mix-blend": [...scaleBlendMode(), `plus-darker`, `plus-lighter`] },
        ],
        "bg-blend": [{ "bg-blend": scaleBlendMode() }],
        "mask-clip": [
          {
            "mask-clip": [
              `border`,
              `padding`,
              `content`,
              `fill`,
              `stroke`,
              `view`,
            ],
          },
          `mask-no-clip`,
        ],
        "mask-composite": [
          { mask: [`add`, `subtract`, `intersect`, `exclude`] },
        ],
        "mask-image-linear-pos": [{ "mask-linear": [isNumber] }],
        "mask-image-linear-from-pos": [
          { "mask-linear-from": scaleMaskImagePosition() },
        ],
        "mask-image-linear-to-pos": [
          { "mask-linear-to": scaleMaskImagePosition() },
        ],
        "mask-image-linear-from-color": [{ "mask-linear-from": scaleColor() }],
        "mask-image-linear-to-color": [{ "mask-linear-to": scaleColor() }],
        "mask-image-t-from-pos": [{ "mask-t-from": scaleMaskImagePosition() }],
        "mask-image-t-to-pos": [{ "mask-t-to": scaleMaskImagePosition() }],
        "mask-image-t-from-color": [{ "mask-t-from": scaleColor() }],
        "mask-image-t-to-color": [{ "mask-t-to": scaleColor() }],
        "mask-image-r-from-pos": [{ "mask-r-from": scaleMaskImagePosition() }],
        "mask-image-r-to-pos": [{ "mask-r-to": scaleMaskImagePosition() }],
        "mask-image-r-from-color": [{ "mask-r-from": scaleColor() }],
        "mask-image-r-to-color": [{ "mask-r-to": scaleColor() }],
        "mask-image-b-from-pos": [{ "mask-b-from": scaleMaskImagePosition() }],
        "mask-image-b-to-pos": [{ "mask-b-to": scaleMaskImagePosition() }],
        "mask-image-b-from-color": [{ "mask-b-from": scaleColor() }],
        "mask-image-b-to-color": [{ "mask-b-to": scaleColor() }],
        "mask-image-l-from-pos": [{ "mask-l-from": scaleMaskImagePosition() }],
        "mask-image-l-to-pos": [{ "mask-l-to": scaleMaskImagePosition() }],
        "mask-image-l-from-color": [{ "mask-l-from": scaleColor() }],
        "mask-image-l-to-color": [{ "mask-l-to": scaleColor() }],
        "mask-image-x-from-pos": [{ "mask-x-from": scaleMaskImagePosition() }],
        "mask-image-x-to-pos": [{ "mask-x-to": scaleMaskImagePosition() }],
        "mask-image-x-from-color": [{ "mask-x-from": scaleColor() }],
        "mask-image-x-to-color": [{ "mask-x-to": scaleColor() }],
        "mask-image-y-from-pos": [{ "mask-y-from": scaleMaskImagePosition() }],
        "mask-image-y-to-pos": [{ "mask-y-to": scaleMaskImagePosition() }],
        "mask-image-y-from-color": [{ "mask-y-from": scaleColor() }],
        "mask-image-y-to-color": [{ "mask-y-to": scaleColor() }],
        "mask-image-radial": [
          { "mask-radial": [isArbitraryVariable, isArbitraryValue] },
        ],
        "mask-image-radial-from-pos": [
          { "mask-radial-from": scaleMaskImagePosition() },
        ],
        "mask-image-radial-to-pos": [
          { "mask-radial-to": scaleMaskImagePosition() },
        ],
        "mask-image-radial-from-color": [{ "mask-radial-from": scaleColor() }],
        "mask-image-radial-to-color": [{ "mask-radial-to": scaleColor() }],
        "mask-image-radial-shape": [{ "mask-radial": [`circle`, `ellipse`] }],
        "mask-image-radial-size": [
          {
            "mask-radial": [
              { closest: [`side`, `corner`], farthest: [`side`, `corner`] },
            ],
          },
        ],
        "mask-image-radial-pos": [{ "mask-radial-at": scalePosition() }],
        "mask-image-conic-pos": [{ "mask-conic": [isNumber] }],
        "mask-image-conic-from-pos": [
          { "mask-conic-from": scaleMaskImagePosition() },
        ],
        "mask-image-conic-to-pos": [
          { "mask-conic-to": scaleMaskImagePosition() },
        ],
        "mask-image-conic-from-color": [{ "mask-conic-from": scaleColor() }],
        "mask-image-conic-to-color": [{ "mask-conic-to": scaleColor() }],
        "mask-mode": [{ mask: [`alpha`, `luminance`, `match`] }],
        "mask-origin": [
          {
            "mask-origin": [
              `border`,
              `padding`,
              `content`,
              `fill`,
              `stroke`,
              `view`,
            ],
          },
        ],
        "mask-position": [{ mask: scaleBgPosition() }],
        "mask-repeat": [{ mask: scaleBgRepeat() }],
        "mask-size": [{ mask: scaleBgSize() }],
        "mask-type": [{ "mask-type": [`alpha`, `luminance`] }],
        "mask-image": [
          { mask: [`none`, isArbitraryVariable, isArbitraryValue] },
        ],
        filter: [
          { filter: [``, `none`, isArbitraryVariable, isArbitraryValue] },
        ],
        blur: [{ blur: scaleBlur() }],
        brightness: [
          { brightness: [isNumber, isArbitraryVariable, isArbitraryValue] },
        ],
        contrast: [
          { contrast: [isNumber, isArbitraryVariable, isArbitraryValue] },
        ],
        "drop-shadow": [
          {
            "drop-shadow": [
              ``,
              `none`,
              m,
              isArbitraryVariableShadow,
              isArbitraryShadow,
            ],
          },
        ],
        "drop-shadow-color": [{ "drop-shadow": scaleColor() }],
        grayscale: [
          { grayscale: [``, isNumber, isArbitraryVariable, isArbitraryValue] },
        ],
        "hue-rotate": [
          { "hue-rotate": [isNumber, isArbitraryVariable, isArbitraryValue] },
        ],
        invert: [
          { invert: [``, isNumber, isArbitraryVariable, isArbitraryValue] },
        ],
        saturate: [
          { saturate: [isNumber, isArbitraryVariable, isArbitraryValue] },
        ],
        sepia: [
          { sepia: [``, isNumber, isArbitraryVariable, isArbitraryValue] },
        ],
        "backdrop-filter": [
          {
            "backdrop-filter": [
              ``,
              `none`,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "backdrop-blur": [{ "backdrop-blur": scaleBlur() }],
        "backdrop-brightness": [
          {
            "backdrop-brightness": [
              isNumber,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "backdrop-contrast": [
          {
            "backdrop-contrast": [
              isNumber,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "backdrop-grayscale": [
          {
            "backdrop-grayscale": [
              ``,
              isNumber,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "backdrop-hue-rotate": [
          {
            "backdrop-hue-rotate": [
              isNumber,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "backdrop-invert": [
          {
            "backdrop-invert": [
              ``,
              isNumber,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "backdrop-opacity": [
          {
            "backdrop-opacity": [
              isNumber,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "backdrop-saturate": [
          {
            "backdrop-saturate": [
              isNumber,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "backdrop-sepia": [
          {
            "backdrop-sepia": [
              ``,
              isNumber,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "border-collapse": [{ border: [`collapse`, `separate`] }],
        "border-spacing": [{ "border-spacing": scaleUnambiguousSpacing() }],
        "border-spacing-x": [{ "border-spacing-x": scaleUnambiguousSpacing() }],
        "border-spacing-y": [{ "border-spacing-y": scaleUnambiguousSpacing() }],
        "table-layout": [{ table: [`auto`, `fixed`] }],
        caption: [{ caption: [`top`, `bottom`] }],
        transition: [
          {
            transition: [
              ``,
              `all`,
              `colors`,
              `opacity`,
              `shadow`,
              `transform`,
              `none`,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "transition-behavior": [{ transition: [`normal`, `discrete`] }],
        duration: [
          {
            duration: [
              isNumber,
              `initial`,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        ease: [
          {
            ease: [
              `linear`,
              `initial`,
              v,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        delay: [{ delay: [isNumber, isArbitraryVariable, isArbitraryValue] }],
        animate: [
          { animate: [`none`, y, isArbitraryVariable, isArbitraryValue] },
        ],
        backface: [{ backface: [`hidden`, `visible`] }],
        perspective: [
          { perspective: [g, isArbitraryVariable, isArbitraryValue] },
        ],
        "perspective-origin": [
          { "perspective-origin": scalePositionWithArbitrary() },
        ],
        rotate: [{ rotate: scaleRotate() }],
        "rotate-x": [{ "rotate-x": scaleRotate() }],
        "rotate-y": [{ "rotate-y": scaleRotate() }],
        "rotate-z": [{ "rotate-z": scaleRotate() }],
        scale: [{ scale: scaleScale() }],
        "scale-x": [{ "scale-x": scaleScale() }],
        "scale-y": [{ "scale-y": scaleScale() }],
        "scale-z": [{ "scale-z": scaleScale() }],
        "scale-3d": [`scale-3d`],
        skew: [{ skew: scaleSkew() }],
        "skew-x": [{ "skew-x": scaleSkew() }],
        "skew-y": [{ "skew-y": scaleSkew() }],
        transform: [
          {
            transform: [
              isArbitraryVariable,
              isArbitraryValue,
              ``,
              `none`,
              `gpu`,
              `cpu`,
            ],
          },
        ],
        "transform-origin": [{ origin: scalePositionWithArbitrary() }],
        "transform-style": [{ transform: [`3d`, `flat`] }],
        translate: [{ translate: scaleTranslate() }],
        "translate-x": [{ "translate-x": scaleTranslate() }],
        "translate-y": [{ "translate-y": scaleTranslate() }],
        "translate-z": [{ "translate-z": scaleTranslate() }],
        "translate-none": [`translate-none`],
        zoom: [{ zoom: [isInteger, isArbitraryVariable, isArbitraryValue] }],
        accent: [{ accent: scaleColor() }],
        appearance: [{ appearance: [`none`, `auto`] }],
        "caret-color": [{ caret: scaleColor() }],
        "color-scheme": [
          {
            scheme: [
              `normal`,
              `dark`,
              `light`,
              `light-dark`,
              `only-dark`,
              `only-light`,
            ],
          },
        ],
        cursor: [
          {
            cursor: [
              `auto`,
              `default`,
              `pointer`,
              `wait`,
              `text`,
              `move`,
              `help`,
              `not-allowed`,
              `none`,
              `context-menu`,
              `progress`,
              `cell`,
              `crosshair`,
              `vertical-text`,
              `alias`,
              `copy`,
              `no-drop`,
              `grab`,
              `grabbing`,
              `all-scroll`,
              `col-resize`,
              `row-resize`,
              `n-resize`,
              `e-resize`,
              `s-resize`,
              `w-resize`,
              `ne-resize`,
              `nw-resize`,
              `se-resize`,
              `sw-resize`,
              `ew-resize`,
              `ns-resize`,
              `nesw-resize`,
              `nwse-resize`,
              `zoom-in`,
              `zoom-out`,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        "field-sizing": [{ "field-sizing": [`fixed`, `content`] }],
        "pointer-events": [{ "pointer-events": [`auto`, `none`] }],
        resize: [{ resize: [`none`, ``, `y`, `x`] }],
        "scroll-behavior": [{ scroll: [`auto`, `smooth`] }],
        "scrollbar-thumb-color": [{ "scrollbar-thumb": scaleColor() }],
        "scrollbar-track-color": [{ "scrollbar-track": scaleColor() }],
        "scrollbar-gutter": [
          { "scrollbar-gutter": [`auto`, `stable`, `both`] },
        ],
        "scrollbar-w": [{ scrollbar: [`auto`, `thin`, `none`] }],
        "scroll-m": [{ "scroll-m": scaleUnambiguousSpacing() }],
        "scroll-mx": [{ "scroll-mx": scaleUnambiguousSpacing() }],
        "scroll-my": [{ "scroll-my": scaleUnambiguousSpacing() }],
        "scroll-ms": [{ "scroll-ms": scaleUnambiguousSpacing() }],
        "scroll-me": [{ "scroll-me": scaleUnambiguousSpacing() }],
        "scroll-mbs": [{ "scroll-mbs": scaleUnambiguousSpacing() }],
        "scroll-mbe": [{ "scroll-mbe": scaleUnambiguousSpacing() }],
        "scroll-mt": [{ "scroll-mt": scaleUnambiguousSpacing() }],
        "scroll-mr": [{ "scroll-mr": scaleUnambiguousSpacing() }],
        "scroll-mb": [{ "scroll-mb": scaleUnambiguousSpacing() }],
        "scroll-ml": [{ "scroll-ml": scaleUnambiguousSpacing() }],
        "scroll-p": [{ "scroll-p": scaleUnambiguousSpacing() }],
        "scroll-px": [{ "scroll-px": scaleUnambiguousSpacing() }],
        "scroll-py": [{ "scroll-py": scaleUnambiguousSpacing() }],
        "scroll-ps": [{ "scroll-ps": scaleUnambiguousSpacing() }],
        "scroll-pe": [{ "scroll-pe": scaleUnambiguousSpacing() }],
        "scroll-pbs": [{ "scroll-pbs": scaleUnambiguousSpacing() }],
        "scroll-pbe": [{ "scroll-pbe": scaleUnambiguousSpacing() }],
        "scroll-pt": [{ "scroll-pt": scaleUnambiguousSpacing() }],
        "scroll-pr": [{ "scroll-pr": scaleUnambiguousSpacing() }],
        "scroll-pb": [{ "scroll-pb": scaleUnambiguousSpacing() }],
        "scroll-pl": [{ "scroll-pl": scaleUnambiguousSpacing() }],
        "snap-align": [{ snap: [`start`, `end`, `center`, `align-none`] }],
        "snap-stop": [{ snap: [`normal`, `always`] }],
        "snap-type": [{ snap: [`none`, `x`, `y`, `both`] }],
        "snap-strictness": [{ snap: [`mandatory`, `proximity`] }],
        touch: [{ touch: [`auto`, `none`, `manipulation`] }],
        "touch-x": [{ "touch-pan": [`x`, `left`, `right`] }],
        "touch-y": [{ "touch-pan": [`y`, `up`, `down`] }],
        "touch-pz": [`touch-pinch-zoom`],
        select: [{ select: [`none`, `text`, `all`, `auto`] }],
        "will-change": [
          {
            "will-change": [
              `auto`,
              `scroll`,
              `contents`,
              `transform`,
              isArbitraryVariable,
              isArbitraryValue,
            ],
          },
        ],
        fill: [{ fill: [`none`, ...scaleColor()] }],
        "stroke-w": [
          {
            stroke: [
              isNumber,
              isArbitraryVariableLength,
              isArbitraryLength,
              isArbitraryNumber,
            ],
          },
        ],
        stroke: [{ stroke: [`none`, ...scaleColor()] }],
        "forced-color-adjust": [{ "forced-color-adjust": [`auto`, `none`] }],
      },
      conflictingClassGroups: {
        "container-named": [`container-type`],
        overflow: [`overflow-x`, `overflow-y`],
        overscroll: [`overscroll-x`, `overscroll-y`],
        inset: [
          `inset-x`,
          `inset-y`,
          `inset-bs`,
          `inset-be`,
          `start`,
          `end`,
          `top`,
          `right`,
          `bottom`,
          `left`,
        ],
        "inset-x": [`start`, `end`, `right`, `left`],
        "inset-y": [`inset-bs`, `inset-be`, `top`, `bottom`],
        flex: [`basis`, `grow`, `shrink`],
        gap: [`gap-x`, `gap-y`],
        p: [`px`, `py`, `ps`, `pe`, `pbs`, `pbe`, `pt`, `pr`, `pb`, `pl`],
        px: [`ps`, `pe`, `pr`, `pl`],
        py: [`pbs`, `pbe`, `pt`, `pb`],
        m: [`mx`, `my`, `ms`, `me`, `mbs`, `mbe`, `mt`, `mr`, `mb`, `ml`],
        mx: [`ms`, `me`, `mr`, `ml`],
        my: [`mbs`, `mbe`, `mt`, `mb`],
        size: [`w`, `h`],
        "font-size": [`leading`],
        "fvn-normal": [
          `fvn-ordinal`,
          `fvn-slashed-zero`,
          `fvn-figure`,
          `fvn-spacing`,
          `fvn-fraction`,
        ],
        "fvn-ordinal": [`fvn-normal`],
        "fvn-slashed-zero": [`fvn-normal`],
        "fvn-figure": [`fvn-normal`],
        "fvn-spacing": [`fvn-normal`],
        "fvn-fraction": [`fvn-normal`],
        "line-clamp": [`display`, `overflow`],
        rounded: [
          `rounded-s`,
          `rounded-e`,
          `rounded-t`,
          `rounded-r`,
          `rounded-b`,
          `rounded-l`,
          `rounded-ss`,
          `rounded-se`,
          `rounded-ee`,
          `rounded-es`,
          `rounded-tl`,
          `rounded-tr`,
          `rounded-br`,
          `rounded-bl`,
        ],
        "rounded-s": [`rounded-ss`, `rounded-es`],
        "rounded-e": [`rounded-se`, `rounded-ee`],
        "rounded-t": [`rounded-tl`, `rounded-tr`],
        "rounded-r": [`rounded-tr`, `rounded-br`],
        "rounded-b": [`rounded-br`, `rounded-bl`],
        "rounded-l": [`rounded-tl`, `rounded-bl`],
        "border-spacing": [`border-spacing-x`, `border-spacing-y`],
        "border-w": [
          `border-w-x`,
          `border-w-y`,
          `border-w-s`,
          `border-w-e`,
          `border-w-bs`,
          `border-w-be`,
          `border-w-t`,
          `border-w-r`,
          `border-w-b`,
          `border-w-l`,
        ],
        "border-w-x": [`border-w-s`, `border-w-e`, `border-w-r`, `border-w-l`],
        "border-w-y": [
          `border-w-bs`,
          `border-w-be`,
          `border-w-t`,
          `border-w-b`,
        ],
        "border-color": [
          `border-color-x`,
          `border-color-y`,
          `border-color-s`,
          `border-color-e`,
          `border-color-bs`,
          `border-color-be`,
          `border-color-t`,
          `border-color-r`,
          `border-color-b`,
          `border-color-l`,
        ],
        "border-color-x": [
          `border-color-s`,
          `border-color-e`,
          `border-color-r`,
          `border-color-l`,
        ],
        "border-color-y": [
          `border-color-bs`,
          `border-color-be`,
          `border-color-t`,
          `border-color-b`,
        ],
        translate: [`translate-x`, `translate-y`, `translate-none`],
        "translate-none": [
          `translate`,
          `translate-x`,
          `translate-y`,
          `translate-z`,
        ],
        "scroll-m": [
          `scroll-mx`,
          `scroll-my`,
          `scroll-ms`,
          `scroll-me`,
          `scroll-mbs`,
          `scroll-mbe`,
          `scroll-mt`,
          `scroll-mr`,
          `scroll-mb`,
          `scroll-ml`,
        ],
        "scroll-mx": [`scroll-ms`, `scroll-me`, `scroll-mr`, `scroll-ml`],
        "scroll-my": [`scroll-mbs`, `scroll-mbe`, `scroll-mt`, `scroll-mb`],
        "scroll-p": [
          `scroll-px`,
          `scroll-py`,
          `scroll-ps`,
          `scroll-pe`,
          `scroll-pbs`,
          `scroll-pbe`,
          `scroll-pt`,
          `scroll-pr`,
          `scroll-pb`,
          `scroll-pl`,
        ],
        "scroll-px": [`scroll-ps`, `scroll-pe`, `scroll-pr`, `scroll-pl`],
        "scroll-py": [`scroll-pbs`, `scroll-pbe`, `scroll-pt`, `scroll-pb`],
        touch: [`touch-x`, `touch-y`, `touch-pz`],
        "touch-x": [`touch`],
        "touch-y": [`touch`],
        "touch-pz": [`touch`],
      },
      conflictingClassGroupModifiers: { "font-size": [`leading`] },
      postfixLookupClassGroups: [`container-type`],
      orderSensitiveModifiers: [
        `*`,
        `**`,
        `after`,
        `backdrop`,
        `before`,
        `details-content`,
        `file`,
        `first-letter`,
        `first-line`,
        `marker`,
        `placeholder`,
        `selection`,
      ],
    };
  },
  Er = createTailwindMerge(getDefaultConfig);
function cn(...e) {
  return Er(clsx(e));
}
function mergeObjects(e, t) {
  if (e && !t) return e;
  if (!e && t) return t;
  if (e || t) return { ...e, ...t };
}
var Dr = {};
function mergeProps(e, t, n, i, a) {
  if (!n && !i && !a && !e) return createInitialMergedProps(t);
  let o = createInitialMergedProps(e);
  return (
    t && (o = mergeInto(o, t)),
    n && (o = mergeInto(o, n)),
    i && (o = mergeInto(o, i)),
    a && (o = mergeInto(o, a)),
    o
  );
}
function mergePropsN(e) {
  if (e.length === 0) return Dr;
  if (e.length === 1) return createInitialMergedProps(e[0]);
  let t = createInitialMergedProps(e[0]);
  for (let n = 1; n < e.length; n += 1) t = mergeInto(t, e[n]);
  return t;
}
function createInitialMergedProps(e) {
  return isPropsGetter(e) ? { ...e(Dr) } : copyInitialProps(e);
}
function mergeInto(e, t) {
  return isPropsGetter(t) ? t(e) : mutablyMergeInto(e, t);
}
function copyInitialProps(e) {
  let t = { ...e };
  for (let e in t) {
    let n = t[e];
    isEventHandler(e, n) && (t[e] = wrapEventHandler(n));
  }
  return t;
}
function mutablyMergeInto(e, t) {
  if (!t) return e;
  for (let n in t) {
    let i = t[n];
    switch (n) {
      case `style`:
        e[n] = mergeObjects(e.style, i);
        break;
      case `className`:
        e[n] = mergeClassNames(e.className, i);
        break;
      default:
        e[n] = isEventHandler(n, i) ? mergeEventHandlers(e[n], i) : i;
    }
  }
  return e;
}
function isEventHandler(e, t) {
  let n = e.charCodeAt(0),
    i = e.charCodeAt(1),
    a = e.charCodeAt(2);
  return (
    n === 111 &&
    i === 110 &&
    a >= 65 &&
    a <= 90 &&
    (typeof t == `function` || t === void 0)
  );
}
function isPropsGetter(e) {
  return typeof e == `function`;
}
function mergeEventHandlers(e, t) {
  return t
    ? e
      ? (...n) => {
          let i = n[0];
          if (isSyntheticEvent(i)) {
            let a = i;
            makeEventPreventable(a);
            let o = t(...n);
            return (a.baseUIHandlerPrevented || e?.(...n), o);
          }
          let a = t(...n);
          return (e?.(...n), a);
        }
      : wrapEventHandler(t)
    : e;
}
function wrapEventHandler(e) {
  return (
    e &&
    ((...t) => {
      let n = t[0];
      return (isSyntheticEvent(n) && makeEventPreventable(n), e(...t));
    })
  );
}
function makeEventPreventable(e) {
  return (
    (e.preventBaseUIHandler = () => {
      e.baseUIHandlerPrevented = !0;
    }),
    e
  );
}
function mergeClassNames(e, t) {
  return t ? (e ? t + ` ` + e : t) : e;
}
function isSyntheticEvent(e) {
  return typeof e == `object` && !!e && `nativeEvent` in e;
}
var Or = {};
function useRefWithInit(e, t) {
  let n = l.useRef(Or);
  return (n.current === Or && (n.current = e(t)), n);
}
function useMergedRefs(e, t, n, i) {
  let a = useRefWithInit(createForkRef).current;
  return (didChange(a, e, t, n, i) && update(a, [e, t, n, i]), a.callback);
}
function useMergedRefsN(e) {
  let t = useRefWithInit(createForkRef).current;
  return (didChangeN(t, e) && update(t, e), t.callback);
}
function createForkRef() {
  return { callback: null, cleanup: null, refs: [] };
}
function didChange(e, t, n, i, a) {
  return (
    e.refs[0] !== t || e.refs[1] !== n || e.refs[2] !== i || e.refs[3] !== a
  );
}
function didChangeN(e, t) {
  return e.refs.length !== t.length || e.refs.some((e, n) => e !== t[n]);
}
function update(e, t) {
  ((e.refs = t),
    (e.callback = t.every((e) => e == null)
      ? null
      : (n) => {
          if (((e.cleanup &&= (e.cleanup(), null)), n != null)) {
            let i = Array(t.length).fill(null);
            for (let e = 0; e < t.length; e += 1) {
              let a = t[e];
              if (a != null)
                switch (typeof a) {
                  case `function`: {
                    let t = a(n);
                    typeof t == `function` && (i[e] = t);
                    break;
                  }
                  case `object`:
                    a.current = n;
                }
            }
            e.cleanup = () => {
              for (let e = 0; e < t.length; e += 1) {
                let n = t[e];
                if (n != null)
                  switch (typeof n) {
                    case `function`: {
                      let t = i[e];
                      typeof t == `function` ? t() : n(null);
                      break;
                    }
                    case `object`:
                      n.current = null;
                  }
              }
            };
          }
        }));
}
var kr = 19;
function isReactVersionAtLeast(e) {
  return kr >= e;
}
function getReactElementRef(e) {
  if (!l.isValidElement(e)) return null;
  let t = e,
    n = t.props;
  return (isReactVersionAtLeast(19) ? n?.ref : t.ref) ?? null;
}
function NOOP() {}
var Ar = Object.freeze([]),
  Q = Object.freeze({});
function getStateAttributesProps(e, t) {
  let n = {};
  for (let i in e) {
    let a = e[i];
    if (t?.hasOwnProperty(i)) {
      let e = t[i](a);
      e != null && Object.assign(n, e);
    } else
      a === !0
        ? (n[`data-${i.toLowerCase()}`] = ``)
        : a && (n[`data-${i.toLowerCase()}`] = a.toString());
  }
  return n;
}
function resolveClassName(e, t) {
  return typeof e == `function` ? e(t) : e;
}
function resolveStyle(e, t) {
  return typeof e == `function` ? e(t) : e;
}
function useRenderElement(e, t, n = {}) {
  let i = t.render;
  n.enabled !== !1 && (i = unwrapLazyRenderProp(i));
  let a = useRenderElementProps(t, n, i);
  if (n.enabled === !1) return null;
  let o = n.state ?? Q;
  return evaluateRenderProp(e, i, a, o);
}
function useRenderElementProps(e, t, n) {
  let { className: i, style: a } = e,
    {
      state: o = Q,
      ref: s,
      props: c,
      stateAttributesMapping: l,
      enabled: u = !0,
    } = t,
    d = u ? resolveClassName(i, o) : void 0,
    f = u ? resolveStyle(a, o) : void 0,
    p = u ? getStateAttributesProps(o, l) : Q,
    m = u && c ? resolveRenderFunctionProps(c) : void 0,
    h = u ? (mergeObjects(p, m) ?? {}) : Q;
  return (
    typeof document < `u` &&
      (u
        ? (h.ref = Array.isArray(s)
            ? useMergedRefsN([h.ref, getReactElementRef(n), ...s])
            : useMergedRefs(h.ref, getReactElementRef(n), s))
        : useMergedRefs(null, null)),
    u
      ? (d !== void 0 && (h.className = mergeClassNames(h.className, d)),
        f !== void 0 && (h.style = mergeObjects(h.style, f)),
        h)
      : Q
  );
}
function resolveRenderFunctionProps(e) {
  return Array.isArray(e) ? mergePropsN(e) : mergeProps(void 0, e);
}
var jr = Symbol.for(`react.lazy`);
function unwrapLazyRenderProp(e) {
  if (e?.$$typeof !== jr) return e;
  let t = l.Children.toArray(e)[0];
  return l.isValidElement(t) ? t : e;
}
function evaluateRenderProp(e, t, n, i) {
  if (t) {
    if (typeof t == `function`) return t(n, i);
    let e = mergeProps(n, t.props);
    return ((e.ref = n.ref), l.cloneElement(t, e));
  }
  return renderTag(e, n);
}
function renderTag(e, t) {
  return e === `button`
    ? (0, l.createElement)(`button`, { type: `button`, ...t, key: t.key })
    : e === `img`
      ? (0, l.createElement)(`img`, { alt: ``, ...t, key: t.key })
      : l.createElement(e, t);
}
var falsyToString = (e) => (typeof e == `boolean` ? `${e}` : e === 0 ? `0` : e),
  Mr = clsx,
  cva = (e, t) => (n) => {
    if (t?.variants == null) return Mr(e, n?.class, n?.className);
    let { variants: i, defaultVariants: a } = t,
      o = Object.keys(i).map((e) => {
        let t = n?.[e],
          o = a?.[e];
        if (t === null) return null;
        let s = falsyToString(t) || falsyToString(o);
        return i[e][s];
      }),
      s =
        n &&
        Object.entries(n).reduce((e, t) => {
          let [n, i] = t;
          return (i === void 0 || (e[n] = i), e);
        }, {});
    return Mr(
      e,
      o,
      t?.compoundVariants?.reduce((e, t) => {
        let { class: n, className: i, ...o } = t;
        return Object.entries(o).every((e) => {
          let [t, n] = e;
          return Array.isArray(n)
            ? n.includes({ ...a, ...s }[t])
            : { ...a, ...s }[t] === n;
        })
          ? [...e, n, i]
          : e;
      }, []),
      n?.class,
      n?.className,
    );
  },
  Nr = 768;
function useIsMobile() {
  let [e, t] = l.useState(void 0);
  return (
    l.useEffect(() => {
      let e = window.matchMedia(`(max-width: 767px)`),
        onChange = () => {
          t(window.innerWidth < Nr);
        };
      return (
        e.addEventListener(`change`, onChange),
        t(window.innerWidth < Nr),
        () => e.removeEventListener(`change`, onChange)
      );
    }, []),
    !!e
  );
}
function hasWindow() {
  return typeof window < `u`;
}
function getNodeName(e) {
  return isNode(e) ? (e.nodeName || ``).toLowerCase() : `#document`;
}
function getWindow(e) {
  var t;
  return (
    (e == null || (t = e.ownerDocument) == null ? void 0 : t.defaultView) ||
    window
  );
}
function getDocumentElement(e) {
  return ((isNode(e) ? e.ownerDocument : e.document) || window.document)
    ?.documentElement;
}
function isNode(e) {
  return hasWindow() ? e instanceof Node || e instanceof getWindow(e).Node : !1;
}
function isElement(e) {
  return hasWindow()
    ? e instanceof Element || e instanceof getWindow(e).Element
    : !1;
}
function isHTMLElement(e) {
  return hasWindow()
    ? e instanceof HTMLElement || e instanceof getWindow(e).HTMLElement
    : !1;
}
function isShadowRoot(e) {
  return !hasWindow() || typeof ShadowRoot > `u`
    ? !1
    : e instanceof ShadowRoot || e instanceof getWindow(e).ShadowRoot;
}
function isOverflowElement(e) {
  let {
    overflow: t,
    overflowX: n,
    overflowY: i,
    display: a,
  } = getComputedStyle$1(e);
  return (
    /auto|scroll|overlay|hidden|clip/.test(t + i + n) &&
    a !== `inline` &&
    a !== `contents`
  );
}
function isTableElement(e) {
  return /^(table|td|th)$/.test(getNodeName(e));
}
function isTopLayer(e) {
  try {
    if (e.matches(`:popover-open`)) return !0;
  } catch {}
  try {
    return e.matches(`:modal`);
  } catch {
    return !1;
  }
}
var Pr = /transform|translate|scale|rotate|perspective|filter/,
  Fr = /paint|layout|strict|content/,
  isNotNone = (e) => !!e && e !== `none`,
  Ir;
function isContainingBlock(e) {
  let t = isElement(e) ? getComputedStyle$1(e) : e;
  return (
    isNotNone(t.transform) ||
    isNotNone(t.translate) ||
    isNotNone(t.scale) ||
    isNotNone(t.rotate) ||
    isNotNone(t.perspective) ||
    (!isWebKit() && (isNotNone(t.backdropFilter) || isNotNone(t.filter))) ||
    Pr.test(t.willChange || ``) ||
    Fr.test(t.contain || ``)
  );
}
function getContainingBlock(e) {
  let t = getParentNode(e);
  for (; isHTMLElement(t) && !isLastTraversableNode(t);) {
    if (isContainingBlock(t)) return t;
    if (isTopLayer(t)) return null;
    t = getParentNode(t);
  }
  return null;
}
function isWebKit() {
  return (
    (Ir ??=
      typeof CSS < `u` &&
      CSS.supports &&
      CSS.supports(`-webkit-backdrop-filter`, `none`)),
    Ir
  );
}
function isLastTraversableNode(e) {
  return /^(html|body|#document)$/.test(getNodeName(e));
}
function getComputedStyle$1(e) {
  return getWindow(e).getComputedStyle(e);
}
t(getComputedStyle$1, `getComputedStyle`);
function getNodeScroll(e) {
  return isElement(e)
    ? { scrollLeft: e.scrollLeft, scrollTop: e.scrollTop }
    : { scrollLeft: e.scrollX, scrollTop: e.scrollY };
}
function getParentNode(e) {
  if (getNodeName(e) === `html`) return e;
  let t =
    e.assignedSlot ||
    e.parentNode ||
    (isShadowRoot(e) && e.host) ||
    getDocumentElement(e);
  return isShadowRoot(t) ? t.host : t;
}
function getNearestOverflowAncestor(e) {
  let t = getParentNode(e);
  return isLastTraversableNode(t)
    ? (e.ownerDocument || e).body
    : isHTMLElement(t) && isOverflowElement(t)
      ? t
      : getNearestOverflowAncestor(t);
}
function getOverflowAncestors(e, t, n) {
  (t === void 0 && (t = []), n === void 0 && (n = !0));
  let i = getNearestOverflowAncestor(e),
    a = i === e.ownerDocument?.body,
    o = getWindow(i);
  if (a) {
    let e = getFrameElement(o);
    return t.concat(
      o,
      o.visualViewport || [],
      isOverflowElement(i) ? i : [],
      e && n ? getOverflowAncestors(e) : [],
    );
  }
  return t.concat(i, getOverflowAncestors(i, [], n));
}
function getFrameElement(e) {
  return e.parent && Object.getPrototypeOf(e.parent) ? e.frameElement : null;
}
var Lr = { ...l },
  Rr = Lr.useInsertionEffect,
  zr = Rr && Rr !== Lr.useLayoutEffect ? Rr : (e) => e();
function useStableCallback(e) {
  let t = useRefWithInit(createStableCallback).current;
  return ((t.next = e), zr(t.effect), t.trampoline);
}
function createStableCallback() {
  let e = {
    next: void 0,
    callback: assertNotCalled,
    trampoline: (...t) => e.callback?.(...t),
    effect: () => {
      e.callback = e.next;
    },
  };
  return e;
}
function assertNotCalled() {}
var noop = () => {},
  $ = typeof document < `u` ? l.useLayoutEffect : noop;
function createFormatErrorMessage(e, t) {
  return function formatErrorMessage(n, ...i) {
    let a = new URL(e);
    return (
      a.searchParams.set(`code`, n.toString()),
      i.forEach((e) => a.searchParams.append(`args[]`, e)),
      `${t} error #${n}; visit ${a} for the full message.`
    );
  };
}
var Br = createFormatErrorMessage(
    `https://base-ui.com/production-error`,
    `Base UI`,
  ),
  Vr = l.createContext(void 0);
function useCompositeRootContext(e = !1) {
  let t = l.useContext(Vr);
  if (t === void 0 && !e) throw Error(Br(16));
  return t;
}
function useFocusableWhenDisabled(e) {
  let {
      focusableWhenDisabled: t,
      disabled: n,
      composite: i = !1,
      tabIndex: a = 0,
      isNativeButton: o,
    } = e,
    s = i && t !== !1,
    c = i && t === !1;
  return {
    props: l.useMemo(() => {
      let e = {
        onKeyDown(e) {
          n && t && e.key !== `Tab` && e.preventDefault();
        },
      };
      return (
        i || ((e.tabIndex = a), !o && n && (e.tabIndex = t ? a : -1)),
        ((o && (t || s)) || (!o && n)) && (e[`aria-disabled`] = n),
        o && (!t || c) && (e.disabled = n),
        e
      );
    }, [i, n, t, s, c, o, a]),
  };
}
function ownerDocument(e) {
  return e?.ownerDocument || document;
}
function dispatchClickWithModifiers(
  e,
  t,
  { detail: n = 0, pointerType: i = `` } = {},
) {
  e.dispatchEvent(
    new (getWindow(e).PointerEvent)(`click`, {
      bubbles: !0,
      cancelable: !0,
      composed: !0,
      detail: n,
      pointerType: i,
      shiftKey: t.shiftKey,
      ctrlKey: t.ctrlKey,
      altKey: t.altKey,
      metaKey: t.metaKey,
    }),
  );
}
function useButton(e = {}) {
  let {
      disabled: t = !1,
      focusableWhenDisabled: n,
      tabIndex: i = 0,
      native: a = !0,
      composite: o,
    } = e,
    s = l.useRef(null),
    c = useCompositeRootContext(!0),
    u = o ?? c !== void 0,
    { props: d } = useFocusableWhenDisabled({
      focusableWhenDisabled: n,
      disabled: t,
      composite: u,
      tabIndex: i,
      isNativeButton: a,
    }),
    f = l.useCallback(() => {
      let e = s.current;
      isButtonElement(e) &&
        u &&
        t &&
        d.disabled === void 0 &&
        e.disabled &&
        (e.disabled = !1);
    }, [t, d.disabled, u]);
  return (
    $(f, [f]),
    {
      getButtonProps: l.useCallback(
        (e = {}) => {
          let {
            onClick: n,
            onMouseDown: i,
            onKeyUp: o,
            onKeyDown: s,
            onPointerDown: c,
            ...l
          } = e;
          return mergeProps(
            {
              onClick(e) {
                t ? e.preventDefault() : n?.(e);
              },
              onMouseDown(e) {
                t || i?.(e);
              },
              onKeyDown(e) {
                if (
                  t ||
                  (makeEventPreventable(e), s?.(e), e.baseUIHandlerPrevented)
                )
                  return;
                let n = e.target === e.currentTarget,
                  i = e.currentTarget,
                  o = isButtonElement(i),
                  c = !a && isValidLinkElement(i),
                  l = n && (a ? o : !c),
                  d = e.key === `Enter`,
                  f = e.key === ` `,
                  p = i.getAttribute(`role`),
                  m =
                    p?.startsWith(`menuitem`) ||
                    p === `option` ||
                    p === `gridcell`;
                if (n && u && f) {
                  if (e.defaultPrevented && m) return;
                  (e.preventDefault(),
                    (!a || o) &&
                      (e.preventBaseUIHandler(),
                      dispatchClickWithModifiers(i, e)));
                } else
                  !l || a || (!f && !d)
                    ? n && c && f && e.preventDefault()
                    : e.defaultPrevented ||
                      (e.preventDefault(),
                      d &&
                        (e.preventBaseUIHandler(),
                        dispatchClickWithModifiers(i, e)));
              },
              onKeyUp(e) {
                t ||
                  (makeEventPreventable(e),
                  o?.(e),
                  e.target === e.currentTarget &&
                  a &&
                  u &&
                  isButtonElement(e.currentTarget) &&
                  e.key === ` `
                    ? e.preventDefault()
                    : e.baseUIHandlerPrevented ||
                      e.target !== e.currentTarget ||
                      a ||
                      u ||
                      e.defaultPrevented ||
                      e.key !== ` ` ||
                      (e.preventBaseUIHandler(),
                      dispatchClickWithModifiers(e.currentTarget, e)));
              },
              onPointerDown(e) {
                t ? e.preventDefault() : c?.(e);
              },
            },
            a ? { type: `button` } : { role: `button` },
            d,
            l,
          );
        },
        [t, d, u, a],
      ),
      buttonRef: useStableCallback((e) => {
        ((s.current = e), f());
      }),
    }
  );
}
function isButtonElement(e) {
  return isHTMLElement(e) && e.tagName === `BUTTON`;
}
function isValidLinkElement(e) {
  return isHTMLElement(e) && e.tagName === `A` && !!e.href;
}
var Hr = l.forwardRef(function Button(e, t) {
    let {
        render: n,
        className: i,
        disabled: a = !1,
        focusableWhenDisabled: o = !1,
        nativeButton: s = !0,
        style: c,
        ...l
      } = e,
      { getButtonProps: u, buttonRef: d } = useButton({
        disabled: a,
        focusableWhenDisabled: o,
        native: s,
      });
    return useRenderElement(`button`, e, {
      state: { disabled: a },
      ref: [t, d],
      props: [l, u],
    });
  }),
  Ur = cva(
    `group/button inline-flex shrink-0 items-center justify-center rounded-md border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-150 outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-55 data-disabled:pointer-events-none data-disabled:opacity-55 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4`,
    {
      variants: {
        variant: {
          default: `bg-primary text-primary-foreground hover:bg-(--color-brand-hover)`,
          outline: `border-border bg-card text-foreground shadow-xs hover:bg-muted aria-expanded:bg-muted dark:shadow-none`,
          secondary: `bg-secondary text-secondary-foreground hover:bg-accent aria-expanded:bg-accent`,
          ghost: `text-foreground hover:bg-muted aria-expanded:bg-muted`,
          destructive: `bg-destructive/10 text-destructive border-destructive/25 hover:bg-destructive/20`,
          link: `text-primary underline-offset-4 hover:underline`,
        },
        size: {
          default: `h-9 gap-1.5 px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2`,
          xs: `h-6 gap-1 rounded-[min(var(--radius-md),8px)] px-2 text-xs in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3`,
          sm: `h-8 gap-1 rounded-[min(var(--radius-md),10px)] px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5`,
          lg: `h-10 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2`,
          icon: `size-9`,
          "icon-xs": `size-6 rounded-[min(var(--radius-md),8px)] in-data-[slot=button-group]:rounded-md [&_svg:not([class*='size-'])]:size-3`,
          "icon-sm": `size-8 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-md`,
          "icon-lg": `size-10`,
        },
      },
      defaultVariants: { variant: `default`, size: `default` },
    },
  );
function Button({
  className: e,
  variant: t = `default`,
  size: n = `default`,
  ...i
}) {
  return (0, m.jsx)(Hr, {
    "data-slot": `button`,
    className: cn(Ur({ variant: t, size: n, className: e })),
    ...i,
  });
}
var Wr = `data-valid`,
  Gr = `data-invalid`,
  Kr = {
    badInput: !1,
    customError: !1,
    patternMismatch: !1,
    rangeOverflow: !1,
    rangeUnderflow: !1,
    stepMismatch: !1,
    tooLong: !1,
    tooShort: !1,
    typeMismatch: !1,
    valid: null,
    valueMissing: !1,
  },
  qr = {
    disabled: !1,
    valid: null,
    touched: !1,
    dirty: !1,
    filled: !1,
    focused: !1,
  },
  Jr = {
    valid(e) {
      return e === null ? null : e ? { [Wr]: `` } : { [Gr]: `` };
    },
  },
  Yr = {
    invalid: void 0,
    name: void 0,
    validityData: {
      state: Kr,
      errors: [],
      error: ``,
      value: ``,
      initialValue: null,
    },
    setValidityData: NOOP,
    disabled: void 0,
    setTouched: NOOP,
    setDirty: NOOP,
    setFilled: NOOP,
    setFocused: NOOP,
    focusOwnerRef: { current: void 0 },
    validationMode: `onSubmit`,
    shouldValidateOnChange: () => !1,
    state: qr,
    registerFieldControl: NOOP,
    validation: {
      getValidationProps: (e, t = Q) => t,
      inputRef: { current: null },
      registeredInputs: new Map(),
      registerInput: NOOP,
      getInputControl: () => null,
      commit: async () => {},
      change: NOOP,
    },
  },
  Xr = l.createContext(Yr);
function useFieldRootContext(e = !0) {
  let t = l.useContext(Xr);
  if (t.setValidityData === NOOP && !e) throw Error(Br(28));
  return t;
}
var Zr = l.createContext({
  elementRef: { current: null },
  formRef: { current: { fields: new Map() } },
  errors: {},
  clearErrors: NOOP,
  validationMode: `onSubmit`,
  submitCountRef: { current: 0 },
});
function useFormContext() {
  return l.useContext(Zr);
}
function useForcedRerendering() {
  let [, e] = l.useState({});
  return l.useCallback(() => {
    e({});
  }, []);
}
var Qr = 0;
function useGlobalId(e, t = `mui`) {
  let n = l.useRef(void 0),
    i = useForcedRerendering(),
    a = e ?? n.current;
  return (
    l.useEffect(() => {
      n.current ?? ((Qr += 1), (n.current = `${t}-${Qr}`), e ?? i());
    }, [e, t, i]),
    a
  );
}
var $r = Lr.useId;
function useId(e, t) {
  if ($r !== void 0) {
    let n = $r();
    return e ?? (t ? `${t}-${n}` : n);
  }
  return useGlobalId(e, t);
}
function useBaseUiId(e) {
  return useId(e, `base-ui`);
}
var ei = l.createContext({
  controlId: void 0,
  registerControlId: NOOP,
  resetControlId: NOOP,
  labelId: void 0,
  setLabelId: NOOP,
  messageIds: [],
  setMessageIds: NOOP,
  getDescriptionProps: (e) => e,
});
function useLabelableContext() {
  return l.useContext(ei);
}
function useLabelableId(e = {}) {
  let { id: t, enabled: n = !0 } = e,
    {
      controlId: i,
      registerControlId: a,
      resetControlId: o,
    } = useLabelableContext(),
    s = useBaseUiId(),
    c = useRefWithInit(() => Symbol()),
    u = l.useRef(!1),
    d = l.useRef(!1),
    f = useStableCallback(() => {
      u.current && a !== NOOP && ((u.current = !1), a(c.current, void 0));
    });
  return (
    $(() => {
      if (!n || a === NOOP) {
        f();
        return;
      }
      let e;
      if (t !== void 0) ((d.current = !0), (e = t));
      else if (d.current) e = s;
      else {
        o();
        return;
      }
      e === void 0 ? f() : ((u.current = !0), a(c.current, e));
    }, [t, n, a, o, s, c, f]),
    $(() => f, [f]),
    (n ? i : void 0) ?? t ?? s
  );
}
function readRawData() {
  return typeof navigator > `u`
    ? { userAgent: ``, platform: ``, maxTouchPoints: 0 }
    : {
        userAgent: navigator.userAgent,
        platform: navigator.platform ?? ``,
        maxTouchPoints: navigator.maxTouchPoints ?? 0,
      };
}
var { userAgent: ti, platform: ni, maxTouchPoints: ri } = readRawData(),
  ii = ti.toLowerCase(),
  ai = ni.toLowerCase(),
  oi = /^i(os$|p)/.test(ai) || (ai === `macintel` && ri > 1),
  si = `android`,
  ci = ai === si || ii.includes(si),
  li = !oi && ai.startsWith(`mac`);
(ai.startsWith(`win`), !ci && /^(linux|chrome os)/.test(ai));
var ui = li || oi,
  di = typeof CSS < `u` && !!CSS.supports?.(`-webkit-backdrop-filter:none`);
(!di && ii.includes(`firefox`), !di && ii.includes(`chrom`));
var fi = ui,
  pi = /jsdom|happydom/.test(ii);
function activeElement(e) {
  let t = e.activeElement;
  for (; t?.shadowRoot?.activeElement != null;) t = t.shadowRoot.activeElement;
  return t;
}
function contains(e, t) {
  if (!e || !t) return !1;
  let n = t.getRootNode?.();
  if (e.contains(t)) return !0;
  if (n && isShadowRoot(n)) {
    let n = t;
    for (; n;) {
      if (e === n) return !0;
      n = n.parentNode || n.host;
    }
  }
  return !1;
}
function closest(e, t) {
  let n = e;
  for (; n;) {
    if (isElement(n) && n.matches(t)) return n;
    n = n.assignedSlot ?? n.parentNode ?? (isShadowRoot(n) ? n.host : null);
  }
  return null;
}
function getTarget(e) {
  return `composedPath` in e ? (e.composedPath()[0] ?? e.target) : e.target;
}
var mi = `data-base-ui-focusable`,
  hi = `input:not([type='hidden']):not([disabled]),[contenteditable]:not([contenteditable='false']),textarea:not([disabled])`,
  gi = `ArrowLeft`,
  _i = `ArrowRight`,
  vi = `ArrowUp`,
  yi = `ArrowDown`,
  bi = `data-starting-style`,
  xi = `data-ending-style`,
  Si = { [bi]: `` },
  Ci = { [xi]: `` },
  wi = {
    transitionStatus(e) {
      return e === `starting` ? Si : e === `ending` ? Ci : null;
    },
  },
  Ti = `data-open`,
  Ei = `data-closed`,
  Di = bi,
  Oi = xi,
  ki = `data-anchor-hidden`,
  Ai = `data-popup-open`,
  ji = `data-pressed`,
  Mi = { [Ai]: `` },
  Ni = { [Ai]: ``, [ji]: `` },
  Pi = { [Ti]: `` },
  Fi = { [Ei]: `` },
  Ii = { [ki]: `` },
  Li = {
    open(e) {
      return e ? Mi : null;
    },
  },
  Ri = {
    open(e) {
      return e ? Ni : null;
    },
  },
  zi = {
    open(e) {
      return e ? Pi : Fi;
    },
    anchorHidden(e) {
      return e ? Ii : null;
    },
  },
  Bi = { ...zi, ...wi },
  Vi = `data-trigger-disabled`;
function isTargetInsideEnabledTrigger(e, t) {
  if (!isElement(e)) return !1;
  let n = e;
  if (t.hasElement(n)) return !n.hasAttribute(Vi);
  for (let [, e] of t.entries()) if (contains(e, n)) return !e.hasAttribute(Vi);
  return !1;
}
function isEventTargetWithin(e, t) {
  if (t == null) return !1;
  if (`composedPath` in e) return e.composedPath().includes(t);
  let n = e;
  return n.target != null && t.contains(n.target);
}
function isRootElement(e) {
  return e.matches(`html,body`);
}
function isTypeableElement(e) {
  return (
    isHTMLElement(e) &&
    e.matches(
      `input:not([type='hidden']):not([disabled]),[contenteditable]:not([contenteditable='false']),textarea:not([disabled])`,
    )
  );
}
function isInteractiveElement(e) {
  return (
    closest(
      e,
      `button,a[href],[role="button"],select,[tabindex]:not([tabindex="-1"]),${hi}`,
    ) != null
  );
}
function isTypeableCombobox(e) {
  return e ? e.getAttribute(`role`) === `combobox` && isTypeableElement(e) : !1;
}
function matchesFocusVisible(e) {
  if (!e || pi) return !0;
  try {
    return e.matches(`:focus-visible`);
  } catch {
    return !0;
  }
}
function getFloatingFocusElement(e) {
  return e
    ? e.hasAttribute(`data-base-ui-focusable`)
      ? e
      : e.querySelector(`[data-base-ui-focusable]`) || e
    : null;
}
function getNodeChildren(e, t, n = !0) {
  return e
    .filter((e) => e.parentId === t)
    .flatMap((t) => [
      ...(!n || t.context?.open ? [t] : []),
      ...getNodeChildren(e, t.id, n),
    ]);
}
function getNodeAncestors(e, t) {
  let n = [],
    i = e.find((e) => e.id === t)?.parentId;
  for (; i;) {
    let t = e.find((e) => e.id === i);
    ((i = t?.parentId), t && (n = n.concat(t)));
  }
  return n;
}
function stopEvent(e) {
  (e.preventDefault(), e.stopPropagation());
}
function isReactEvent(e) {
  return `nativeEvent` in e;
}
function isVirtualClick(e) {
  return e.pointerType === `` && e.isTrusted
    ? !0
    : ci && e.pointerType
      ? e.type === `click` && e.buttons === 1
      : e.detail === 0 && !e.pointerType;
}
function isVirtualPointerEvent(e) {
  return pi
    ? !1
    : (!ci && e.width === 0 && e.height === 0) ||
        (e.type === `pointerdown` &&
          e.width === 1 &&
          e.height === 1 &&
          e.pressure === 0 &&
          e.detail === 0 &&
          e.pointerType === `mouse` &&
          (ci || e.buttons === 0)) ||
        (e.width < 1 &&
          e.height < 1 &&
          e.pressure === 0 &&
          e.detail === 0 &&
          e.pointerType === `touch`);
}
function isMouseLikePointerType(e, t) {
  let n = [`mouse`, `pen`];
  return (t || n.push(``, void 0), n.includes(e));
}
function isClickLikeEvent(e) {
  let t = e.type;
  return t === `click` || t === `mousedown` || t === `keydown` || t === `keyup`;
}
function isIndexOutOfListBounds(e, t) {
  return t < 0 || t >= e.length;
}
function getMinListIndex(e, t) {
  return findNonDisabledListIndex(e.current, { disabledIndices: t });
}
function getMaxListIndex(e, t) {
  return findNonDisabledListIndex(e.current, {
    decrement: !0,
    startingIndex: e.current.length,
    disabledIndices: t,
  });
}
function getNextListIndex(e, t, n) {
  let {
      decrement: i,
      loopFocus: a,
      allowEscape: o,
      disabledIndices: s,
      minIndex: c,
      maxIndex: l,
    } = n,
    step = () =>
      findNonDisabledListIndex(e, {
        startingIndex: t,
        decrement: i,
        disabledIndices: s,
      }),
    u,
    d = !1;
  if (!a) u = i ? Math.max(c, step()) : Math.min(l, step());
  else if (i ? t <= c : t >= l) {
    let n = i ? -1 : e.length;
    o && t !== n ? (u = -1) : ((u = i ? l : c), (d = !0));
  } else u = step();
  return { index: isIndexOutOfListBounds(e, u) ? -1 : u, wrapped: d };
}
function findNonDisabledListIndex(
  e,
  {
    startingIndex: t = -1,
    decrement: n = !1,
    disabledIndices: i,
    amount: a = 1,
  } = {},
) {
  let o = t;
  do o += n ? -a : a;
  while (o >= 0 && o <= e.length - 1 && isListIndexDisabled(e, o, i));
  return o;
}
function isListIndexDisabled(e, t, n) {
  if (typeof n == `function` ? n(t) : (n?.includes(t) ?? !1)) return !0;
  let i = e[t];
  return i
    ? !isElementVisible(i) || i.matches(`:disabled`)
      ? !0
      : !n &&
        (i.hasAttribute(`disabled`) ||
          i.getAttribute(`aria-disabled`) === `true`)
    : !1;
}
function isHiddenByStyles(e) {
  return e.visibility === `hidden` || e.visibility === `collapse`;
}
function isElementVisible(e, t = e ? getComputedStyle$1(e) : null) {
  return !e || !e.isConnected || !t || isHiddenByStyles(t)
    ? !1
    : typeof e.checkVisibility == `function`
      ? e.checkVisibility()
      : t.display !== `none` && t.display !== `contents`;
}
var Hi = `a[href],button,input,select,textarea,summary,details,iframe,object,embed,[tabindex],[contenteditable]:not([contenteditable="false"]),audio[controls],video[controls]`;
function getParentElement(e) {
  let t = e.assignedSlot;
  if (t) return t;
  if (e.parentElement) return e.parentElement;
  let n = e.getRootNode();
  return isShadowRoot(n) ? n.host : null;
}
function getDetailsSummary(e) {
  for (let t of Array.from(e.children))
    if (getNodeName(t) === `summary`) return t;
  return null;
}
function isWithinOpenDetailsSummary(e, t) {
  let n = getDetailsSummary(t);
  return !!n && (e === n || contains(n, e));
}
function isFocusableCandidate(e) {
  let t = e ? getNodeName(e) : ``;
  return (
    e != null &&
    e.matches(Hi) &&
    (t !== `summary` ||
      (e.parentElement != null &&
        getNodeName(e.parentElement) === `details` &&
        getDetailsSummary(e.parentElement) === e)) &&
    (t !== `details` || getDetailsSummary(e) == null) &&
    (t !== `input` || e.type !== `hidden`)
  );
}
function isFocusableElement(e) {
  if (!isFocusableCandidate(e) || !e.isConnected || e.matches(`:disabled`))
    return !1;
  for (let t = e; t; t = getParentElement(t)) {
    let n = t !== e,
      i = getNodeName(t) === `slot`;
    if (
      t.hasAttribute(`inert`) ||
      (n &&
        getNodeName(t) === `details` &&
        !t.open &&
        !isWithinOpenDetailsSummary(e, t)) ||
      t.hasAttribute(`hidden`) ||
      (!i && !isVisibleInTabbableTree(t, n))
    )
      return !1;
  }
  return !0;
}
function isVisibleInTabbableTree(e, t) {
  let n = getComputedStyle$1(e);
  return t ? n.display !== `none` : isElementVisible(e, n);
}
function getTabIndex(e) {
  let t = e.tabIndex;
  if (t < 0) {
    let t = getNodeName(e);
    if (
      t === `details` ||
      t === `audio` ||
      t === `video` ||
      (isHTMLElement(e) && e.isContentEditable)
    )
      return 0;
  }
  return t;
}
function getNamedRadioInput(e) {
  if (getNodeName(e) !== `input`) return null;
  let t = e;
  return t.type === `radio` && t.name !== `` ? t : null;
}
function isTabbableRadio(e, t) {
  let n = getNamedRadioInput(e);
  if (!n) return !0;
  let i = t.find((e) => {
    let t = getNamedRadioInput(e);
    return t?.name === n.name && t.form === n.form && t.checked;
  });
  return i
    ? i === n
    : t.find((e) => {
        let t = getNamedRadioInput(e);
        return t?.name === n.name && t.form === n.form;
      }) === n;
}
function getComposedChildren(e) {
  if (isHTMLElement(e) && getNodeName(e) === `slot`) {
    let t = e.assignedElements({ flatten: !0 });
    if (t.length > 0) return t;
  }
  return isHTMLElement(e) && e.shadowRoot
    ? Array.from(e.shadowRoot.children)
    : Array.from(e.children);
}
function appendCandidates(e, t) {
  getComposedChildren(e).forEach((e) => {
    (isFocusableCandidate(e) && t.push(e), appendCandidates(e, t));
  });
}
function appendMatchingElements(e, t, n) {
  getComposedChildren(e).forEach((e) => {
    (isHTMLElement(e) && e.matches(t) && n.push(e),
      appendMatchingElements(e, t, n));
  });
}
function isTabbable(e) {
  return isFocusableElement(e) && getTabIndex(e) >= 0;
}
function focusable(e) {
  let t = [];
  return (appendCandidates(e, t), t.filter(isFocusableElement));
}
function tabbable(e) {
  let t = focusable(e);
  return t.filter((e) => getTabIndex(e) >= 0 && isTabbableRadio(e, t));
}
function getTabbableIn(e, t) {
  let n = tabbable(e),
    i = n.length;
  if (i === 0) return;
  let a = activeElement(ownerDocument(e)),
    o = n.indexOf(a);
  return n[o === -1 ? (t === 1 ? 0 : i - 1) : o + t];
}
function getNextTabbable(e) {
  return getTabbableIn(ownerDocument(e).body, 1) || e;
}
function getPreviousTabbable(e) {
  return getTabbableIn(ownerDocument(e).body, -1) || e;
}
function getTabbableNearElement(e, t, n) {
  if (!e) return null;
  let i = [];
  appendCandidates(ownerDocument(e).body, i);
  let a = i.indexOf(e);
  if (a === -1) return null;
  let o = i.filter(isFocusableElement);
  for (let e = 1; e < i.length; e += 1) {
    let s = i[(a + t * e + i.length) % i.length];
    if (!contains(n, s) && isTabbable(s) && isTabbableRadio(s, o)) return s;
  }
  return i[a];
}
function isOutsideEvent(e, t) {
  let n = t || e.currentTarget,
    i = e.relatedTarget;
  return !i || !contains(n, i);
}
function disableFocusInside(e) {
  tabbable(e).forEach((e) => {
    ((e.dataset.tabindex = e.getAttribute(`tabindex`) || ``),
      e.setAttribute(`tabindex`, `-1`));
  });
}
function enableFocusInside(e) {
  let t = [];
  (appendMatchingElements(e, `[data-tabindex]`, t),
    t.forEach((e) => {
      let t = e.dataset.tabindex;
      (delete e.dataset.tabindex,
        t ? e.setAttribute(`tabindex`, t) : e.removeAttribute(`tabindex`));
    }));
}
function useOnMount(e) {
  l.useEffect(e, Ar);
}
var Ui = 0,
  Wi = class Timeout {
    static create() {
      return new Timeout();
    }
    currentId = Ui;
    start(e, t) {
      (this.clear(),
        (this.currentId = setTimeout(() => {
          ((this.currentId = Ui), t());
        }, e)));
    }
    isStarted() {
      return this.currentId !== Ui;
    }
    clear = () => {
      this.currentId !== Ui &&
        (clearTimeout(this.currentId), (this.currentId = Ui));
    };
    disposeEffect = () => this.clear;
  };
function useTimeout() {
  let e = useRefWithInit(Wi.create).current;
  return (useOnMount(e.disposeEffect), e);
}
var Gi = null;
globalThis.requestAnimationFrame;
var Scheduler = class {
    callbacks = [];
    callbacksCount = 0;
    nextId = 1;
    startId = 1;
    isScheduled = !1;
    tick = (e) => {
      this.isScheduled = !1;
      let t = this.callbacks,
        n = this.callbacksCount;
      if (
        ((this.callbacks = []),
        (this.callbacksCount = 0),
        (this.startId = this.nextId),
        n > 0)
      )
        for (let n = 0; n < t.length; n += 1) t[n]?.(e);
    };
    request(e) {
      let t = this.nextId;
      return (
        (this.nextId += 1),
        this.callbacks.push(e),
        (this.callbacksCount += 1),
        (this.isScheduled ||= (requestAnimationFrame(this.tick), !0)),
        t
      );
    }
    cancel(e) {
      let t = e - this.startId;
      t < 0 ||
        t >= this.callbacks.length ||
        (this.callbacks[t] !== null &&
          ((this.callbacks[t] = null), --this.callbacksCount));
    }
  },
  Ki = new Scheduler(),
  qi = class AnimationFrame {
    static create() {
      return new AnimationFrame();
    }
    static request(e) {
      return Ki.request(e);
    }
    static cancel(e) {
      return Ki.cancel(e);
    }
    currentId = Gi;
    request(e) {
      (this.cancel(),
        (this.currentId = Ki.request(() => {
          ((this.currentId = Gi), e());
        })));
    }
    cancel = () => {
      this.currentId !== Gi &&
        (Ki.cancel(this.currentId), (this.currentId = Gi));
    };
    disposeEffect = () => this.cancel;
  };
function useAnimationFrame() {
  let e = useRefWithInit(qi.create).current;
  return (useOnMount(e.disposeEffect), e);
}
function resolveRef(e) {
  return e == null ? e : `current` in e ? e.current : e;
}
function getFiniteAnimations(e, t) {
  return e.getAnimations(t).filter((e) => {
    let t = e.effect?.getTiming();
    return t?.duration !== 1 / 0 && t?.iterations !== 1 / 0;
  });
}
var Ji = null;
function flushBeforePaint(e) {
  if (!Ji) {
    let e = [];
    ((Ji = e),
      queueMicrotask(() => {
        ((Ji = null),
          c.flushSync(() => {
            for (let t of e) t();
          }));
      }));
  }
  Ji.push(e);
}
function useAnimationsFinished(e, t = !1, n = !1) {
  let i = useAnimationFrame();
  return useStableCallback((a, o = null) => {
    i.cancel();
    let s = resolveRef(e);
    if (s == null) return;
    let l = s,
      done = () => {
        n
          ? flushBeforePaint(() => {
              o?.aborted || a();
            })
          : c.flushSync(a);
      };
    if (
      typeof l.getAnimations != `function` ||
      globalThis.BASE_UI_ANIMATIONS_DISABLED
    ) {
      a();
      return;
    }
    function exec() {
      Promise.all(
        getFiniteAnimations(l).map((e) => e.finished.then(NOOP)),
      ).then(
        () => {
          o?.aborted || done();
        },
        () => {
          o?.aborted ||
            (getFiniteAnimations(l).some(
              (e) => e.pending || e.playState !== `finished`,
            )
              ? exec()
              : done());
        },
      );
    }
    if (t) {
      let e = bi;
      if (!l.hasAttribute(e)) {
        i.request(exec);
        return;
      }
      let t = new MutationObserver(() => {
        l.hasAttribute(e) || (t.disconnect(), exec());
      });
      (t.observe(l, { attributes: !0, attributeFilter: [e] }),
        o?.addEventListener(`abort`, () => t.disconnect(), { once: !0 }));
    } else i.request(exec);
  });
}
function useOpenChangeComplete(e) {
  let { enabled: t = !0, open: n, ref: i, batch: a = !1, onComplete: o } = e,
    s = useStableCallback(o),
    c = useAnimationsFinished(i, n, a);
  l.useEffect(() => {
    if (!t) return;
    let e = new AbortController();
    return (
      c(s, e.signal),
      () => {
        e.abort();
      }
    );
  }, [t, n, s, c]);
}
function useTransitionStatus(e, t = !1, n = !1, i = !1) {
  let [a, o] = l.useState(e && t ? `idle` : void 0),
    [s, c] = l.useState(e && !i);
  return (
    e && !s && (c(!0), o(`starting`)),
    !e && s && a !== `ending` && !n && o(`ending`),
    !e && !s && a === `ending` && o(void 0),
    $(() => {
      if (!e && s && a !== `ending` && n) {
        let e = qi.request(() => {
          o(`ending`);
        });
        return () => {
          qi.cancel(e);
        };
      }
    }, [e, s, a, n]),
    $(() => {
      if (!e || t || a === void 0) return;
      let n = qi.request(() => {
        o(void 0);
      });
      return () => {
        qi.cancel(n);
      };
    }, [t, e, a]),
    $(() => {
      if (!e || !t) return;
      e && s && a !== `idle` && o(`starting`);
      let n = qi.request(() => {
        o(`idle`);
      });
      return () => {
        qi.cancel(n);
      };
    }, [t, e, s, a]),
    { mounted: s, setMounted: c, transitionStatus: a }
  );
}
function useSetFieldFocused(e, t, n) {
  let { setFocused: i, focusOwnerRef: a } = useFieldRootContext(),
    o = useStableCallback((t) => {
      (t ? !e : a.current === o) && ((a.current = t && o), n?.(t), i(t));
    });
  return (
    $(() => {
      let e = t.current;
      return (e?.getRootNode()?.activeElement === e && o(!0), () => o(!1));
    }, [e, t, o]),
    o
  );
}
function useRegisterFieldControl(e, t, n, i, a = !0, o) {
  let { registerFieldControl: s } = useFieldRootContext(),
    c = useRefWithInit(() => Symbol());
  ($(() => {
    let l = c.current;
    a
      ? s(l, { controlRef: e, getValue: i, id: t, name: o, value: n })
      : s(l, void 0);
  }, [e, a, i, t, o, s, c, n]),
    $(() => {
      let e = c.current;
      return () => {
        s(e, void 0);
      };
    }, [s, c]));
}
function useValueChanged(e, t) {
  let n = l.useRef(e),
    i = useStableCallback(t);
  $(() => {
    (n.current !== e && i(n.current), (n.current = e));
  }, [e, i]);
}
function createChangeEventDetails(e, t, n, i) {
  let a = !1,
    o = !1,
    s = i ?? Q;
  return {
    reason: e,
    event: t ?? new Event(`base-ui`),
    cancel() {
      a = !0;
    },
    allowPropagation() {
      o = !0;
    },
    get isCanceled() {
      return a;
    },
    get isPropagationAllowed() {
      return o;
    },
    trigger: n,
    ...s,
  };
}
function createGenericEventDetails(e, t, n) {
  let i = n ?? Q;
  return { reason: e, event: t ?? new Event(`base-ui`), ...i };
}
var Yi = `none`,
  Xi = `trigger-press`,
  Zi = `trigger-hover`,
  Qi = `trigger-focus`,
  $i = `outside-press`,
  ea = `item-press`,
  ta = `close-press`,
  na = `focus-out`,
  ra = `escape-key`,
  ia = `close-watcher`,
  aa = `list-navigation`,
  oa = `keyboard`,
  sa = `pointer`,
  ca = `cancel-open`,
  la = `sibling-open`,
  ua = `disabled`,
  da = `missing`,
  fa = `initial`,
  pa = `imperative-action`,
  ma = `swipe`,
  ha = `window-resize`,
  ga = l.forwardRef(function FieldControl(e, t) {
    let {
        render: n,
        className: i,
        id: a,
        name: o,
        value: s,
        disabled: c = !1,
        onValueChange: u,
        defaultValue: d,
        autoFocus: f = !1,
        style: p,
        ...m
      } = e,
      {
        state: h,
        name: g,
        disabled: _,
        setTouched: v,
        setDirty: y,
        validityData: b,
        setFilled: x,
        validationMode: S,
        validation: C,
      } = useFieldRootContext(),
      { clearErrors: w, elementRef: T, submitCountRef: E } = useFormContext(),
      D = _ || c,
      O = g ?? o,
      k = { ...h, disabled: D },
      { labelId: A } = useLabelableContext(),
      j = useLabelableId({ id: a }),
      M = s !== void 0,
      N = s == null ? void 0 : String(s),
      P = useStableCallback(() => C.inputRef.current?.value);
    (useRegisterFieldControl(C.inputRef, j, N, P, !D, o),
      $(() => {
        let e = N ?? C.inputRef.current?.value;
        e !== void 0 && x(e !== ``);
      }, [N, d, C.inputRef, x]),
      useValueChanged(N, () => {
        N !== void 0 && (w(O), y(N !== (b.initialValue ?? ``)), C.change(N));
      }));
    let F = l.useRef(null),
      I = useSetFieldFocused(D, F),
      L = useTimeout();
    return useRenderElement(`input`, e, {
      ref: [t, F],
      state: k,
      props: [
        {
          id: j,
          disabled: D,
          name: O,
          ref: C.inputRef,
          "aria-labelledby": A,
          autoFocus: f,
          ...(M ? { value: s } : { defaultValue: d }),
          onChange(e) {
            let t = e.currentTarget.value,
              n = createChangeEventDetails(Yi, e.nativeEvent);
            (u?.(t, n),
              !M &&
                (y(t !== (b.initialValue ?? ``)),
                x(t !== ``),
                !e.nativeEvent.defaultPrevented &&
                  !n.isCanceled &&
                  (w(O), C.change(t))));
          },
          onFocus() {
            I(!0);
          },
          onBlur(e) {
            if ((v(!0), I(!1), S === `onBlur`)) {
              let t = e.currentTarget.value;
              (C.commit(t),
                M &&
                  queueMicrotask(() => {
                    let e = C.inputRef.current?.value;
                    e !== void 0 &&
                      e !== t &&
                      e !== (b.initialValue ?? ``) &&
                      C.commit(e);
                  }));
            }
          },
          onKeyDown(e) {
            if (e.currentTarget.tagName === `INPUT` && e.key === `Enter`) {
              v(!0);
              let t = e.currentTarget.value,
                n = e.currentTarget.form;
              if (n && n === T.current && !e.defaultPrevented) {
                let t = e.currentTarget,
                  n = E.current;
                L.start(0, () => {
                  E.current === n && C.commit(t.value);
                });
              } else C.commit(t);
            }
          },
        },
        m,
        (e) => C.getValidationProps(D, e),
      ],
      stateAttributesMapping: Jr,
    });
  }),
  _a = l.forwardRef(function Input(e, t) {
    return (0, m.jsx)(ga, { ref: t, ...e });
  });
function Input({ className: e, type: t, ...n }) {
  return (0, m.jsx)(_a, {
    type: t,
    "data-slot": `input`,
    className: cn(
      `h-9 w-full min-w-0 rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground transition-[border-color,background-color] duration-150 outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground hover:border-muted-foreground/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:border-destructive`,
      e,
    ),
    ...n,
  });
}
var va = l.createContext(void 0);
function useDialogRootContext(e) {
  let t = l.useContext(va);
  if (!e && t === void 0) throw Error(Br(27));
  return t;
}
var ya = l.forwardRef(function DialogBackdrop(e, t) {
    let { render: n, className: i, style: a, forceRender: o = !1, ...s } = e,
      c = useDialogRootContext(),
      l = c.useState(`open`),
      u = c.useState(`nested`),
      d = c.useState(`mounted`);
    return useRenderElement(`div`, e, {
      state: { open: l, transitionStatus: c.useState(`transitionStatus`) },
      ref: [c.context.backdropRef, t],
      stateAttributesMapping: Bi,
      props: [
        {
          role: `presentation`,
          hidden: !d,
          style: { userSelect: `none`, WebkitUserSelect: `none` },
        },
        s,
      ],
      enabled: o || !u,
    });
  }),
  ba = l.forwardRef(function DialogClose(e, t) {
    let {
        render: n,
        className: i,
        style: a,
        disabled: o = !1,
        nativeButton: s = !0,
        ...c
      } = e,
      l = useDialogRootContext(),
      u = l.useState(`open`),
      { getButtonProps: d, buttonRef: f } = useButton({
        disabled: o,
        native: s,
      }),
      p = { disabled: o };
    function handleClick(e) {
      u && l.setOpen(!1, createChangeEventDetails(ta, e.nativeEvent));
    }
    return useRenderElement(`button`, e, {
      state: p,
      ref: [t, f],
      props: [{ onClick: handleClick }, c, d],
    });
  }),
  xa = l.forwardRef(function DialogDescription(e, t) {
    let { render: n, className: i, style: a, id: o, ...s } = e,
      c = useDialogRootContext(),
      l = useBaseUiId(o);
    return (
      c.useSyncedValueWithCleanup(`descriptionElementId`, l),
      useRenderElement(`p`, e, { ref: t, props: [{ id: l }, s] })
    );
  });
function addEventListener(e, t, n, i) {
  return (
    e.addEventListener(t, n, i),
    () => {
      e.removeEventListener(t, n, i);
    }
  );
}
function mergeCleanups(...e) {
  return () => {
    for (let t = 0; t < e.length; t += 1) {
      let n = e[t];
      n && n();
    }
  };
}
function useValueAsRef(e) {
  let t = useRefWithInit(createLatestRef, e).current;
  return ((t.next = e), $(t.effect), t);
}
function createLatestRef(e) {
  let t = {
    current: e,
    next: e,
    effect: () => {
      t.current = t.next;
    },
  };
  return t;
}
var Sa = {
    clipPath: `inset(50%)`,
    overflow: `hidden`,
    whiteSpace: `nowrap`,
    border: 0,
    padding: 0,
    width: 1,
    height: 1,
    margin: -1,
  },
  Ca = { ...Sa, position: `fixed`, margin: 0, top: 0, left: 0 },
  wa = { ...Sa, position: `absolute` },
  Ta = l.forwardRef(function FocusGuard(e, t) {
    let [n, i] = l.useState();
    $(() => {
      fi && di && i(`button`);
    }, []);
    let a = { tabIndex: 0, role: n };
    return (0, m.jsx)(`span`, {
      ...e,
      ref: t,
      style: Ca,
      "aria-hidden": !n || void 0,
      ...a,
      "data-base-ui-focus-guard": ``,
    });
  });
function createAttribute(e) {
  return `data-base-ui-${e}`;
}
var Ea = 0;
function enqueueFocus(e, t = {}) {
  let { preventScroll: n = !1, sync: i = !1, shouldFocus: a } = t;
  cancelAnimationFrame(Ea);
  function exec() {
    (!a || a()) && e?.focus({ preventScroll: n });
  }
  if (i) return (exec(), NOOP);
  let o = requestAnimationFrame(exec);
  return (
    (Ea = o),
    () => {
      Ea === o && (cancelAnimationFrame(o), (Ea = 0));
    }
  );
}
var Da = `data-base-ui-inert`,
  Oa = new WeakMap(),
  ka = new WeakSet(),
  Aa = new WeakMap(),
  ja = 0;
function unwrapHost(e) {
  return e ? (isShadowRoot(e) ? e.host : unwrapHost(e.parentNode)) : null;
}
var correctElements = (e, t) =>
    t
      .map((t) => {
        if (e.contains(t)) return t;
        let n = unwrapHost(t);
        return e.contains(n) ? n : null;
      })
      .filter((e) => e != null),
  buildKeepSet = (e) => {
    let t = new Set();
    return (
      e.forEach((e) => {
        let n = e;
        for (; n && !t.has(n);) (t.add(n), (n = n.parentNode));
      }),
      t
    );
  },
  collectOutsideElements = (e, t, n) => {
    let i = [],
      walk = (e) => {
        e &&
          !n.has(e) &&
          Array.from(e.children).forEach((e) => {
            getNodeName(e) !== `script` && (t.has(e) ? walk(e) : i.push(e));
          });
      };
    return (walk(e), i);
  };
function applyAttributeToOthers(e, t, n, { mark: i = !0 }) {
  let a = correctElements(t, e),
    o = i ? collectOutsideElements(t, buildKeepSet(a), new Set(a)) : [],
    s = [],
    c = [];
  if (n) {
    let e = correctElements(t, Array.from(t.querySelectorAll(`[aria-live]`))),
      n = a.concat(e);
    collectOutsideElements(t, buildKeepSet(n), new Set(n)).forEach((e) => {
      let t = e.getAttribute(`aria-hidden`),
        n = t !== null && t !== `false`,
        i = (Oa.get(e) || 0) + 1;
      (Oa.set(e, i),
        s.push(e),
        i === 1 && n && ka.add(e),
        n || e.setAttribute(`aria-hidden`, `true`));
    });
  }
  return (
    i &&
      o.forEach((e) => {
        let t = (Aa.get(e) || 0) + 1;
        (Aa.set(e, t), c.push(e), t === 1 && e.setAttribute(Da, ``));
      }),
    (ja += 1),
    () => {
      (s.forEach((e) => {
        let t = (Oa.get(e) || 0) - 1;
        (Oa.set(e, t),
          t || (ka.has(e) || e.removeAttribute(`aria-hidden`), ka.delete(e)));
      }),
        i &&
          c.forEach((e) => {
            let t = (Aa.get(e) || 0) - 1;
            (Aa.set(e, t), t || e.removeAttribute(Da));
          }),
        --ja,
        ja ||
          ((Oa = new WeakMap()), (ka = new WeakSet()), (Aa = new WeakMap())));
    }
  );
}
function markOthers(e, t = {}) {
  let { ariaHidden: n = !1, mark: i = !0 } = t,
    a = ownerDocument(e[0]).body;
  return applyAttributeToOthers(e, a, n, { mark: i });
}
var Ma = { style: { transition: `none` } },
  Na = `data-base-ui-click-trigger`,
  Pa = `data-base-ui-swipe-ignore`,
  Fa = `[${Pa}]`,
  Ia = { fallbackAxisSide: `none` },
  La = { fallbackAxisSide: `end` },
  Ra = { clipPath: `inset(50%)`, position: `fixed`, top: 0, left: 0 },
  za = l.createContext(null),
  usePortalContext = () => l.useContext(za),
  Ba = createAttribute(`portal`);
function useFloatingPortalNode(e = {}) {
  let { ref: t, container: n, componentProps: i = Q, elementProps: a } = e,
    o = useId(),
    s = usePortalContext()?.portalNode,
    [u, d] = l.useState(null),
    [f, p] = l.useState(null),
    m = useStableCallback((e) => {
      e !== null && p(e);
    }),
    h = l.useRef(null);
  $(() => {
    if (n === null) {
      h.current && ((h.current = null), p(null), d(null));
      return;
    }
    let e = (n && (isNode(n) ? n : n.current)) ?? s ?? document.body;
    e == null
      ? h.current && ((h.current = null), p(null), d(null))
      : h.current !== e && ((h.current = e), p(null), d(e));
  }, [n, s]);
  let g = useRenderElement(`div`, i, {
      ref: [t, m],
      props: [{ id: o, [Ba]: `` }, a],
    }),
    _ = u && g ? c.createPortal(g, u) : null;
  return {
    node: f,
    nodeId: l.isValidElement(g) ? g.props.id : void 0,
    subtree: _,
  };
}
var Va = l.forwardRef(function FloatingPortal(e, t) {
  let {
      render: n,
      className: i,
      style: a,
      children: o,
      container: s,
      portalOwnerRole: u,
      ...d
    } = e,
    {
      node: f,
      nodeId: p,
      subtree: h,
    } = useFloatingPortalNode({
      container: s,
      ref: t,
      componentProps: e,
      elementProps: d,
    }),
    g = l.useRef(null),
    _ = l.useRef(null),
    v = l.useRef(null),
    y = l.useRef(null),
    [b, x] = l.useState(null),
    S = l.useRef(!1),
    C = b?.modal,
    w = b?.open,
    T = !!b && !b.modal && b.open && !!f;
  (l.useEffect(() => {
    if (!f || C) return;
    function onFocus(e) {
      f &&
        e.relatedTarget &&
        isOutsideEvent(e) &&
        (e.type === `focusin`
          ? (S.current &&= (enableFocusInside(f), !1))
          : (disableFocusInside(f), (S.current = !0)));
    }
    return mergeCleanups(
      addEventListener(f, `focusin`, onFocus, !0),
      addEventListener(f, `focusout`, onFocus, !0),
    );
  }, [f, C]),
    $(() => {
      f && w === !0 && S.current && (enableFocusInside(f), (S.current = !1));
    }, [w, f]));
  let E = l.useMemo(
    () => ({
      beforeOutsideRef: g,
      afterOutsideRef: _,
      beforeInsideRef: v,
      afterInsideRef: y,
      portalNode: f,
      setFocusManagerState: x,
    }),
    [f],
  );
  return (0, m.jsxs)(l.Fragment, {
    children: [
      h,
      (0, m.jsxs)(za.Provider, {
        value: E,
        children: [
          T &&
            f &&
            (0, m.jsx)(Ta, {
              "data-type": `outside`,
              ref: g,
              onFocus: (e) => {
                isOutsideEvent(e, f)
                  ? v.current?.focus()
                  : getPreviousTabbable(b ? b.domReference : null)?.focus();
              },
            }),
          T && f && (0, m.jsx)(`span`, { role: u, "aria-owns": p, style: Ra }),
          f && c.createPortal(o, f),
          T &&
            f &&
            (0, m.jsx)(Ta, {
              "data-type": `outside`,
              ref: _,
              onFocus: (e) => {
                isOutsideEvent(e, f)
                  ? y.current?.focus()
                  : (getNextTabbable(b ? b.domReference : null)?.focus(),
                    b?.closeOnFocusOut &&
                      b?.onOpenChange(
                        !1,
                        createChangeEventDetails(`focus-out`, e.nativeEvent),
                      ));
              },
            }),
        ],
      }),
    ],
  });
});
function createEventEmitter() {
  let e = new Map();
  return {
    emit(t, n) {
      e.get(t)?.forEach((e) => e(n));
    },
    on(t, n) {
      (e.has(t) || e.set(t, new Set()), e.get(t).add(n));
    },
    off(t, n) {
      e.get(t)?.delete(n);
    },
  };
}
var FloatingTreeStore = class {
    nodesRef = { current: [] };
    events = createEventEmitter();
    addNode(e) {
      this.nodesRef.current.push(e);
    }
    removeNode(e) {
      let t = this.nodesRef.current.findIndex((t) => t === e);
      t !== -1 && this.nodesRef.current.splice(t, 1);
    }
  },
  Ha = l.createContext(null),
  Ua = l.createContext(null),
  useFloatingParentNodeId = () => l.useContext(Ha)?.id || null,
  useFloatingTree = (e) => {
    let t = l.useContext(Ua);
    return e ?? t;
  };
function useFloatingNodeId(e) {
  let t = useId(),
    n = useFloatingTree(e),
    i = useFloatingParentNodeId();
  return (
    $(() => {
      if (!t) return;
      let e = { id: t, parentId: i };
      return (
        n?.addNode(e),
        () => {
          n?.removeNode(e);
        }
      );
    }, [n, t, i]),
    t
  );
}
function FloatingNode(e) {
  let { children: t, id: n } = e,
    i = useFloatingParentNodeId();
  return (0, m.jsx)(Ha.Provider, {
    value: l.useMemo(() => ({ id: n, parentId: i }), [n, i]),
    children: t,
  });
}
function FloatingTree(e) {
  let { children: t, externalTree: n } = e,
    i = useRefWithInit(() => n ?? new FloatingTreeStore()).current;
  return (0, m.jsx)(Ua.Provider, { value: i, children: t });
}
function getEventType(e, t) {
  let n = getWindow(getTarget(e));
  return e instanceof n.KeyboardEvent
    ? `keyboard`
    : e instanceof n.FocusEvent
      ? t || `keyboard`
      : `pointerType` in e
        ? e.pointerType || (isVirtualClick(e) ? `keyboard` : t || `mouse`)
        : `touches` in e
          ? `touch`
          : e instanceof n.MouseEvent
            ? t || (e.detail === 0 ? `keyboard` : `mouse`)
            : ``;
}
var Wa = 20,
  Ga = [];
function clearDisconnectedPreviouslyFocusedElements() {
  Ga = Ga.filter((e) => e.deref()?.isConnected);
}
function addPreviouslyFocusedElement(e) {
  (clearDisconnectedPreviouslyFocusedElements(),
    e &&
      getNodeName(e) !== `body` &&
      (Ga.push(new WeakRef(e)), Ga.length > Wa && (Ga = Ga.slice(-20))));
}
function getPreviouslyFocusedElement() {
  return (
    clearDisconnectedPreviouslyFocusedElements(),
    Ga[Ga.length - 1]?.deref()
  );
}
function getFirstTabbableElement(e) {
  return e ? (isTabbable(e) ? e : tabbable(e)[0] || e) : null;
}
function handleTabIndex(e) {
  if (
    (e.hasAttribute(`tabindex`) && !e.hasAttribute(`data-tabindex`)) ||
    !e.getAttribute(`role`)?.includes(`dialog`)
  )
    return;
  let t = focusable(e).filter((e) => {
      let t = e.getAttribute(`data-tabindex`) || ``;
      return (
        isTabbable(e) || (e.hasAttribute(`data-tabindex`) && !t.startsWith(`-`))
      );
    }),
    n = e.getAttribute(`tabindex`);
  t.length === 0
    ? n !== `0` &&
      (e.setAttribute(`tabindex`, `0`), e.setAttribute(`data-tabindex`, `0`))
    : (n !== `-1` ||
        (e.hasAttribute(`data-tabindex`) &&
          e.getAttribute(`data-tabindex`) !== `-1`)) &&
      (e.setAttribute(`tabindex`, `-1`), e.setAttribute(`data-tabindex`, `-1`));
}
function FloatingFocusManager(e) {
  let {
      context: t,
      children: n,
      disabled: i = !1,
      initialFocus: a = !0,
      returnFocus: o = !0,
      explicitReturnFocus: s,
      restoreFocus: c = !1,
      modal: u = !0,
      closeOnFocusOut: d = !0,
      openInteractionType: f = ``,
      nextFocusableElement: p,
      previousFocusableElement: h,
      beforeContentFocusGuardRef: g,
      externalTree: _,
      getInsideElements: v,
    } = e,
    y = t.useState(`open`),
    b = t.useState(`domReferenceElement`),
    x = t.useState(`floatingElement`),
    { events: S, dataRef: C } = t.context,
    w = useStableCallback(() => C.current.floatingContext?.nodeId),
    T = a === !1,
    E = isTypeableCombobox(b) && T,
    D = useValueAsRef(a),
    O = useValueAsRef(o),
    k = useValueAsRef(s),
    A = useValueAsRef(f),
    j = useValueAsRef(y),
    M = useFloatingTree(_),
    N = usePortalContext(),
    P = l.useRef(!1),
    F = l.useRef(!1),
    I = l.useRef(!1),
    L = l.useRef(null),
    R = l.useRef(``),
    z = l.useRef(``),
    B = l.useRef(null),
    V = l.useRef(null),
    H = useMergedRefs(B, g, N?.beforeInsideRef),
    U = useMergedRefs(V, N?.afterInsideRef),
    W = useTimeout(),
    ee = useTimeout(),
    G = useAnimationFrame(),
    K = N != null,
    q = getFloatingFocusElement(x),
    J = useStableCallback((e = q) => (e ? tabbable(e) : [])),
    Y = useStableCallback(() => v?.().filter((e) => e != null) ?? []);
  (l.useEffect(() => {
    if (i || !u) return;
    function onKeyDown(e) {
      e.key === `Tab` &&
        contains(q, activeElement(ownerDocument(q))) &&
        J().length === 0 &&
        !E &&
        stopEvent(e);
    }
    return addEventListener(ownerDocument(q), `keydown`, onKeyDown);
  }, [i, q, u, E, J]),
    l.useEffect(() => {
      if (i || !y) return;
      let e = ownerDocument(q);
      function clearPointerDownOutside() {
        I.current = !1;
      }
      function onPointerDown(e) {
        let t = getTarget(e),
          n = Y(),
          i =
            contains(x, t) ||
            contains(b, t) ||
            contains(N?.portalNode, t) ||
            n.some((e) => e === t || contains(e, t));
        ((I.current = !i),
          (z.current = e.pointerType || `keyboard`),
          closest(t, `[data-base-ui-click-trigger]`) &&
            ((F.current = !0),
            ee.start(0, () => {
              F.current = !1;
            })));
      }
      function onKeyDown() {
        z.current = `keyboard`;
      }
      return mergeCleanups(
        addEventListener(e, `pointerdown`, onPointerDown, !0),
        addEventListener(e, `pointerup`, clearPointerDownOutside, !0),
        addEventListener(e, `pointercancel`, clearPointerDownOutside, !0),
        addEventListener(e, `keydown`, onKeyDown, !0),
        clearPointerDownOutside,
      );
    }, [i, x, b, q, y, N, ee, Y]),
    l.useEffect(() => {
      if (i || !d) return;
      let e = ownerDocument(q);
      function handlePointerDown() {
        ((F.current = !0),
          ee.start(0, () => {
            F.current = !1;
          }));
      }
      function handleFocusIn(e) {
        let t = getTarget(e);
        isTabbable(t) && (L.current = t);
      }
      function handleFocusOutside(n) {
        let i = n.relatedTarget,
          a = n.currentTarget,
          o = getTarget(n);
        (u &&
          i == null &&
          o != null &&
          contains(x, o) &&
          addPreviouslyFocusedElement(o),
          queueMicrotask(() => {
            let s = w(),
              l = t.context.triggerElements,
              d = Y(),
              f =
                i?.hasAttribute(createAttribute(`focus-guard`)) &&
                [
                  B.current,
                  V.current,
                  N?.beforeInsideRef.current,
                  N?.afterInsideRef.current,
                  N?.beforeOutsideRef.current,
                  N?.afterOutsideRef.current,
                  resolveRef(h),
                  resolveRef(p),
                ].includes(i),
              m = !(
                contains(b, i) ||
                contains(x, i) ||
                contains(i, x) ||
                contains(N?.portalNode, i) ||
                d.some((e) => e === i || contains(e, i)) ||
                l.hasMatchingElement((e) => contains(e, i)) ||
                f ||
                (M &&
                  (getNodeChildren(M.nodesRef.current, s).find(
                    (e) =>
                      contains(e.context?.elements.floating, i) ||
                      contains(e.context?.elements.domReference, i),
                  ) ||
                    getNodeAncestors(M.nodesRef.current, s).find(
                      (e) =>
                        [
                          e.context?.elements.floating,
                          getFloatingFocusElement(e.context?.elements.floating),
                        ].includes(i) || e.context?.elements.domReference === i,
                    )))
              );
            if (
              (a === b && q && handleTabIndex(q),
              c &&
                a !== b &&
                !isElementVisible(o) &&
                activeElement(e) === e.body)
            ) {
              if (isHTMLElement(q) && (q.focus(), c === `popup`)) {
                G.request(() => {
                  q.focus();
                });
                return;
              }
              let e = J(),
                t = L.current,
                n = (t && e.includes(t) ? t : null) || e[e.length - 1] || q;
              isHTMLElement(n) && n.focus();
            }
            C.current.insideReactTree
              ? (C.current.insideReactTree = !1)
              : (E || !u) &&
                i &&
                m &&
                !F.current &&
                (E || i !== getPreviouslyFocusedElement()) &&
                ((P.current = !0),
                t.setOpen(!1, createChangeEventDetails(na, n)));
          }));
      }
      function markInsideReactTree() {
        I.current ||
          ((C.current.insideReactTree = !0),
          W.start(0, () => {
            C.current.insideReactTree = !1;
          }));
      }
      let n = isHTMLElement(b) ? b : null;
      if (x || n)
        return mergeCleanups(
          n && addEventListener(n, `focusout`, handleFocusOutside),
          n && addEventListener(n, `pointerdown`, handlePointerDown),
          x && addEventListener(x, `focusin`, handleFocusIn),
          x && addEventListener(x, `focusout`, handleFocusOutside),
          x && N && addEventListener(x, `focusout`, markInsideReactTree, !0),
        );
    }, [i, b, x, q, u, M, N, t, d, c, J, E, w, C, W, ee, G, p, h, Y]),
    l.useEffect(() => {
      if (i || !x || !y) return;
      let e = Array.from(
          N?.portalNode?.querySelectorAll(`[${createAttribute(`portal`)}]`) ||
            [],
        ),
        t = (M ? getNodeAncestors(M.nodesRef.current, w()) : []).find((e) =>
          isTypeableCombobox(e.context?.elements.domReference || null),
        )?.context?.elements.domReference,
        n = markOthers(
          [
            x,
            ...e,
            B.current,
            V.current,
            N?.beforeOutsideRef.current,
            N?.afterOutsideRef.current,
            ...Y(),
            t,
            resolveRef(h),
            resolveRef(p),
            E ? b : null,
          ].filter((e) => e != null),
          { ariaHidden: u || E, mark: !1 },
        ),
        a = markOthers([x, ...e].filter((e) => e != null));
      return () => {
        (a(), n());
      };
    }, [y, i, b, x, u, N, E, M, w, p, h, Y]),
    $(() => {
      if (!y || i || !isHTMLElement(q)) return;
      ((R.current = ``), (z.current = ``));
      let e = ownerDocument(q),
        t = activeElement(e);
      queueMicrotask(() => {
        let n = D.current,
          i = typeof n == `function` ? n(A.current || ``) : n;
        if (i === void 0 || i === !1 || contains(q, t)) return;
        let a = null,
          getDefaultFocusElement = () => ((a ??= J(q)), a[0] || q),
          o;
        ((o =
          i === !0 || i === null ? getDefaultFocusElement() : resolveRef(i)),
          (o ||= getDefaultFocusElement()));
        let s = contains(q, activeElement(e)),
          c = C.current.openEvent,
          l = c?.type === `mousedown` && isVirtualClick(c);
        enqueueFocus(o, {
          sync: l,
          preventScroll: o === q,
          shouldFocus() {
            if (!j.current) return !1;
            if (s) return !0;
            let t = activeElement(e);
            return !(t !== o && contains(q, t));
          },
        });
      });
    }, [i, y, q, J, D, A, j, C]));
  let te = l.useRef(null);
  ($(() => {
    if (i || !q) {
      te.current = null;
      return;
    }
    te.current &&= ((te.current.cancelled = !0), null);
    let e = ownerDocument(q),
      t = activeElement(e),
      n = A.current == null;
    addPreviouslyFocusedElement(t);
    function onOpenChangeLocal(e) {
      if (
        (e.open || (R.current = getEventType(e.nativeEvent, z.current)),
        ((e.reason === `focus-out` &&
          e.triggerElement?.hasAttribute(createAttribute(`focus-guard`))) ||
          (e.reason === `trigger-hover` &&
            e.nativeEvent.type === `mouseleave`)) &&
          (P.current = !0),
        e.reason === `outside-press`)
      ) {
        if (e.nested) P.current = !1;
        else if (
          isVirtualClick(e.nativeEvent) ||
          isVirtualPointerEvent(e.nativeEvent)
        )
          P.current = !1;
        else {
          let e = !1;
          (ownerDocument(q)
            .createElement(`div`)
            .focus({
              get preventScroll() {
                return ((e = !0), !1);
              },
            }),
            e ? (P.current = !1) : (P.current = !0));
        }
      }
    }
    S.on(`openchange`, onOpenChangeLocal);
    function getReturnElement(e) {
      let i = O.current,
        a = typeof i == `function` ? i(e) : i;
      if (a === void 0 || a === !1) return null;
      a === null && (a = !0);
      let o = b?.isConnected ? b : null,
        s = t?.isConnected && getNodeName(t) !== `body` ? t : null,
        c = n ? s || o : o || s;
      return (
        (c ||= getPreviouslyFocusedElement() || null),
        typeof a == `boolean` ? c : resolveRef(a) || c || null
      );
    }
    return () => {
      S.off(`openchange`, onOpenChangeLocal);
      let t = activeElement(e),
        n = Y(),
        i =
          contains(x, t) ||
          n.some((e) => e === t || contains(e, t)) ||
          (M &&
            getNodeChildren(M.nodesRef.current, w(), !1).some((e) =>
              contains(e.context?.elements.floating, t),
            )),
        a = O.current,
        o = R.current,
        s = getReturnElement(o),
        c = { cancelled: !1 };
      ((te.current = c),
        queueMicrotask(() => {
          te.current === c && (te.current = null);
          let n = getFirstTabbableElement(s),
            l = k.current ?? typeof a != `boolean`;
          if (
            !c.cancelled &&
            a &&
            !P.current &&
            isHTMLElement(n) &&
            (l || n === t || t === e.body || i)
          ) {
            let e = { preventScroll: !0 };
            (o === `keyboard` && (e.focusVisible = !0), n.focus(e));
          }
          P.current = !1;
        }));
    };
  }, [i, x, q, O, k, A, S, M, b, w, Y]),
    $(() => {
      if (!di || y || !x) return;
      let e = activeElement(ownerDocument(x));
      isHTMLElement(e) && isTypeableElement(e) && contains(x, e) && e.blur();
    }, [y, x]),
    $(() => {
      if (!i && N)
        return (
          N.setFocusManagerState({
            modal: u,
            closeOnFocusOut: d,
            open: y,
            onOpenChange: t.setOpen,
            domReference: b,
          }),
          () => {
            N.setFocusManagerState(null);
          }
        );
    }, [i, N, u, y, t, d, b]),
    $(() => {
      if (!i && q)
        return (
          handleTabIndex(q),
          () => {
            queueMicrotask(clearDisconnectedPreviouslyFocusedElements);
          }
        );
    }, [i, q]));
  let ne = !i && (!u || !E) && (K || u);
  return (0, m.jsxs)(l.Fragment, {
    children: [
      ne &&
        (0, m.jsx)(Ta, {
          "data-type": `inside`,
          ref: H,
          onFocus: (e) => {
            if (u) {
              let e = J();
              enqueueFocus(e[e.length - 1]);
            } else
              N?.portalNode &&
                ((P.current = !1),
                isOutsideEvent(e, N.portalNode)
                  ? getNextTabbable(b)?.focus()
                  : resolveRef(h ?? N.beforeOutsideRef)?.focus());
          },
        }),
      n,
      ne &&
        (0, m.jsx)(Ta, {
          "data-type": `inside`,
          ref: U,
          onFocus: (e) => {
            u
              ? enqueueFocus(J()[0])
              : N?.portalNode &&
                (d && (P.current = !0),
                isOutsideEvent(e, N.portalNode)
                  ? getPreviousTabbable(b)?.focus()
                  : resolveRef(p ?? N.afterOutsideRef)?.focus());
          },
        }),
    ],
  });
}
function useClick(e, t = {}) {
  let {
      enabled: n = !0,
      event: i = `click`,
      toggle: a = !0,
      ignoreMouse: o = !1,
      stickIfOpen: s = !0,
      touchOpenDelay: c = 0,
      reason: u = Xi,
    } = t,
    d = e.context.dataRef,
    f = l.useRef(void 0),
    p = useAnimationFrame(),
    m = useTimeout(),
    h = l.useMemo(() => {
      function setOpenWithTouchDelay(t, n, i, a) {
        let o = createChangeEventDetails(u, n, i);
        t && a === `touch` && c > 0
          ? m.start(c, () => {
              e.setOpen(!0, o);
            })
          : e.setOpen(t, o);
      }
      function getNextOpen(t, n, i) {
        let o = d.current.openEvent,
          c = e.select(`domReferenceElement`) !== n;
        return (t && c) || !t || !a
          ? !0
          : o && (typeof s == `function` ? s() : s)
            ? !i(o.type)
            : !1;
      }
      return {
        onPointerDown(e) {
          f.current =
            isMouseLikePointerType(e.pointerType, !0) &&
            isVirtualPointerEvent(e.nativeEvent)
              ? `virtual`
              : e.pointerType;
        },
        onMouseDown(t) {
          let n = f.current,
            a = t.nativeEvent,
            s = e.select(`open`);
          if (
            t.button !== 0 ||
            i === `click` ||
            (isMouseLikePointerType(n, !0) && o)
          )
            return;
          let c = getNextOpen(
              s,
              t.currentTarget,
              (e) => e === `click` || e === `mousedown`,
            ),
            l = getTarget(a),
            u = isTypeableElement(l);
          if (u || n === `virtual`) {
            setOpenWithTouchDelay(c, a, u ? l : t.currentTarget, n);
            return;
          }
          let d = t.currentTarget;
          p.request(() => {
            setOpenWithTouchDelay(c, a, d, n);
          });
        },
        onClick(t) {
          if (i === `mousedown-only`) return;
          let n = f.current;
          i === `mousedown` && n
            ? (f.current = void 0)
            : (isMouseLikePointerType(n, !0) && o) ||
              setOpenWithTouchDelay(
                getNextOpen(
                  e.select(`open`),
                  t.currentTarget,
                  (e) =>
                    e === `click` ||
                    e === `mousedown` ||
                    e === `keydown` ||
                    e === `keyup`,
                ),
                t.nativeEvent,
                t.currentTarget,
                n,
              );
        },
        onKeyDown() {
          f.current = void 0;
        },
      };
    }, [d, i, o, u, e, s, a, p, m, c]);
  return l.useMemo(() => (n ? { reference: h } : Q), [n, h]);
}
function alwaysFalse() {
  return !1;
}
function normalizeProp(e) {
  return {
    escapeKey: typeof e == `boolean` ? e : (e?.escapeKey ?? !1),
    outsidePress: typeof e == `boolean` ? e : (e?.outsidePress ?? !0),
  };
}
function useDismiss(e, t = {}) {
  let {
      enabled: n = !0,
      escapeKey: i = !0,
      outsidePress: a = !0,
      outsidePressEvent: o = `sloppy`,
      referencePress: s = alwaysFalse,
      bubbles: c,
      externalTree: u,
    } = t,
    d = e.useState(`open`),
    f = e.useState(`floatingElement`),
    { dataRef: p, events: m } = e.context,
    h = useFloatingTree(u),
    g = useStableCallback(typeof a == `function` ? a : () => !1),
    _ = typeof a == `function` ? g : a,
    v = _ !== !1,
    y = useStableCallback(() => o),
    { escapeKey: b, outsidePress: x } = normalizeProp(c),
    S = l.useRef(!1),
    C = l.useRef(!1),
    w = l.useRef(!1),
    T = l.useRef(!1),
    E = l.useRef(!1),
    D = l.useRef(``),
    O = l.useRef(null),
    k = useTimeout(),
    A = useTimeout(),
    j = useTimeout(),
    M = useStableCallback(() => {
      (A.clear(), (p.current.insideReactTree = !1));
    }),
    N = useStableCallback((e) => {
      let t = p.current.floatingContext?.nodeId;
      return (h ? getNodeChildren(h.nodesRef.current, t) : []).some(
        (t) => t.context?.open && !t.context.dataRef.current[e],
      );
    }),
    P = useStableCallback(
      (t) =>
        isEventTargetWithin(t, e.select(`floatingElement`)) ||
        isEventTargetWithin(t, e.select(`domReferenceElement`)),
    ),
    F = useStableCallback((t) => {
      s() && e.setOpen(!1, createChangeEventDetails(Xi, t.nativeEvent));
    }),
    I = useStableCallback((t) => {
      if (!d || !n || !i || t.key !== `Escape`) return;
      let a = isReactEvent(t) ? t.nativeEvent : t;
      if (E.current || a.isComposing || (!b && N(`__escapeKeyBubbles`))) return;
      let o = createChangeEventDetails(ra, a);
      (e.setOpen(!1, o),
        o.isCanceled || t.preventDefault(),
        !b && !o.isPropagationAllowed && t.stopPropagation());
    }),
    L = useStableCallback(() => {
      ((p.current.insideReactTree = !0), A.start(0, M));
    }),
    R = useStableCallback((t) => {
      if (!d || !n || t.button !== 0) return;
      let i = getTarget(t.nativeEvent);
      contains(e.select(`floatingElement`), i) &&
        (S.current || ((S.current = !0), (C.current = !1)));
    }),
    z = useStableCallback((e) => {
      d &&
        n &&
        (e.defaultPrevented || e.nativeEvent.defaultPrevented) &&
        S.current &&
        (C.current = !0);
    });
  (l.useEffect(() => {
    function handleOpenChange(e) {
      e.open || (T.current = !1);
    }
    return (
      m.on(`openchange`, handleOpenChange),
      () => {
        m.off(`openchange`, handleOpenChange);
      }
    );
  }, [m]),
    l.useEffect(() => M, [M]),
    l.useEffect(() => {
      if (!d || !n)
        return (
          d ||
            ((T.current = !1),
            (E.current = !1),
            (D.current = ``),
            (O.current = null)),
          M
        );
      ((p.current.__escapeKeyBubbles = b),
        (p.current.__outsidePressBubbles = x));
      let t = new Wi(),
        a = ownerDocument(f);
      function handleCompositionStart() {
        (j.clear(), (E.current = !0));
      }
      function handleCompositionEnd() {
        ((E.current = !0),
          j.start(di ? 5 : 0, () => {
            E.current = !1;
          }));
      }
      function suppressImmediateOutsideClickAfterPreventedStart() {
        ((w.current = !0),
          t.start(0, () => {
            w.current = !1;
          }));
      }
      function resetPressStartState() {
        ((S.current = !1), (C.current = !1));
      }
      function getOutsidePressEvent() {
        let e = D.current,
          t = e === `pen` || !e ? `mouse` : e,
          n = y(),
          i = typeof n == `function` ? n() : n;
        return typeof i == `string` ? i : i[t];
      }
      function shouldIgnoreEvent(e) {
        let t = getOutsidePressEvent();
        return (
          (t === `intentional` && e.type !== `click`) ||
          (t === `sloppy` && e.type === `click`)
        );
      }
      function isEventWithinFloatingTree(e) {
        let t = p.current.floatingContext?.nodeId,
          n =
            h &&
            getNodeChildren(h.nodesRef.current, t).some((t) =>
              isEventTargetWithin(e, t.context?.elements.floating),
            );
        return P(e) || n;
      }
      function closeOnPressOutside(n) {
        if (shouldIgnoreEvent(n)) {
          (n.type !== `click` && !P(n) && (t.clear(), (w.current = !1)), M());
          return;
        }
        if (p.current.insideReactTree) {
          M();
          return;
        }
        let i = getTarget(n),
          a = `[${createAttribute(`inert`)}]`,
          o = isElement(i) ? i.getRootNode() : null,
          s = Array.from(
            (isShadowRoot(o)
              ? o
              : ownerDocument(e.select(`floatingElement`))
            ).querySelectorAll(a),
          ),
          c = e.context.triggerElements;
        if (
          i &&
          (c.hasElement(i) || c.hasMatchingElement((e) => contains(e, i)))
        )
          return;
        let l = isElement(i) ? i : null;
        for (; l && !isLastTraversableNode(l);) {
          let e = getParentNode(l);
          if (isLastTraversableNode(e) || !isElement(e)) break;
          l = e;
        }
        if (!(
          s.length &&
          isElement(i) &&
          !isRootElement(i) &&
          !contains(i, e.select(`floatingElement`)) &&
          s.every((e) => !contains(l, e))
        )) {
          if (isHTMLElement(i) && !(`touches` in n)) {
            let e = isLastTraversableNode(i),
              t = getComputedStyle$1(i),
              a = /auto|scroll/,
              o = e || a.test(t.overflowX),
              s = e || a.test(t.overflowY),
              c = o && i.clientWidth > 0 && i.scrollWidth > i.clientWidth,
              l = s && i.clientHeight > 0 && i.scrollHeight > i.clientHeight,
              u = t.direction === `rtl`,
              d =
                l &&
                (u
                  ? n.offsetX <= i.offsetWidth - i.clientWidth
                  : n.offsetX > i.clientWidth),
              f = c && n.offsetY > i.clientHeight;
            if (d || f) return;
          }
          if (!isEventWithinFloatingTree(n)) {
            if (getOutsidePressEvent() === `intentional`) {
              if (n.detail !== 0 && !isVirtualClick(n) && !T.current) return;
              if (w.current) {
                (t.clear(), (w.current = !1));
                return;
              }
            }
            (typeof _ == `function` && !_(n)) ||
              N(`__outsidePressBubbles`) ||
              (e.setOpen(!1, createChangeEventDetails($i, n)), M());
          }
        }
      }
      function handlePointerDown(t) {
        getOutsidePressEvent() === `sloppy` &&
          t.pointerType !== `touch` &&
          e.select(`open`) &&
          n &&
          !P(t) &&
          closeOnPressOutside(t);
      }
      function handleTouchStart(t) {
        if (
          getOutsidePressEvent() !== `sloppy` ||
          !e.select(`open`) ||
          !n ||
          P(t)
        )
          return;
        let i = t.touches[0];
        i &&
          ((O.current = {
            startTime: Date.now(),
            startX: i.clientX,
            startY: i.clientY,
            dismissOnTouchEnd: !1,
            dismissOnMouseDown: !0,
          }),
          k.start(1e3, () => {
            O.current &&
              ((O.current.dismissOnTouchEnd = !1),
              (O.current.dismissOnMouseDown = !1));
          }));
      }
      function addTargetEventListenerOnce(e, t) {
        let n = getTarget(e);
        if (!n) return;
        let i = addEventListener(n, e.type, () => {
          (t(e), i());
        });
      }
      function handleTouchStartCapture(e) {
        ((D.current = `touch`),
          addTargetEventListenerOnce(e, handleTouchStart));
      }
      function closeOnPressOutsideCapture(e) {
        (k.clear(),
          e.type === `pointerdown` &&
            (e.button === 0 && (T.current = !0), (D.current = e.pointerType)),
          (e.type !== `mousedown` ||
            !O.current ||
            O.current.dismissOnMouseDown) &&
            addTargetEventListenerOnce(e, (e) => {
              e.type === `pointerdown`
                ? handlePointerDown(e)
                : closeOnPressOutside(e);
            }));
      }
      function handlePressEndCapture(e) {
        if ((e.type === `pointercancel` && (T.current = !1), !S.current))
          return;
        let n = C.current;
        (resetPressStartState(),
          getOutsidePressEvent() === `intentional` &&
            (e.type === `pointercancel`
              ? n && suppressImmediateOutsideClickAfterPreventedStart()
              : isEventWithinFloatingTree(e) ||
                (n
                  ? suppressImmediateOutsideClickAfterPreventedStart()
                  : (typeof _ != `function` || _(e)) &&
                    (t.clear(), (w.current = !0), M()))));
      }
      function handleTouchMove(e) {
        if (getOutsidePressEvent() !== `sloppy` || !O.current || P(e)) return;
        let t = e.touches[0];
        if (!t) return;
        let n = Math.abs(t.clientX - O.current.startX),
          i = Math.abs(t.clientY - O.current.startY),
          a = Math.sqrt(n * n + i * i);
        (a > 5 && (O.current.dismissOnTouchEnd = !0),
          a > 10 && (closeOnPressOutside(e), k.clear(), (O.current = null)));
      }
      function handleTouchMoveCapture(e) {
        addTargetEventListenerOnce(e, handleTouchMove);
      }
      function handleTouchEnd(e) {
        getOutsidePressEvent() === `sloppy` &&
          O.current &&
          !P(e) &&
          (O.current.dismissOnTouchEnd && closeOnPressOutside(e),
          k.clear(),
          (O.current = null));
      }
      function handleTouchEndCapture(e) {
        addTargetEventListenerOnce(e, handleTouchEnd);
      }
      let o = mergeCleanups(
        i &&
          mergeCleanups(
            addEventListener(a, `keydown`, I),
            addEventListener(a, `compositionstart`, handleCompositionStart),
            addEventListener(a, `compositionend`, handleCompositionEnd),
          ),
        v &&
          mergeCleanups(
            addEventListener(a, `click`, closeOnPressOutsideCapture, !0),
            addEventListener(a, `pointerdown`, closeOnPressOutsideCapture, !0),
            addEventListener(a, `pointerup`, handlePressEndCapture, !0),
            addEventListener(a, `pointercancel`, handlePressEndCapture, !0),
            addEventListener(a, `mousedown`, closeOnPressOutsideCapture, !0),
            addEventListener(a, `mouseup`, handlePressEndCapture, !0),
            addEventListener(a, `touchstart`, handleTouchStartCapture, {
              capture: !0,
              passive: !0,
            }),
            addEventListener(a, `touchmove`, handleTouchMoveCapture, {
              capture: !0,
              passive: !0,
            }),
            addEventListener(a, `touchend`, handleTouchEndCapture, {
              capture: !0,
              passive: !0,
            }),
          ),
      );
      return () => {
        (o(), t.clear(), resetPressStartState(), (w.current = !1));
      };
    }, [p, f, i, v, _, d, n, b, x, I, M, y, N, P, h, e, k, j]));
  let B = l.useMemo(
      () => ({ onKeyDown: I, onPointerDown: F, onClick: F }),
      [I, F],
    ),
    V = l.useMemo(
      () => ({
        onKeyDown: I,
        onPointerDown: z,
        onMouseDown: z,
        onClickCapture: L,
        onMouseDownCapture(e) {
          (L(), R(e));
        },
        onPointerDownCapture(e) {
          (L(), R(e));
        },
        onMouseUpCapture: L,
        onTouchEndCapture: L,
        onTouchMoveCapture: L,
      }),
      [I, L, R, z],
    );
  return l.useMemo(
    () => (n ? { reference: B, floating: V, trigger: B } : {}),
    [n, B, V],
  );
}
function useSyncedFloatingRootContext(e) {
  let {
      popupStore: t,
      treatPopupAsFloatingElement: n = !1,
      floatingRootContext: i,
      floatingId: a,
      nested: o,
      onOpenChange: s,
    } = e,
    c = t.useState(`open`),
    l = t.useState(`activeTriggerElement`),
    u = t.useState(n ? `popupElement` : `positionerElement`),
    d = s;
  return (
    t.useSyncedValue(`floatingId`, a),
    $(() => {
      let e = {
        open: c,
        floatingId: a,
        referenceElement: l,
        floatingElement: u,
      };
      (isElement(l) && (e.domReferenceElement = l),
        i.state.positionReference === i.state.referenceElement &&
          (e.positionReference = l),
        i.update(e));
    }, [c, a, l, u, i]),
    (i.context.onOpenChange = d),
    (i.context.nested = o),
    i
  );
}
function useUnmountAfterClose(e) {
  let {
      open: t,
      ref: n,
      preventUnmountOnClose: i,
      setPreventUnmountOnClose: a,
      onUnmount: o,
      animateInitialOpen: s,
    } = e,
    c = useStableCallback(a),
    {
      mounted: u,
      setMounted: d,
      transitionStatus: f,
    } = useTransitionStatus(t, !1, !1, s),
    p = !t && i;
  $(() => {
    t && c(!1);
  }, [t, c]);
  let m = l.useRef(u),
    h = l.useRef(!1),
    g = useForcedRerendering(),
    unmount = () => {
      ((m.current = !1), d(!1), o());
    };
  $(() => {
    ((m.current = u), h.current && ((h.current = !1), !t && u && unmount()));
  });
  let _ = useStableCallback(() => {
    m.current && (t ? ((h.current = !0), g()) : unmount());
  });
  return (
    useOpenChangeComplete({
      enabled: u && !t && !p,
      open: t,
      ref: n,
      onComplete() {
        t || _();
      },
    }),
    {
      mounted: u,
      transitionStatus: f,
      preventUnmountingOnClose: p,
      forceUnmount: _,
    }
  );
}
var Ka = { tabIndex: -1, [mi]: `` };
function createDefaultInitialFocus(e) {
  return (t) => t !== `touch` || e.current;
}
function usePopupRootStore(e, t = !1) {
  let n = useId(),
    i = useFloatingParentNodeId() != null,
    a = useRefWithInit(() => e(n, i)).current;
  return (
    useSyncedFloatingRootContext({
      popupStore: a,
      treatPopupAsFloatingElement: t,
      floatingRootContext: a.state.floatingRootContext,
      floatingId: n,
      nested: i,
      onOpenChange: a.setOpen,
    }),
    a
  );
}
function PopupHandleAttachment({ handle: e, store: t }) {
  return ($(() => e.attachStore(t), [e, t]), null);
}
function syncTriggerCount(e) {
  let t = e.context.triggerElements.size;
  e.select(`open`) && e.state.triggerCount !== t && e.set(`triggerCount`, t);
}
function useTriggerRegistration(e, t) {
  let n = l.useRef(null);
  return useStableCallback((i) => {
    let a = n.current;
    if (a !== null) {
      if (a.element === i && a.store === t && a.id === e) return;
      n.current = null;
      let o = a.store;
      o.context.triggerElements.getById(a.id) === a.element &&
        (o.context.triggerElements.delete(a.id), syncTriggerCount(o));
    }
    i !== null &&
      e !== void 0 &&
      ((n.current = { store: t, id: e, element: i }),
      t.context.triggerElements.add(e, i),
      syncTriggerCount(t));
  });
}
function createPopupOpenState(e, t, n, i = !1) {
  let a = e.preventUnmountingOnClose;
  t ? (a = !1) : i && (a = !0);
  let o = n?.id ?? null,
    s = e.activeTriggerId,
    c = e.activeTriggerElement;
  return (
    (o || t) && ((s = o), (c = n ?? null)),
    {
      open: t,
      preventUnmountingOnClose: a,
      activeTriggerId: s,
      activeTriggerElement: c,
      openedWithoutTrigger: t ? n == null : e.openedWithoutTrigger,
    }
  );
}
function attachPreventUnmountOnClose(e) {
  let t = !1;
  return (
    (e.preventUnmountOnClose = () => {
      t = !0;
    }),
    () => t
  );
}
function applyPopupOpenChange(e, t, n, i = {}) {
  let a = n.reason,
    o = a === Zi,
    s = t && a === `trigger-focus`,
    l = !t && (a === `trigger-press` || a === `escape-key`),
    u = attachPreventUnmountOnClose(n);
  if ((e.context.onOpenChange?.(t, n), n.isCanceled)) return;
  (i.onBeforeDispatch?.(),
    e.state.floatingRootContext.dispatchOpenChange(t, n));
  let changeState = () => {
    let a = createPopupOpenState(e.state, t, n.trigger, u()),
      c = { ...i.extraState, ...a };
    (s
      ? (c.instantType = `focus`)
      : l
        ? (c.instantType = `dismiss`)
        : o && (c.instantType = void 0),
      e.update(c));
  };
  o ? c.flushSync(changeState) : changeState();
}
function useTriggerDataForwarding(e, t, n, i) {
  let a = n.useState(`isMountedByTrigger`, e),
    o = useTriggerRegistration(e, n),
    s = useStableCallback((t) => {
      let a = n.select(`open`),
        o = n.select(`activeTriggerId`);
      if (o === e) {
        let e = { activeTriggerElement: t, ...(a ? i : null) };
        n.update(e);
      } else if (o == null && a && !n.state.openedWithoutTrigger) {
        let a = { activeTriggerId: e ?? null, activeTriggerElement: t, ...i };
        n.update(a);
      }
    }),
    c = useStableCallback((e) => {
      (o(e), e && s(e));
    });
  return (
    $(() => (c(t.current), () => c(null)), [c, t, n, e]),
    $(() => {
      if (a) {
        let e = { activeTriggerElement: t.current, ...i };
        n.update(e);
      }
    }, [a, n, t, ...Object.values(i)]),
    { registerTrigger: c, isMountedByThisTrigger: a }
  );
}
function useImplicitActiveTrigger(e, t = {}) {
  let { closeOnActiveTriggerUnmount: n = !1 } = t,
    i = l.useRef(null),
    a = e.useState(`open`);
  $(() => {
    if (!a) {
      ((i.current = null),
        e.state.triggerCount !== 0 && e.set(`triggerCount`, 0),
        e.state.openedWithoutTrigger && e.set(`openedWithoutTrigger`, !1));
      return;
    }
    let t = e.context.triggerElements.size,
      o = {};
    e.state.triggerCount !== t && (o.triggerCount = t);
    let s = e.select(`activeTriggerId`),
      c = null;
    if (s) {
      let t = e.context.triggerElements.getById(s);
      if (t)
        ((i.current = s),
          t !== e.state.activeTriggerElement && (o.activeTriggerElement = t));
      else {
        for (let [t, n] of e.context.triggerElements.entries())
          if (n === e.state.activeTriggerElement) {
            ((o.activeTriggerId = t),
              (o.activeTriggerElement = n),
              (i.current = t));
            break;
          }
        o.activeTriggerId === void 0 &&
          (i.current === s ? (c = s) : (i.current = null));
      }
    } else i.current = null;
    if (!c && !s && !e.state.openedWithoutTrigger && t === 1) {
      let t = e.context.triggerElements.entries().next();
      if (!t.done) {
        let [e, n] = t.value;
        ((o.activeTriggerId = e),
          (o.activeTriggerElement = n),
          (i.current = e));
      }
    }
    ((o.triggerCount !== void 0 ||
      o.activeTriggerId !== void 0 ||
      o.activeTriggerElement !== void 0) &&
      e.update(o),
      c &&
        n &&
        queueMicrotask(() => {
          if (
            e.select(`open`) &&
            e.select(`activeTriggerId`) === c &&
            !e.context.triggerElements.getById(c)
          ) {
            let t = createChangeEventDetails(Yi);
            (e.setOpen(!1, t),
              t.isCanceled ||
                e.update({
                  activeTriggerId: null,
                  activeTriggerElement: null,
                }));
          }
        }));
  }, [
    a,
    e,
    e.useState(`triggerCount`),
    e.useState(`activeTriggerId`),
    e.useState(`activeTriggerElement`),
    n,
  ]);
}
function useOpenStateTransitions(e, t, n, i) {
  let {
    mounted: a,
    transitionStatus: o,
    forceUnmount: s,
  } = useUnmountAfterClose({
    open: e,
    ref: t.context.popupRef,
    preventUnmountOnClose: t.useState(`preventUnmountingOnClose`),
    setPreventUnmountOnClose: (e) => t.set(`preventUnmountingOnClose`, e),
    animateInitialOpen: i,
    onUnmount() {
      (t.update({
        activeTriggerId: null,
        activeTriggerElement: null,
        mounted: !1,
        preventUnmountingOnClose: !1,
      }),
        n?.(),
        t.context.onOpenChangeComplete?.(!1));
    },
  });
  return (
    useRefWithInit(() => (t.set(`mounted`, a), null)),
    t.useSyncedValues({ mounted: a, transitionStatus: o }),
    { forceUnmount: s, transitionStatus: o }
  );
}
function usePopupInteractionProps(e, t) {
  (e.useSyncedValues(t),
    $(
      () => () => {
        e.update({
          activeTriggerProps: Q,
          inactiveTriggerProps: Q,
          popupProps: Q,
        });
      },
      [e],
    ));
}
function usePopupRootSync(e, t) {
  ($(() => {
    !t && e.state.openMethod !== null && e.set(`openMethod`, null);
  }, [t, e]),
    $(
      () => () => {
        e.state.openMethod !== null && e.set(`openMethod`, null);
      },
      [e],
    ));
}
var PopupTriggerMap = class {
    idMap = new Map();
    add(e, t) {
      this.idMap.set(e, t);
    }
    delete(e) {
      this.idMap.delete(e);
    }
    hasElement(e) {
      for (let t of this.idMap.values()) if (t === e) return !0;
      return !1;
    }
    hasMatchingElement(e) {
      for (let t of this.idMap.values()) if (e(t)) return !0;
      return !1;
    }
    getById(e) {
      return this.idMap.get(e);
    }
    entries() {
      return this.idMap.entries();
    }
    elements() {
      return this.idMap.values();
    }
    get size() {
      return this.idMap.size;
    }
  },
  qa = n((e) => {
    var t = a();
    function is(e, t) {
      return (e === t && (e !== 0 || 1 / e == 1 / t)) || (e !== e && t !== t);
    }
    var n = typeof Object.is == `function` ? Object.is : is,
      i = t.useState,
      o = t.useEffect,
      s = t.useLayoutEffect,
      c = t.useDebugValue;
    function useSyncExternalStore$2(e, t) {
      var n = t(),
        a = i({ inst: { value: n, getSnapshot: t } }),
        l = a[0].inst,
        u = a[1];
      return (
        s(
          function () {
            ((l.value = n),
              (l.getSnapshot = t),
              checkIfSnapshotChanged(l) && u({ inst: l }));
          },
          [e, n, t],
        ),
        o(
          function () {
            return (
              checkIfSnapshotChanged(l) && u({ inst: l }),
              e(function () {
                checkIfSnapshotChanged(l) && u({ inst: l });
              })
            );
          },
          [e],
        ),
        c(n),
        n
      );
    }
    function checkIfSnapshotChanged(e) {
      var t = e.getSnapshot;
      e = e.value;
      try {
        var i = t();
        return !n(e, i);
      } catch {
        return !0;
      }
    }
    function useSyncExternalStore$1(e, t) {
      return t();
    }
    var l =
      typeof window > `u` ||
      window.document === void 0 ||
      window.document.createElement === void 0
        ? useSyncExternalStore$1
        : useSyncExternalStore$2;
    e.useSyncExternalStore =
      t.useSyncExternalStore === void 0 ? l : t.useSyncExternalStore;
  }),
  Ja = n((e, t) => {
    t.exports = qa();
  }),
  Ya = n((e) => {
    var t = a(),
      n = Ja();
    function is(e, t) {
      return (e === t && (e !== 0 || 1 / e == 1 / t)) || (e !== e && t !== t);
    }
    var i = typeof Object.is == `function` ? Object.is : is,
      o = n.useSyncExternalStore,
      s = t.useRef,
      c = t.useEffect,
      l = t.useMemo,
      u = t.useDebugValue;
    e.useSyncExternalStoreWithSelector = function (e, t, n, a, d) {
      var f = s(null);
      if (f.current === null) {
        var p = { hasValue: !1, value: null };
        f.current = p;
      } else p = f.current;
      f = l(
        function () {
          function memoizedSelector(t) {
            if (!e) {
              if (((e = !0), (o = t), (t = a(t)), d !== void 0 && p.hasValue)) {
                var n = p.value;
                if (d(n, t)) return (s = n);
              }
              return (s = t);
            }
            if (((n = s), i(o, t))) return n;
            var c = a(t);
            return d !== void 0 && d(n, c) ? ((o = t), n) : ((o = t), (s = c));
          }
          var e = !1,
            o,
            s,
            c = n === void 0 ? null : n;
          return [
            function () {
              return memoizedSelector(t());
            },
            c === null
              ? void 0
              : function () {
                  return memoizedSelector(c());
                },
          ];
        },
        [t, n, a, d],
      );
      var m = o(e, f[0], f[1]);
      return (
        c(
          function () {
            ((p.hasValue = !0), (p.value = m));
          },
          [m],
        ),
        u(m),
        m
      );
    };
  }),
  Xa = n((e, t) => {
    t.exports = Ya();
  }),
  Za = Ja(),
  Qa = Xa(),
  $a = [],
  eo = void 0;
function getInstance() {
  return eo;
}
function register(e) {
  $a.push(e);
}
function fastComponent(e) {
  let FastComponent = (t, n) => {
    let i = useRefWithInit(createInstance).current,
      a;
    try {
      eo = i;
      for (let e of $a) e.before(i);
      a = e(t, n);
      for (let e of $a) e.after(i);
      i.didInitialize = !0;
    } finally {
      eo = void 0;
    }
    return a;
  };
  return ((FastComponent.displayName = e.displayName || e.name), FastComponent);
}
function fastComponentRef(e) {
  return l.forwardRef(fastComponent(e));
}
function createInstance() {
  return { didInitialize: !1 };
}
var to = isReactVersionAtLeast(19) ? useStoreFast : useStoreLegacy;
function useStore(e, t, n, i, a) {
  return to(e, t, n, i, a);
}
function useStoreR19(e, t, n, i, a) {
  let o = l.useCallback(() => t(e.getSnapshot(), n, i, a), [e, t, n, i, a]);
  return (0, Za.useSyncExternalStore)(e.subscribe, o, o);
}
register({
  before(e) {
    ((e.syncIndex = 0),
      e.didInitialize ||
        ((e.syncTick = 1),
        (e.syncHooks = []),
        (e.didChangeStore = !0),
        (e.getSnapshot = () => {
          let t = !1;
          for (let n = 0; n < e.syncHooks.length; n += 1) {
            let i = e.syncHooks[n],
              a = i.selector(i.store.state, i.a1, i.a2, i.a3);
            Object.is(i.value, a) || ((t = !0), (i.value = a));
          }
          return (t && (e.syncTick += 1), e.syncTick);
        })));
  },
  after(e) {
    e.syncHooks.length > 0 &&
      (e.didChangeStore &&
        ((e.didChangeStore = !1),
        (e.subscribe = (t) => {
          let n = new Set();
          for (let t of e.syncHooks) n.add(t.store);
          let i = [];
          for (let e of n) i.push(e.subscribe(t));
          return () => {
            for (let e of i) e();
          };
        })),
      (0, Za.useSyncExternalStore)(e.subscribe, e.getSnapshot, e.getSnapshot));
  },
});
function useStoreFast(e, t, n, i, a) {
  let o = getInstance();
  if (!o) return useStoreR19(e, t, n, i, a);
  let s = o.syncIndex;
  o.syncIndex += 1;
  let c;
  return (
    o.didInitialize
      ? ((c = o.syncHooks[s]),
        (c.store === e &&
          c.selector === t &&
          Object.is(c.a1, n) &&
          Object.is(c.a2, i) &&
          Object.is(c.a3, a)) ||
          (c.store !== e && (o.didChangeStore = !0),
          (c.store = e),
          (c.selector = t),
          (c.a1 = n),
          (c.a2 = i),
          (c.a3 = a),
          (c.value = t(e.getSnapshot(), n, i, a))))
      : ((c = {
          store: e,
          selector: t,
          a1: n,
          a2: i,
          a3: a,
          value: t(e.getSnapshot(), n, i, a),
        }),
        o.syncHooks.push(c)),
    c.value
  );
}
function useStoreLegacy(e, t, n, i, a) {
  return (0, Qa.useSyncExternalStoreWithSelector)(
    e.subscribe,
    e.getSnapshot,
    e.getSnapshot,
    (e) => t(e, n, i, a),
  );
}
var Store = class {
    static create(e) {
      return new this(e);
    }
    constructor(e) {
      ((this.state = e), (this.listeners = new Set()), (this.updateTick = 0));
    }
    subscribe = (e) => (
      this.listeners.add(e),
      () => {
        this.listeners.delete(e);
      }
    );
    getSnapshot = () => this.state;
    setState(e) {
      if (this.state === e) return;
      ((this.state = e), (this.updateTick += 1));
      let t = this.updateTick;
      for (let n of this.listeners) {
        if (t !== this.updateTick) return;
        n(e);
      }
    }
    update(e) {
      for (let t in e)
        if (!Object.is(this.state[t], e[t])) {
          this.setState({ ...this.state, ...e });
          return;
        }
    }
    set(e, t) {
      Object.is(this.state[e], t) || this.setState({ ...this.state, [e]: t });
    }
    notifyAll() {
      let e = { ...this.state };
      this.setState(e);
    }
    use(e, t, n, i) {
      return useStore(this, e, t, n, i);
    }
  },
  ReactStore = class extends Store {
    constructor(e, t = {}, n) {
      (super(e), (this.context = t), (this.selectors = n));
    }
    useSyncedValue(e, t) {
      l.useDebugValue(e);
      let n = this;
      $(() => {
        n.state[e] !== t && n.set(e, t);
      }, [n, e, t]);
    }
    useSyncedValueWithCleanup(e, t) {
      let n = this;
      $(
        () => (
          n.state[e] !== t && n.set(e, t),
          () => {
            n.set(e, void 0);
          }
        ),
        [n, e, t],
      );
    }
    useSyncedValues(e) {
      let t = this;
      $(() => {
        t.update(e);
      }, [t, ...Object.values(e)]);
    }
    useControlledProp(e, t) {
      l.useDebugValue(e);
      let n = this,
        i = t !== void 0;
      $(() => {
        i && !Object.is(n.state[e], t) && n.setState({ ...n.state, [e]: t });
      }, [n, e, t, i]);
    }
    select(e, t, n, i) {
      let a = this.selectors[e];
      return a(this.state, t, n, i);
    }
    useState(e, t, n, i) {
      return (l.useDebugValue(e), useStore(this, this.selectors[e], t, n, i));
    }
    useContextCallback(e, t) {
      l.useDebugValue(e);
      let n = useStableCallback(t ?? NOOP);
      this.context[e] = n;
    }
    useStateSetter(e) {
      let t = l.useRef(void 0);
      return (
        t.current === void 0 &&
          (t.current = (t) => {
            this.set(e, t);
          }),
        t.current
      );
    }
    observe(e, t) {
      let n;
      n = typeof e == `function` ? e : this.selectors[e];
      let i = n(this.state);
      return (
        t(i, i, this),
        this.subscribe((e) => {
          let a = n(e);
          if (!Object.is(i, a)) {
            let e = i;
            ((i = a), t(a, e, this));
          }
        })
      );
    }
  },
  no = {
    open: (e) => e.open,
    transitionStatus: (e) => e.transitionStatus,
    domReferenceElement: (e) => e.domReferenceElement,
    referenceElement: (e) => e.positionReference ?? e.referenceElement,
    floatingElement: (e) => e.floatingElement,
    floatingId: (e) => e.floatingId,
  },
  FloatingRootStore = class extends ReactStore {
    constructor(e) {
      let {
        syncOnly: t,
        nested: n,
        onOpenChange: i,
        triggerElements: a,
        ...o
      } = e;
      (super(
        {
          ...o,
          positionReference: o.referenceElement,
          domReferenceElement: o.referenceElement,
        },
        {
          onOpenChange: i,
          dataRef: { current: {} },
          events: createEventEmitter(),
          nested: n,
          triggerElements: a,
        },
        no,
      ),
        (this.syncOnly = t));
    }
    syncOpenEvent = (e, t) => {
      (!e || !this.state.open || (t != null && isClickLikeEvent(t))) &&
        (this.context.dataRef.current.openEvent = e ? t : void 0);
    };
    dispatchOpenChange = (e, t) => {
      this.syncOpenEvent(e, t.event);
      let n = {
        open: e,
        reason: t.reason,
        nativeEvent: t.event,
        nested: this.context.nested,
        triggerElement: t.trigger,
      };
      this.context.events.emit(`openchange`, n);
    };
    setOpen = (e, t) => {
      (this.syncOnly || this.dispatchOpenChange(e, t),
        this.context.onOpenChange?.(e, t));
    };
  };
function createInitialPopupStoreState(e, t, n = !1) {
  return {
    open: !1,
    openProp: void 0,
    mounted: !1,
    transitionStatus: void 0,
    floatingRootContext: new FloatingRootStore({
      open: !1,
      transitionStatus: void 0,
      floatingElement: null,
      referenceElement: null,
      triggerElements: e,
      floatingId: t,
      syncOnly: !0,
      nested: n,
      onOpenChange: void 0,
    }),
    floatingId: t,
    triggerCount: 0,
    preventUnmountingOnClose: !1,
    payload: void 0,
    activeTriggerId: null,
    activeTriggerElement: null,
    openedWithoutTrigger: !1,
    triggerIdProp: void 0,
    popupElement: null,
    positionerElement: null,
    activeTriggerProps: Q,
    inactiveTriggerProps: Q,
    popupProps: Q,
  };
}
var activeTriggerIdSelector = (e) => e.triggerIdProp ?? e.activeTriggerId,
  openSelector = (e) => e.openProp ?? e.open,
  popupIdSelector = (e) => (e.popupElement?.id ?? e.floatingId) || void 0;
function triggerOwnsOpenPopup(e, t) {
  return t !== void 0 && openSelector(e) && activeTriggerIdSelector(e) === t;
}
function triggerOwnsOpenPopupOrIsOnlyTrigger(e, t) {
  return triggerOwnsOpenPopup(e, t)
    ? !0
    : t !== void 0 &&
        openSelector(e) &&
        activeTriggerIdSelector(e) == null &&
        !e.openedWithoutTrigger &&
        e.triggerCount === 1;
}
var ro = {
  open: openSelector,
  mounted: (e) => e.mounted,
  transitionStatus: (e) =>
    openSelector(e) && !e.mounted ? `starting` : e.transitionStatus,
  floatingRootContext: (e) => e.floatingRootContext,
  triggerCount: (e) => e.triggerCount,
  preventUnmountingOnClose: (e) => e.preventUnmountingOnClose,
  payload: (e) => e.payload,
  activeTriggerId: activeTriggerIdSelector,
  activeTriggerElement: (e) => (e.mounted ? e.activeTriggerElement : null),
  popupId: popupIdSelector,
  isTriggerActive: (e, t) => t !== void 0 && activeTriggerIdSelector(e) === t,
  isOpenedByTrigger: (e, t) => triggerOwnsOpenPopup(e, t),
  isMountedByTrigger: (e, t) =>
    t !== void 0 && activeTriggerIdSelector(e) === t && e.mounted,
  triggerProps: (e, t) => (t ? e.activeTriggerProps : e.inactiveTriggerProps),
  triggerPopupId: (e, t) =>
    triggerOwnsOpenPopupOrIsOnlyTrigger(e, t) ? popupIdSelector(e) : void 0,
  popupProps: (e) => e.popupProps,
  popupElement: (e) => e.popupElement,
  positionerElement: (e) => e.positionerElement,
};
function usePopupHandleStore(e) {
  let t = l.useCallback(
      (t) => (e === void 0 ? NOOP : e.subscribeStore(t)),
      [e],
    ),
    n = l.useCallback(() => (e === void 0 ? void 0 : e.store), [e]);
  return (0, Za.useSyncExternalStore)(t, n, () => e?.serverStore);
}
var io = l.createContext(void 0);
function useDialogPortalContext() {
  let e = l.useContext(io);
  if (e === void 0) throw Error(Br(26));
  return e;
}
var ao = `ArrowUp`,
  oo = `ArrowDown`,
  so = `ArrowLeft`,
  co = `ArrowRight`,
  lo = new Set([ao, oo, so, co, `Home`, `End`]),
  uo = `Shift`,
  fo = [uo, `Control`, `Alt`, `Meta`];
function isInputElement(e) {
  return isHTMLElement(e) && e.tagName === `INPUT`;
}
function isNativeInput(e) {
  return !!(
    (isInputElement(e) && e.selectionStart != null) ||
    (isHTMLElement(e) && e.tagName === `TEXTAREA`)
  );
}
function scrollIntoViewIfNeeded(e, t, n, i) {
  if (!e || !t || !t.scrollTo) return;
  let a = e.scrollLeft,
    o = e.scrollTop,
    s = e.clientWidth < e.scrollWidth,
    c = e.clientHeight < e.scrollHeight;
  if (s && i !== `vertical`) {
    let i = getOffset(e, t, `left`),
      o = getStyles(e),
      s = getStyles(t);
    (n === `ltr` &&
      (i + t.offsetWidth + s.scrollMarginRight >
      e.scrollLeft + e.clientWidth - o.scrollPaddingRight
        ? (a =
            i +
            t.offsetWidth +
            s.scrollMarginRight -
            e.clientWidth +
            o.scrollPaddingRight)
        : i - s.scrollMarginLeft < e.scrollLeft + o.scrollPaddingLeft &&
          (a = i - s.scrollMarginLeft - o.scrollPaddingLeft)),
      n === `rtl` &&
        (i - s.scrollMarginLeft < e.scrollLeft + o.scrollPaddingLeft
          ? (a = i - s.scrollMarginLeft - o.scrollPaddingLeft)
          : i + t.offsetWidth + s.scrollMarginRight >
              e.scrollLeft + e.clientWidth - o.scrollPaddingRight &&
            (a =
              i +
              t.offsetWidth +
              s.scrollMarginRight -
              e.clientWidth +
              o.scrollPaddingRight)));
  }
  if (c && i !== `horizontal`) {
    let n = getOffset(e, t, `top`),
      i = getStyles(e),
      a = getStyles(t);
    n - a.scrollMarginTop < e.scrollTop + i.scrollPaddingTop
      ? (o = n - a.scrollMarginTop - i.scrollPaddingTop)
      : n + t.offsetHeight + a.scrollMarginBottom >
          e.scrollTop + e.clientHeight - i.scrollPaddingBottom &&
        (o =
          n +
          t.offsetHeight +
          a.scrollMarginBottom -
          e.clientHeight +
          i.scrollPaddingBottom);
  }
  e.scrollTo({ left: a, top: o, behavior: `auto` });
}
function getOffset(e, t, n) {
  let i = n === `left` ? `offsetLeft` : `offsetTop`,
    a = 0;
  for (; t.offsetParent && ((a += t[i]), t.offsetParent !== e);)
    t = t.offsetParent;
  return a;
}
function getStyles(e) {
  let t = getComputedStyle(e);
  return {
    scrollMarginTop: parseFloat(t.scrollMarginTop) || 0,
    scrollMarginRight: parseFloat(t.scrollMarginRight) || 0,
    scrollMarginBottom: parseFloat(t.scrollMarginBottom) || 0,
    scrollMarginLeft: parseFloat(t.scrollMarginLeft) || 0,
    scrollPaddingTop: parseFloat(t.scrollPaddingTop) || 0,
    scrollPaddingRight: parseFloat(t.scrollPaddingRight) || 0,
    scrollPaddingBottom: parseFloat(t.scrollPaddingBottom) || 0,
    scrollPaddingLeft: parseFloat(t.scrollPaddingLeft) || 0,
  };
}
var po = `--nested-dialogs`,
  mo = `data-nested-dialog-open`,
  ho = {
    ...zi,
    ...wi,
    nestedDialogOpen(e) {
      return e ? { [mo]: `` } : null;
    },
  },
  go = l.forwardRef(function DialogPopup(e, t) {
    let {
        render: n,
        className: i,
        style: a,
        finalFocus: o,
        initialFocus: s,
        ...c
      } = e,
      l = useDialogRootContext(),
      u = l.useState(`descriptionElementId`),
      d = l.useState(`disablePointerDismissal`),
      f = l.useState(`floatingRootContext`),
      p = l.useState(`popupProps`),
      h = l.useState(`modal`),
      g = l.useState(`mounted`),
      _ = l.useState(`nested`),
      v = l.useState(`nestedOpenDialogCount`),
      y = l.useState(`open`),
      b = l.useState(`openMethod`),
      x = l.useState(`titleElementId`),
      S = l.useState(`transitionStatus`),
      C = l.useState(`role`),
      w = f.useState(`floatingId`);
    (useDialogPortalContext(),
      useOpenChangeComplete({
        open: y,
        ref: l.context.popupRef,
        onComplete() {
          y && l.context.onOpenChangeComplete?.(!0);
        },
      }));
    let T = s === void 0 ? createDefaultInitialFocus(l.context.popupRef) : s,
      E = v > 0,
      D = l.useStateSetter(`popupElement`),
      O = useRenderElement(`div`, e, {
        state: { open: y, nested: _, transitionStatus: S, nestedDialogOpen: E },
        props: [
          p,
          {
            id: w,
            "aria-labelledby": x,
            "aria-describedby": u,
            role: C,
            ...Ka,
            hidden: !g,
            onKeyDown(e) {
              lo.has(e.key) && e.stopPropagation();
            },
            style: { [po]: v },
          },
          c,
        ],
        ref: [t, l.context.popupRef, D],
        stateAttributesMapping: ho,
      });
    return (0, m.jsx)(FloatingFocusManager, {
      context: f,
      openInteractionType: b,
      disabled: !g,
      closeOnFocusOut: !d,
      initialFocus: T,
      returnFocus: o,
      modal: h !== !1,
      restoreFocus: `popup`,
      children: O,
    });
  });
function inertValue(e) {
  return isReactVersionAtLeast(19) ? e : e ? `true` : void 0;
}
var _o = l.forwardRef(function InternalBackdrop(e, t) {
    let { cutout: n, ...i } = e,
      a;
    if (n) {
      let e = n.getBoundingClientRect();
      a = `polygon(0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,${e.left}px ${e.top}px,${e.left}px ${e.bottom}px,${e.right}px ${e.bottom}px,${e.right}px ${e.top}px,${e.left}px ${e.top}px)`;
    }
    return (0, m.jsx)(`div`, {
      ref: t,
      role: `presentation`,
      "data-base-ui-inert": ``,
      ...i,
      style: {
        position: `fixed`,
        inset: 0,
        userSelect: `none`,
        WebkitUserSelect: `none`,
        clipPath: a,
      },
    });
  }),
  vo = l.forwardRef(function DialogPortal(e, t) {
    let { keepMounted: n = !1, ...i } = e,
      a = useDialogRootContext(),
      o = a.useState(`mounted`),
      s = a.useState(`modal`),
      c = a.useState(`open`);
    return o || n
      ? (0, m.jsx)(io.Provider, {
          value: n,
          children: (0, m.jsxs)(Va, {
            ref: t,
            ...i,
            children: [
              o &&
                s === !0 &&
                (0, m.jsx)(_o, {
                  ref: a.context.internalBackdropRef,
                  inert: inertValue(!c),
                }),
              e.children,
            ],
          }),
        })
      : null;
  }),
  yo = {},
  bo = {},
  xo = ``;
function getViewportScroller(e, t) {
  return isOverflowElement(e) ? e : t;
}
function isPageScrollLocked(e, t, n) {
  return /hidden|clip/.test(
    e.getComputedStyle(getViewportScroller(t, n)).overflowY,
  );
}
function hasInsetScrollbars(e) {
  if (typeof document > `u`) return !1;
  let t = ownerDocument(e);
  return getWindow(t).innerWidth - t.documentElement.clientWidth > 0;
}
function supportsStableScrollbarGutter(e) {
  if (
    !(
      typeof CSS < `u` &&
      CSS.supports &&
      CSS.supports(`scrollbar-gutter`, `stable`)
    ) ||
    typeof document > `u`
  )
    return !1;
  let t = ownerDocument(e),
    n = t.documentElement,
    i = t.body,
    a = getViewportScroller(n, i),
    o = a.style.overflowY,
    s = n.style.scrollbarGutter;
  ((n.style.scrollbarGutter = `stable`), (a.style.overflowY = `scroll`));
  let c = a.offsetWidth;
  a.style.overflowY = `hidden`;
  let l = a.offsetWidth;
  return ((a.style.overflowY = o), (n.style.scrollbarGutter = s), c === l);
}
function preventScrollOverlayScrollbars(e) {
  let t = ownerDocument(e),
    n = t.documentElement,
    i = t.body,
    a = getViewportScroller(n, i),
    o = { overflowY: a.style.overflowY, overflowX: a.style.overflowX };
  return (
    Object.assign(a.style, { overflowY: `hidden`, overflowX: `hidden` }),
    () => {
      Object.assign(a.style, o);
    }
  );
}
function preventScrollInsetScrollbars(e) {
  let t = ownerDocument(e),
    n = t.documentElement,
    i = t.body,
    a = getWindow(n),
    o = 0,
    s = 0,
    c = !1,
    l = qi.create();
  if (di && (a.visualViewport?.scale ?? 1) !== 1) return () => {};
  function lockScroll() {
    let t = a.getComputedStyle(n),
      l = a.getComputedStyle(i),
      u = (t.scrollbarGutter || ``).includes(`both-edges`)
        ? `stable both-edges`
        : `stable`;
    ((o = n.scrollTop),
      (s = n.scrollLeft),
      (yo = {
        scrollbarGutter: n.style.scrollbarGutter,
        overflowY: n.style.overflowY,
        overflowX: n.style.overflowX,
      }),
      (xo = n.style.scrollBehavior),
      (bo = {
        position: i.style.position,
        height: i.style.height,
        width: i.style.width,
        boxSizing: i.style.boxSizing,
        overflowY: i.style.overflowY,
        overflowX: i.style.overflowX,
        scrollBehavior: i.style.scrollBehavior,
      }));
    let d = n.scrollHeight > n.clientHeight,
      f = n.scrollWidth > n.clientWidth,
      p = t.overflowY === `scroll` || l.overflowY === `scroll`,
      m = t.overflowX === `scroll` || l.overflowX === `scroll`,
      h = Math.max(0, a.innerWidth - i.clientWidth),
      g = Math.max(0, a.innerHeight - i.clientHeight),
      _ = parseFloat(l.marginTop) + parseFloat(l.marginBottom),
      v = parseFloat(l.marginLeft) + parseFloat(l.marginRight),
      y = getViewportScroller(n, i);
    ((c = supportsStableScrollbarGutter(e)),
      c
        ? ((n.style.scrollbarGutter = u),
          (y.style.overflowY = `hidden`),
          (y.style.overflowX = `hidden`))
        : (Object.assign(n.style, {
            scrollbarGutter: u,
            overflowY: `hidden`,
            overflowX: `hidden`,
          }),
          (d || p) && (n.style.overflowY = `scroll`),
          (f || m) && (n.style.overflowX = `scroll`),
          Object.assign(i.style, {
            position: `relative`,
            height: _ || g ? `calc(100dvh - ${_ + g}px)` : `100dvh`,
            width: v || h ? `calc(100vw - ${v + h}px)` : `100vw`,
            boxSizing: `border-box`,
            overflowY: `hidden`,
            overflowX: `hidden`,
            scrollBehavior: `unset`,
          }),
          (i.scrollTop = o),
          (i.scrollLeft = s),
          n.setAttribute(`data-base-ui-scroll-locked`, ``),
          (n.style.scrollBehavior = `unset`)));
  }
  function cleanup() {
    (Object.assign(n.style, yo),
      Object.assign(i.style, bo),
      c ||
        ((n.scrollTop = o),
        (n.scrollLeft = s),
        n.removeAttribute(`data-base-ui-scroll-locked`),
        (n.style.scrollBehavior = xo)));
  }
  function handleResize() {
    (cleanup(), l.request(lockScroll));
  }
  lockScroll();
  let u = addEventListener(a, `resize`, handleResize);
  return () => {
    (l.cancel(), cleanup(), typeof a.removeEventListener == `function` && u());
  };
}
var ScrollLocker = class {
    lockCount = 0;
    restore = null;
    timeoutLock = Wi.create();
    timeoutUnlock = Wi.create();
    acquire(e) {
      return (
        (this.lockCount += 1),
        this.lockCount === 1 &&
          this.restore === null &&
          this.timeoutLock.start(0, () => this.lock(e)),
        this.release
      );
    }
    release = () => {
      (--this.lockCount,
        this.lockCount === 0 &&
          this.restore &&
          this.timeoutUnlock.start(0, this.unlock));
    };
    unlock = () => {
      this.lockCount === 0 &&
        this.restore &&
        (this.restore?.(), (this.restore = null));
    };
    lock(e) {
      if (this.lockCount === 0 || this.restore !== null) return;
      let t = ownerDocument(e),
        n = t.documentElement,
        i = t.body,
        a = getWindow(n);
      if (isPageScrollLocked(a, n, i)) {
        let t = new a.MutationObserver(() => {
            isPageScrollLocked(a, n, i) ||
              (t.disconnect(), (this.restore = null), this.lock(e));
          }),
          o = { attributes: !0 };
        (t.observe(n, o),
          t.observe(i, o),
          (this.restore = () => t.disconnect()));
        return;
      }
      let o = oi || !hasInsetScrollbars(e);
      this.restore = o
        ? preventScrollOverlayScrollbars(e)
        : preventScrollInsetScrollbars(e);
    }
  },
  So = new ScrollLocker();
function useScrollLock(e = !0, t = null) {
  $(() => {
    if (e) return So.acquire(t);
  }, [e, t]);
}
function DialogInteractions({ store: e, parentContext: t, isDrawer: n }) {
  let i = e.useState(`open`),
    a = e.useState(`mounted`),
    o = e.useState(`disablePointerDismissal`),
    s = e.useState(`modal`),
    c = e.useState(`popupElement`),
    u = e.useState(`floatingRootContext`),
    [d, f] = l.useState(0),
    [p, m] = l.useState(0),
    h = d === 0,
    g = useDismiss(u, {
      outsidePressEvent() {
        return e.context.internalBackdropRef.current ||
          e.context.backdropRef.current
          ? `intentional`
          : {
              mouse: s === `trap-focus` ? `sloppy` : `intentional`,
              touch: `sloppy`,
            };
      },
      outsidePress(t) {
        if (
          !e.context.outsidePressEnabledRef.current ||
          (`button` in t && t.button !== 0)
        )
          return !1;
        if (`touches` in t) {
          if (t.type === `touchend`) {
            if (t.changedTouches.length !== 1 || t.touches.length !== 0)
              return !1;
          } else if (t.touches.length !== 1) return !1;
        }
        let n = getTarget(t);
        if (h && !o) {
          if (s) {
            let t = e.context.internalBackdropRef.current,
              i = e.context.backdropRef.current;
            return t || i
              ? t === n ||
                  i === n ||
                  (contains(n, c) && !n?.hasAttribute(`data-base-ui-portal`))
              : !0;
          }
          return !0;
        }
        return !1;
      },
      escapeKey: h,
    });
  return (
    useScrollLock(i && s === !0, c),
    e.useContextCallback(`onNestedDialogOpen`, (t, n) => {
      (e.select(`open`) || e.select(`mounted`)) && (f(t), m(n));
    }),
    $(() => {
      !i && !a && (f(0), m(0));
    }, [i, a]),
    $(
      () => (
        t?.onNestedDialogOpen && i && t.onNestedDialogOpen(d + 1, p + +!!n),
        () => {
          t?.onNestedDialogOpen && i && t.onNestedDialogOpen(0, 0);
        }
      ),
      [n, i, d, p, t],
    ),
    usePopupInteractionProps(e, {
      activeTriggerProps: g.reference,
      inactiveTriggerProps: g.trigger,
      popupProps: g.floating,
      nestedOpenDialogCount: d,
      nestedOpenDrawerCount: p,
    }),
    null
  );
}
var Co = {
    ...ro,
    modal: (e) => e.modal,
    nested: (e) => e.nested,
    nestedOpenDialogCount: (e) => e.nestedOpenDialogCount,
    nestedOpenDrawerCount: (e) => e.nestedOpenDrawerCount,
    disablePointerDismissal: (e) => e.disablePointerDismissal,
    openMethod: (e) => e.openMethod,
    descriptionElementId: (e) => e.descriptionElementId,
    titleElementId: (e) => e.titleElementId,
    viewportElement: (e) => e.viewportElement,
    role: (e) => e.role,
  },
  DialogStore = class extends ReactStore {
    constructor(e, t, n) {
      let i = new PopupTriggerMap(),
        a = createInitialState(e, i, t, n);
      super(a, createInitialContext(i), Co);
    }
    setOpen = (e, t) => {
      ((t.preventUnmountOnClose = () => {
        this.set(`preventUnmountingOnClose`, !0);
      }),
        !e &&
          t.trigger == null &&
          this.state.activeTriggerId != null &&
          (t.trigger = this.state.activeTriggerElement ?? void 0),
        this.context.onOpenChange?.(e, t),
        !t.isCanceled &&
          (this.state.floatingRootContext.dispatchOpenChange(e, t),
          this.update(createPopupOpenState(this.state, e, t.trigger))));
    };
  };
function createInitialState(e, t, n, i = !1) {
  return {
    ...createInitialPopupStoreState(t, n, i),
    modal: !0,
    disablePointerDismissal: !1,
    viewportElement: null,
    descriptionElementId: void 0,
    titleElementId: void 0,
    openMethod: null,
    nested: !1,
    nestedOpenDialogCount: 0,
    nestedOpenDrawerCount: 0,
    role: `dialog`,
    ...e,
  };
}
function createInitialContext(e) {
  return {
    popupRef: l.createRef(),
    backdropRef: l.createRef(),
    internalBackdropRef: l.createRef(),
    outsidePressEnabledRef: { current: !0 },
    triggerElements: e,
    onOpenChange: void 0,
    onOpenChangeComplete: void 0,
  };
}
function useRenderDialogRoot(e, t) {
  let {
      children: n,
      open: i,
      defaultOpen: a = !1,
      onOpenChange: o,
      onOpenChangeComplete: s,
      disablePointerDismissal: c = !1,
      modal: u = !0,
      actionsRef: d,
      handle: f,
      triggerId: p,
      defaultTriggerId: h = null,
    } = t,
    g = e === `drawer`,
    _ = e === `alert-dialog`,
    v = _ ? !0 : u,
    y = _ || c,
    b = _ ? `alertdialog` : `dialog`,
    x = useDialogRootContext(!0),
    S = { modal: v, disablePointerDismissal: y, nested: x != null, role: b },
    C = usePopupRootStore(
      (e, t) =>
        new DialogStore(
          { open: a, openProp: i, activeTriggerId: h, triggerIdProp: p, ...S },
          e,
          t,
        ),
      !0,
    );
  (C.useControlledProp(`openProp`, i),
    C.useControlledProp(`triggerIdProp`, p),
    C.useSyncedValues(S),
    C.useContextCallback(`onOpenChange`, o),
    C.useContextCallback(`onOpenChangeComplete`, s));
  let w = C.useState(`open`),
    T = C.useState(`mounted`),
    E = C.useState(`payload`);
  (usePopupRootSync(C, w), useImplicitActiveTrigger(C));
  let { forceUnmount: D } = useOpenStateTransitions(w, C);
  l.useImperativeHandle(
    d,
    () => ({
      unmount: D,
      close: () => C.setOpen(!1, createChangeEventDetails(pa)),
    }),
    [D, C],
  );
  let O = w || T || f != null;
  return (0, m.jsxs)(va.Provider, {
    value: C,
    children: [
      f && (0, m.jsx)(PopupHandleAttachment, { handle: f, store: C }),
      O &&
        (0, m.jsx)(DialogInteractions, {
          store: C,
          parentContext: x?.context,
          isDrawer: g,
        }),
      typeof n == `function` ? n({ payload: E }) : n,
    ],
  });
}
var wo = fastComponent(function DialogRoot(e) {
    return useRenderDialogRoot(`dialog`, e);
  }),
  To = l.forwardRef(function DialogTitle(e, t) {
    let { render: n, className: i, style: a, id: o, ...s } = e,
      c = useDialogRootContext(),
      l = useBaseUiId(o);
    return (
      c.useSyncedValueWithCleanup(`titleElementId`, l),
      useRenderElement(`h2`, e, { ref: t, props: [{ id: l }, s] })
    );
  });
function useEnhancedClickHandler(e) {
  let t = l.useRef(``),
    n = l.useCallback(
      (n) => {
        n.defaultPrevented ||
          ((t.current = n.pointerType), e(n, n.pointerType));
      },
      [e],
    );
  return {
    onClick: l.useCallback(
      (n) => {
        n.detail === 0
          ? e(n, `keyboard`)
          : (`pointerType` in n ? e(n, n.pointerType) : e(n, t.current),
            (t.current = ``));
      },
      [e],
    ),
    onPointerDown: n,
  };
}
function useOpenMethodTriggerProps(e, t) {
  let { onClick: n, onPointerDown: i } = useEnhancedClickHandler(
    useStableCallback((n, i) => {
      (typeof e == `function` ? e() : e) || t(i || (oi ? `touch` : ``));
    }),
  );
  return l.useMemo(() => ({ onClick: n, onPointerDown: i }), [n, i]);
}
function useOpenInteractionType(e) {
  let [t, n] = l.useState(null),
    i = useOpenMethodTriggerProps(e, n);
  return (
    useValueChanged(e, (t) => {
      t && !e && n(null);
    }),
    l.useMemo(() => ({ openMethod: t, triggerProps: i }), [t, i])
  );
}
var Eo = fastComponentRef(function DialogTrigger(e, t) {
    let {
        render: n,
        className: i,
        style: a,
        disabled: o = !1,
        nativeButton: s = !0,
        id: c,
        payload: u,
        handle: d,
        ...f
      } = e,
      p = useDialogRootContext(!0),
      m = usePopupHandleStore(d) ?? p;
    if (!m) throw Error(Br(79));
    let h = useBaseUiId(c),
      g = m.useState(`floatingRootContext`),
      _ = m.useState(`isOpenedByTrigger`, h),
      v = m.useState(`triggerPopupId`, h),
      y = l.useRef(null),
      { registerTrigger: b, isMountedByThisTrigger: x } =
        useTriggerDataForwarding(h, y, m, { payload: u }),
      { getButtonProps: S, buttonRef: C } = useButton({
        disabled: o,
        native: s,
      }),
      w = useClick(g),
      T = useOpenMethodTriggerProps(
        () => m.select(`open`),
        (e) => {
          m.set(`openMethod`, e);
        },
      ),
      E = { disabled: o, open: _ },
      D = m.useState(`triggerProps`, x);
    return useRenderElement(`button`, e, {
      state: E,
      ref: [C, t, b, y],
      props: [
        w.reference,
        D,
        T,
        {
          [Na]: ``,
          id: h,
          "aria-haspopup": `dialog`,
          "aria-expanded": _,
          "aria-controls": v,
        },
        f,
        S,
      ],
      stateAttributesMapping: Li,
    });
  }),
  Do = l.createContext(void 0);
function useDirection() {
  return l.useContext(Do)?.direction ?? `ltr`;
}
function useControlled({
  controlled: e,
  default: t,
  name: n,
  state: i = `value`,
}) {
  let { current: a } = l.useRef(e !== void 0),
    [o, s] = l.useState(() => t);
  return [
    a && e !== void 0 ? e : o,
    l.useCallback((e) => {
      a || s(e);
    }, []),
  ];
}
var Oo = l.createContext({
  register: () => {},
  unregister: () => {},
  subscribeMapChange: () => () => {},
  nextIndexRef: { current: 0 },
});
function useCompositeListContext() {
  return l.useContext(Oo);
}
function useCompositeListItem(e = {}) {
  let { guess: t, label: n, metadata: i, textRef: a, index: o } = e,
    {
      register: s,
      unregister: c,
      subscribeMapChange: u,
      nextIndexRef: d,
    } = useCompositeListContext(),
    f = l.useRef(-1),
    [p, m] = l.useState(
      o == null && t
        ? () => {
            if (f.current === -1) {
              let e = d.current;
              ((d.current += 1), (f.current = e));
            }
            return f.current;
          }
        : -1,
    ),
    h = o ?? p,
    g = l.useRef(null),
    _ = l.useCallback(
      (e) => {
        let t = g.current;
        (t && c(t),
          (g.current = e),
          e &&
            s(e, {
              metadata: i ?? null,
              index: o ?? null,
              label: n,
              textRef: a,
            }));
      },
      [o, s, c, i, n, a],
    );
  return (
    $(() => {
      if (o == null)
        return u((e) => {
          let t = g.current ? e.get(g.current)?.index : null;
          t != null && m(t);
        });
    }, [o, u]),
    { ref: _, index: h }
  );
}
function CompositeList(e) {
  let { children: t, elementsRef: n, labelsRef: i, onMapChange: a } = e,
    o = useStableCallback(a),
    [, s] = l.useState(0),
    c = useRefWithInit(createListeners).current,
    u = useRefWithInit(createMap).current,
    d = l.useRef(0),
    f = l.useRef(!0),
    p = l.useRef(null),
    h = l.useRef(null),
    g = useStableCallback(() => {
      f.current || ((f.current = !0), s((e) => e + 1));
    }),
    _ = useStableCallback((e, t) => {
      (u.set(e, t), g());
    }),
    v = useStableCallback((e) => {
      (u.delete(e), g());
    }),
    y = useStableCallback((e) => {
      let t = new Map();
      return (
        (n.current.length = 0),
        i && (i.current.length = 0),
        e.forEach((e) => {
          (t.set(e.element, {
            ...(e.registration.metadata ?? {}),
            index: e.index,
          }),
            (n.current[e.index] = e.element),
            i &&
              (i.current[e.index] =
                e.registration.label === void 0
                  ? (e.registration.textRef?.current?.textContent ??
                    e.element.textContent)
                  : e.registration.label));
        }),
        (d.current = n.current.length),
        t
      );
    });
  function observe(e) {
    if (
      (h.current?.disconnect(),
      (h.current = null),
      typeof MutationObserver != `function` || e.length < 2)
    )
      return;
    let t = new MutationObserver((n) => {
      if (!hasMovedNode(n)) return;
      let i = null;
      for (let n of e)
        if (n.isConnected) {
          if (i && sortByDocumentPosition(i, n) > 0) {
            (t.disconnect(), g());
            return;
          }
          i = n;
        }
    });
    h.current = t;
    let n = new Set();
    for (let t = 1; t < e.length; t += 1) {
      let i = getCommonAncestor(e[t - 1], e[t]);
      i && n.add(i);
    }
    n.forEach((e) => t.observe(e, { childList: !0 }));
  }
  let b = useStableCallback(() => {
    let [e, t] = getCompositeListSnapshot(u),
      n = y(e),
      i = p.current,
      a =
        !i ||
        i.length !== e.length ||
        e.some((e, t) => {
          let n = i[t];
          return (
            e.index !== n.index ||
            e.element !== n.element ||
            e.registration.index !== n.registration.index ||
            e.registration.metadata !== n.registration.metadata
          );
        });
    (observe(t),
      (p.current = e),
      (f.current = !1),
      a && (c.forEach((e) => e(n)), o(n)));
  });
  ($(
    () => (
      !f.current && p.current && y(p.current),
      () => {
        ((n.current = []), i && (i.current = []));
      }
    ),
    [n, i, y],
  ),
    $(() => {
      f.current && b();
    }),
    $(
      () => () => {
        (h.current?.disconnect(), (f.current = !0));
      },
      [],
    ));
  let x = useStableCallback(
      (e) => (
        c.add(e),
        () => {
          c.delete(e);
        }
      ),
    ),
    S = l.useMemo(
      () => ({
        register: _,
        unregister: v,
        subscribeMapChange: x,
        nextIndexRef: d,
      }),
      [_, v, x, d],
    );
  return (0, m.jsx)(Oo.Provider, { value: S, children: t });
}
function createMap() {
  return new Map();
}
function createListeners() {
  return new Set();
}
function getCompositeListSnapshot(e) {
  let t = new Set(),
    n = [],
    i = [];
  e.forEach((e, a) => {
    if (!a.isConnected) return;
    let o = e.index,
      s = { index: o ?? -1, element: a, registration: e };
    o === null ? i.push(s) : o >= 0 && (t.add(o), n.push(s));
  });
  let a = 0;
  return (
    i.sort((e, t) => sortByDocumentPosition(e.element, t.element)),
    i.forEach((e) => {
      for (; t.has(a);) a += 1;
      ((e.index = a), n.push(e), (a += 1));
    }),
    t.size > 0 && n.sort((e, t) => e.index - t.index),
    [n, i.map((e) => e.element)]
  );
}
function getCommonAncestor(e, t) {
  let n = e.parentElement;
  for (; n && !n.contains(t);) n = n.parentElement;
  return n;
}
function hasMovedNode(e) {
  for (let t of e)
    for (let e = 0; e < t.removedNodes.length; e += 1)
      if (t.removedNodes[e].isConnected) return !0;
  return !1;
}
function sortByDocumentPosition(e, t) {
  return e.nextElementSibling === t
    ? -1
    : t.nextElementSibling === e
      ? 1
      : e.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1;
}
function useCompositeItem(e = {}) {
  let {
      highlightItemOnHover: t,
      highlightedIndex: n,
      onHighlightedIndexChange: i,
    } = useCompositeRootContext(),
    { ref: a, index: o } = useCompositeListItem(e),
    s = n === o,
    c = l.useRef(null),
    u = useMergedRefs(a, c);
  return {
    compositeProps: {
      tabIndex: s ? 0 : -1,
      onFocus() {
        i(o);
      },
      onMouseMove() {
        let e = c.current;
        if (!t || !e) return;
        let n = e.hasAttribute(`disabled`) || e.ariaDisabled === `true`;
        !s && !n && e.focus();
      },
    },
    compositeRef: u,
    index: o,
  };
}
function isElementDisabled(e) {
  return (
    e == null ||
    e.hasAttribute(`disabled`) ||
    e.getAttribute(`aria-disabled`) === `true`
  );
}
function Textarea({ className: e, ...t }) {
  return (0, m.jsx)(`textarea`, {
    "data-slot": `textarea`,
    className: cn(
      `flex field-sizing-content min-h-16 w-full rounded-md border border-input bg-transparent px-2.5 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40`,
      e,
    ),
    ...t,
  });
}
function Dialog({ ...e }) {
  return (0, m.jsx)(wo, { "data-slot": `dialog`, ...e });
}
function DialogTrigger({ ...e }) {
  return (0, m.jsx)(Eo, { "data-slot": `dialog-trigger`, ...e });
}
function DialogPortal({ ...e }) {
  return (0, m.jsx)(vo, { "data-slot": `dialog-portal`, ...e });
}
function DialogOverlay({ className: e, ...t }) {
  return (0, m.jsx)(ya, {
    "data-slot": `dialog-overlay`,
    className: cn(
      `fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0`,
      e,
    ),
    ...t,
  });
}
function DialogContent({
  className: e,
  children: t,
  showCloseButton: n = !0,
  ...i
}) {
  return (0, m.jsxs)(DialogPortal, {
    children: [
      (0, m.jsx)(DialogOverlay, {}),
      (0, m.jsxs)(go, {
        "data-slot": `dialog-content`,
        className: cn(
          `fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-6 rounded-xl bg-popover p-6 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none sm:max-w-md data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95`,
          e,
        ),
        ...i,
        children: [
          t,
          n &&
            (0, m.jsxs)(ba, {
              "data-slot": `dialog-close`,
              render: (0, m.jsx)(Button, {
                variant: `ghost`,
                className: `absolute top-4 right-4`,
                size: `icon-sm`,
              }),
              children: [
                (0, m.jsx)(lr, {}),
                (0, m.jsx)(`span`, { className: `sr-only`, children: `Close` }),
              ],
            }),
        ],
      }),
    ],
  });
}
function DialogHeader({ className: e, ...t }) {
  return (0, m.jsx)(`div`, {
    "data-slot": `dialog-header`,
    className: cn(`flex flex-col gap-2`, e),
    ...t,
  });
}
function DialogFooter({
  className: e,
  showCloseButton: t = !1,
  children: n,
  ...i
}) {
  return (0, m.jsxs)(`div`, {
    "data-slot": `dialog-footer`,
    className: cn(`flex flex-col-reverse gap-2 sm:flex-row sm:justify-end`, e),
    ...i,
    children: [
      n,
      t &&
        (0, m.jsx)(ba, {
          render: (0, m.jsx)(Button, { variant: `outline` }),
          children: `Close`,
        }),
    ],
  });
}
function DialogTitle({ className: e, ...t }) {
  return (0, m.jsx)(To, {
    "data-slot": `dialog-title`,
    className: cn(`leading-none font-medium`, e),
    ...t,
  });
}
function DialogDescription({ className: e, ...t }) {
  return (0, m.jsx)(xa, {
    "data-slot": `dialog-description`,
    className: cn(
      `text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground`,
      e,
    ),
    ...t,
  });
}
var ko = `data-composite-item-active`;
function useCompositeRoot(e) {
  let {
      loopFocus: t = !0,
      orientation: n = `both`,
      grid: i,
      onLoop: a,
      direction: o,
      highlightedIndex: s,
      onHighlightedIndexChange: c,
      rootRef: u,
      enableHomeAndEndKeys: d = !1,
      stopEventPropagation: f,
      disabledIndices: p,
      modifierKeys: m = Ar,
    } = e,
    [h, g] = l.useState(0),
    _ = i != null,
    v = l.useRef(null),
    y = useMergedRefs(v, u),
    b = l.useRef([]),
    x = l.useRef(!1),
    S = l.useRef(null),
    C = s ?? h,
    w = useStableCallback((e, t = !1) => {
      if (((S.current = b.current[e] ?? null), (c ?? g)(e), t)) {
        let t = b.current[e];
        scrollIntoViewIfNeeded(v.current, t, o, n);
      }
    }),
    T = useStableCallback((e) => {
      if (e.size === 0) return;
      if (x.current) {
        let e = b.current,
          t = e.indexOf(S.current);
        if (t === -1) {
          let t = e[C];
          !t || isListIndexDisabled(e, C, p)
            ? w(getFallbackIndex(e, p))
            : (S.current = t);
        } else t !== C && w(t);
        return;
      }
      x.current = !0;
      let t = Array.from(e.keys()),
        i =
          t.find((e) => e?.hasAttribute(`data-composite-item-active`)) ?? null,
        a = i ? (e.get(i)?.index ?? -1) : -1;
      if (a !== -1) w(a);
      else if (isListIndexDisabled(t, C, p)) {
        let e = findNonDisabledListIndex(t, { disabledIndices: p });
        isIndexOutOfListBounds(t, e) || w(e);
      }
      scrollIntoViewIfNeeded(v.current, i, o, n);
    });
  $(() => {
    if (p == null || s != null || !x.current) return;
    let e = b.current;
    if (isListIndexDisabled(e, C, p)) {
      let t = findNonDisabledListIndex(e, { disabledIndices: p });
      isIndexOutOfListBounds(e, t) || w(t);
    }
  }, [p, s, C, b, w]);
  let E = useStableCallback((e, t, n) => (a ? a(e, t, n, b) : n)),
    D = useStableCallback((e) => {
      let s = e.key === `Home` || e.key === `End`;
      if (!lo.has(e.key) || (!d && s) || isModifierKeySet(e, m) || !v.current)
        return;
      let c = o === `rtl`,
        l = c ? so : co,
        u = c ? co : so,
        h = n === `vertical` ? oo : l,
        g = n === `vertical` ? ao : u,
        y = getTarget(e.nativeEvent);
      if (y != null && isNativeInput(y) && !isElementDisabled(y)) {
        let t = y.selectionStart,
          n = y.selectionEnd,
          i = y.value;
        if (
          t == null ||
          e.shiftKey ||
          t !== n ||
          (e.key !== g && t < i.length) ||
          (e.key !== h && t > 0)
        )
          return;
      }
      let x = C,
        S = getMinListIndex(b, p),
        T = getMaxListIndex(b, p);
      i != null &&
        (x = i({
          disabledIndices: p,
          elementsRef: b,
          event: e,
          highlightedIndex: C,
          loopFocus: t,
          maxIndex: T,
          minIndex: S,
          onLoop: E,
          orientation: n,
          rtl: c,
        }));
      let D =
          (n !== `vertical` && e.key === l) ||
          (n !== `horizontal` && e.key === `ArrowDown`),
        O =
          (n !== `vertical` && e.key === u) ||
          (n !== `horizontal` && e.key === `ArrowUp`);
      (d && (e.key === `Home` ? (x = S) : e.key === `End` && (x = T)),
        x === C &&
          (D || O) &&
          (t && x === T && D
            ? ((x = S), a && (x = a(e, C, x, b)))
            : t && x === S && O
              ? ((x = T), a && (x = a(e, C, x, b)))
              : (x = findNonDisabledListIndex(b.current, {
                  startingIndex: x,
                  decrement: O,
                  disabledIndices: p,
                }))),
        x !== C &&
          !isIndexOutOfListBounds(b.current, x) &&
          (f && e.stopPropagation(),
          (_ || s || D || O) && e.preventDefault(),
          w(x, !0),
          queueMicrotask(() => {
            b.current[x]?.focus();
          })));
    });
  return {
    props: {
      ref: y,
      onFocus(e) {
        let t = v.current,
          n = getTarget(e.nativeEvent);
        t &&
          n != null &&
          isNativeInput(n) &&
          n.setSelectionRange(0, n.value.length);
      },
      onKeyDown: D,
    },
    highlightedIndex: C,
    onHighlightedIndexChange: w,
    elementsRef: b,
    onMapChange: T,
    relayKeyboardEvent: D,
  };
}
function getFallbackIndex(e, t) {
  let n = -1;
  for (let i = 0; i < e.length; i += 1) {
    let a = e[i];
    if (a && !isListIndexDisabled(e, i, t)) {
      if (a.hasAttribute(`data-composite-item-active`)) return i;
      n === -1 && (n = i);
    }
  }
  return Math.max(n, 0);
}
function isModifierKeySet(e, t) {
  for (let n of fo) if (!t.includes(n) && e.getModifierState(n)) return !0;
  return !1;
}
function CompositeRoot(e) {
  let {
      render: t,
      className: n,
      style: i,
      refs: a = Ar,
      props: o = Ar,
      state: s = Q,
      stateAttributesMapping: c,
      highlightedIndex: u,
      onHighlightedIndexChange: d,
      orientation: f,
      grid: p,
      loopFocus: h,
      onLoop: g,
      enableHomeAndEndKeys: _,
      onMapChange: v,
      stopEventPropagation: y = !0,
      rootRef: b,
      disabledIndices: x,
      modifierKeys: S,
      highlightItemOnHover: C = !1,
      tag: w = `div`,
      ...T
    } = e,
    {
      props: E,
      highlightedIndex: D,
      onHighlightedIndexChange: O,
      elementsRef: k,
      onMapChange: A,
      relayKeyboardEvent: j,
    } = useCompositeRoot({
      grid: p,
      loopFocus: h,
      onLoop: g,
      orientation: f,
      highlightedIndex: u,
      onHighlightedIndexChange: d,
      rootRef: b,
      stopEventPropagation: y,
      enableHomeAndEndKeys: _,
      direction: useDirection(),
      disabledIndices: x,
      modifierKeys: S,
    }),
    M = useRenderElement(w, e, {
      state: s,
      ref: a,
      props: [E, ...o, T],
      stateAttributesMapping: c,
    }),
    N = l.useMemo(
      () => ({
        highlightedIndex: D,
        onHighlightedIndexChange: O,
        highlightItemOnHover: C,
        relayKeyboardEvent: j,
      }),
      [D, O, C, j],
    );
  return (0, m.jsx)(Vr.Provider, {
    value: N,
    children: (0, m.jsx)(CompositeList, {
      elementsRef: k,
      onMapChange: (e) => {
        (v?.(e), A(e));
      },
      children: M,
    }),
  });
}
var useDdcLocale = () => {
    let [e] = useLocaleState();
    return e === `en` ? `en` : `th`;
  },
  useLabel = () => {
    let e = useDdcLocale();
    return (0, l.useCallback)((t) => (t ? t[e] || t.th : ``), [e]);
  },
  useChoices = (e) => {
    let t = useLabel();
    return (e ?? []).map((e) => ({ id: e.id, name: t(e.label) }));
  },
  useLocalizedName = () => {
    let e = useDdcLocale();
    return (0, l.useCallback)(
      (t) => (t ? (e === `en` && t.name_en ? t.name_en : (t.name ?? ``)) : ``),
      [e],
    );
  },
  formatMoney = (e, t, n) => {
    if (e == null || e === ``) return `—`;
    let i = Number(e);
    if (!Number.isFinite(i)) return `—`;
    let a = i.toLocaleString(t === `th` ? `th-TH` : `en-US`, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return n ? `${a} ${n}` : a;
  };
function customerHeading(e, t) {
  let n = String(e ?? ``).trim();
  return !n || /^ERP_Code_/i.test(n)
    ? t === `th`
      ? `รอยืนยันชื่อลูกค้า`
      : `Name pending confirmation`
    : n;
}
export {
  useOpenStateTransitions as $,
  b as $a,
  nt as $i,
  activeElement as $n,
  clsx as $r,
  ma as $t,
  vo as A,
  useStoreContext as Aa,
  useRouterProvider as Ai,
  isInteractiveElement as An,
  getNodeScroll as Ar,
  mergeCleanups as At,
  ro as B,
  x as Ba,
  useSearchParams as Bi,
  Ai as Bn,
  isTopLayer as Br,
  ua as Bt,
  Eo as C,
  ie as Ca,
  Rn as Ci,
  isListIndexDisabled as Cn,
  $ as Cr,
  La as Ct,
  wo as D,
  U as Da,
  useBasename as Di,
  stopEvent as Dn,
  getDocumentElement as Dr,
  Ca as Dt,
  To as E,
  G as Ea,
  useCreatePath as Ei,
  isVirtualPointerEvent as En,
  getContainingBlock as Er,
  Ta as Et,
  lo as F,
  Query as Fa,
  matchPath as Fi,
  Vi as Fn,
  isElement as Fr,
  useDialogRootContext as Ft,
  PopupTriggerMap as G,
  keepPreviousData as Ga,
  gt as Gi,
  Di as Gn,
  useRenderElement as Gr,
  ea as Gt,
  ReactStore as H,
  functionalUpdate as Ha,
  useLocaleState as Hi,
  Ei as Hn,
  useIsMobile as Hr,
  na as Ht,
  uo as I,
  Removable as Ia,
  useLocation$1 as Ii,
  zi as In,
  isHTMLElement as Ir,
  Input as It,
  applyPopupOpenChange as J,
  noop$3 as Ja,
  ft as Ji,
  bi as Jn,
  NOOP as Jr,
  da as Jt,
  Ka as K,
  matchMutation as Ka,
  ht as Ki,
  wi as Kn,
  Ar as Kr,
  oa as Kt,
  useDialogPortalContext as L,
  createRetryer as La,
  useMatch as Li,
  Bi as Ln,
  isLastTraversableNode as Lr,
  ca as Lt,
  inertValue as M,
  memoryStore as Ma,
  An as Mi,
  isTypeableCombobox as Mn,
  getParentNode as Mr,
  xa as Mt,
  go as N,
  useInfiniteQuery as Na,
  Navigate as Ni,
  isTypeableElement as Nn,
  getWindow as Nr,
  ba as Nt,
  useRenderDialogRoot as O,
  H as Oa,
  useLocation as Oi,
  getNodeChildren as On,
  getFrameElement as Or,
  wa as Ot,
  ho as P,
  useQuery as Pa,
  Route as Pi,
  matchesFocusVisible as Pn,
  isContainingBlock as Pr,
  ya as Pt,
  useImplicitActiveTrigger as Q,
  shouldThrowError as Qa,
  rt as Qi,
  vi as Qn,
  cn as Qr,
  la as Qt,
  usePopupHandleStore as R,
  w as Ra,
  useNavigate$2 as Ri,
  Ri as Rn,
  isOverflowElement as Rr,
  ta as Rt,
  useDirection as S,
  be as Sa,
  zn as Si,
  isIndexOutOfListBounds as Sn,
  Br as Sr,
  Ia as St,
  useOpenMethodTriggerProps as T,
  K as Ta,
  removeDoubleSlashes as Ti,
  isVirtualClick as Tn,
  getComputedStyle$1 as Tr,
  createAttribute as Tt,
  fastComponent as U,
  hashKey as Ua,
  useI18nProvider as Ui,
  Oi as Un,
  cva as Ur,
  pa as Ut,
  FloatingRootStore as V,
  Subscribable as Va,
  vt as Vi,
  ji as Vn,
  isWebKit as Vr,
  ra as Vt,
  fastComponentRef as W,
  hashQueryKeyByOptions as Wa,
  useNotify as Wi,
  Ti as Wn,
  unwrapLazyRenderProp as Wr,
  fa as Wt,
  createDefaultInitialFocus as X,
  resolveQueryValue as Xa,
  ct as Xi,
  gi as Xn,
  useRefWithInit as Xr,
  $i as Xt,
  attachPreventUnmountOnClose as Y,
  partialMatchKey as Ya,
  ut as Yi,
  yi as Yn,
  useMergedRefs as Yr,
  Yi as Yt,
  createPopupOpenState as Z,
  shallowEqualObjects as Za,
  it as Zi,
  _i as Zn,
  mergeProps as Zr,
  sa as Zt,
  isElementDisabled as _,
  je as _a,
  useStore$1 as _i,
  isOutsideEvent as _n,
  Ur as _r,
  useFloatingPortalNode as _t,
  useLabel as a,
  Je as aa,
  ir as ai,
  createGenericEventDetails as an,
  u as ao,
  di as ar,
  useUnmountAfterClose as at,
  useCompositeListItem as b,
  Te as ba,
  useDataProvider as bi,
  getNextListIndex as bn,
  ownerDocument as br,
  Na as bt,
  ko as c,
  We as ca,
  tr as ci,
  useSetFieldFocused as cn,
  useLabelableId as cr,
  useClick as ct,
  DialogDescription as d,
  Re as da,
  Qn as di,
  useAnimationsFinished as dn,
  useId as dr,
  FloatingTree as dt,
  $e as ea,
  lr as ei,
  Qi as en,
  QueryClientProvider as eo,
  closest as er,
  usePopupInteractionProps as et,
  DialogFooter as f,
  Le as fa,
  Zn as fi,
  useAnimationFrame as fn,
  useFormContext as fr,
  useFloatingNodeId as ft,
  Textarea as g,
  Ne as ga,
  useLogout as gi,
  getTabbableNearElement as gn,
  Button as gr,
  Va as gt,
  DialogTrigger as h,
  Pe as ha,
  useGetIdentity as hi,
  useOnMount as hn,
  Jr as hr,
  FloatingTreeStore as ht,
  useDdcLocale as i,
  Ye as ia,
  ar as ii,
  createChangeEventDetails as in,
  useAuthProvider as io,
  fi as ir,
  useTriggerRegistration as it,
  _o as j,
  O as ja,
  In as ji,
  isTargetInsideEnabledTrigger as jn,
  getOverflowAncestors as jr,
  addEventListener as jt,
  useScrollLock as k,
  A as ka,
  Ln as ki,
  getFloatingFocusElement as kn,
  getNodeName as kr,
  useValueAsRef as kt,
  Dialog as l,
  He as la,
  er as li,
  useTransitionStatus as ln,
  useLabelableContext as lr,
  FloatingFocusManager as lt,
  DialogTitle as m,
  Fe as ma,
  createLucideIcon as mi,
  useTimeout as mn,
  Kr as mr,
  useFloatingTree as mt,
  formatMoney as n,
  Ze as na,
  sr as ni,
  Xi as nn,
  p as no,
  getTarget as nr,
  usePopupRootSync as nt,
  useLocalizedName as o,
  Ke as oa,
  rr as oi,
  useValueChanged as on,
  s as oo,
  ci as or,
  useSyncedFloatingRootContext as ot,
  DialogHeader as p,
  Ie as pa,
  Xn as pi,
  Wi as pn,
  useFieldRootContext as pr,
  useFloatingParentNodeId as pt,
  PopupHandleAttachment as q,
  matchQuery as qa,
  pt as qi,
  xi as qn,
  Q as qr,
  aa as qt,
  useChoices as r,
  Xe as ra,
  or as ri,
  ha as rn,
  d as ro,
  pi as rr,
  useTriggerDataForwarding as rt,
  CompositeRoot as s,
  Ge as sa,
  nr as si,
  useRegisterFieldControl as sn,
  a as so,
  li as sr,
  useDismiss as st,
  customerHeading as t,
  Qe as ta,
  cr as ti,
  Zi as tn,
  useQueryClient as to,
  contains as tr,
  usePopupRootStore as tt,
  DialogContent as u,
  Be as ua,
  $n as ui,
  useOpenChangeComplete as un,
  useBaseUiId as ur,
  FloatingNode as ut,
  useCompositeItem as v,
  ke as va,
  useEvent as vi,
  getMaxListIndex as vn,
  useButton as vr,
  Pa as vt,
  useOpenInteractionType as w,
  q as wa,
  useNavigate as wi,
  isMouseLikePointerType as wn,
  useStableCallback as wr,
  enqueueFocus as wt,
  useControlled as x,
  Se as xa,
  useLogoutIfAccessDenied as xi,
  isElementVisible as xn,
  useCompositeRootContext as xr,
  Ma as xt,
  CompositeList as y,
  De as ya,
  useGetList as yi,
  getMinListIndex as yn,
  dispatchClickWithModifiers as yr,
  Fa as yt,
  createInitialPopupStoreState as z,
  C as za,
  useParams as zi,
  Li as zn,
  isTableElement as zr,
  ia as zt,
};
