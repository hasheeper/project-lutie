import { $ as e, B as t, C as n, D as r, E as i, G as a, H as o, J as s, K as c, L as l, Q as u, S as d, V as f, Y as p, Z as m, _ as h, a as g, at as _, b as v, c as y, d as b, et as x, f as S, h as C, i as w, it as T, j as E, k as D, l as O, m as k, n as A, nt as j, o as M, ot as N, p as P, q as ee, r as F, rt as te, s as ne, t as re, tt as I, u as ie, v as ae, w as L, x as oe, y as se, z as R } from "./CanvasPool-BnuWjjeG.js";
import { t as ce } from "./defaultFilter.vert-BrNl7w1p.js";
import { C as le, D as ue, E as de, O as fe, S as pe, T as me, _ as he, a as ge, b as _e, c as ve, d as ye, f as be, g as xe, h as Se, i as Ce, k as we, l as Te, m as Ee, n as De, o as Oe, p as ke, r as Ae, s as je, t as Me, u as Ne, v as Pe, w as Fe, x as Ie, y as Le } from "./RenderTargetSystem-V50T0z_d.js";
import { t as Re } from "./getTextureBatchBindGroup-BMfBNjYH.js";
import { n as ze, r as Be, t as Ve } from "./canvasUtils-CFet2S3q.js";
import { a as He, c as Ue, d as We, f as Ge, i as Ke, l as qe, m as Je, n as Ye, o as Xe, p as Ze, r as Qe, s as $e, t as et, u as tt } from "./getTexelRangeRects-CIMfTHZv.js";
// node_modules/zod/v4/core/util.js
function nt(e) {
	let t = Object.values(e).filter((e) => typeof e == "number");
	return Object.entries(e).filter(([e, n]) => t.indexOf(+e) === -1).map(([e, t]) => t);
}
function rt(e, t = "|") {
	return e.map((e) => Ot(e)).join(t);
}
function it(e, t) {
	return typeof t == "bigint" ? t.toString() : t;
}
var at = class {
	constructor(e) {
		this._getter = e, this._value = void 0;
	}
	get value() {
		let e = this._getter;
		return e !== void 0 && (this._value = e(), this._getter = void 0), this._value;
	}
};
function ot(e) {
	return new at(e);
}
function st(e) {
	return e == null;
}
function ct(e) {
	let t = +!!e.startsWith("^"), n = e.endsWith("$") ? e.length - 1 : e.length;
	return e.slice(t, n);
}
function lt(e, t) {
	let n = e / t, r = Math.round(n), i = 4 * 2 ** -52 * Math.max(Math.abs(n), 1);
	return Math.abs(n - r) < i ? 0 : n - r;
}
function ut(e, t, n) {
	Object.defineProperty(e, t, {
		value: n,
		writable: !0,
		enumerable: !0,
		configurable: !0
	});
}
function dt(e) {
	let t = Object.getOwnPropertyDescriptor(e, "shape");
	return t?.get ? t.get.raw : t?.value;
}
function ft(e) {
	return dt(e._zod.def) ?? e._zod.def.shape;
}
function pt(e, t, n) {
	Object.defineProperty(e, t, {
		get() {
			let e = n();
			return ut(this, t, e), e;
		},
		enumerable: !0,
		configurable: !0
	});
}
function mt(e, t, n) {
	t in e ? ut(e, t, n) : e[t] = n;
}
function ht(e, t, n, r) {
	let i = ft(t);
	for (let a of n) {
		let n = Object.getOwnPropertyDescriptor(i, a);
		n.enumerable && (n.get ? pt(e, a, () => {
			let e = t._zod.def.shape[a];
			return r ? r(e, a) : e;
		}) : mt(e, a, r ? r(n.value, a) : n.value));
	}
}
function gt(e, t) {
	for (let n of Reflect.ownKeys(t)) {
		let r = Object.getOwnPropertyDescriptor(t, n);
		r.enumerable && (r.get ? pt(e, n, () => t[n]) : mt(e, n, r.value));
	}
}
function _t(...e) {
	let t = {};
	for (let n of e) {
		let e = Object.getOwnPropertyDescriptors(n);
		Object.assign(t, e);
	}
	return Object.defineProperties({}, t);
}
function vt(e) {
	return JSON.stringify(e);
}
function yt(e) {
	return e.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}
var bt = "captureStackTrace" in Error ? Error.captureStackTrace : (...e) => {};
function xt(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
var St = /* @__PURE__*/ ot(() => {
	if (vn.jitless || typeof navigator < "u" && navigator?.userAgent?.includes("Cloudflare")) return !1;
	try {
		return Function(""), !0;
	} catch {
		return !1;
	}
});
function Ct(e) {
	if (xt(e) === !1) return !1;
	let t = e.constructor;
	if (t === void 0 || typeof t != "function") return !0;
	let n = t.prototype;
	return xt(n) !== !1 && Object.prototype.hasOwnProperty.call(n, "isPrototypeOf") !== !1;
}
function wt(e) {
	return Ct(e) ? { ...e } : Array.isArray(e) ? [...e] : e instanceof Map ? new Map(e) : e instanceof Set ? new Set(e) : e;
}
var Tt = /* @__PURE__*/ new Set([
	"string",
	"number",
	"symbol"
]);
function Et(e) {
	return e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function Dt(e, t, n) {
	let r = new e._zod.constr(t ?? e._zod.def);
	return (!t || n?.parent) && (r._zod.parent = e), r;
}
function z(e) {
	let t = e;
	if (!t) return {};
	if (typeof t == "string") return { error: () => t };
	if (t?.message !== void 0) {
		if (t?.error !== void 0) throw Error("Cannot specify both `message` and `error` params");
		t.error = t.message;
	}
	return delete t.message, typeof t.error == "string" ? {
		...t,
		error: () => t.error
	} : t;
}
function Ot(e) {
	return typeof e == "bigint" ? e.toString() + "n" : typeof e == "string" ? `"${e}"` : `${e}`;
}
function kt(e) {
	return Object.keys(e).filter((t) => e[t]._zod.optin !== void 0 && e[t]._zod.optout === "optional");
}
var At = {
	safeint: [-(2 ** 53 - 1), 2 ** 53 - 1],
	int32: [-2147483648, 2147483647],
	uint32: [0, 4294967295],
	float32: [-34028234663852886e22, 34028234663852886e22],
	float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
}, jt = {
	int64: [/* @__PURE__*/ BigInt("-9223372036854775808"), /* @__PURE__*/ BigInt("9223372036854775807")],
	uint64: [/* @__PURE__*/ BigInt(0), /* @__PURE__*/ BigInt("18446744073709551615")]
};
function Mt(e, t) {
	let n = e._zod.def, r = n.checks;
	if (r && r.length > 0) throw Error(".pick() cannot be used on object schemas containing refinements");
	let i = {};
	return ht(i, e, Nt(e, t)), Dt(e, _t(n, {
		shape: i,
		checks: []
	}));
}
function Nt(e, t) {
	let n = ft(e), r = [];
	for (let e of Reflect.ownKeys(t)) {
		if (!Object.getOwnPropertyDescriptor(n, e)?.enumerable) throw Error(`Unrecognized key: "${String(e)}"`);
		t[e] && r.push(e);
	}
	return r;
}
function Pt(e, t) {
	let n = e._zod.def, r = n.checks;
	if (r && r.length > 0) throw Error(".omit() cannot be used on object schemas containing refinements");
	let i = new Set(Nt(e, t)), a = {};
	return ht(a, e, Reflect.ownKeys(ft(e)).filter((e) => !i.has(e))), Dt(e, _t(n, {
		shape: a,
		checks: []
	}));
}
function Ft(e, t) {
	if (!Ct(t)) throw Error("Invalid input to extend: expected a plain object");
	let n = e._zod.def.checks;
	if (n && n.length > 0) {
		let n = ft(e);
		for (let e of Reflect.ownKeys(t)) if (Object.getOwnPropertyDescriptor(n, e) !== void 0) throw Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
	}
	return Dt(e, _t(e._zod.def, { shape: It(e, t) }));
}
function It(e, t) {
	let n = {};
	return ht(n, e, Reflect.ownKeys(ft(e))), gt(n, t), n;
}
function Lt(e, t) {
	if (!Ct(t)) throw Error("Invalid input to safeExtend: expected a plain object");
	return Dt(e, _t(e._zod.def, { shape: It(e, t) }));
}
function Rt(e, t) {
	if (!t?._zod?.def) throw Error("Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.");
	if (e._zod.def.checks?.length) throw Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
	let n = {};
	return ht(n, e, Reflect.ownKeys(ft(e))), ht(n, t, Reflect.ownKeys(ft(t))), Dt(e, _t(e._zod.def, {
		shape: n,
		get catchall() {
			return t._zod.def.catchall;
		},
		checks: t._zod.def.checks ?? []
	}));
}
function zt(e, t, n, r = "partial") {
	let i = t._zod.def.checks;
	if (i && i.length > 0) throw Error(`.${r}() cannot be used on object schemas containing refinements`);
	let a = n ? new Set(Nt(t, n)) : void 0, o = {};
	return ht(o, t, Reflect.ownKeys(ft(t)), e && ((t, n) => a && !a.has(n) ? t : new e({
		type: "optional",
		innerType: t
	}))), Dt(t, _t(t._zod.def, {
		shape: o,
		checks: []
	}));
}
function Bt(e, t, n) {
	let r = n ? new Set(Nt(t, n)) : void 0, i = {};
	return ht(i, t, Reflect.ownKeys(ft(t)), (t, n) => r && !r.has(n) ? t : new e({
		type: "nonoptional",
		innerType: t
	})), Dt(t, _t(t._zod.def, { shape: i }));
}
function Vt(e, t = 0) {
	if (e.aborted === !0) return !0;
	for (let n = t; n < e.issues.length; n++) if (e.issues[n]?.continue !== !0) return !0;
	return !1;
}
function Ht(e, t = 0) {
	if (e.aborted === !0) return !0;
	for (let n = t; n < e.issues.length; n++) if (e.issues[n]?.continue === !1) return !0;
	return !1;
}
function Ut(e, t) {
	return t.map((t) => {
		var n;
		return (n = t).path ?? (n.path = []), t.path.unshift(e), t;
	});
}
function Wt(e) {
	return typeof e == "string" ? e : e?.message;
}
function Gt(e) {
	let t = [];
	for (let n of e ?? []) {
		let e = n._zod.def;
		if (!/_(length|size)$|_equals$/.test(e.check)) break;
		let r = e.maximum ?? e.length ?? e.size;
		r >= 0 && t.push([r, n]);
	}
	return t;
}
function Kt(e, t, n) {
	var r;
	for (let i = t; i < e.length; i++) (r = e[i]).schema ?? (r.schema = n);
}
function qt(e, t, n) {
	var r;
	let i = e.inst?._zod?.traits;
	i?.has("$ZodType") && (i.has("$ZodCheck") ? (r = e).schema ?? (r.schema = e.inst) : e.schema = e.inst);
	let a = e.schema === e.inst ? void 0 : e.schema?._zod.def?.error, o = e.message ? e.message : Wt(e.inst?._zod.def?.error?.(e)) ?? Wt(a?.(e)) ?? Wt(t?.error?.(e)) ?? Wt(n.customError?.(e)) ?? Wt(n.localeError?.(e)) ?? "Invalid input", s = {};
	for (let t of Object.keys(e)) t !== "inst" && t !== "schema" && t !== "continue" && t !== "input" && t !== "__proto__" && (s[t] = e[t]);
	return s.path ??= [], s.message = o, t?.reportInput && (s.input = e.input), s;
}
var Jt = /[\uD800-\uDBFF]/;
function Yt(e) {
	let t = e.length;
	if (!Jt.test(e)) return t;
	let n = t;
	for (let r = 0; r < t - 1; r++) (e.charCodeAt(r) & 64512) == 55296 && (e.charCodeAt(r + 1) & 64512) == 56320 && (n--, r++);
	return n;
}
function Xt(e) {
	return Array.isArray(e) ? "array" : typeof e == "string" ? "string" : "unknown";
}
function Zt(e) {
	let t = typeof e;
	switch (t) {
		case "number": return Number.isNaN(e) ? "nan" : "number";
		case "object": {
			if (e === null) return "null";
			if (Array.isArray(e)) return "array";
			let t = e;
			if (t && Object.getPrototypeOf(t) !== Object.prototype && "constructor" in t && t.constructor) return t.constructor.name;
		}
	}
	return t;
}
function Qt(...e) {
	let [t, n, r] = e;
	return typeof t == "string" ? {
		message: t,
		code: "custom",
		input: n,
		inst: r
	} : { ...t };
}
function $t(e, t) {
	for (let n in t) {
		let r = Object.getOwnPropertyDescriptor(t, n);
		r.get ? Object.defineProperty(e, n, {
			...r,
			enumerable: !1
		}) : rn(e, n, r.value);
	}
}
function en(e, t, n, r = !0) {
	return Object.defineProperty(e, t, {
		configurable: !0,
		writable: !0,
		enumerable: r,
		value: n
	}), n;
}
function tn(e, t, n) {
	return en(e, t, n, !1);
}
/* @__NO_SIDE_EFFECTS__ */
function nn(e, t) {
	for (let n in e) {
		let r = e[n];
		Object.defineProperty(t, n, {
			configurable: !0,
			enumerable: !0,
			get() {
				return en(this, n, r(this));
			},
			set(e) {
				en(this, n, e);
			}
		});
	}
	return t;
}
function rn(e, t, n) {
	Object.defineProperty(e, t, {
		configurable: !0,
		get() {
			return this == null ? n : en(this, t, n.bind(this));
		},
		set(e) {
			en(this, t, e);
		}
	});
}
function an(e, t) {
	let n = Object.getPrototypeOf(e);
	return t in n ? void 0 : n;
}
var on, sn = !1, cn = {
	configurable: !0,
	get() {
		sn = !0;
	}
};
function B(e, t, n) {
	let r = Object.getPrototypeOf(e._zod);
	t in r && on !== e._zod ? on = void 0 : (on = e._zod, Object.defineProperty(r, t, {
		configurable: !0,
		get() {
			Object.defineProperty(this, t, cn);
			let e = sn;
			sn = !1;
			try {
				let r = n(this);
				return sn ? delete this[t] : Object.defineProperty(this, t, {
					configurable: !0,
					writable: !0,
					value: r
				}), sn ||= e, r;
			} catch (n) {
				throw delete this[t], sn ||= e, n;
			}
		},
		set(e) {
			Object.defineProperty(this, t, {
				configurable: !0,
				writable: !0,
				value: e
			});
		}
	}));
}
function ln(e, t, n, r) {
	let i = an(e, t);
	i && Object.defineProperty(i, t, {
		configurable: !0,
		get() {
			let e = {
				configurable: !0,
				writable: !0,
				enumerable: r,
				value: void 0
			};
			return Object.defineProperty(this, t, e), e.value = n(this), Object.defineProperty(this, t, e), e.value;
		},
		set(e) {
			Object.defineProperty(this, t, {
				configurable: !0,
				writable: !0,
				enumerable: r,
				value: e
			});
		}
	});
}
var un = "~constantCatch";
function dn(e) {
	let t = () => e;
	return t[un] = !0, t;
}
// node_modules/zod/v4/core/core.js
var fn, pn = {
	value: void 0,
	enumerable: !1
}, mn = "captureStackTrace" in Error ? Error : null;
function hn(e) {
	let t = mn;
	if (t) {
		let n = t.stackTraceLimit;
		if (typeof n == "number") {
			try {
				t.stackTraceLimit = 0;
			} catch {
				return mn = null, new e();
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
/* @__NO_SIDE_EFFECTS__ */
function V(e, t, n, r) {
	let i = {};
	function a(e) {
		this.def = e, this.constr = d, this.traits = /* @__PURE__ */ new Set();
	}
	a.prototype = i;
	let o = n, s = o && /* @__PURE__ */ new WeakSet();
	function c(n, r) {
		if (!n._zod) {
			pn.value = new a(r);
			try {
				Object.defineProperty(n, "_zod", pn);
			} finally {
				pn.value = void 0;
			}
		} else if (n._zod.traits.has(e)) return;
		if (n._zod.traits.add(e), t(n, r), s) {
			let e = Object.getPrototypeOf(n), t = n._zod.constr.prototype, r = e;
			for (; r && r !== t;) r = Object.getPrototypeOf(r);
			let i = r ?? e;
			s.has(i) || (s.add(i), $t(i, o));
		}
		let i = d.prototype;
		for (let e in i) Object.prototype.hasOwnProperty.call(i, e) && (e in n || (n[e] = i[e].bind(n)));
	}
	let l = r?.Parent ?? Object;
	class u extends l {}
	Object.defineProperty(u, "name", { value: e });
	function d(e) {
		let t = r?.Parent ? hn(u) : this;
		c(t, e);
		let n = t._zod.deferred;
		if (n) {
			for (let e of n) e();
			t._zod.deferred = void 0;
		}
		let i = globalThis.__zod_globalConfig?.postProcessor;
		return i && i(t), t;
	}
	return Object.defineProperty(d, "init", { value: c }), Object.defineProperty(d, Symbol.hasInstance, { value: (t) => r?.Parent && t instanceof r.Parent ? !0 : t?._zod?.traits?.has(e) }), Object.defineProperty(d, "name", { value: e }), d;
}
var gn = class extends Error {
	constructor() {
		super("Encountered Promise during synchronous parse. Use .parseAsync() instead.");
	}
}, _n = class extends Error {
	constructor(e) {
		super(`Encountered unidirectional transform during encode: ${e}`), this.name = "ZodEncodeError";
	}
};
(fn = globalThis).__zod_globalConfig ?? (fn.__zod_globalConfig = {});
var vn = globalThis.__zod_globalConfig;
function yn(e) {
	return e && Object.assign(vn, e), vn;
}
// node_modules/zod/v4/core/errors.js
function bn() {
	let e = this._zod;
	return e.message ??= JSON.stringify(e.def, it, 2), e.message;
}
function xn(e) {
	this._zod.message = e;
}
var Sn = {
	get: bn,
	set: xn,
	enumerable: !0,
	configurable: !0
}, Cn = {
	value: void 0,
	enumerable: !1
}, wn = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]), Tn = /* @__PURE__ */ V("$ZodError", (e, t) => {
	e.name = "$ZodError", Cn.value = t, Object.defineProperty(e, "issues", Cn), Cn.value = void 0, Object.defineProperty(e, "message", Sn);
	let n = Object.getPrototypeOf(e);
	wn.has(n) || (wn.add(n), Object.defineProperty(n, "toString", {
		configurable: !0,
		enumerable: !1,
		get() {
			let e = () => this.message;
			return Object.defineProperty(this, "toString", {
				value: e,
				configurable: !0,
				writable: !0
			}), e;
		},
		set(e) {
			Object.defineProperty(this, "toString", {
				value: e,
				configurable: !0,
				writable: !0
			});
		}
	}));
});
function En(e, t, n) {
	return Object.prototype.hasOwnProperty.call(e, t) || (t === "__proto__" ? Object.defineProperty(e, t, {
		value: n(),
		writable: !0,
		enumerable: !0,
		configurable: !0
	}) : e[t] = n()), e[t];
}
function Dn(e, t = (e) => e.message) {
	let n = {}, r = [];
	for (let i of e.issues) i.path.length > 0 ? En(n, i.path[0], () => []).push(t(i)) : r.push(t(i));
	return {
		formErrors: r,
		fieldErrors: n
	};
}
function On(e, t = (e) => e.message) {
	let n = { _errors: [] }, r = (e, i = []) => {
		for (let a of e.issues) if (a.code === "invalid_union" && a.errors.length) a.errors.map((e) => r({ issues: e }, [...i, ...a.path]));
		else if (a.code === "invalid_key") r({ issues: a.issues }, [...i, ...a.path]);
		else if (a.code === "invalid_element") r({ issues: a.issues }, [...i, ...a.path]);
		else {
			let e = [...i, ...a.path];
			if (e.length === 0) n._errors.push(t(a));
			else {
				let r = n, i = 0;
				for (; i < e.length;) {
					let n = e[i], o = i === e.length - 1;
					if (n === "_errors") {
						o && r._errors.push(t(a)), i++;
						continue;
					}
					Object.prototype.hasOwnProperty.call(r, n) || Object.defineProperty(r, n, {
						value: { _errors: [] },
						enumerable: !0,
						writable: !0,
						configurable: !0
					});
					let s = r[n];
					o && s._errors.push(t(a)), r = s, i++;
				}
			}
		}
	};
	return r(e), n;
}
// node_modules/zod/v4/core/parse.js
function kn(e, t) {
	return {
		callee: t?.callee ?? e,
		Err: t?.Err
	};
}
var An = (e) => {
	let t = (n, r, i, a) => {
		let o = i ? {
			...i,
			async: !1
		} : { async: !1 }, s = n._zod.run({
			value: r,
			issues: []
		}, o);
		if (s instanceof Promise) throw new gn();
		if (s.issues.length) {
			let n = new ((a?.Err) ?? e)(s.issues.map((e) => qt(e, o, yn())));
			throw bt(n, a?.callee ?? t), n;
		}
		return s.value;
	};
	return t;
}, jn = (e) => {
	let t = async (n, r, i, a) => {
		let o = i ? {
			...i,
			async: !0
		} : { async: !0 }, s = n._zod.run({
			value: r,
			issues: []
		}, o);
		if (s instanceof Promise && (s = await s), s.issues.length) {
			let n = new ((a?.Err) ?? e)(s.issues.map((e) => qt(e, o, yn())));
			throw bt(n, a?.callee ?? t), n;
		}
		return s.value;
	};
	return t;
}, Mn = (e) => (t, n, r) => {
	let i = r ? {
		...r,
		async: !1
	} : { async: !1 }, a = t._zod.run({
		value: n,
		issues: []
	}, i);
	if (a instanceof Promise) throw new gn();
	return a.issues.length ? Nn(e, a.issues, i) : {
		success: !0,
		data: a.value
	};
};
function Nn(e, t, n) {
	let r;
	return {
		success: !1,
		get error() {
			return r || (r = new e(t.map((e) => qt(e, n, yn()))), t = void 0, n = void 0), r;
		},
		set error(e) {
			r = e, t = void 0, n = void 0;
		}
	};
}
var Pn = (e) => async (t, n, r) => {
	let i = r ? {
		...r,
		async: !0
	} : { async: !0 }, a = t._zod.run({
		value: n,
		issues: []
	}, i);
	return a instanceof Promise && (a = await a), a.issues.length ? Nn(e, a.issues, i) : {
		success: !0,
		data: a.value
	};
}, Fn = /* @__PURE__ */ Symbol.for("zod.compile.invalid"), In = /* @__PURE__ */ Symbol.for("zod.compile.fallback"), Ln = ((e, t, n) => {
	let r = e._zod.bag.validator;
	if (r !== void 0) {
		if (r(t) !== Fn) return !0;
		if (r.definite === !0 && n === void 0) return !1;
	}
	return Rn(e, t, n);
});
function Rn(e, t, n) {
	let r = n ? {
		...n,
		async: !1,
		abortEarly: !0
	} : {
		async: !1,
		abortEarly: !0
	}, i = e._zod.bag.fallbackRun, a;
	if (i ? (r[In] = !0, a = i({
		value: t,
		issues: []
	}, r)) : a = e._zod.run({
		value: t,
		issues: []
	}, r), a instanceof Promise) throw new gn();
	return a.issues.length === 0;
}
var zn = async (e, t, n) => {
	let r = n ? {
		...n,
		async: !0,
		abortEarly: !0
	} : {
		async: !0,
		abortEarly: !0
	}, i = e._zod.run({
		value: t,
		issues: []
	}, r);
	return i instanceof Promise && (i = await i), i.issues.length === 0;
}, Bn = (e) => {
	let t = An(e), n = (e, r, i, a) => {
		let o = i ? {
			...i,
			direction: "backward"
		} : { direction: "backward" };
		return t(e, r, o, kn(n, a));
	};
	return n;
}, Vn = (e) => {
	let t = An(e), n = (e, r, i, a) => t(e, r, i, kn(n, a));
	return n;
}, Hn = (e) => {
	let t = jn(e), n = async (e, r, i, a) => {
		let o = i ? {
			...i,
			direction: "backward"
		} : { direction: "backward" };
		return await t(e, r, o, kn(n, a));
	};
	return n;
}, Un = (e) => {
	let t = jn(e), n = async (e, r, i, a) => await t(e, r, i, kn(n, a));
	return n;
}, Wn = (e) => (t, n, r) => {
	let i = r ? {
		...r,
		direction: "backward"
	} : { direction: "backward" };
	return Mn(e)(t, n, i);
}, Gn = (e) => (t, n, r) => Mn(e)(t, n, r), Kn = (e) => async (t, n, r) => {
	let i = r ? {
		...r,
		direction: "backward"
	} : { direction: "backward" };
	return Pn(e)(t, n, i);
}, qn = (e) => async (t, n, r) => Pn(e)(t, n, r), Jn = /^[cC][0-9a-z]{6,}$/, Yn = /^[0-9a-z]+$/, Xn = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/, Zn = /^[0-9a-vA-V]{20}$/, Qn = /^[A-Za-z0-9]{27}$/, $n = /^[a-zA-Z0-9_-]{21}$/;
function er(e) {
	return RegExp(`^[a-zA-Z0-9_-]{${e}}$`);
}
var tr = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/, nr = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/, rr = (e) => e ? RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${e}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`) : /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/, ir = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/, ar = "^(?=[\\s\\S]*[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20E3])[\\p{Extended_Pictographic}\\p{Emoji_Component}]+$";
function or() {
	return new RegExp(ar, "u");
}
var sr = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/, cr = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/, lr = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/, ur = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/, dr = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/, fr = /^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/, pr = /^https?$/, mr = /^\+[1-9]\d{6,14}$/, hr = "(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))";
function gr(e) {
	return RegExp(`^${e}$`);
}
var _r = /*@__PURE__*/ gr(hr);
function vr(e) {
	let t = "(?:[01]\\d|2[0-3]):[0-5]\\d";
	return typeof e.precision == "number" ? e.precision === -1 ? `${t}` : e.precision === 0 ? `${t}:[0-5]\\d` : `${t}:[0-5]\\d\\.\\d{${e.precision}}` : e.seconds ? `${t}:[0-5]\\d(?:\\.\\d+)?` : `${t}(?::[0-5]\\d(?:\\.\\d+)?)?`;
}
function yr(e) {
	return RegExp(`^${vr(e)}$`);
}
function br(e) {
	let t = ["Z"];
	e.offset && t.push("([+-](?:[01]\\d|2[0-3]):[0-5]\\d)");
	let n = `${vr({
		precision: e.precision,
		seconds: !0
	})}(?:${t.join("|")})`, r = e.local ? `${n}|${vr({ precision: e.precision })}` : n;
	return RegExp(`^${hr}T(?:${r})$`);
}
var xr = /^[\s\S]{0,}$/, Sr = /^-?\d+$/, Cr = /^-?\d+(?:\.\d+)?$/, wr = /^(?:true|false)$/i, Tr = /^[^A-Z]*$/, Er = /^[^a-z]*$/, Dr = /*@__PURE__*/ V("$ZodCheck", (e, t) => {
	var n;
	e._zod ??= {}, e._zod.def = t, (n = e._zod).onattach ?? (n.onattach = []);
}), Or = (e) => {
	let t = e.value;
	return !st(t) && t.length !== void 0;
}, kr = {
	number: "number",
	bigint: "bigint",
	object: "date"
}, Ar = /*@__PURE__*/ V("$ZodCheckLessThan", (e, t) => {
	Dr.init(e, t);
	let n = kr[typeof t.value];
	e._zod.check = (r) => {
		(t.inclusive ? r.value <= t.value : r.value < t.value) || r.issues.push({
			origin: kr[typeof r.value] ?? n,
			code: "too_big",
			maximum: typeof t.value == "object" ? t.value.getTime() : t.value,
			input: r.value,
			inclusive: t.inclusive,
			inst: e,
			continue: !t.abort
		});
	};
}), jr = /*@__PURE__*/ V("$ZodCheckGreaterThan", (e, t) => {
	Dr.init(e, t);
	let n = kr[typeof t.value];
	e._zod.check = (r) => {
		(t.inclusive ? r.value >= t.value : r.value > t.value) || r.issues.push({
			origin: kr[typeof r.value] ?? n,
			code: "too_small",
			minimum: typeof t.value == "object" ? t.value.getTime() : t.value,
			input: r.value,
			inclusive: t.inclusive,
			inst: e,
			continue: !t.abort
		});
	};
}), Mr = /*@__PURE__*/ V("$ZodCheckMultipleOf", (e, t) => {
	Dr.init(e, t), e._zod.check = (n) => {
		if (typeof n.value != typeof t.value) throw Error("Cannot mix number and bigint in multiple_of check.");
		(typeof n.value == "bigint" ? t.value !== BigInt(0) && n.value % t.value === BigInt(0) : lt(n.value, t.value) === 0) || n.issues.push({
			origin: typeof n.value,
			code: "not_multiple_of",
			divisor: t.value,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Nr = /*@__PURE__*/ V("$ZodCheckNumberFormat", (e, t) => {
	Dr.init(e, t), t.format = t.format || "float64";
	let n = t.format?.includes("int"), r = n ? "int" : "number", [i, a] = At[t.format];
	e._zod.check = (o) => {
		let s = o.value;
		if (n) {
			if (!Number.isInteger(s)) {
				o.issues.push({
					expected: r,
					format: t.format,
					code: "invalid_type",
					continue: !1,
					input: s,
					inst: e
				});
				return;
			}
			if (!Number.isSafeInteger(s)) {
				s > 0 ? o.issues.push({
					input: s,
					code: "too_big",
					maximum: 2 ** 53 - 1,
					note: "Integers must be within the safe integer range.",
					inst: e,
					origin: r,
					inclusive: !0,
					continue: !t.abort
				}) : o.issues.push({
					input: s,
					code: "too_small",
					minimum: -(2 ** 53 - 1),
					note: "Integers must be within the safe integer range.",
					inst: e,
					origin: r,
					inclusive: !0,
					continue: !t.abort
				});
				return;
			}
		}
		s < i && o.issues.push({
			origin: "number",
			input: s,
			code: "too_small",
			minimum: i,
			inclusive: !0,
			inst: e,
			continue: !t.abort
		}), s > a && o.issues.push({
			origin: "number",
			input: s,
			code: "too_big",
			maximum: a,
			inclusive: !0,
			inst: e,
			continue: !t.abort
		});
	};
}), Pr = /*@__PURE__*/ V("$ZodCheckMaxLength", (e, t) => {
	var n;
	Dr.init(e, t), (n = e._zod.def).when ?? (n.when = Or), e._zod.check = (n) => {
		let r = n.value, i = r.length;
		if ((typeof r == "string" && i > t.maximum ? Yt(r) : i) <= t.maximum) return;
		let a = Xt(r);
		n.issues.push({
			origin: a,
			code: "too_big",
			maximum: t.maximum,
			inclusive: !0,
			input: r,
			inst: e,
			continue: !t.abort
		});
	};
}), Fr = /*@__PURE__*/ V("$ZodCheckMinLength", (e, t) => {
	var n;
	Dr.init(e, t), (n = e._zod.def).when ?? (n.when = Or), e._zod.check = (n) => {
		let r = n.value, i = r.length;
		if ((typeof r == "string" && i >= t.minimum && i < t.minimum * 2 ? Yt(r) : i) >= t.minimum) return;
		let a = Xt(r);
		n.issues.push({
			origin: a,
			code: "too_small",
			minimum: t.minimum,
			inclusive: !0,
			input: r,
			inst: e,
			continue: !t.abort
		});
	};
}), Ir = /*@__PURE__*/ V("$ZodCheckLengthEquals", (e, t) => {
	var n;
	Dr.init(e, t), (n = e._zod.def).when ?? (n.when = Or), e._zod.check = (n) => {
		let r = n.value, i = r.length, a = typeof r == "string" && i >= t.length && i <= t.length * 2 ? Yt(r) : i;
		if (a === t.length) return;
		let o = Xt(r), s = a > t.length;
		n.issues.push({
			origin: o,
			...s ? {
				code: "too_big",
				maximum: t.length
			} : {
				code: "too_small",
				minimum: t.length
			},
			inclusive: !0,
			exact: !0,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Lr = /*@__PURE__*/ V("$ZodCheckStringFormat", (e, t) => {
	var n, r;
	Dr.init(e, t), t.pattern ? (n = e._zod).check ?? (n.check = (n) => {
		t.pattern.lastIndex = 0, t.pattern.test(n.value) || n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: t.format,
			input: n.value,
			...t.pattern ? { pattern: t.pattern.toString() } : {},
			inst: e,
			continue: !t.abort
		});
	}) : (r = e._zod).check ?? (r.check = () => {});
}), Rr = /*@__PURE__*/ V("$ZodCheckRegex", (e, t) => {
	Lr.init(e, t), e._zod.check = (n) => {
		t.pattern.lastIndex = 0, t.pattern.test(n.value) || n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "regex",
			input: n.value,
			pattern: t.pattern.toString(),
			inst: e,
			continue: !t.abort
		});
	};
}), zr = /*@__PURE__*/ V("$ZodCheckLowerCase", (e, t) => {
	t.pattern ??= Tr, Lr.init(e, t);
}), Br = /*@__PURE__*/ V("$ZodCheckUpperCase", (e, t) => {
	t.pattern ??= Er, Lr.init(e, t);
}), Vr = /*@__PURE__*/ V("$ZodCheckIncludes", (e, t) => {
	Dr.init(e, t);
	let n = Et(t.includes);
	t.pattern = new RegExp(typeof t.position == "number" ? `^.{${t.position},}${n}` : n), e._zod.check = (n) => {
		n.value.includes(t.includes, t.position) || n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "includes",
			includes: t.includes,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Hr = /*@__PURE__*/ V("$ZodCheckStartsWith", (e, t) => {
	Dr.init(e, t);
	let n = RegExp(`^${Et(t.prefix)}.*`);
	t.pattern ??= n, e._zod.check = (n) => {
		n.value.startsWith(t.prefix) || n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "starts_with",
			prefix: t.prefix,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Ur = /*@__PURE__*/ V("$ZodCheckEndsWith", (e, t) => {
	Dr.init(e, t);
	let n = RegExp(`.*${Et(t.suffix)}$`);
	t.pattern ??= n, e._zod.check = (n) => {
		n.value.endsWith(t.suffix) || n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "ends_with",
			suffix: t.suffix,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Wr = /*@__PURE__*/ V("$ZodCheckOverwrite", (e, t) => {
	Dr.init(e, t), e._zod.check = (e) => {
		e.value = t.tx(e.value);
	};
}), Gr = class {
	constructor(e = [], t = {}) {
		this.content = [], this.indent = 0, this.args = e, this.closed = t;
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
		if (typeof e == "function") {
			e(this, { execution: "sync" }), e(this, { execution: "async" });
			return;
		}
		let t = e.split("\n").filter((e) => e), n = Math.min(...t.map((e) => e.length - e.trimStart().length)), r = t.map((e) => e.slice(n)).map((e) => " ".repeat(this.indent * 2) + e);
		for (let e of r) this.content.push(e);
	}
	compile() {
		let e = Function, t = this?.content ?? [""];
		return new e(...Object.keys(this.closed), `return function (${this.args.join(", ")}) {\n${t.join("\n")}\n};`)(...Object.values(this.closed));
	}
}, Kr = {
	major: 4,
	minor: 6,
	patch: 7
}, H = /*@__PURE__*/ V("$ZodType", (e, t) => {
	var n;
	e ??= {}, e._zod.def = t, e._zod.bag = e._zod.bag || {}, e._zod.version = Kr;
	let r = e._zod.def.checks, i = e._zod.traits.has("$ZodCheck") ? [e, ...r ?? []] : r?.length ? [...r] : [];
	for (let t of i) for (let n of t._zod.onattach) n(e);
	if (i.length === 0) (n = e._zod).deferred ?? (n.deferred = []), e._zod.deferred?.push(() => {
		e._zod.run = e._zod.parse;
	});
	else {
		let t = (t, n, r) => {
			if (t.memo) return t;
			let i = Vt(t), a;
			for (let o of n) {
				if (o._zod.def.when) {
					if (Ht(t) || !o._zod.def.when(t)) continue;
				} else if (i) continue;
				let n = t.issues.length, s = o._zod.check(t);
				if (s instanceof Promise && r?.async === !1) throw new gn();
				if (a || s instanceof Promise) a = (a ?? Promise.resolve()).then(async () => {
					await s, t.issues.length !== n && (Kt(t.issues, n, e), i ||= Vt(t, n));
				});
				else {
					if (t.issues.length === n) continue;
					Kt(t.issues, n, e), i ||= Vt(t, n);
				}
			}
			return a ? a.then(() => t) : t;
		}, n = (n, r, a) => {
			if (Vt(n)) return n.aborted = !0, n;
			let o = t(r, i, a);
			if (o instanceof Promise) {
				if (a.async === !1) throw new gn();
				return o.then((t) => e._zod.parse(t, a));
			}
			return e._zod.parse(o, a);
		};
		e._zod.run = (r, a) => {
			if (a.skipChecks) return e._zod.parse(r, a);
			if (a.direction === "backward") {
				let t = e._zod.parse({
					value: r.value,
					issues: []
				}, {
					...a,
					skipChecks: !0
				});
				return t instanceof Promise ? t.then((e) => n(e, r, a)) : n(t, r, a);
			}
			let o = e._zod.parse(r, a);
			if (o instanceof Promise) {
				if (a.async === !1) throw new gn();
				return o.then((e) => t(e, i, a));
			}
			return t(o, i, a);
		};
	}
}, {
	get "~standard"() {
		return tn(this, "~standard", Yr(this));
	},
	set "~standard"(e) {
		en(this, "~standard", e);
	}
}), qr = (e, t) => e.issues.length ? { issues: e.issues.map((e) => qt(e, t, yn())) } : { value: e.value };
async function Jr(e, t) {
	let n = { async: !0 };
	return qr(await e._zod.run({
		value: t,
		issues: []
	}, n), n);
}
function Yr(e) {
	return {
		validate: (t) => {
			let n = { async: !1 };
			try {
				let r = e._zod.run({
					value: t,
					issues: []
				}, n);
				if (!(r instanceof Promise)) return qr(r, n);
			} catch {}
			return Jr(e, t);
		},
		vendor: "zod",
		version: 1
	};
}
var Xr = /*@__PURE__*/ V("$ZodString", (e, t) => {
	H.init(e, t), e._zod.pattern = t.pattern ?? xr, e._zod.parse = (n, r) => {
		if (t.coerce) try {
			n.value = String(n.value);
		} catch {}
		return typeof n.value == "string" || n.issues.push({
			expected: "string",
			code: "invalid_type",
			input: n.value,
			inst: e
		}), n;
	};
}), U = /*@__PURE__*/ V("$ZodStringFormat", (e, t) => {
	Lr.init(e, t), Xr.init(e, t);
}), Zr = /*@__PURE__*/ V("$ZodGUID", (e, t) => {
	t.pattern ??= nr, U.init(e, t);
}), Qr = /*@__PURE__*/ V("$ZodUUID", (e, t) => {
	if (t.version) {
		let e = {
			v1: 1,
			v2: 2,
			v3: 3,
			v4: 4,
			v5: 5,
			v6: 6,
			v7: 7,
			v8: 8
		}[t.version];
		if (e === void 0) throw Error(`Invalid UUID version: "${t.version}"`);
		t.pattern ??= rr(e);
	} else t.pattern ??= rr();
	U.init(e, t);
}), $r = /*@__PURE__*/ V("$ZodEmail", (e, t) => {
	t.pattern ??= ir, U.init(e, t);
});
function ei(e) {
	try {
		return typeof URL < "u" && typeof URL.canParse == "function" ? URL.canParse(e) : (new URL(e), !0);
	} catch {
		return !1;
	}
}
function ti(e, t) {
	return !("normalize" in t) && !("hostname" in t) && !("protocol" in t) ? ei(e) || 2 : ni(e, t);
}
function ni(e, t) {
	if (!t.normalize && t.protocol?.source === pr.source && !/^https?:\/\//i.test(e)) return 1;
	try {
		if (typeof URL < "u") {
			let t = URL;
			if (typeof t.parse == "function") return t.parse(e) ?? 2;
		}
		return new URL(e);
	} catch {
		return 2;
	}
}
var ri = /[\t\n\r]/g;
function ii(e) {
	return e.replace(ri, "");
}
function ai(e, t) {
	return t.lastIndex = 0, t.test(e.hostname);
}
function oi(e, t) {
	return t.lastIndex = 0, t.test(e.protocol.endsWith(":") ? e.protocol.slice(0, -1) : e.protocol);
}
var si = /*@__PURE__*/ V("$ZodURL", (e, t) => {
	U.init(e, t), e._zod.check = (n) => {
		try {
			let r = n.value.trim(), i = ti(r, t);
			if (i === 1) {
				n.issues.push({
					code: "invalid_format",
					format: "url",
					note: "Invalid URL format",
					input: n.value,
					inst: e,
					continue: !t.abort
				});
				return;
			}
			if (i === 2) {
				n.issues.push({
					code: "invalid_format",
					format: "url",
					input: n.value,
					inst: e,
					continue: !t.abort
				});
				return;
			}
			if (i === !0) {
				n.value = ii(r);
				return;
			}
			t.hostname && !ai(i, t.hostname) && n.issues.push({
				code: "invalid_format",
				format: "url",
				note: "Invalid hostname",
				pattern: t.hostname.source,
				input: n.value,
				inst: e,
				continue: !t.abort
			}), t.protocol && !oi(i, t.protocol) && n.issues.push({
				code: "invalid_format",
				format: "url",
				note: "Invalid protocol",
				pattern: t.protocol.source,
				input: n.value,
				inst: e,
				continue: !t.abort
			}), n.value = t.normalize ? i.href : ii(r);
			return;
		} catch {
			n.issues.push({
				code: "invalid_format",
				format: "url",
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		}
	};
}), ci = /*@__PURE__*/ V("$ZodEmoji", (e, t) => {
	t.pattern ??= or(), U.init(e, t);
}), li = /*@__PURE__*/ V("$ZodNanoID", (e, t) => {
	if (t.length !== void 0 && (!Number.isInteger(t.length) || t.length < 1)) throw Error(`Invalid nanoid length: ${t.length}`);
	t.pattern ??= t.length === void 0 ? $n : er(t.length), U.init(e, t);
}), ui = /*@__PURE__*/ V("$ZodCUID", (e, t) => {
	t.pattern ??= Jn, U.init(e, t);
}), di = /*@__PURE__*/ V("$ZodCUID2", (e, t) => {
	t.pattern ??= Yn, U.init(e, t);
}), fi = /*@__PURE__*/ V("$ZodULID", (e, t) => {
	t.pattern ??= Xn, U.init(e, t);
}), pi = /*@__PURE__*/ V("$ZodXID", (e, t) => {
	t.pattern ??= Zn, U.init(e, t);
}), mi = /*@__PURE__*/ V("$ZodKSUID", (e, t) => {
	t.pattern ??= Qn, U.init(e, t);
}), hi = /*@__PURE__*/ V("$ZodISODateTime", (e, t) => {
	t.pattern ??= br(t), U.init(e, t);
}), gi = /*@__PURE__*/ V("$ZodISODate", (e, t) => {
	t.pattern ??= _r, U.init(e, t);
}), _i = /*@__PURE__*/ V("$ZodISOTime", (e, t) => {
	t.pattern ??= yr(t), U.init(e, t);
}), vi = /*@__PURE__*/ V("$ZodISODuration", (e, t) => {
	t.pattern ??= tr, U.init(e, t);
}), yi = /*@__PURE__*/ V("$ZodIPv4", (e, t) => {
	t.pattern ??= sr, U.init(e, t);
}), bi = /^[0-9a-fA-F:.]+$/;
function xi(e) {
	return bi.test(e) ? ei(`http://[${e}]`) : !1;
}
var Si = /*@__PURE__*/ V("$ZodIPv6", (e, t) => {
	t.pattern ??= cr, U.init(e, t), e._zod.check = (n) => {
		xi(n.value) || n.issues.push({
			code: "invalid_format",
			format: "ipv6",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Ci = /*@__PURE__*/ V("$ZodCIDRv4", (e, t) => {
	t.pattern ??= lr, U.init(e, t);
});
function wi(e) {
	let t = e.split("/");
	if (t.length !== 2) return !1;
	let [n, r] = t;
	if (!r) return !1;
	let i = Number(r);
	return `${i}` !== r || i < 0 || i > 128 ? !1 : xi(n);
}
var Ti = /*@__PURE__*/ V("$ZodCIDRv6", (e, t) => {
	t.pattern ??= ur, U.init(e, t), e._zod.check = (n) => {
		wi(n.value) || n.issues.push({
			code: "invalid_format",
			format: "cidrv6",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
});
function Ei(e) {
	if (e === "") return !0;
	if (/\s/.test(e) || e.length % 4 != 0) return !1;
	try {
		return atob(e), !0;
	} catch {
		return !1;
	}
}
var Di = /^[0-9a-zA-Z+/]*={0,2}$/, Oi = /*@__PURE__*/ V("$ZodBase64", (e, t) => {
	t.pattern ??= Di, U.init(e, t), e._zod.check = (n) => {
		Ei(n.value) || n.issues.push({
			code: "invalid_format",
			format: "base64",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), ki = /^[A-Za-z0-9_-]*$/;
function Ai(e) {
	if (!ki.test(e)) return !1;
	let t = e.replace(/[-_]/g, (e) => e === "-" ? "+" : "/");
	return Ei(t.padEnd(Math.ceil(t.length / 4) * 4, "="));
}
var ji = /*@__PURE__*/ V("$ZodBase64URL", (e, t) => {
	t.pattern ??= ki, U.init(e, t), e._zod.check = (n) => {
		Ai(n.value) || n.issues.push({
			code: "invalid_format",
			format: "base64url",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Mi = /*@__PURE__*/ V("$ZodE164", (e, t) => {
	t.pattern ??= mr, U.init(e, t);
});
function Ni(e, t = null) {
	try {
		let n = e.split(".");
		if (n.length !== 3) return !1;
		let [r] = n;
		if (!r) return !1;
		let i = JSON.parse(atob(r));
		return !("typ" in i && i?.typ !== "JWT" || !i.alg || t && (!("alg" in i) || i.alg !== t));
	} catch {
		return !1;
	}
}
var Pi = /*@__PURE__*/ V("$ZodJWT", (e, t) => {
	U.init(e, t), e._zod.check = (n) => {
		Ni(n.value, t.alg) || n.issues.push({
			code: "invalid_format",
			format: "jwt",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Fi = /*@__PURE__*/ V("$ZodNumber", (e, t) => {
	H.init(e, t), e._zod.pattern = Cr, e._zod.parse = (n, r) => {
		if (t.coerce) try {
			n.value = Number(n.value);
		} catch {}
		let i = n.value;
		if (typeof i == "number" && !Number.isNaN(i) && Number.isFinite(i)) return n;
		let a = typeof i == "number" ? Number.isNaN(i) ? "NaN" : Number.isFinite(i) ? void 0 : String(i) : void 0;
		return n.issues.push({
			expected: "number",
			code: "invalid_type",
			input: i,
			inst: e,
			...a ? { received: a } : {}
		}), n;
	};
}), Ii = /*@__PURE__*/ V("$ZodNumberFormat", (e, t) => {
	Nr.init(e, t), Fi.init(e, t);
}), Li = /*@__PURE__*/ V("$ZodBoolean", (e, t) => {
	H.init(e, t), e._zod.pattern = wr, e._zod.parse = (n, r) => {
		if (t.coerce) try {
			n.value = !!n.value;
		} catch {}
		let i = n.value;
		return typeof i == "boolean" || n.issues.push({
			expected: "boolean",
			code: "invalid_type",
			input: i,
			inst: e
		}), n;
	};
}), Ri = /*@__PURE__*/ V("$ZodUnknown", (e, t) => {
	H.init(e, t), e._zod.parse = (e) => e;
}), zi = /*@__PURE__*/ V("$ZodNever", (e, t) => {
	H.init(e, t), e._zod.parse = (t, n) => (t.issues.push({
		expected: "never",
		code: "invalid_type",
		input: t.value,
		inst: e
	}), t);
});
function Bi(e, t) {
	let n = Gt(e._zod.def.checks);
	if (!n.length) return;
	let r = Math.min(...n.map((e) => e[0])), i = e._zod.parse;
	e._zod.parse = (n, a) => {
		let o = t(n.value);
		if (o > r && !a?.skipChecks && a?.direction !== "backward") {
			for (let [t, r] of Gt(e._zod.def.checks)) if (o > t && r._zod.def.when(n)) {
				let t = n.issues.length;
				return r._zod.check(n), n.issues[t].continue = !1, Kt(n.issues, t, e), n;
			}
		}
		return i(n, a);
	};
}
var Vi = (e) => Array.isArray(e) ? e.length : -1;
function Hi(e, t, n) {
	e.issues.length && t.issues.push(...Ut(n, e.issues)), t.value[n] = e.value;
}
var Ui = /*@__PURE__*/ V("$ZodArray", (e, t) => {
	H.init(e, t);
	let n = vn.memoizer;
	n?.attach(e), e._zod.parse = (r, i) => {
		let a = r.value;
		if (!Array.isArray(a)) return r.issues.push({
			expected: "array",
			code: "invalid_type",
			input: a,
			inst: e
		}), r;
		r.value = n ? n.alloc(e, r, Array(a.length), i) : Array(a.length);
		let o = [], s = i?.abortEarly;
		for (let e = 0; e < a.length; e++) {
			let n = a[e], c = t.element._zod.run({
				value: n,
				issues: []
			}, i);
			if (c instanceof Promise) o.push(c.then((t) => Hi(t, r, e)));
			else if (Hi(c, r, e), s && c.issues.length !== 0 && Vt(c)) break;
		}
		return o.length ? Promise.all(o).then(() => r) : r;
	}, Bi(e, Vi);
});
function Wi(e, t, n, r, i, a) {
	let o = n in r, s = a === "optional";
	if (o || !s || i !== "optional") {
		if (e.issues.length) {
			if (i !== void 0 && s && !o) return;
			t.issues.push(...Ut(n, e.issues));
		}
		!o && i === void 0 ? e.issues.length || t.issues.push({
			code: "invalid_type",
			expected: "nonoptional",
			input: void 0,
			path: [n]
		}) : e.value === void 0 ? (o || i === "defaulted" && !s) && (t.value[n] = void 0) : t.value[n] = e.value;
	}
}
var Gi = [];
function Ki(e) {
	let t = Object.keys(e.shape), n = Object.getOwnPropertySymbols(e.shape), r = n.length ? n : Gi, i = r.length ? [...t, ...r] : t;
	for (let t of i) if (!e.shape?.[t]?._zod?.traits?.has("$ZodType")) throw Error(`Invalid element at key "${String(t)}": expected a Zod schema`);
	let a = kt(e.shape);
	return {
		...e,
		allKeys: i,
		symbolKeys: r,
		keySet: new Set(t),
		numKeys: t.length,
		optionalKeys: new Set(a)
	};
}
function qi(e, t, n, r, i, a, o) {
	let s = [], c = i.keySet, l = i.catchall._zod, u = l.def.type, d = l.optin, f = l.optout, p = 0;
	for (let i in t) {
		if (o && n.issues.length !== p) {
			if (Vt(n, p)) break;
			p = n.issues.length;
		}
		if (c.has(i)) continue;
		if (i === "__proto__") {
			u === "never" && s.push(i);
			continue;
		}
		if (u === "never") {
			s.push(i);
			continue;
		}
		let a = l.run({
			value: t[i],
			issues: []
		}, r);
		a instanceof Promise ? e.push(a.then((e) => Wi(e, n, i, t, d, f))) : Wi(a, n, i, t, d, f);
	}
	return s.length && n.issues.push({
		code: "unrecognized_keys",
		keys: s,
		input: t,
		inst: a,
		continue: !0
	}), e.length ? Promise.all(e).then(() => n) : n;
}
var Ji = /*@__PURE__*/ V("$ZodObject", (e, t) => {
	H.init(e, t);
	let n = Object.getOwnPropertyDescriptor(t, "shape"), r = n?.get ? n.get.raw : t.shape ?? {};
	if (r) {
		let e = () => {
			let n = { ...r };
			return Object.defineProperty(t, "shape", { value: n }), e.raw = n, n;
		};
		e.raw = r, Object.defineProperty(t, "shape", { get: e });
	}
	let i = ot(() => Ki(t));
	B(e, "propValues", (e) => {
		let t = e.def.shape, n = {};
		for (let e in t) {
			let r = t[e]._zod;
			if (r.values) {
				Object.prototype.hasOwnProperty.call(n, e) || ut(n, e, /* @__PURE__ */ new Set());
				for (let t of r.values) n[e].add(t);
				r.optin !== void 0 && n[e].add(void 0);
			}
		}
		return n;
	});
	let a = xt, o = t.catchall, s, c = vn.memoizer;
	c?.attach(e), e._zod.parse = (t, n) => {
		s ??= i.value;
		let r = t.value;
		if (!a(r)) return t.issues.push({
			expected: "object",
			code: "invalid_type",
			input: r,
			inst: e
		}), t;
		t.value = c ? c.alloc(e, t, {}, n) : {};
		let l = [], u = s.shape, d = n?.abortEarly, f = t.issues.length;
		for (let e of s.allKeys) {
			if (d && t.issues.length !== f) {
				if (Vt(t, f)) break;
				f = t.issues.length;
			}
			if (e === "__proto__") continue;
			let i = u[e], a = i._zod.optin, o = i._zod.optout, s = i._zod.run({
				value: r[e],
				issues: []
			}, n);
			s instanceof Promise ? l.push(s.then((n) => Wi(n, t, e, r, a, o))) : Wi(s, t, e, r, a, o);
		}
		return o ? qi(l, r, t, n, i.value, e, d === !0) : l.length ? Promise.all(l).then(() => t) : t;
	};
}), Yi = /*@__PURE__*/ V("$ZodObjectJIT", (e, t) => {
	Ji.init(e, t);
	let n = e._zod.parse, r = ot(() => Ki(t)), i = vn.memoizer, a = (t) => {
		let n = r.value, a = n.symbolKeys, o = new Gr(["payload", "ctx"], {
			shape: t,
			inst: e,
			memo: i,
			syms: a
		}), s = (e) => `shape[${e}]._zod.run({ value: input[${e}], issues: [] }, ctx)`, c = (e, t) => `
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
		o.write("const input = payload.value;");
		let l = Object.create(null), u = 0;
		for (let e of n.allKeys) l[e] = `key_${u++}`;
		o.write(i ? "const newResult = memo.alloc(inst, payload, {}, ctx);" : "const newResult = {};");
		for (let e of n.allKeys) {
			if (e === "__proto__") continue;
			let n = l[e], r = typeof e == "symbol" ? `syms[${a.indexOf(e)}]` : vt(e), i = `${r} in input`, u = t[e], d = u?._zod?.optin, f = d !== void 0, p = u?._zod?.optout === "optional";
			if (o.write(`const ${n} = ${s(r)};`), f && p) {
				let e = d === "optional" ? `${n}_present` : `${n}.value !== undefined || ${n}_present`;
				o.write(`
        const ${n}_present = ${i};
        if (!${n}.issues.length || ${n}_present) {
          if (${n}.issues.length) {${c(n, r)}
          }

          if (${e}) {
            newResult[${r}] = ${n}.value;
          }
        }

      `);
			} else f ? (o.write(`
        if (${n}.issues.length) {${c(n, r)}
        }
      `), d === "defaulted" ? o.write(`newResult[${r}] = ${n}.value;`) : o.write(`
        if (${n}.value !== undefined || ${i}) {
          newResult[${r}] = ${n}.value;
        }
      `)) : o.write(`
        const ${n}_present = ${i};
        if (${n}.issues.length) {${c(n, r)}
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
		return o.write("payload.value = newResult;"), o.write("return payload;"), o.compile();
	}, o, s = xt, c = !vn.jitless, l = c && St.value, u = t.catchall, d;
	e._zod.parse = (i, f) => {
		d ??= r.value;
		let p = i.value;
		return s(p) ? c && l && f?.async === !1 && f.jitless !== !0 ? (o ||= a(t.shape), i = o(i, f), u ? qi([], p, i, f, d, e, f?.abortEarly === !0) : i) : n(i, f) : (i.issues.push({
			expected: "object",
			code: "invalid_type",
			input: p,
			inst: e
		}), i);
	};
});
function Xi(e, t, n, r) {
	for (let n of e) if (n.issues.length === 0) return t.value = n.value, t;
	let i = e.filter((e) => !Vt(e));
	return i.length === 1 ? (t.value = i[0].value, i[0]) : (t.issues.push({
		code: "invalid_union",
		input: t.value,
		inst: n,
		errors: e.map((e) => e.issues.map((e) => qt(e, r, yn())))
	}), t);
}
var Zi = /*@__PURE__*/ V("$ZodUnion", (e, t) => {
	H.init(e, t), B(e, "optin", (e) => e.def.options.some((e) => e._zod.optin === "defaulted") ? "defaulted" : e.def.options.some((e) => e._zod.optin !== void 0) ? "optional" : void 0), B(e, "optout", (e) => e.def.options.some((e) => e._zod.optout === "optional") ? "optional" : void 0), B(e, "values", (e) => {
		if (e.def.options.every((e) => e._zod.values)) return new Set(e.def.options.flatMap((e) => Array.from(e._zod.values)));
	}), B(e, "pattern", (e) => {
		if (e.def.options.every((e) => e._zod.pattern)) {
			let t = e.def.options.map((e) => e._zod.pattern);
			return RegExp(`^(${t.map((e) => ct(e.source)).join("|")})$`);
		}
	});
	let n = t.options.length === 1 ? t.options[0]._zod.run : null;
	e._zod.parse = (r, i) => {
		if (n) return n(r, i);
		let a = !1, o = [];
		for (let e of t.options) {
			let t = e._zod.run({
				value: r.value,
				issues: []
			}, i);
			if (t instanceof Promise) o.push(t), a = !0;
			else {
				if (t.issues.length === 0) return t;
				o.push(t);
			}
		}
		return a ? Promise.all(o).then((t) => Xi(t, r, e, i)) : Xi(o, r, e, i);
	};
});
function Qi(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e.options) {
		let r = n._zod.propValues?.[e.discriminator];
		if (!r || r.size === 0) throw Error(`Invalid discriminated union option at index "${e.options.indexOf(n)}"`);
		for (let e of r) if (t.has(e)) {
			if (e !== void 0) throw Error(`Duplicate discriminator value "${String(e)}"`);
			t.set(e, null);
		} else t.set(e, n);
	}
	return t;
}
var $i = /*@__PURE__*/ V("$ZodDiscriminatedUnion", (e, t) => {
	t.inclusive = !1, Zi.init(e, t);
	let n = e._zod.parse;
	B(e, "propValues", (e) => {
		let t = {}, n = 0;
		for (let r of e.def.options) {
			let i = r._zod.propValues;
			if (!i || Object.keys(i).length === 0) throw Error(`Invalid discriminated union option at index "${e.def.options.indexOf(r)}"`);
			i[e.def.discriminator]?.has(void 0) && n++;
			for (let [e, n] of Object.entries(i)) {
				Object.prototype.hasOwnProperty.call(t, e) || ut(t, e, /* @__PURE__ */ new Set());
				for (let r of n) t[e].add(r);
			}
		}
		return !e.def.unionFallback && n > 1 && t[e.def.discriminator]?.delete(void 0), t;
	}), t.options.forEach((e, n) => {
		let r = dt(e._zod.def);
		if (r && !Object.prototype.hasOwnProperty.call(r, t.discriminator)) throw Error(`Invalid discriminated union option at index "${n}"`);
	});
	let r = ot(() => Qi(t));
	e._zod.parse = (i, a) => {
		let o = i.value;
		if (!xt(o)) return i.issues.push({
			code: "invalid_type",
			expected: "object",
			input: o,
			inst: e
		}), i;
		let s = o?.[t.discriminator], c = r.value.get(s);
		return c && (s !== void 0 || a.direction !== "backward") ? c._zod.run(i, a) : t.unionFallback || a.direction === "backward" ? n(i, a) : (i.issues.push({
			code: "invalid_union",
			errors: [],
			note: "No matching discriminator",
			discriminator: t.discriminator,
			options: Array.from(r.value.keys()).filter((e) => r.value.get(e) !== null),
			input: o,
			path: [t.discriminator],
			inst: e
		}), i);
	};
}), ea = /*@__PURE__*/ V("$ZodIntersection", (e, t) => {
	H.init(e, t), e._zod.parse = (e, n) => {
		let r = e.value, i = t.left._zod.run({
			value: r,
			issues: []
		}, n), a = t.right._zod.run({
			value: r,
			issues: []
		}, n);
		return i instanceof Promise || a instanceof Promise ? Promise.all([i, a]).then(([t, n]) => na(e, t, n)) : na(e, i, a);
	};
});
function ta(e, t) {
	if (e === t || e instanceof Date && t instanceof Date && +e == +t) return {
		valid: !0,
		data: e
	};
	if (Ct(e) && Ct(t)) {
		let n = Object.keys(t), r = Object.keys(e).filter((e) => n.indexOf(e) !== -1), i = {
			...e,
			...t
		};
		Object.prototype.hasOwnProperty.call(i, "__proto__") && delete i.__proto__;
		for (let n of r) {
			if (n === "__proto__") continue;
			let r = ta(e[n], t[n]);
			if (!r.valid) return {
				valid: !1,
				mergeErrorPath: [n, ...r.mergeErrorPath]
			};
			i[n] = r.data;
		}
		return {
			valid: !0,
			data: i
		};
	}
	if (Array.isArray(e) && Array.isArray(t)) {
		if (e.length !== t.length) return {
			valid: !1,
			mergeErrorPath: []
		};
		let n = [];
		for (let r = 0; r < e.length; r++) {
			let i = e[r], a = t[r], o = ta(i, a);
			if (!o.valid) return {
				valid: !1,
				mergeErrorPath: [r, ...o.mergeErrorPath]
			};
			n.push(o.data);
		}
		return {
			valid: !0,
			data: n
		};
	}
	return {
		valid: !1,
		mergeErrorPath: []
	};
}
function na(e, t, n) {
	let r = /* @__PURE__ */ new Map(), i, a = /* @__PURE__ */ new Map(), o = (e, t) => {
		let n;
		if (e.code === "unrecognized_keys" && !e.path?.length) i ??= e, n = e.keys;
		else if (e.code === "invalid_key" && e.origin === "record" && e.path?.length === 1) {
			let t = String(e.path[0]);
			a.has(t) || a.set(t, e), n = [t];
		} else return !1;
		for (let e of n) r.has(e) || r.set(e, {}), r.get(e)[t] = !0;
		return !0;
	};
	for (let n of t.issues) o(n, "l") || e.issues.push(n);
	for (let t of n.issues) o(t, "r") || e.issues.push(t);
	let s = [...r].filter(([, e]) => e.l && e.r).map(([e]) => e);
	if (s.length) {
		let t = i ? s.filter((e) => i.keys.includes(e)) : [];
		t.length && e.issues.push({
			...i,
			keys: t
		});
		for (let n of s) !t.includes(n) && a.has(n) && e.issues.push(a.get(n));
	}
	let c = ta(t.value, n.value);
	if (!c.valid) {
		if (Vt(e)) return e;
		throw Error(`Unmergable intersection. Error path: ${JSON.stringify(c.mergeErrorPath)}`);
	}
	return e.value = c.data, e;
}
var ra = /*@__PURE__*/ V("$ZodTuple", (e, t) => {
	H.init(e, t);
	let n = t.items, r = vn.memoizer;
	r?.attach(e), e._zod.parse = (i, a) => {
		let o = i.value;
		if (!Array.isArray(o)) return i.issues.push({
			input: o,
			inst: e,
			expected: "tuple",
			code: "invalid_type"
		}), i;
		i.value = r ? r.alloc(e, i, [], a) : [];
		let s = [], c = ia(n, "optin"), l = ia(n, "optout");
		if (!t.rest) {
			if (o.length < c) return i.issues.push({
				code: "too_small",
				minimum: c,
				inclusive: !0,
				input: o,
				inst: e,
				origin: "array"
			}), i;
			o.length > n.length && i.issues.push({
				code: "too_big",
				maximum: n.length,
				inclusive: !0,
				input: o,
				inst: e,
				origin: "array"
			});
		}
		let u = Array(n.length), d = t.rest ? a?.abortEarly : void 0, f = !1;
		for (let e = 0; e < n.length; e++) {
			let t = n[e]._zod.run({
				value: o[e],
				issues: []
			}, a);
			t instanceof Promise ? s.push(t.then((t) => {
				u[e] = t;
			})) : (u[e] = t, d && !f && t.issues.length && (f = Vt(t)));
		}
		if (t.rest && !f) {
			let e = n.length - 1, r = o.slice(n.length), c = i.issues.length;
			for (let n of r) {
				if (d && i.issues.length !== c) {
					if (Vt(i, c)) break;
					c = i.issues.length;
				}
				e++;
				let r = t.rest._zod.run({
					value: n,
					issues: []
				}, a);
				r instanceof Promise ? s.push(r.then((t) => aa(t, i, e))) : aa(r, i, e);
			}
		}
		return s.length ? Promise.all(s).then(() => oa(u, i, n, o, l)) : oa(u, i, n, o, l);
	};
});
function ia(e, t) {
	for (let n = e.length - 1; n >= 0; n--) if (!(t === "optin" ? e[n]._zod.optin !== void 0 : e[n]._zod.optout === "optional")) return n + 1;
	return 0;
}
function aa(e, t, n) {
	e.issues.length && t.issues.push(...Ut(n, e.issues)), t.value[n] = e.value;
}
function oa(e, t, n, r, i) {
	for (let a = 0; a < n.length; a++) {
		let o = e[a], s = a < r.length;
		if (!s && a >= i && n[a]._zod.optin === "optional") {
			t.value.length = a;
			break;
		}
		if (o.issues.length) {
			if (!s && a >= i) {
				t.value.length = a;
				break;
			}
			t.issues.push(...Ut(a, o.issues));
		}
		t.value[a] = o.value;
	}
	for (let e = t.value.length - 1; e >= r.length && n[e]._zod.optout === "optional" && t.value[e] === void 0; e--) t.value.length = e;
	return t;
}
var sa = /*@__PURE__*/ V("$ZodRecord", (e, t) => {
	H.init(e, t);
	let n = vn.memoizer;
	n?.attach(e), e._zod.parse = (r, i) => {
		let a = r.value;
		if (!Ct(a)) return r.issues.push({
			expected: "record",
			code: "invalid_type",
			input: a,
			inst: e
		}), r;
		let o = [], s = t.keyType._zod.values;
		if (s && !t.partial) {
			r.value = n ? n.alloc(e, r, {}, i) : {};
			let c = /* @__PURE__ */ new Set();
			for (let n of s) if (typeof n == "string" || typeof n == "number" || typeof n == "symbol") {
				if (c.add(typeof n == "number" ? n.toString() : n), n === "__proto__") continue;
				let s = t.keyType._zod.run({
					value: n,
					issues: []
				}, i);
				if (s instanceof Promise) throw Error("Async schemas not supported in object keys currently");
				if (s.issues.length) {
					r.issues.push({
						code: "invalid_key",
						origin: "record",
						issues: s.issues.map((e) => qt(e, i, yn())),
						input: n,
						path: [n],
						inst: e
					});
					continue;
				}
				let l = s.value;
				if (l === "__proto__") continue;
				let u = t.valueType._zod.run({
					value: a[n],
					issues: []
				}, i);
				u instanceof Promise ? o.push(u.then((e) => {
					e.issues.length && r.issues.push(...Ut(n, e.issues)), r.value[l] = e.value;
				})) : (u.issues.length && r.issues.push(...Ut(n, u.issues)), r.value[l] = u.value);
			}
			let l;
			for (let e in a) if (!c.has(e)) {
				if (t.mode === "loose") {
					if (e === "__proto__") continue;
					r.value[e] = a[e];
				} else l ??= [], l.push(e);
			}
			l && l.length > 0 && r.issues.push({
				code: "unrecognized_keys",
				input: a,
				inst: e,
				keys: l,
				continue: !0
			});
		} else {
			r.value = n ? n.alloc(e, r, {}, i) : {};
			let c;
			for (let n of Reflect.ownKeys(a)) {
				if (n === "__proto__" || !Object.prototype.propertyIsEnumerable.call(a, n)) continue;
				let l = t.keyType._zod.run({
					value: n,
					issues: []
				}, i);
				if (l instanceof Promise) throw Error("Async schemas not supported in object keys currently");
				if (typeof n == "string" && Cr.test(n) && l.issues.length) {
					let e = t.keyType._zod.run({
						value: Number(n),
						issues: []
					}, i);
					if (e instanceof Promise) throw Error("Async schemas not supported in object keys currently");
					e.issues.length === 0 && (l = e);
				}
				if (l.issues.length) {
					t.mode === "loose" ? r.value[n] = a[n] : s ? (c ??= [], c.push(n)) : r.issues.push({
						code: "invalid_key",
						origin: "record",
						issues: l.issues.map((e) => qt(e, i, yn())),
						input: n,
						path: [n],
						inst: e
					});
					continue;
				}
				let u = l.value;
				if (u === "__proto__") continue;
				let d = t.valueType._zod.run({
					value: a[n],
					issues: []
				}, i);
				d instanceof Promise ? o.push(d.then((e) => {
					e.issues.length && r.issues.push(...Ut(n, e.issues)), r.value[u] = e.value;
				})) : (d.issues.length && r.issues.push(...Ut(n, d.issues)), r.value[u] = d.value);
			}
			c && c.length > 0 && r.issues.push({
				code: "unrecognized_keys",
				input: a,
				inst: e,
				keys: c,
				continue: !0
			});
		}
		return o.length ? Promise.all(o).then(() => r) : r;
	};
}), ca = /*@__PURE__*/ V("$ZodEnum", (e, t) => {
	H.init(e, t);
	let n = nt(t.entries), r = new Set(n);
	e._zod.values = r, B(e, "pattern", (e) => {
		let t = nt(e.def.entries).filter((e) => Tt.has(typeof e));
		return RegExp(t.length ? `^(${t.map((e) => Et(e.toString())).join("|")})$` : "^[^\\s\\S]$");
	}), e._zod.parse = (t, i) => {
		let a = t.value;
		return r.has(a) || t.issues.push({
			code: "invalid_value",
			values: n,
			input: a,
			inst: e
		}), t;
	};
}), la = /*@__PURE__*/ V("$ZodLiteral", (e, t) => {
	H.init(e, t);
	let n = new Set(t.values);
	e._zod.values = n, B(e, "pattern", (e) => {
		let t = e.def.values;
		return RegExp(t.length ? `^(${t.map((e) => typeof e == "string" ? Et(e) : e ? Et(e.toString()) : String(e)).join("|")})$` : "^[^\\s\\S]$");
	}), e._zod.parse = (r, i) => {
		let a = r.value;
		return n.has(a) || r.issues.push({
			code: "invalid_value",
			values: t.values,
			input: a,
			inst: e
		}), r;
	};
}), ua = /*@__PURE__*/ V("$ZodTransform", (e, t) => {
	H.init(e, t), e._zod.optin = "optional", vn.memoizer?.guard(e), e._zod.parse = (n, r) => {
		if (r.direction === "backward") throw new _n(e.constructor.name);
		let i = t.transform(n.value, n);
		if (r.async) return (i instanceof Promise ? i : Promise.resolve(i)).then((e) => (n.value = e, n));
		if (i instanceof Promise) throw new gn();
		return n.value = i, n;
	};
});
function da(e, t) {
	return e.value = t.issues.length ? void 0 : t.value, e;
}
var fa = /*@__PURE__*/ V("$ZodOptional", (e, t) => {
	H.init(e, t), B(e, "optin", (e) => e.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional"), e._zod.optout = "optional", B(e, "values", (e) => {
		let t = e.def.innerType._zod.values;
		return t ? /* @__PURE__ */ new Set([...t, void 0]) : void 0;
	}), B(e, "pattern", (e) => {
		let t = e.def.innerType._zod.pattern;
		return t ? RegExp(`^(${ct(t.source)})?$`) : void 0;
	}), e._zod.parse = (e, n) => {
		if (e.value === void 0) {
			if (t.innerType._zod.optin !== "defaulted") return e;
			let r = t.innerType._zod.run({
				value: e.value,
				issues: []
			}, n);
			return r instanceof Promise ? r.then((t) => da(e, t)) : da(e, r);
		}
		return t.innerType._zod.run(e, n);
	};
}), pa = /*@__PURE__*/ V("$ZodExactOptional", (e, t) => {
	fa.init(e, t), B(e, "values", (e) => e.def.innerType._zod.values), B(e, "pattern", (e) => e.def.innerType._zod.pattern), e._zod.parse = (e, n) => t.innerType._zod.run(e, n);
}), ma = /*@__PURE__*/ V("$ZodNullable", (e, t) => {
	H.init(e, t), B(e, "optin", (e) => e.def.innerType._zod.optin), B(e, "optout", (e) => e.def.innerType._zod.optout), B(e, "pattern", (e) => {
		let t = e.def.innerType._zod.pattern;
		return t ? RegExp(`^(${ct(t.source)}|null)$`) : void 0;
	}), B(e, "values", (e) => e.def.innerType._zod.values ? /* @__PURE__ */ new Set([...e.def.innerType._zod.values, null]) : void 0), e._zod.parse = (e, n) => e.value === null ? e : t.innerType._zod.run(e, n);
}), ha = /*@__PURE__*/ V("$ZodDefault", (e, t) => {
	H.init(e, t), e._zod.optin = "defaulted", B(e, "values", (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => {
		if (n.direction === "backward") return t.innerType._zod.run(e, n);
		if (e.value === void 0) return e.value = t.defaultValue, e;
		let r = t.innerType._zod.run(e, n);
		return r instanceof Promise ? r.then((e) => ga(e, t)) : ga(r, t);
	};
});
function ga(e, t) {
	return e.value === void 0 && (e.value = t.defaultValue), e;
}
var _a = /*@__PURE__*/ V("$ZodPrefault", (e, t) => {
	H.init(e, t), e._zod.optin = "defaulted", B(e, "values", (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => (n.direction === "backward" || e.value === void 0 && (e.value = t.defaultValue), t.innerType._zod.run(e, n));
}), va = /*@__PURE__*/ V("$ZodNonOptional", (e, t) => {
	H.init(e, t), B(e, "values", (e) => {
		let t = e.def.innerType._zod.values;
		return t ? new Set([...t].filter((e) => e !== void 0)) : void 0;
	}), e._zod.parse = (n, r) => {
		let i = t.innerType._zod.run(n, r);
		return i instanceof Promise ? i.then((t) => ya(t, e)) : ya(i, e);
	};
});
function ya(e, t) {
	return !e.issues.length && e.value === void 0 && e.issues.push({
		code: "invalid_type",
		expected: "nonoptional",
		input: e.value,
		inst: t
	}), e;
}
function ba(e, t, n, r) {
	return t.issues.length ? (e.value = n.catchValue({
		...t,
		value: e.value,
		error: { issues: t.issues.map((e) => qt(e, r, yn())) },
		input: e.value
	}), e) : (e.value = t.value, t.memo && (e.memo = !0), e);
}
var xa = /*@__PURE__*/ V("$ZodCatch", (e, t) => {
	H.init(e, t), B(e, "optin", (e) => e.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional"), B(e, "optout", (e) => e.def.innerType._zod.optout), B(e, "values", (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => {
		if (n.direction === "backward") return t.innerType._zod.run(e, n);
		let r = t.innerType._zod.run({
			value: e.value,
			issues: []
		}, n);
		return r instanceof Promise ? r.then((r) => ba(e, r, t, n)) : ba(e, r, t, n);
	};
}), Sa = /*@__PURE__*/ V("$ZodPipe", (e, t) => {
	H.init(e, t), B(e, "values", (e) => e.def.in._zod.values), B(e, "optin", (e) => e.def.in._zod.optin), B(e, "optout", (e) => e.def.out._zod.optout), B(e, "propValues", (e) => e.def.in._zod.propValues), e._zod.parse = (e, n) => {
		if (n.direction === "backward") {
			let r = t.out._zod.run(e, n);
			return r instanceof Promise ? r.then((e) => Ca(e, t.in, n)) : Ca(r, t.in, n);
		}
		let r = t.in._zod.run(e, n);
		return r instanceof Promise ? r.then((e) => Ca(e, t.out, n)) : Ca(r, t.out, n);
	};
});
function Ca(e, t, n) {
	return e.issues.some((e) => e.code !== "unrecognized_keys") ? (e.aborted = !0, e) : t._zod.run({
		value: e.value,
		issues: e.issues
	}, n);
}
var wa = /*@__PURE__*/ V("$ZodReadonly", (e, t) => {
	H.init(e, t), B(e, "propValues", (e) => e.def.innerType._zod.propValues), B(e, "values", (e) => e.def.innerType._zod.values), B(e, "optin", (e) => e.def.innerType?._zod?.optin), B(e, "optout", (e) => e.def.innerType?._zod?.optout), e._zod.parse = (e, n) => {
		if (n.direction === "backward") return t.innerType._zod.run(e, n);
		let r = t.innerType._zod.run(e, n);
		return r instanceof Promise ? r.then(Ta) : Ta(r);
	};
});
function Ta(e) {
	return e.memo || (e.value = Object.freeze(e.value)), e;
}
var Ea = /*@__PURE__*/ V("$ZodCustom", (e, t) => {
	Dr.init(e, t), H.init(e, t), e._zod.parse = (e, t) => e, e._zod.check = (n) => {
		let r = n.value, i = t.fn(r);
		if (i instanceof Promise) return i.then((t) => Da(t, n, r, e));
		Da(i, n, r, e);
	};
});
function Da(e, t, n, r) {
	if (!e) {
		let e = {
			code: "custom",
			input: n,
			inst: r,
			path: [...r._zod.def.path ?? []],
			continue: !r._zod.def.abort
		};
		r._zod.def.params && (e.params = r._zod.def.params), t.issues.push(Qt(e));
	}
}
// node_modules/zod/v4/core/memoizer.js
var Oa = class extends Error {
	constructor() {
		super("Cannot parse a reference cycle that closes through a transform"), this.name = "ZodCyclicError";
	}
}, ka = "~memo", Aa = [];
function ja(e) {
	return typeof e == "object" && !!e;
}
function Ma(e) {
	return e.map((e) => e.path ? {
		...e,
		path: e.path.slice()
	} : { ...e });
}
var Na = /*@__PURE__*/ new WeakMap(), Pa = 0, Fa = 1, Ia = 2;
function La(e, t, n) {
	let r = Na.get(e);
	if (r !== void 0) return r ? Ia : Pa;
	if (t.has(e)) return Ia;
	t.add(e);
	let i = Pa, a = (e) => {
		if (i !== Ia && e?._zod) {
			let r = La(e, t, n);
			r > i && (i = r);
		}
	}, o = (e, r) => {
		let i = Pa;
		for (let a of Reflect.ownKeys(e)) {
			let o = Object.getOwnPropertyDescriptor(e, a);
			if (r && !o.enumerable) continue;
			let s = o.get ? Fa : o.value?._zod ? La(o.value, t, n) : Pa;
			s > i && (i = s);
		}
		return i;
	}, s = (e) => {
		e > i && (i = e);
	}, c = e._zod.def;
	switch (c.type) {
		case "object": {
			let e = dt(c);
			s(e ? o(e, !0) : Fa), a(c.catchall);
			break;
		}
		case "array":
			a(c.element);
			break;
		case "tuple":
			for (let e of c.items) a(e);
			a(c.rest);
			break;
		case "record":
		case "map":
			a(c.keyType), a(c.valueType);
			break;
		case "set":
			a(c.valueType);
			break;
		case "union":
			for (let e of c.options) a(e);
			break;
		case "intersection":
			a(c.left), a(c.right);
			break;
		case "optional":
		case "nullable":
		case "default":
		case "prefault":
		case "catch":
		case "readonly":
		case "nonoptional":
		case "promise":
		case "success":
			a(c.innerType);
			break;
		case "pipe":
			a(c.in), a(c.out);
			break;
		case "function":
			a(c.input), a(c.output);
			break;
		case "lazy": {
			let r = c._cachedInner ?? (n ? e._zod.innerType : void 0);
			s(r ? La(r, t, !1) : Fa);
			break;
		}
		case "template_literal":
		case "string":
		case "number":
		case "int":
		case "boolean":
		case "bigint":
		case "symbol":
		case "undefined":
		case "null":
		case "void":
		case "never":
		case "any":
		case "unknown":
		case "date":
		case "nan":
		case "enum":
		case "literal":
		case "file":
		case "transform":
		case "custom": break;
		default: for (let e in c) {
			let t = Object.getOwnPropertyDescriptor(c, e);
			if (!t || t.get) continue;
			let n = t.value;
			if (n && typeof n == "object") {
				if (n._zod) a(n);
				else if (Array.isArray(n)) for (let e of n) a(e);
			}
		}
	}
	return t.delete(e), Ra(e, i);
}
function Ra(e, t) {
	return t !== Fa && Na.set(e, t === Ia), t;
}
function za(e, t) {
	let n = e.buckets.get(t);
	return n || (n = /* @__PURE__ */ new WeakMap(), e.buckets.set(t, n)), n;
}
var Ba, Va = [], Ha = {
	alloc(e, t, n) {
		let r = Ba;
		if (!r) return n;
		Ba = void 0;
		let i = {
			value: n,
			issues: null
		};
		return r.set(t.value, i), Va.push(i), n;
	},
	guard(e) {
		var t;
		(t = e._zod).deferred ?? (t.deferred = []), e._zod.deferred.push(() => {
			let t = e._zod.parse, n = (e, n) => {
				if (n.direction !== "backward" && Wa(n, e.value)) throw new Oa();
				return t(e, n);
			};
			e._zod.parse = n, e._zod.run === t && (e._zod.run = n);
		});
	},
	attach(e) {
		var t;
		let n, r = !1, i, a;
		(t = e._zod).deferred ?? (t.deferred = []), e._zod.deferred.push(() => {
			let t = e._zod.parse, o = (s, c) => {
				if (n === void 0) {
					let i = La(e, /* @__PURE__ */ new Set(), !1);
					if (i === Pa) return e._zod.parse = t, e._zod.run === o && (e._zod.run = t), t(s, c);
					i === Ia || r ? n = !0 : r = !0;
				}
				let l = s.value;
				if (!ja(l)) return t(s, c);
				let u = c[ka];
				u || (u = {
					buckets: /* @__PURE__ */ new WeakMap(),
					backEdges: void 0
				}, c[ka] = u);
				let d;
				i === c ? d = a : (d = za(u, e), i = c, a = d);
				let f = d.get(l);
				if (f) return s.value = f.value, f.issues ? f.issues.length && s.issues.push(...Ma(f.issues)) : (s.memo = !0, u.backEdges ?? (u.backEdges = /* @__PURE__ */ new WeakSet()), u.backEdges.add(f.value)), s;
				Ba = d;
				let p = Va.length, m = t(s, c);
				Ba = void 0;
				let h = Va.length > p ? Va.pop() : void 0;
				return m instanceof Promise ? m.then((e) => (h && (h.issues = e.issues.length ? Ma(e.issues) : Aa), e)) : (h && (h.issues = m.issues.length ? Ma(m.issues) : Aa), m);
			};
			e._zod.parse = o, e._zod.run === t && (e._zod.run = o);
		});
	}
};
function Ua() {
	return Ha;
}
function Wa(e, t) {
	let n = e[ka]?.backEdges;
	return n !== void 0 && ja(t) && n.has(t);
}
// node_modules/zod/v4/locales/en.js
var Ga = () => {
	let e = {
		string: {
			unit: "characters",
			verb: "to have"
		},
		file: {
			unit: "bytes",
			verb: "to have"
		},
		array: {
			unit: "items",
			verb: "to have"
		},
		set: {
			unit: "items",
			verb: "to have"
		},
		map: {
			unit: "entries",
			verb: "to have"
		}
	};
	function t(t) {
		return e[t] ?? null;
	}
	let n = {
		regex: "input",
		email: "email address",
		url: "URL",
		emoji: "emoji",
		uuid: "UUID",
		uuidv4: "UUIDv4",
		uuidv6: "UUIDv6",
		nanoid: "nanoid",
		guid: "GUID",
		cuid: "cuid",
		cuid2: "cuid2",
		ulid: "ULID",
		xid: "XID",
		ksuid: "KSUID",
		datetime: "ISO datetime",
		date: "ISO date",
		time: "ISO time",
		duration: "ISO duration",
		ipv4: "IPv4 address",
		ipv6: "IPv6 address",
		mac: "MAC address",
		cidrv4: "IPv4 range",
		cidrv6: "IPv6 range",
		base64: "base64-encoded string",
		base64url: "base64url-encoded string",
		json_string: "JSON string",
		e164: "E.164 number",
		currency_code: "currency code",
		credit_card: "credit card number",
		iban: "IBAN",
		jwt: "JWT",
		template_literal: "input"
	}, r = { nan: "NaN" };
	function i(e, t) {
		return e === "number" && typeof t == "number" && !Number.isFinite(t) ? String(t) : r[e] ?? e;
	}
	return (e) => {
		switch (e.code) {
			case "invalid_type": return `Invalid input: expected ${i(e.expected)}, received ${i(Zt(e.input), e.input)}`;
			case "invalid_value": return e.values.length === 1 ? `Invalid input: expected ${Ot(e.values[0])}` : `Invalid option: expected one of ${rt(e.values, "|")}`;
			case "too_big": {
				let n = e.exact ? "exactly " : e.inclusive ? "<=" : "<", r = t(e.origin);
				return r ? `Too big: expected ${e.origin ?? "value"} to have ${n}${e.maximum.toString()} ${r.unit ?? "elements"}` : `Too big: expected ${e.origin ?? "value"} to be ${n}${e.maximum.toString()}`;
			}
			case "too_small": {
				let n = e.exact ? "exactly " : e.inclusive ? ">=" : ">", r = t(e.origin);
				return r ? `Too small: expected ${e.origin} to have ${n}${e.minimum.toString()} ${r.unit}` : `Too small: expected ${e.origin} to be ${n}${e.minimum.toString()}`;
			}
			case "invalid_format": {
				let t = e;
				return t.format === "starts_with" ? `Invalid string: must start with "${t.prefix}"` : t.format === "ends_with" ? `Invalid string: must end with "${t.suffix}"` : t.format === "includes" ? `Invalid string: must include "${t.includes}"` : t.format === "regex" ? `Invalid string: must match pattern ${t.pattern}` : `Invalid ${n[t.format] ?? e.format}`;
			}
			case "not_multiple_of": return `Invalid number: must be a multiple of ${e.divisor}`;
			case "unrecognized_keys": return `Unrecognized key${e.keys.length > 1 ? "s" : ""}: ${rt(e.keys, ", ")}`;
			case "invalid_key": return `Invalid key in ${e.origin}`;
			case "invalid_union": return e.options && Array.isArray(e.options) && e.options.length > 0 ? `Invalid discriminator value. Expected ${e.options.map((e) => `'${e}'`).join(" | ")}` : e.inclusive === !1 ? "Invalid input: more than one option matched" : "Invalid input";
			case "invalid_element": return `Invalid value in ${e.origin}`;
			default: return "Invalid input";
		}
	};
};
function Ka() {
	return { localeError: Ga() };
}
// node_modules/zod/v4/core/registries.js
var qa, Ja = class {
	constructor() {
		this._map = /* @__PURE__ */ new WeakMap(), this._idmap = /* @__PURE__ */ new Map();
	}
	add(e, ...t) {
		let n = t[0];
		return this._map.set(e, n), n && typeof n == "object" && "id" in n && this._idmap.set(n.id, e), this;
	}
	clear() {
		return this._map = /* @__PURE__ */ new WeakMap(), this._idmap = /* @__PURE__ */ new Map(), this;
	}
	remove(e) {
		let t = this._map.get(e);
		return t && typeof t == "object" && "id" in t && this._idmap.delete(t.id), this._map.delete(e), this;
	}
	get(e) {
		let t = e._zod.parent;
		if (t) {
			let n = { ...this.get(t) ?? {} };
			delete n.id;
			let r = {
				...n,
				...this._map.get(e)
			};
			return Object.keys(r).length ? r : void 0;
		}
		return this._map.get(e);
	}
	has(e) {
		return this._map.has(e);
	}
};
function Ya() {
	return new Ja();
}
(qa = globalThis).__zod_globalRegistry ?? (qa.__zod_globalRegistry = Ya());
var Xa = globalThis.__zod_globalRegistry;
// node_modules/zod/v4/core/api.js
function Za(e) {
	return e.checks &&= [...e.checks], e;
}
// @__NO_SIDE_EFFECTS__
function Qa(e, t) {
	return new e(Za({
		type: "string",
		...z(t)
	}));
}
// @__NO_SIDE_EFFECTS__
function $a(e, t) {
	return new e({
		type: "string",
		format: "email",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function eo(e, t) {
	return new e({
		type: "string",
		format: "guid",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function to(e, t) {
	return new e({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function no(e, t) {
	return new e({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: !1,
		version: "v4",
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function ro(e, t) {
	return new e({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: !1,
		version: "v6",
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function io(e, t) {
	return new e({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: !1,
		version: "v7",
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function ao(e, t) {
	return new e({
		type: "string",
		format: "url",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function oo(e, t) {
	return new e({
		type: "string",
		format: "emoji",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function so(e, t) {
	return new e({
		type: "string",
		format: "nanoid",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function co(e, t) {
	return new e({
		type: "string",
		format: "cuid",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function lo(e, t) {
	return new e({
		type: "string",
		format: "cuid2",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function uo(e, t) {
	return new e({
		type: "string",
		format: "ulid",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function fo(e, t) {
	return new e({
		type: "string",
		format: "xid",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function po(e, t) {
	return new e({
		type: "string",
		format: "ksuid",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function mo(e, t) {
	return new e({
		type: "string",
		format: "ipv4",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function ho(e, t) {
	return new e({
		type: "string",
		format: "ipv6",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function go(e, t) {
	return new e({
		type: "string",
		format: "cidrv4",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function _o(e, t) {
	return new e({
		type: "string",
		format: "cidrv6",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function vo(e, t) {
	return new e({
		type: "string",
		format: "base64",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function yo(e, t) {
	return new e({
		type: "string",
		format: "base64url",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function bo(e, t) {
	return new e({
		type: "string",
		format: "e164",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function xo(e, t) {
	return new e({
		type: "string",
		format: "jwt",
		check: "string_format",
		abort: !1,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function So(e, t) {
	return new e({
		type: "string",
		format: "datetime",
		check: "string_format",
		offset: !1,
		local: !1,
		precision: null,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Co(e, t) {
	return new e({
		type: "string",
		format: "date",
		check: "string_format",
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function wo(e, t) {
	return new e({
		type: "string",
		format: "time",
		check: "string_format",
		precision: null,
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function To(e, t) {
	return new e({
		type: "string",
		format: "duration",
		check: "string_format",
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Eo(e, t) {
	return new e(Za({
		type: "number",
		checks: [],
		...z(t)
	}));
}
// @__NO_SIDE_EFFECTS__
function Do(e, t) {
	return new e({
		type: "number",
		check: "number_format",
		abort: !1,
		format: "safeint",
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Oo(e, t) {
	return new e({
		type: "boolean",
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function ko(e) {
	return new e({ type: "unknown" });
}
// @__NO_SIDE_EFFECTS__
function Ao(e, t) {
	return new e({
		type: "never",
		...z(t)
	});
}
// @__NO_SIDE_EFFECTS__
function jo(e, t) {
	return new Ar({
		check: "less_than",
		...z(t),
		value: e,
		inclusive: !1
	});
}
// @__NO_SIDE_EFFECTS__
function Mo(e, t) {
	return new Ar({
		check: "less_than",
		...z(t),
		value: e,
		inclusive: !0
	});
}
// @__NO_SIDE_EFFECTS__
function No(e, t) {
	return new jr({
		check: "greater_than",
		...z(t),
		value: e,
		inclusive: !1
	});
}
// @__NO_SIDE_EFFECTS__
function Po(e, t) {
	return new jr({
		check: "greater_than",
		...z(t),
		value: e,
		inclusive: !0
	});
}
// @__NO_SIDE_EFFECTS__
function Fo(e, t) {
	return new Mr({
		check: "multiple_of",
		...z(t),
		value: e
	});
}
// @__NO_SIDE_EFFECTS__
function Io(e, t) {
	return new Pr({
		check: "max_length",
		...z(t),
		maximum: e
	});
}
// @__NO_SIDE_EFFECTS__
function Lo(e, t) {
	return new Fr({
		check: "min_length",
		...z(t),
		minimum: e
	});
}
// @__NO_SIDE_EFFECTS__
function Ro(e, t) {
	return new Ir({
		check: "length_equals",
		...z(t),
		length: e
	});
}
// @__NO_SIDE_EFFECTS__
function zo(e, t) {
	return new Rr({
		check: "string_format",
		format: "regex",
		...z(t),
		pattern: e
	});
}
// @__NO_SIDE_EFFECTS__
function Bo(e) {
	return new zr({
		check: "string_format",
		format: "lowercase",
		...z(e)
	});
}
// @__NO_SIDE_EFFECTS__
function Vo(e) {
	return new Br({
		check: "string_format",
		format: "uppercase",
		...z(e)
	});
}
// @__NO_SIDE_EFFECTS__
function Ho(e, t) {
	return new Vr({
		check: "string_format",
		format: "includes",
		...z(t),
		includes: e
	});
}
// @__NO_SIDE_EFFECTS__
function Uo(e, t) {
	return new Hr({
		check: "string_format",
		format: "starts_with",
		...z(t),
		prefix: e
	});
}
// @__NO_SIDE_EFFECTS__
function Wo(e, t) {
	return new Ur({
		check: "string_format",
		format: "ends_with",
		...z(t),
		suffix: e
	});
}
// @__NO_SIDE_EFFECTS__
function Go(e) {
	return new Wr({
		check: "overwrite",
		tx: e
	});
}
// @__NO_SIDE_EFFECTS__
function Ko(e) {
	return /* @__PURE__ */ Go((t) => t.normalize(e));
}
// @__NO_SIDE_EFFECTS__
function qo() {
	return /* @__PURE__ */ Go((e) => e.trim());
}
// @__NO_SIDE_EFFECTS__
function Jo() {
	return /* @__PURE__ */ Go((e) => e.toLowerCase());
}
// @__NO_SIDE_EFFECTS__
function Yo() {
	return /* @__PURE__ */ Go((e) => e.toUpperCase());
}
// @__NO_SIDE_EFFECTS__
function Xo() {
	return /* @__PURE__ */ Go((e) => yt(e));
}
// @__NO_SIDE_EFFECTS__
function Zo(e, t, n) {
	return new e({
		type: "array",
		element: t,
		...z(n)
	});
}
// @__NO_SIDE_EFFECTS__
function Qo(e, t, n) {
	return new e({
		type: "custom",
		check: "custom",
		fn: t,
		...z(n)
	});
}
// @__NO_SIDE_EFFECTS__
function $o(e, t) {
	let n = /* @__PURE__ */ es((t) => (t.addIssue = (e) => {
		if (typeof e == "string") t.issues.push(Qt(e, t.value, n._zod.def));
		else {
			let r = e;
			r.fatal && (r.continue = !1), r.code ??= "custom", "input" in r || (r.input = t.value), r.inst ??= n, r.continue ??= !n._zod.def.abort, t.issues.push(Qt(r));
		}
	}, e(t.value, t)), t);
	return n;
}
// @__NO_SIDE_EFFECTS__
function es(e, t) {
	let n = new Dr({
		check: "custom",
		...z(t)
	});
	return n._zod.check = e, n;
}
// node_modules/zod/v4/core/to-json-schema.js
function ts(e, ...t) {
	for (let n of t) for (let t of Reflect.ownKeys(n)) Object.prototype.propertyIsEnumerable.call(n, t) && ut(e, t, n[t]);
	return e;
}
function ns(e) {
	let t = e?.target ?? "draft-2020-12";
	return t === "draft-4" && (t = "draft-04"), t === "draft-7" && (t = "draft-07"), {
		processors: e.processors ?? {},
		metadataRegistry: e?.metadata ?? Xa,
		target: t,
		unrepresentable: e?.unrepresentable ?? "throw",
		override: e?.override ?? (() => {}),
		io: e?.io ?? "output",
		counter: 0,
		seen: /* @__PURE__ */ new Map(),
		sharedDefsExtractedFor: void 0,
		sharedEmitDoneFor: void 0,
		cycles: e?.cycles ?? "ref",
		reused: e?.reused ?? "inline",
		intersections: [],
		deferred: [],
		external: e?.external ?? void 0
	};
}
function rs(e, t, n, r, i) {
	let a = typeof t.unrepresentable == "function" ? t.unrepresentable({
		zodSchema: e,
		path: r.path,
		message: i
	}) : t.unrepresentable;
	if (a === "any") return !1;
	if (a === void 0 || a === "throw") throw Error(i);
	return Object.assign(n, a), !0;
}
function is(e, t, n = {
	path: [],
	schemaPath: []
}) {
	var r;
	let i = e._zod.def, a = t.seen.get(e);
	if (a) return a.count++, n.schemaPath.includes(e) && (a.cycle = n.path), a.schema;
	let o = {
		schema: {},
		count: 1,
		cycle: void 0,
		path: n.path
	};
	t.seen.set(e, o), t.sharedDefsExtractedFor = void 0, t.sharedEmitDoneFor = void 0;
	let s = e._zod.toJSONSchema?.();
	if (s) o.schema = s;
	else {
		let r = {
			...n,
			schemaPath: [...n.schemaPath, e],
			path: n.path
		};
		if (e._zod.processJSONSchema) e._zod.processJSONSchema(t, o.schema, r);
		else {
			let n = o.schema, a = t.processors[i.type];
			if (!a) throw Error(`[toJSONSchema]: Non-representable type encountered: ${i.type}`);
			a(e, t, n, r);
		}
		let a = e._zod.parent;
		a && (o.ref ||= a, is(a, t, r), t.seen.get(a).isParent = !0);
	}
	let c = t.metadataRegistry.get(e);
	return c && ts(o.schema, c), t.io === "input" && ms(e) && (delete o.schema.examples, delete o.schema.default), t.io === "input" && "_prefault" in o.schema && ((r = o.schema).default ?? (r.default = o.schema._prefault)), delete o.schema._prefault, t.seen.get(e).schema;
}
function as(e) {
	return e.replace(/~/g, "~0").replace(/\//g, "~1");
}
function os(e, t) {
	let n = e.seen.get(t);
	if (!n) throw Error("Unprocessed schema. This is a bug in Zod.");
	if (e.external && e.sharedDefsExtractedFor === e.external) return;
	let r = /* @__PURE__ */ new Map();
	for (let t of e.seen.entries()) {
		let n = e.metadataRegistry.get(t[0])?.id;
		if (n) {
			let e = r.get(n);
			if (e && e !== t[0]) throw Error(`Duplicate schema id "${n}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);
			r.set(n, t[0]);
		}
	}
	let i = (t) => {
		let r = e.target === "draft-2020-12" ? "$defs" : "definitions";
		if (e.external) {
			let n = e.external.registry.get(t[0])?.id, i = e.external.uri ?? ((e) => e);
			if (n) return { ref: i(n) };
			let a = t[1].defId ?? t[1].schema.id ?? `schema${e.counter++}`;
			return t[1].defId = a, {
				defId: a,
				ref: `${i("__shared")}#/${r}/${as(a)}`
			};
		}
		let i = `#/${r}/`;
		if (t[1] === n && !t[1].schema.id) return { ref: "#" };
		let a = t[1].schema.id ?? `__schema${e.counter++}`;
		return {
			defId: a,
			ref: i + as(a)
		};
	}, a = (e) => {
		if (e[1].schema.$ref) return;
		let t = e[1], { ref: n, defId: r } = i(e);
		t.def = { ...t.schema }, r && (t.defId = r);
		let a = t.schema;
		for (let e in a) delete a[e];
		a.$ref = n;
	};
	if (e.cycles === "throw") for (let t of e.seen.entries()) {
		let e = t[1];
		if (e.cycle) throw Error(`Cycle detected: #/${e.cycle?.join("/")}/<root>

Set the \`cycles\` parameter to \`"ref"\` to resolve cyclical schemas with defs.`);
	}
	for (let n of e.seen.entries()) {
		let r = n[1];
		if (t === n[0]) a(n);
		else {
			if (e.external) {
				let r = e.external.registry.get(n[0])?.id;
				if (t !== n[0] && r) {
					a(n);
					continue;
				}
			}
			(e.metadataRegistry.get(n[0])?.id || r.cycle || r.count > 1 && e.reused === "ref") && a(n);
		}
	}
	e.external && (e.sharedDefsExtractedFor = e.external);
}
function ss(e) {
	let t = e.anyOf;
	if (!Array.isArray(t) || t.length === 0 || e.type !== void 0) return;
	let n = [];
	for (let e of t) {
		if (!e || typeof e != "object") return;
		ss(e);
		let t = Object.keys(e);
		if (t.length !== 1 || t[0] !== "type") return;
		let r = e.type;
		for (let e of Array.isArray(r) ? r : [r]) {
			if (typeof e != "string") return;
			n.includes(e) || n.push(e);
		}
	}
	delete e.anyOf, e.type = n.length === 1 ? n[0] : n;
}
var cs = /* @__PURE__ */ new Set([
	"type",
	"properties",
	"required",
	"additionalProperties"
]), ls = ["oneOf", "anyOf"];
function us(e) {
	let t = e.additionalProperties;
	return t === void 0 || t === !1 || typeof t != "object" || !t ? null : Object.keys(t).length ? t : null;
}
function ds(e) {
	let t = [];
	for (let n of e) {
		if (typeof n != "object" || n.type !== "object") return null;
		for (let e in n) if (!cs.has(e)) return null;
		t.push(n);
	}
	let n = {}, r = /* @__PURE__ */ new Set();
	for (let e of t) {
		for (let r in e.properties) {
			if (Object.prototype.hasOwnProperty.call(n, r)) continue;
			let e = [];
			for (let n of t) {
				let t = n.properties?.[r] ?? us(n);
				t != null && (e.some((e) => JSON.stringify(e) === JSON.stringify(t)) || e.push(t));
			}
			ut(n, r, e.length === 1 ? e[0] : ds(e) ?? { allOf: e });
		}
		for (let t of e.required ?? []) r.add(t);
	}
	let i = {
		type: "object",
		properties: n
	};
	if (r.size && (i.required = [...r]), t.every((e) => e.additionalProperties === !1)) i.additionalProperties = !1;
	else {
		let e = [];
		for (let n of t) {
			let t = us(n);
			t && !e.some((e) => JSON.stringify(e) === JSON.stringify(t)) && e.push(t);
		}
		e.length === 1 ? i.additionalProperties = e[0] : e.length > 1 && (i.additionalProperties = { allOf: e });
	}
	return i;
}
function fs(e) {
	let t = e.allOf;
	if (!Array.isArray(t) || t.length < 2) return;
	for (let t of cs) if (t in e) return;
	let n = t.filter((e) => ls.some((t) => Array.isArray(e[t]))), r = null;
	if (!n.length) r = ds(t);
	else {
		let e = n[0], i = ls.find((t) => Array.isArray(e[t]));
		if (Object.keys(e).length !== 1) return;
		let a = t.filter((t) => t !== e), o = e[i].map((e) => ds([...a, e]));
		if (o.some((e) => !e)) return;
		r = { [i]: o };
	}
	r && (delete e.allOf, ts(e, r));
}
function ps(e, t) {
	let n = e.seen.get(t);
	if (!n) throw Error("Unprocessed schema. This is a bug in Zod.");
	let r = (t) => {
		let n = e.seen.get(t);
		if (n.ref === null) return;
		let i = n.def ?? n.schema, a = { ...i }, o = n.ref;
		if (n.ref = null, o) {
			r(o);
			let n = e.seen.get(o), s = n.schema;
			if (s.$ref && (e.target === "draft-07" || e.target === "draft-04" || e.target === "openapi-3.0") ? (i.allOf = i.allOf ?? [], i.allOf.push(s)) : ts(i, s), ts(i, a), t._zod.parent === o) for (let e in i) e !== "$ref" && e !== "allOf" && (e in a || delete i[e]);
			if (s.$ref && n.def) for (let e in i) e !== "$ref" && e !== "allOf" && e in n.def && JSON.stringify(i[e]) === JSON.stringify(n.def[e]) && delete i[e];
		}
		let s = t._zod.parent;
		if (s && s !== o) {
			r(s);
			let t = e.seen.get(s);
			if (t?.schema.$ref && (i.$ref = t.schema.$ref, t.def)) for (let e in i) e !== "$ref" && e !== "allOf" && e in t.def && JSON.stringify(i[e]) === JSON.stringify(t.def[e]) && delete i[e];
		}
		e.override({
			zodSchema: t,
			jsonSchema: i,
			path: n.path ?? []
		});
	};
	if (!e.external || e.sharedEmitDoneFor !== e.external) {
		for (let t of [...e.seen.entries()].reverse()) r(t[0]);
		if (e.target !== "openapi-3.0") for (let t of e.seen.entries()) ss(t[1].def ?? t[1].schema);
		for (let t of e.deferred) t();
		if (e.intersections.length) {
			let t = /* @__PURE__ */ new Map();
			for (let n of e.seen.values()) for (let e of [n.schema, n.def]) {
				let n = e?.allOf;
				if (!Array.isArray(n)) continue;
				let r = t.get(n);
				r ? r.push(e) : t.set(n, [e]);
			}
			for (let n of e.intersections) for (let e of t.get(n) ?? []) fs(e);
		}
	}
	let i = {};
	if (e.target === "draft-2020-12" ? i.$schema = "https://json-schema.org/draft/2020-12/schema" : e.target === "draft-07" ? i.$schema = "http://json-schema.org/draft-07/schema#" : e.target === "draft-04" ? i.$schema = "http://json-schema.org/draft-04/schema#" : e.target, e.external?.uri) {
		let n = e.external.registry.get(t)?.id;
		if (!n) throw Error("Schema is missing an `id` property");
		i.$id = e.external.uri(n);
	}
	ts(i, n.defId ? n.schema : n.def ?? n.schema);
	let a = e.metadataRegistry.get(t)?.id;
	a !== void 0 && i.id === a && delete i.id;
	let o = e.external?.defs ?? {};
	if (!e.external || e.sharedEmitDoneFor !== e.external) for (let t of e.seen.entries()) {
		let e = t[1];
		e.def && e.defId && (e.def.id === e.defId && delete e.def.id, ut(o, e.defId, e.def));
	}
	e.external && (e.sharedEmitDoneFor = e.external), e.external || Object.keys(o).length > 0 && (e.target === "draft-2020-12" ? i.$defs = o : i.definitions = o);
	try {
		let n = JSON.parse(JSON.stringify(i));
		return Object.defineProperty(n, "~standard", {
			value: {
				...t["~standard"],
				jsonSchema: {
					input: gs(t, "input", e.processors),
					output: gs(t, "output", e.processors)
				}
			},
			enumerable: !1,
			writable: !1
		}), n;
	} catch {
		throw Error("Error converting schema to JSON.");
	}
}
function ms(e, t) {
	let n = t ?? { seen: /* @__PURE__ */ new Set() };
	if (n.seen.has(e)) return !1;
	n.seen.add(e);
	let r = e._zod.def;
	if (r.type === "transform") return !0;
	if (r.type === "array") return ms(r.element, n);
	if (r.type === "set") return ms(r.valueType, n);
	if (r.type === "lazy") return ms(r.getter(), n);
	if (r.type === "promise" || r.type === "optional" || r.type === "nonoptional" || r.type === "nullable" || r.type === "readonly" || r.type === "default" || r.type === "prefault" || r.type === "catch") return ms(r.innerType, n);
	if (r.type === "intersection") return ms(r.left, n) || ms(r.right, n);
	if (r.type === "record" || r.type === "map") return ms(r.keyType, n) || ms(r.valueType, n);
	if (r.type === "pipe") return e._zod.traits.has("$ZodCodec") ? !0 : ms(r.in, n) || ms(r.out, n);
	if (r.type === "object") {
		for (let e in r.shape) if (ms(r.shape[e], n)) return !0;
		return !1;
	}
	if (r.type === "union") {
		for (let e of r.options) if (ms(e, n)) return !0;
		return !1;
	}
	if (r.type === "tuple") {
		for (let e of r.items) if (ms(e, n)) return !0;
		return !!(r.rest && ms(r.rest, n));
	}
	return !1;
}
var hs = (e, t = {}) => (n) => {
	let r = ns({
		...n,
		processors: t
	});
	return is(e, r), os(r, e), ps(r, e);
}, gs = (e, t, n = {}) => (r) => {
	let { libraryOptions: i, target: a } = r ?? {}, o = ns({
		...i ?? {},
		target: a,
		io: t,
		processors: n
	});
	return is(e, o), os(o, e), ps(o, e);
}, _s = (e, t, n) => {
	(e[t] === void 0 || n > e[t]) && (e[t] = n);
}, vs = (e, t, n) => {
	(e[t] === void 0 || n < e[t]) && (e[t] = n);
}, ys = (e, t) => {
	_s(e, "minimum", t), vs(e, "maximum", t);
}, bs = (e, t) => {
	e.multipleOf ??= [], e.multipleOf.includes(t) || e.multipleOf.push(t);
}, xs = (e, t) => {
	e.patterns ??= /* @__PURE__ */ new Set(), e.patterns.add(t);
}, Ss = (e, t) => {
	e.mime = e.mime ? e.mime.filter((e) => t.includes(e)) : [...t];
}, Cs = (e, t) => {
	e.format = t, t.includes("int") && (e.isInt = !0);
}, ws = (e, t) => _s(e, "minimum", t.minimum), Ts = (e, t) => vs(e, "maximum", t.maximum), Es = (e) => (t, n) => {
	Cs(t, n.format);
	let [r, i] = e[n.format];
	_s(t, "minimum", r), vs(t, "maximum", i);
}, Ds = {
	greater_than: (e, t) => _s(e, t.inclusive ? "minimum" : "exclusiveMinimum", t.value),
	less_than: (e, t) => vs(e, t.inclusive ? "maximum" : "exclusiveMaximum", t.value),
	multiple_of: (e, t) => bs(e, t.value),
	number_format: Es(At),
	bigint_format: Es(jt),
	min_length: ws,
	max_length: Ts,
	length_equals: (e, t) => ys(e, t.length),
	min_size: ws,
	max_size: Ts,
	size_equals: (e, t) => ys(e, t.size),
	string_format: (e, t) => {
		Cs(e, t.format), t.pattern && xs(e, t.pattern), (t.format === "base64" || t.format === "base64url") && (e.contentEncoding = t.format), (t.local || t.precision === -1) && (e.laxFormat = !0);
	},
	mime_type: (e, t) => Ss(e, t.mime)
};
function Os(e) {
	let t = {}, n = e._zod.def, r = e._zod.traits.has("$ZodCheck") ? [e, ...n.checks ?? []] : n.checks ?? [];
	for (let e of r) Ds[e._zod.def.check]?.(t, e._zod.def);
	let i = e._zod.bag;
	i.minimum !== void 0 && _s(t, "minimum", i.minimum), i.exclusiveMinimum !== void 0 && _s(t, "exclusiveMinimum", i.exclusiveMinimum), i.maximum !== void 0 && vs(t, "maximum", i.maximum), i.exclusiveMaximum !== void 0 && vs(t, "exclusiveMaximum", i.exclusiveMaximum), i.multipleOf !== void 0 && bs(t, i.multipleOf), i.format !== void 0 && (t.format ??= i.format, i.format.includes("int") && (t.isInt = !0)), i.mime && Ss(t, i.mime);
	for (let e of i.patterns ?? []) xs(t, e);
	return t;
}
var ks = {
	guid: "uuid",
	url: "uri",
	datetime: "date-time",
	json_string: "json-string",
	regex: ""
}, As = /* @__PURE__ */ new Map([[Di, dr], [ki, fr]]), js = (e) => As.get(e) ?? e, Ms = (e, t, n, r) => {
	let i = n;
	i.type = "string";
	let { minimum: a, maximum: o, format: s, patterns: c, contentEncoding: l, laxFormat: u } = Os(e);
	if (typeof a == "number" && (i.minLength = a), typeof o == "number" && (i.maxLength = o), s && (i.format = ks[s] ?? s, i.format === "" && delete i.format, (s === "time" || u) && delete i.format), l && (i.contentEncoding = l), c && c.size > 0) {
		let e = [...c].map(js);
		e.length === 1 ? i.pattern = e[0].source : e.length > 1 && (i.allOf = [...e.map((e) => ({
			...t.target === "draft-07" || t.target === "draft-04" || t.target === "openapi-3.0" ? { type: "string" } : {},
			pattern: e.source
		}))]);
	}
}, Ns = (e, t, n, r) => {
	let i = n, { minimum: a, maximum: o, multipleOf: s, exclusiveMaximum: c, exclusiveMinimum: l, isInt: u } = Os(e);
	i.type = u ? "integer" : "number";
	let d = typeof l == "number" && l >= (a ?? -Infinity), f = typeof c == "number" && c <= (o ?? Infinity), p = t.target === "draft-04" || t.target === "openapi-3.0";
	if (d ? p ? (i.minimum = l, i.exclusiveMinimum = !0) : i.exclusiveMinimum = l : typeof a == "number" && (i.minimum = a), f ? p ? (i.maximum = c, i.exclusiveMaximum = !0) : i.exclusiveMaximum = c : typeof o == "number" && (i.maximum = o), s) {
		let n = /* @__PURE__ */ new Set();
		for (let a of s) Number.isFinite(a) && a !== 0 ? n.add(Math.abs(a)) : rs(e, t, i, r, `A multipleOf divisor of ${a} cannot be represented in JSON Schema`);
		let [a, ...o] = n;
		a !== void 0 && (i.multipleOf = a), o.length && (i.allOf = [...i.allOf ?? [], ...o.map((e) => ({ multipleOf: e }))]);
	}
}, Ps = (e, t, n, r) => {
	n.type = "boolean";
}, Fs = (e, t, n, r) => {
	n.not = {};
}, Is = (e, t, n, r) => {
	let i = e._zod.def, a = nt(i.entries);
	a.length === 0 ? n.not = {} : (a.every((e) => typeof e == "number") && (n.type = "number"), a.every((e) => typeof e == "string") && (n.type = "string"), n.enum = a);
}, Ls = (e, t, n, r) => {
	let i = e._zod.def;
	if (i.values.length === 0) {
		n.not = {};
		return;
	}
	let a = [];
	for (let o of i.values) if (o === void 0) {
		if (rs(e, t, n, r, "Literal `undefined` cannot be represented in JSON Schema")) return;
	} else if (typeof o == "bigint") {
		if (rs(e, t, n, r, "BigInt literals cannot be represented in JSON Schema")) return;
		a.push(Number(o));
	} else a.push(o);
	if (a.length !== 0) {
		if (a.length === 1) {
			let e = a[0];
			n.type = e === null ? "null" : typeof e, t.target === "draft-04" || t.target === "openapi-3.0" ? n.enum = [e] : n.const = e;
		} else a.every((e) => typeof e == "number") && (n.type = "number"), a.every((e) => typeof e == "string") && (n.type = "string"), a.every((e) => typeof e == "boolean") && (n.type = "boolean"), a.every((e) => e === null) && (n.type = "null"), n.enum = a;
	}
}, Rs = (e, t, n, r) => {
	rs(e, t, n, r, "Custom types cannot be represented in JSON Schema");
}, zs = (e, t, n, r) => {
	rs(e, t, n, r, "Transforms cannot be represented in JSON Schema");
}, Bs = (e, t, n, r) => {
	let i = n, a = e._zod.def, { minimum: o, maximum: s } = Os(e);
	typeof o == "number" && (i.minItems = o), typeof s == "number" && (i.maxItems = s), i.type = "array", i.items = is(a.element, t, {
		...r,
		path: [...r.path, "items"]
	});
};
function Vs(e) {
	let t = e._zod.def;
	return t.type === "pipe" && t.in._zod.traits.has("$ZodTransform") ? Vs(t.out) : t.type === "catch" ? Vs(t.innerType) : e._zod.optin;
}
var Hs = (e, t, n, r) => {
	let i = n, a = e._zod.def, o = a.shape;
	if (Object.getOwnPropertySymbols(o).length && rs(e, t, i, r, "Symbol keys cannot be represented in JSON Schema")) return;
	i.type = "object", i.properties = {};
	for (let e in o) ut(i.properties, e, is(o[e], t, {
		...r,
		path: [
			...r.path,
			"properties",
			e
		]
	}));
	let s = [];
	for (let e of Object.keys(o)) {
		let n = a.shape[e];
		(t.io === "input" ? Vs(n) === void 0 : n._zod.optout === void 0) && s.push(e);
	}
	s.length > 0 && (i.required = s), a.catchall?._zod.def.type === "never" ? i.additionalProperties = !1 : a.catchall ? a.catchall && (i.additionalProperties = is(a.catchall, t, {
		...r,
		path: [...r.path, "additionalProperties"]
	})) : t.io === "output" && (i.additionalProperties = !1);
}, Us = (e, t, n, r) => {
	let i = e._zod.def, a = i.inclusive === !1, o = i.options.map((e, n) => is(e, t, {
		...r,
		path: [
			...r.path,
			a ? "oneOf" : "anyOf",
			n
		]
	}));
	a ? n.oneOf = o : n.anyOf = o;
}, Ws = (e, t, n, r) => {
	let i = e._zod.def, a = is(i.left, t, {
		...r,
		path: [
			...r.path,
			"allOf",
			0
		]
	}), o = is(i.right, t, {
		...r,
		path: [
			...r.path,
			"allOf",
			1
		]
	}), s = (e) => "allOf" in e && Object.keys(e).length === 1, c = [...s(a) ? a.allOf : [a], ...s(o) ? o.allOf : [o]];
	n.allOf = c, t.intersections.push(c);
}, Gs = (e, t, n, r) => {
	let i = n, a = e._zod.def;
	i.type = "array";
	let o = t.target === "draft-2020-12" ? "prefixItems" : "items", s = t.target === "draft-2020-12" || t.target === "openapi-3.0" ? "items" : "additionalItems", c = a.items.map((e, n) => is(e, t, {
		...r,
		path: [
			...r.path,
			o,
			n
		]
	})), l = a.rest ? is(a.rest, t, {
		...r,
		path: [
			...r.path,
			s,
			...t.target === "openapi-3.0" ? [a.items.length] : []
		]
	}) : null, u = a.items.length;
	for (; u > 0;) {
		let e = a.items[u - 1];
		if (!(t.io === "input" ? Vs(e) !== void 0 : e._zod.optout === "optional")) break;
		u--;
	}
	let d = a.items.length, f = !a.rest;
	t.target === "draft-2020-12" ? (i.prefixItems = c, f ? i.items = !1 : l && (i.items = l), u > 0 && (i.minItems = u), f && (i.maxItems = d)) : t.target === "openapi-3.0" ? (i.items = { anyOf: c }, l && i.items.anyOf.push(l), u > 0 && (i.minItems = u), f && (i.maxItems = d)) : (i.items = c, f ? i.additionalItems = !1 : l && (i.additionalItems = l), u > 0 && (i.minItems = u), f && (i.maxItems = d));
	let { minimum: p, maximum: m } = Os(e);
	typeof p == "number" && (i.minItems = p), typeof m == "number" && (i.maxItems = m);
};
function Ks(e, t, n) {
	if (t.$ref) {
		if (n.has(t)) return t;
		n.add(t);
		let r = e.get(t)?.def;
		if (!r) return t;
		let i = Ks(e, r, n);
		return i === r ? t : i;
	}
	for (let r of ["anyOf", "oneOf"]) {
		let i = t[r];
		if (!Array.isArray(i)) continue;
		let a = i.map((t) => Ks(e, t, n));
		a.some((e, t) => e !== i[t]) && (t = {
			...t,
			[r]: a
		});
	}
	let r = Array.isArray(t.type) ? t.type : [t.type], i = !r.includes("string") && r.some((e) => e === "number" || e === "integer"), a = t.enum ?? (t.const === void 0 ? void 0 : [t.const]);
	if (!i && !a?.some((e) => typeof e == "number")) return t;
	let { minimum: o, maximum: s, exclusiveMinimum: c, exclusiveMaximum: l, multipleOf: u, format: d, id: f, ...p } = t;
	return p.enum ? p.enum = p.enum.map((e) => typeof e == "number" ? String(e) : e) : typeof p.const == "number" && (p.const = String(p.const)), i && (p.type = "string", a || (p.pattern = (r.includes("number") ? Cr : Sr).source)), p;
}
var qs = /* @__PURE__ */ new WeakMap();
function Js(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e.seen.values()) n.def && !t.has(n.schema) && t.set(n.schema, n);
	let n = /* @__PURE__ */ new Map();
	for (let r of qs.get(e) ?? []) {
		let i = e.seen.get(r), a = (i?.def ?? i?.schema)?.propertyNames;
		if (!a || a === !0 || n.has(a)) continue;
		let o = Ks(t, a, /* @__PURE__ */ new Set());
		o !== a && n.set(a, o);
	}
	if (n.size) for (let t of e.seen.values()) for (let e of [t.schema, t.def]) {
		let t = e && n.get(e.propertyNames);
		t && (e.propertyNames = t);
	}
}
var Ys = (e, t, n, r) => {
	let i = n, a = e._zod.def;
	i.type = "object";
	let o = a.keyType, s = Os(o).patterns;
	if (a.mode === "loose" && s && s.size > 0) {
		let e = is(a.valueType, t, {
			...r,
			path: [
				...r.path,
				"patternProperties",
				"*"
			]
		});
		i.patternProperties = {};
		for (let t of s) ut(i.patternProperties, js(t).source, e);
	} else {
		if (t.target === "draft-07" || t.target === "draft-2020-12") {
			i.propertyNames = is(a.keyType, t, {
				...r,
				path: [...r.path, "propertyNames"]
			});
			let n = qs.get(t);
			n || (n = [], qs.set(t, n), t.deferred.push(() => Js(t))), n.push(e);
		}
		i.additionalProperties = is(a.valueType, t, {
			...r,
			path: [...r.path, "additionalProperties"]
		});
	}
	let c = o._zod.values, l = t.io === "input" && Vs(a.valueType) !== void 0;
	if (c && !a.partial && !l) {
		let e = [...c].filter((e) => typeof e == "string" || typeof e == "number");
		e.length > 0 && (i.required = e.map(String));
	}
}, Xs = (e, t, n, r) => {
	let i = e._zod.def, a = is(i.innerType, t, r), o = t.seen.get(e);
	t.target === "openapi-3.0" ? (o.ref = i.innerType, n.nullable = !0) : n.anyOf = [a, { type: "null" }];
}, Zs = (e, t, n, r) => {
	let i = e._zod.def;
	is(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
}, Qs = Symbol();
function $s(e, t, n, r, i) {
	let a = !1, o = JSON.stringify(e, (e, t) => typeof t == "bigint" ? (a = !0, null) : t);
	return a ? (rs(t, n, r, i, "BigInt defaults cannot be represented in JSON Schema"), Qs) : JSON.parse(o);
}
var ec = (e, t, n, r) => {
	let i = e._zod.def;
	is(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
	let o = $s(i.defaultValue, e, t, n, r);
	o !== Qs && (n.default = o);
}, tc = (e, t, n, r) => {
	let i = e._zod.def;
	is(i.innerType, t, r);
	let a = t.seen.get(e);
	if (a.ref = i.innerType, t.io !== "input") return;
	let o = $s(i.defaultValue, e, t, n, r);
	o !== Qs && (n._prefault = o);
}, nc = (e, t, n, r) => {
	let i = e._zod.def;
	is(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
	let o;
	try {
		o = i.catchValue(void 0);
	} catch {
		rs(e, t, n, r, "Dynamic catch values are not supported in JSON Schema");
		return;
	}
	n.default = o;
}, rc = (e, t, n, r) => {
	let i = e._zod.def, a = i.in._zod.traits.has("$ZodTransform"), o = t.io === "input" ? a ? i.out : i.in : i.out;
	is(o, t, r);
	let s = t.seen.get(e);
	s.ref = o;
}, ic = (e, t, n, r) => {
	let i = e._zod.def;
	is(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType, n.readOnly = !0;
}, ac = (e, t, n, r) => {
	let i = e._zod.def;
	is(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
}, oc = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
function sc(e, t, n) {
	Object.defineProperty(e, t, {
		configurable: !0,
		enumerable: !1,
		get() {
			let e = n(this);
			return Object.defineProperty(this, t, {
				value: e,
				configurable: !0,
				writable: !0
			}), e;
		},
		set(e) {
			Object.defineProperty(this, t, {
				value: e,
				configurable: !0,
				writable: !0
			});
		}
	});
}
var cc = /*@__PURE__*/ V("ZodError", (e, t) => {
	Tn.init(e, t), e.name = "ZodError";
	let n = Object.getPrototypeOf(e);
	oc.has(n) || (oc.add(n), sc(n, "format", (e) => (t) => On(e, t)), sc(n, "flatten", (e) => (t) => Dn(e, t)), sc(n, "addIssue", (e) => (t) => {
		e.issues.push(t), e.message = JSON.stringify(e.issues, it, 2);
	}), sc(n, "addIssues", (e) => (t) => {
		e.issues.push(...t), e.message = JSON.stringify(e.issues, it, 2);
	}), Object.defineProperty(n, "isEmpty", {
		configurable: !0,
		enumerable: !1,
		get() {
			return this.issues.length === 0;
		}
	}));
}, void 0, { Parent: Error }), lc = /* @__PURE__ */ An(cc), uc = /* @__PURE__ */ jn(cc), dc = /* @__PURE__ */ Mn(cc), fc = /* @__PURE__ */ Pn(cc), pc = /* @__PURE__ */ Bn(cc), mc = /* @__PURE__ */ Vn(cc), hc = /* @__PURE__ */ Hn(cc), gc = /* @__PURE__ */ Un(cc), _c = /* @__PURE__ */ Wn(cc), vc = /* @__PURE__ */ Gn(cc), yc = /* @__PURE__ */ Kn(cc), bc = /* @__PURE__ */ qn(cc);
// node_modules/zod/v4/classic/schemas.js
function xc() {
	vn.localeError || yn(Ka());
}
function Sc() {
	vn.memoizer || yn({ memoizer: Ua() });
}
var W = /*@__PURE__*/ V("ZodType", (e, t) => (xc(), H.init(e, t), e.def = t, e.type = t.type, e), {
	check(...e) {
		let t = this.def;
		return this.clone(_t(t, { checks: [...t.checks ?? [], ...e.map((e) => typeof e == "function" ? { _zod: {
			check: e,
			def: { check: "custom" },
			onattach: []
		} } : e)] }), { parent: !0 });
	},
	with(...e) {
		return this.check(...e);
	},
	clone(e, t) {
		return Dt(this, e, t);
	},
	brand() {
		return this;
	},
	register(e, t) {
		return e.add(this, t), this;
	},
	refine(e, t) {
		return this.check(Hl(e, t));
	},
	superRefine(e, t) {
		return this.check(Ul(e, t));
	},
	overwrite(e) {
		return this.check(/* @__PURE__ */ Go(e));
	},
	optional() {
		return wl(this);
	},
	exactOptional() {
		return El(this);
	},
	nullable() {
		return Ol(this);
	},
	nullish() {
		return wl(Ol(this));
	},
	nonoptional(e) {
		return Pl(this, e);
	},
	array() {
		return q(this);
	},
	or(e) {
		return ll([this, e]);
	},
	and(e) {
		return pl(this, e);
	},
	transform(e) {
		return Rl(this, Sl(e));
	},
	default(e) {
		return Al(this, e);
	},
	prefault(e) {
		return Ml(this, e);
	},
	catch(e) {
		return Il(this, e);
	},
	pipe(e) {
		return Rl(this, e);
	},
	readonly() {
		return Bl(this);
	},
	describe(e) {
		let t = this.clone();
		return Xa.add(t, { description: e }), t;
	},
	meta(...e) {
		if (e.length === 0) return Xa.get(this);
		let t = this.clone();
		return Xa.add(t, e[0]), t;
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
		return tn(this, "~standard", {
			...Yr(this),
			jsonSchema: {
				input: gs(this, "input"),
				output: gs(this, "output")
			}
		});
	},
	set "~standard"(e) {
		en(this, "~standard", e);
	},
	parse: function e(t, n) {
		return lc(this, t, n, { callee: e });
	},
	parseAsync: async function e(t, n) {
		return await uc(this, t, n, { callee: e });
	},
	safeParse(e, t) {
		return dc(this, e, t);
	},
	async safeParseAsync(e, t) {
		return fc(this, e, t);
	},
	get spa() {
		return this?.safeParseAsync;
	},
	set spa(e) {
		en(this, "spa", e);
	},
	validate(e, t) {
		return Ln(this, e, t);
	},
	validateAsync(e, t) {
		return zn(this, e, t);
	},
	encode: function e(t, n) {
		return pc(this, t, n, { callee: e });
	},
	decode: function e(t, n) {
		return mc(this, t, n, { callee: e });
	},
	encodeAsync: async function e(t, n) {
		return await hc(this, t, n, { callee: e });
	},
	decodeAsync: async function e(t, n) {
		return await gc(this, t, n, { callee: e });
	},
	safeEncode(e, t) {
		return _c(this, e, t);
	},
	safeDecode(e, t) {
		return vc(this, e, t);
	},
	async safeEncodeAsync(e, t) {
		return yc(this, e, t);
	},
	async safeDecodeAsync(e, t) {
		return bc(this, e, t);
	},
	toJSONSchema(e) {
		return hs(this, {})(e);
	},
	get description() {
		return Xa.get(this)?.description;
	},
	get _def() {
		return this._zod.def;
	}
}), Cc = /*@__PURE__*/ V("_ZodString", (e, t) => {
	Xr.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ms(e, t, n, r);
}, /*@__PURE__*/ nn({
	format: (e) => Os(e).format ?? null,
	minLength: (e) => Os(e).minimum ?? null,
	maxLength: (e) => Os(e).maximum ?? null
}, {
	regex(...e) {
		return this.check(/* @__PURE__ */ zo(...e));
	},
	includes(...e) {
		return this.check(/* @__PURE__ */ Ho(...e));
	},
	startsWith(...e) {
		return this.check(/* @__PURE__ */ Uo(...e));
	},
	endsWith(...e) {
		return this.check(/* @__PURE__ */ Wo(...e));
	},
	min(...e) {
		return this.check(/* @__PURE__ */ Lo(...e));
	},
	max(...e) {
		return this.check(/* @__PURE__ */ Io(...e));
	},
	length(...e) {
		return this.check(/* @__PURE__ */ Ro(...e));
	},
	nonempty(...e) {
		return this.check(/* @__PURE__ */ Lo(1, ...e));
	},
	lowercase(e) {
		return this.check(/* @__PURE__ */ Bo(e));
	},
	uppercase(e) {
		return this.check(/* @__PURE__ */ Vo(e));
	},
	trim() {
		return this.check(/* @__PURE__ */ qo());
	},
	normalize(...e) {
		return this.check(/* @__PURE__ */ Ko(...e));
	},
	toLowerCase() {
		return this.check(/* @__PURE__ */ Jo());
	},
	toUpperCase() {
		return this.check(/* @__PURE__ */ Yo());
	},
	slugify() {
		return this.check(/* @__PURE__ */ Xo());
	}
})), wc = /*@__PURE__*/ V("ZodString", (e, t) => {
	Xr.init(e, t), Cc.init(e, t);
}, {
	email(e) {
		return this.check(/* @__PURE__ */ $a(Ac, e));
	},
	url(e) {
		return this.check(/* @__PURE__ */ ao(Nc, e));
	},
	jwt(e) {
		return this.check(/* @__PURE__ */ xo(Jc, e));
	},
	emoji(e) {
		return this.check(/* @__PURE__ */ oo(Pc, e));
	},
	guid(e) {
		return this.check(/* @__PURE__ */ eo(jc, e));
	},
	uuid(e) {
		return this.check(/* @__PURE__ */ to(Mc, e));
	},
	uuidv4(e) {
		return this.check(/* @__PURE__ */ no(Mc, e));
	},
	uuidv6(e) {
		return this.check(/* @__PURE__ */ ro(Mc, e));
	},
	uuidv7(e) {
		return this.check(/* @__PURE__ */ io(Mc, e));
	},
	nanoid(e) {
		return this.check(/* @__PURE__ */ so(Fc, e));
	},
	cuid(e) {
		return this.check(/* @__PURE__ */ co(Ic, e));
	},
	cuid2(e) {
		return this.check(/* @__PURE__ */ lo(Lc, e));
	},
	ulid(e) {
		return this.check(/* @__PURE__ */ uo(Rc, e));
	},
	base64(e) {
		return this.check(/* @__PURE__ */ vo(Gc, e));
	},
	base64url(e) {
		return this.check(/* @__PURE__ */ yo(Kc, e));
	},
	xid(e) {
		return this.check(/* @__PURE__ */ fo(zc, e));
	},
	ksuid(e) {
		return this.check(/* @__PURE__ */ po(Bc, e));
	},
	ipv4(e) {
		return this.check(/* @__PURE__ */ mo(Vc, e));
	},
	ipv6(e) {
		return this.check(/* @__PURE__ */ ho(Hc, e));
	},
	cidrv4(e) {
		return this.check(/* @__PURE__ */ go(Uc, e));
	},
	cidrv6(e) {
		return this.check(/* @__PURE__ */ _o(Wc, e));
	},
	e164(e) {
		return this.check(/* @__PURE__ */ bo(qc, e));
	},
	datetime(e) {
		return this.check(/* @__PURE__ */ So(Ec, e));
	},
	date(e) {
		return this.check(/* @__PURE__ */ Co(Dc, e));
	},
	time(e) {
		return this.check(/* @__PURE__ */ wo(Oc, e));
	},
	duration(e) {
		return this.check(/* @__PURE__ */ To(kc, e));
	}
});
function G(e) {
	return /* @__PURE__ */ Qa(wc, e);
}
var Tc = /*@__PURE__*/ V("ZodStringFormat", (e, t) => {
	U.init(e, t), Cc.init(e, t);
}), Ec = /*@__PURE__*/ V("ZodISODateTime", (e, t) => {
	hi.init(e, t), Tc.init(e, t);
}), Dc = /*@__PURE__*/ V("ZodISODate", (e, t) => {
	gi.init(e, t), Tc.init(e, t);
}), Oc = /*@__PURE__*/ V("ZodISOTime", (e, t) => {
	_i.init(e, t), Tc.init(e, t);
}), kc = /*@__PURE__*/ V("ZodISODuration", (e, t) => {
	vi.init(e, t), Tc.init(e, t);
}), Ac = /*@__PURE__*/ V("ZodEmail", (e, t) => {
	$r.init(e, t), Tc.init(e, t);
}), jc = /*@__PURE__*/ V("ZodGUID", (e, t) => {
	Zr.init(e, t), Tc.init(e, t);
}), Mc = /*@__PURE__*/ V("ZodUUID", (e, t) => {
	Qr.init(e, t), Tc.init(e, t);
}), Nc = /*@__PURE__*/ V("ZodURL", (e, t) => {
	si.init(e, t), Tc.init(e, t);
}), Pc = /*@__PURE__*/ V("ZodEmoji", (e, t) => {
	ci.init(e, t), Tc.init(e, t);
}), Fc = /*@__PURE__*/ V("ZodNanoID", (e, t) => {
	li.init(e, t), Tc.init(e, t);
}), Ic = /*@__PURE__*/ V("ZodCUID", (e, t) => {
	ui.init(e, t), Tc.init(e, t);
}), Lc = /*@__PURE__*/ V("ZodCUID2", (e, t) => {
	di.init(e, t), Tc.init(e, t);
}), Rc = /*@__PURE__*/ V("ZodULID", (e, t) => {
	fi.init(e, t), Tc.init(e, t);
}), zc = /*@__PURE__*/ V("ZodXID", (e, t) => {
	pi.init(e, t), Tc.init(e, t);
}), Bc = /*@__PURE__*/ V("ZodKSUID", (e, t) => {
	mi.init(e, t), Tc.init(e, t);
}), Vc = /*@__PURE__*/ V("ZodIPv4", (e, t) => {
	yi.init(e, t), Tc.init(e, t);
}), Hc = /*@__PURE__*/ V("ZodIPv6", (e, t) => {
	Si.init(e, t), Tc.init(e, t);
}), Uc = /*@__PURE__*/ V("ZodCIDRv4", (e, t) => {
	Ci.init(e, t), Tc.init(e, t);
}), Wc = /*@__PURE__*/ V("ZodCIDRv6", (e, t) => {
	Ti.init(e, t), Tc.init(e, t);
}), Gc = /*@__PURE__*/ V("ZodBase64", (e, t) => {
	Oi.init(e, t), Tc.init(e, t);
}), Kc = /*@__PURE__*/ V("ZodBase64URL", (e, t) => {
	ji.init(e, t), Tc.init(e, t);
}), qc = /*@__PURE__*/ V("ZodE164", (e, t) => {
	Mi.init(e, t), Tc.init(e, t);
}), Jc = /*@__PURE__*/ V("ZodJWT", (e, t) => {
	Pi.init(e, t), Tc.init(e, t);
}), Yc = /*@__PURE__*/ V("ZodNumber", (e, t) => {
	Fi.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ns(e, t, n, r), e.isFinite = !0;
}, /*@__PURE__*/ nn({
	minValue: (e) => {
		let { minimum: t, exclusiveMinimum: n } = Os(e);
		return Math.max(t ?? -Infinity, n ?? -Infinity);
	},
	maxValue: (e) => {
		let { maximum: t, exclusiveMaximum: n } = Os(e);
		return Math.min(t ?? Infinity, n ?? Infinity);
	},
	isInt: (e) => {
		let { isInt: t, multipleOf: n } = Os(e);
		return !!t || !!n?.some(Number.isSafeInteger);
	},
	format: (e) => Os(e).format ?? null
}, {
	gt(e, t) {
		return this.check(/* @__PURE__ */ No(e, t));
	},
	gte(e, t) {
		return this.check(/* @__PURE__ */ Po(e, t));
	},
	min(e, t) {
		return this.check(/* @__PURE__ */ Po(e, t));
	},
	lt(e, t) {
		return this.check(/* @__PURE__ */ jo(e, t));
	},
	lte(e, t) {
		return this.check(/* @__PURE__ */ Mo(e, t));
	},
	max(e, t) {
		return this.check(/* @__PURE__ */ Mo(e, t));
	},
	int(e) {
		return this.check(Zc(e));
	},
	safe(e) {
		return this.check(Zc(e));
	},
	positive(e) {
		return this.check(/* @__PURE__ */ No(0, e));
	},
	nonnegative(e) {
		return this.check(/* @__PURE__ */ Po(0, e));
	},
	negative(e) {
		return this.check(/* @__PURE__ */ jo(0, e));
	},
	nonpositive(e) {
		return this.check(/* @__PURE__ */ Mo(0, e));
	},
	multipleOf(e, t) {
		return this.check(/* @__PURE__ */ Fo(e, t));
	},
	step(e, t) {
		return this.check(/* @__PURE__ */ Fo(e, t));
	},
	finite() {
		return this;
	}
}));
function K(e) {
	return /* @__PURE__ */ Eo(Yc, e);
}
var Xc = /*@__PURE__*/ V("ZodNumberFormat", (e, t) => {
	Ii.init(e, t), Yc.init(e, t);
});
function Zc(e) {
	return /* @__PURE__ */ Do(Xc, e);
}
var Qc = /*@__PURE__*/ V("ZodBoolean", (e, t) => {
	Li.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ps(e, t, n, r);
});
function $c(e) {
	return /* @__PURE__ */ Oo(Qc, e);
}
var el = /*@__PURE__*/ V("ZodUnknown", (e, t) => {
	Ri.init(e, t), W.init(e, t), e._zod.processJSONSchema = (e, t, n) => void 0;
});
function tl() {
	return /* @__PURE__ */ ko(el);
}
var nl = /*@__PURE__*/ V("ZodNever", (e, t) => {
	zi.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Fs(e, t, n, r);
});
function rl(e) {
	return /* @__PURE__ */ Ao(nl, e);
}
var il = /*@__PURE__*/ V("ZodArray", (e, t) => {
	Sc(), Ui.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Bs(e, t, n, r), e.element = t.element;
}, {
	min(e, t) {
		return this.check(/* @__PURE__ */ Lo(e, t));
	},
	nonempty(e) {
		return this.check(/* @__PURE__ */ Lo(1, e));
	},
	max(e, t) {
		return this.check(/* @__PURE__ */ Io(e, t));
	},
	length(e, t) {
		return this.check(/* @__PURE__ */ Ro(e, t));
	},
	unwrap() {
		return this.element;
	}
});
function q(e, t) {
	return /* @__PURE__ */ Zo(il, e, t);
}
var al = /*@__PURE__*/ V("ZodObject", (e, t) => {
	Sc(), Yi.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Hs(e, t, n, r), ln(e, "shape", (e) => e._zod.def.shape, !1);
}, {
	keyof() {
		return yl(Object.keys(this._zod.def.shape));
	},
	catchall(e) {
		return this.clone(_t(this._zod.def, { catchall: e }));
	},
	passthrough() {
		return this.clone(_t(this._zod.def, { catchall: tl() }));
	},
	loose() {
		return this.clone(_t(this._zod.def, { catchall: tl() }));
	},
	strict() {
		return this.clone(_t(this._zod.def, { catchall: rl() }));
	},
	strip() {
		return this.clone(_t(this._zod.def, { catchall: void 0 }));
	},
	extend(e) {
		return Ft(this, e);
	},
	safeExtend(e) {
		return Lt(this, e);
	},
	merge(e) {
		return Rt(this, e);
	},
	pick(e) {
		return Mt(this, e);
	},
	omit(e) {
		return Pt(this, e);
	},
	partial(...e) {
		return zt(Cl, this, e[0]);
	},
	exactPartial(...e) {
		return zt(Tl, this, e[0], "exactPartial");
	},
	required(...e) {
		return Bt(Nl, this, e[0]);
	}
});
function ol(e, t) {
	return new al({
		type: "object",
		shape: e ?? {},
		...z(t)
	});
}
function J(e, t) {
	return new al({
		type: "object",
		shape: e,
		catchall: rl(),
		...z(t)
	});
}
function sl(e, t) {
	return new al({
		type: "object",
		shape: e,
		catchall: tl(),
		...z(t)
	});
}
var cl = /*@__PURE__*/ V("ZodUnion", (e, t) => {
	Zi.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Us(e, t, n, r), e.options = t.options;
});
function ll(e, t) {
	return new cl({
		type: "union",
		options: e,
		...z(t)
	});
}
var ul = /*@__PURE__*/ V("ZodDiscriminatedUnion", (e, t) => {
	cl.init(e, t), $i.init(e, t);
});
function dl(e, t, n) {
	return new ul({
		type: "union",
		options: t,
		discriminator: e,
		...z(n)
	});
}
var fl = /*@__PURE__*/ V("ZodIntersection", (e, t) => {
	ea.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ws(e, t, n, r);
});
function pl(e, t) {
	return new fl({
		type: "intersection",
		left: e,
		right: t
	});
}
var ml = /*@__PURE__*/ V("ZodTuple", (e, t) => {
	Sc(), ra.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Gs(e, t, n, r);
}, {
	rest(e) {
		return this.clone({
			...this._zod.def,
			rest: e
		});
	},
	partial() {
		let e = this._zod.def;
		if (e.checks?.length) throw Error(".partial() cannot be used on tuple schemas containing refinements");
		return this.clone({
			...e,
			items: e.items.map((e) => new Cl({
				type: "optional",
				innerType: e
			}))
		});
	}
});
function hl(e, t, n) {
	let r = t instanceof H;
	return new ml({
		type: "tuple",
		items: e,
		rest: r ? t : null,
		...z(r ? n : t)
	});
}
var gl = /*@__PURE__*/ V("ZodRecord", (e, t) => {
	Sc(), sa.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ys(e, t, n, r), e.keyType = t.keyType, e.valueType = t.valueType;
});
function _l(e, t, n) {
	return !t || !t._zod ? new gl({
		type: "record",
		keyType: G(),
		valueType: e,
		...z(t)
	}) : new gl({
		type: "record",
		keyType: e,
		valueType: t,
		...z(n)
	});
}
var vl = /*@__PURE__*/ V("ZodEnum", (e, t) => {
	ca.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Is(e, t, n, r), e.enum = t.entries, e.options = [...e._zod.values];
	let n = new Set(Object.keys(t.entries));
	e.extract = (e, r) => {
		let i = {};
		for (let r of e) if (n.has(r)) i[r] = t.entries[r];
		else throw Error(`Key ${r} not found in enum`);
		return new vl({
			...t,
			checks: [],
			...z(r),
			entries: i
		});
	}, e.exclude = (e, r) => {
		let i = { ...t.entries };
		for (let t of e) if (n.has(t)) delete i[t];
		else throw Error(`Key ${t} not found in enum`);
		return new vl({
			...t,
			checks: [],
			...z(r),
			entries: i
		});
	};
});
function yl(e, t) {
	return new vl({
		type: "enum",
		entries: Array.isArray(e) ? Object.fromEntries(e.map((e) => [e, e])) : e,
		...z(t)
	});
}
var bl = /*@__PURE__*/ V("ZodLiteral", (e, t) => {
	la.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ls(e, t, n, r), e.values = new Set(t.values), Object.defineProperty(e, "value", { get() {
		if (t.values.length > 1) throw Error("This schema contains multiple valid literal values. Use `.values` instead.");
		return t.values[0];
	} });
});
function Y(e, t) {
	return new bl({
		type: "literal",
		values: Array.isArray(e) ? e : [e],
		...z(t)
	});
}
var xl = /*@__PURE__*/ V("ZodTransform", (e, t) => {
	Sc(), ua.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => zs(e, t, n, r), e._zod.parse = (n, r) => {
		if (r.direction === "backward") throw new _n(e.constructor.name);
		n.addIssue = (r) => {
			if (typeof r == "string") n.issues.push(Qt(r, n.value, t));
			else {
				let t = r;
				t.fatal && (t.continue = !1), t.code ??= "custom", "input" in t || (t.input = n.value), t.inst ??= e, n.issues.push(Qt(t));
			}
		};
		let i = t.transform(n.value, n);
		return i instanceof Promise ? i.then((e) => (n.value = e, n)) : (n.value = i, n);
	};
});
function Sl(e) {
	return new xl({
		type: "transform",
		transform: e
	});
}
var Cl = /*@__PURE__*/ V("ZodOptional", (e, t) => {
	fa.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => ac(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function wl(e) {
	return new Cl({
		type: "optional",
		innerType: e
	});
}
var Tl = /*@__PURE__*/ V("ZodExactOptional", (e, t) => {
	pa.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => ac(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function El(e) {
	return new Tl({
		type: "optional",
		innerType: e
	});
}
var Dl = /*@__PURE__*/ V("ZodNullable", (e, t) => {
	ma.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Xs(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function Ol(e) {
	return new Dl({
		type: "nullable",
		innerType: e
	});
}
var kl = /*@__PURE__*/ V("ZodDefault", (e, t) => {
	ha.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => ec(e, t, n, r), e.unwrap = () => e._zod.def.innerType, e.removeDefault = e.unwrap;
});
function Al(e, t) {
	return new kl({
		type: "default",
		innerType: e,
		get defaultValue() {
			return typeof t == "function" ? t() : wt(t);
		}
	});
}
var jl = /*@__PURE__*/ V("ZodPrefault", (e, t) => {
	_a.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => tc(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function Ml(e, t) {
	return new jl({
		type: "prefault",
		innerType: e,
		get defaultValue() {
			return typeof t == "function" ? t() : wt(t);
		}
	});
}
var Nl = /*@__PURE__*/ V("ZodNonOptional", (e, t) => {
	va.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Zs(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function Pl(e, t) {
	return new Nl({
		type: "nonoptional",
		innerType: e,
		...z(t)
	});
}
var Fl = /*@__PURE__*/ V("ZodCatch", (e, t) => {
	xa.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => nc(e, t, n, r), e.unwrap = () => e._zod.def.innerType, e.removeCatch = e.unwrap;
});
function Il(e, t) {
	return new Fl({
		type: "catch",
		innerType: e,
		catchValue: typeof t == "function" ? t : dn(t)
	});
}
var Ll = /*@__PURE__*/ V("ZodPipe", (e, t) => {
	Sa.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => rc(e, t, n, r), e.in = t.in, e.out = t.out;
});
function Rl(e, t) {
	return new Ll({
		type: "pipe",
		in: e,
		out: t
	});
}
var zl = /*@__PURE__*/ V("ZodReadonly", (e, t) => {
	wa.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => ic(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function Bl(e) {
	return new zl({
		type: "readonly",
		innerType: e
	});
}
var Vl = /*@__PURE__*/ V("ZodCustom", (e, t) => {
	Ea.init(e, t), W.init(e, t), e._zod.processJSONSchema = (t, n, r) => Rs(e, t, n, r);
});
function Hl(e, t = {}) {
	return /* @__PURE__ */ Qo(Vl, e, t);
}
function Ul(e, t) {
	return /* @__PURE__ */ $o(e, t);
}
// packages/rig-core/dist/agent.js
var Wl = G().min(1), Gl = Zc().nonnegative(), Kl = J({
	id: Wl,
	meaning: G().min(1),
	unit: G(),
	min: K(),
	max: K(),
	default: K()
}), ql = J({
	x: Wl,
	y: Wl,
	a: K().positive(),
	b: K().positive()
}), Jl = J({
	from: Wl,
	to: Wl,
	minHoldMs: Gl,
	exitWindowMs: hl([Gl, Gl])
}), Yl = J({
	id: Wl,
	default: Wl,
	states: q(Wl).min(1),
	transitions: q(Jl)
}), Xl = J({
	parameters: q(Kl),
	ellipses: q(ql),
	slots: q(Yl)
}), Zl = {
	rigId: Wl,
	rigVersion: Zc().positive()
}, Ql = J({
	recommendedDurationMs: hl([Gl.positive(), Gl.positive()]),
	conditions: q(J({
		slot: Wl,
		from: Wl,
		to: Wl,
		meaning: G().min(1),
		ranges: q(J({
			parameter: Wl,
			min: K(),
			max: K()
		})).optional()
	}))
}), $l = ol({
	...Zl,
	semantics: Xl.extend({ ellipses: q(ql).default([]) }),
	guidance: Ql.optional()
}), eu = J({
	format: Y("koma-rig.capabilities.v1"),
	...Zl,
	...Xl.shape
}), tu = eu.extend({
	format: Y("koma-rig.capabilities.v2"),
	guidance: Ql
}), nu = Kl.omit({
	min: !0,
	max: !0
}).extend({ referenceRange: hl([K(), K()]).describe("Recommended expressive range; finite motion values may exceed it.") }), ru = J({
	format: Y("koma-rig.capabilities.v3"),
	...Zl,
	parameters: q(nu),
	slots: Xl.shape.slots,
	guidance: Ql.optional()
}), iu = dl("format", [
	eu,
	tu,
	ru
]);
function au(e, t) {
	if (new Set(e).size !== e.length) throw Error(`${t} 含有重复 ID`);
}
function ou(e) {
	let { rigId: t, rigVersion: n, semantics: r, guidance: i } = $l.parse(e), { parameters: a, slots: o, ellipses: s } = r;
	au(a.map((e) => e.id), "参数"), au(o.map((e) => e.id), "差分槽");
	for (let e of a) if (e.min > e.max) throw Error(`${e.id} 参考区间顺序错误`);
	let c = new Map(a.map((e) => [e.id, e]));
	for (let e of s) {
		let t = c.get(e.x), n = c.get(e.y);
		if (!t || !n || t === n) throw Error(`椭圆轴或默认姿势无效：${e.x} / ${e.y}`);
	}
	for (let e of o) {
		if (au(e.states, e.id), au(e.transitions.map((e) => JSON.stringify([e.from, e.to])), e.id), !e.states.includes(e.default)) throw Error(`${e.id} 默认态缺失`);
		for (let t of e.transitions) if (!e.states.includes(t.from) || !e.states.includes(t.to) || t.exitWindowMs[0] > t.exitWindowMs[1]) throw Error(`${e.id} 转换规则无效`);
		let t = /* @__PURE__ */ new Set([e.default]);
		for (let n = 0; n < t.size;) {
			n = t.size;
			for (let n of e.transitions) t.has(n.to) && t.add(n.from);
		}
		if (e.states.some((e) => !t.has(e))) throw Error(`${e.id} 存在无法回到默认态的差分`);
	}
	if (i) {
		if (i.recommendedDurationMs[0] > i.recommendedDurationMs[1]) throw Error("动作时长参考范围无效");
		for (let e of i.conditions) {
			if (!o.find((t) => t.id === e.slot)?.transitions.some((t) => t.from === e.from && t.to === e.to)) throw Error("未知语义转换条件 " + e.slot);
			for (let t of e.ranges ?? []) if (!c.get(t.parameter) || t.min > t.max) throw Error("非法语义转换条件 " + t.parameter);
		}
	}
	return {
		format: "koma-rig.capabilities.v3",
		rigId: t,
		rigVersion: n,
		parameters: a.map(({ min: e, max: t, ...n }) => ({
			...n,
			referenceRange: [e, t]
		})),
		slots: o,
		...i ? { guidance: i } : {}
	};
}
function su(e, t) {
	let n = iu.parse(t), { rigId: r, rigVersion: i, semantics: a, guidance: o } = $l.parse(e), s = n.format === "koma-rig.capabilities.v3" ? ou(e) : {
		format: o ? "koma-rig.capabilities.v2" : "koma-rig.capabilities.v1",
		rigId: r,
		rigVersion: i,
		...a,
		...o ? { guidance: o } : {}
	};
	return JSON.stringify(n) === JSON.stringify(iu.parse(s));
}
var cu = J({
	timeMs: Gl,
	value: K()
}), lu = J({
	format: Y("koma-rig.motion.v1"),
	...Zl,
	durationMs: Gl.positive(),
	tracks: q(J({
		parameter: Wl,
		keys: q(cu).min(1)
	})),
	requests: q(J({
		timeMs: Gl,
		slot: Wl,
		to: Wl
	}))
});
function uu(e, t) {
	let n = ou(e), r = lu.parse(t);
	if (r.rigId !== n.rigId || r.rigVersion !== n.rigVersion) throw Error("动作的 Rig 版本不匹配");
	au(r.tracks.map((e) => e.parameter), "轨道");
	for (let e of r.tracks) {
		let t = n.parameters.find((t) => t.id === e.parameter);
		if (!t) throw Error(`未知参数 ${e.parameter}`);
		let i = -1;
		for (let n of e.keys) {
			if (n.timeMs <= i || n.timeMs > r.durationMs) throw Error(`${t.id} 关键帧时间无效`);
			i = n.timeMs;
		}
	}
	let i = new Map(n.slots.map((e) => [e.id, {
		state: e.default,
		entered: 0
	}])), a = -1;
	for (let e of r.requests) {
		let t = n.slots.find((t) => t.id === e.slot), o = i.get(e.slot), s = t?.transitions.find((t) => t.from === o?.state && t.to === e.to);
		if (!o || !s || e.timeMs < a || e.timeMs < o.entered || e.timeMs > r.durationMs) throw Error(`非法差分请求 ${e.slot} → ${e.to}`);
		let c = Math.max(o.entered + s.minHoldMs, e.timeMs) + s.exitWindowMs[0];
		i.set(e.slot, {
			state: e.to,
			entered: c
		}), a = e.timeMs;
	}
	return r;
}
// packages/rig-core/dist/slices.js
var du = G().regex(/^textures\/[A-Za-z0-9_-]+\.png$/), fu = J({
	format: Y("koma-rig.slices.v1"),
	sourceId: G().min(1),
	canvas: J({
		width: Zc().positive(),
		height: Zc().positive()
	}),
	reference: Y("reference.png"),
	groupTree: q(J({
		groupId: G().min(1),
		parentGroupId: G().min(1).nullable(),
		name: G(),
		index: Zc().nonnegative(),
		visible: $c(),
		idSource: yl([
			"native",
			"mapped",
			"index"
		])
	})).optional(),
	layers: q(J({
		layerId: G().min(1),
		name: G(),
		groups: q(G()),
		groupId: G().min(1).optional(),
		sourceIndex: Zc().nonnegative().optional(),
		texture: du,
		rect: hl([
			Zc(),
			Zc(),
			Zc().positive(),
			Zc().positive()
		]),
		visible: $c(),
		opacity: K().min(0).max(1)
	}))
}), pu = dl("format", [fu, fu.extend({
	format: Y("koma-rig.slices.v2"),
	blendSpace: Y("srgb"),
	textureScale: K().positive().max(1).optional(),
	gelGroups: q(J({
		opacity: K().min(0).max(1),
		members: q(J({
			layerId: G(),
			coverage: du
		})).min(1)
	})).optional()
})]).superRefine((e, t) => {
	let n = new Map((e.groupTree ?? []).map((e) => [e.groupId, e]));
	n.size !== e.groupTree?.length && e.groupTree && t.addIssue({
		code: "custom",
		message: "重复图层组 ID"
	});
	let r = /* @__PURE__ */ new Set();
	for (let e of n.values()) {
		let i = /* @__PURE__ */ new Set(), a = e.groupId;
		for (; a && !r.has(a);) {
			let e = n.get(a);
			if (!e || i.has(a)) {
				t.addIssue({
					code: "custom",
					message: "缺少父图层组或图层组循环 " + a
				});
				break;
			}
			i.add(a), a = e.parentGroupId;
		}
		for (let e of i) r.add(e);
	}
	for (let r of e.layers) r.groupId && !n.has(r.groupId) && t.addIssue({
		code: "custom",
		message: r.layerId + " 缺少图层组 " + r.groupId
	});
	if (e.format === "koma-rig.slices.v1") return;
	let i = /* @__PURE__ */ new Set();
	for (let n of e.gelGroups ?? []) {
		let r = -1;
		for (let { layerId: a } of n.members) {
			let n = e.layers.findIndex((e) => e.layerId === a);
			(n < 0 || i.has(a) || r >= 0 && r + 1 !== n) && t.addIssue({
				code: "custom",
				message: "同深度合成组成员须唯一且按连续层序排列 " + a
			}), r = n, i.add(a);
		}
	}
}).refine((e) => new Set(e.layers.map((e) => e.layerId)).size === e.layers.length, "重复 layerId");
// packages/rig-core/dist/sampling.js
function mu(e, t, n, r) {
	if (n * r <= 0) return 0;
	let i = 2 * t + e, a = t + 2 * e;
	return (i + a) / (i / n + a / r);
}
function hu(e, t, n, r) {
	let i = ((2 * e + t) * n - e * r) / (e + t);
	return Math.sign(i) === Math.sign(n) ? Math.sign(n) !== Math.sign(r) && Math.abs(i) > 3 * Math.abs(n) ? 3 * n : i : 0;
}
function gu(e, t, n) {
	let r = [...e];
	if (n && r.length > 1 && r[0].timeMs === 0 && r.at(-1).timeMs === t) {
		if (r[0].value !== r.at(-1).value) throw Error("循环接缝处的首尾关键帧值不同");
		r.pop();
	}
	let i = r.length;
	if (i === 1) return (e) => ({
		value: r[0].value,
		velocity: 0
	});
	let a = [], o = [];
	for (let e = 0; e < (n ? i : i - 1); e++) {
		let n = r[e], s = r[(e + 1) % i], c = s.timeMs - n.timeMs + (e === i - 1 ? t : 0);
		a.push(c), o.push((s.value - n.value) / c);
	}
	let s = r.map((e, t) => {
		if (!n && i === 2) return o[0];
		if (!n && t === 0) return hu(a[0], a[1], o[0], o[1]);
		if (!n && t === i - 1) return hu(a[t - 1], a[t - 2], o[t - 1], o[t - 2]);
		let r = (t + i - 1) % i;
		return mu(a[r], a[t], o[r], o[t]);
	});
	return (e) => {
		if (!n && e < r[0].timeMs) return {
			value: r[0].value,
			velocity: 0
		};
		if (!n && e > r[i - 1].timeMs) return {
			value: r[i - 1].value,
			velocity: 0
		};
		let o = n && e < r[0].timeMs ? e + t : e, c = 0, l = i - 1;
		for (; c < l;) {
			let e = Math.ceil((c + l) / 2);
			r[e].timeMs <= o ? c = e : l = e - 1;
		}
		let u = n ? c : Math.min(c, i - 2), d = (u + 1) % i, f = a[u], p = (o - r[u].timeMs) / f, m = 1 - p, h = r[u].value, g = r[d].value, _ = s[u], v = s[d];
		return {
			value: m * m * (1 + 2 * p) * h + p * p * (3 - 2 * p) * g + f * p * m * (m * _ - p * v),
			velocity: 6 * p * m * (g - h) / f + m * (1 - 3 * p) * _ + p * (3 * p - 2) * v
		};
	};
}
function _u(e, t) {
	let n = new Set(e.parameters.map((e) => e.id));
	for (let e of [t.values, t.velocities]) {
		for (let t of Object.keys(e)) if (!n.has(t)) throw Error("未知参数 " + t);
		for (let t of n) if (!Number.isFinite(e[t])) throw Error("非有限参数或速度 " + t);
	}
	return t;
}
function vu(e) {
	return {
		values: Object.fromEntries(e.parameters.map((e) => [e.id, e.default])),
		velocities: Object.fromEntries(e.parameters.map((e) => [e.id, 0]))
	};
}
function yu(e, t) {
	let n = ou(e), r = uu(e, t);
	function i(e) {
		return r.tracks.map((t) => {
			try {
				return {
					parameter: t.parameter,
					at: gu(t.keys, r.durationMs, e)
				};
			} catch (e) {
				throw Error(t.parameter + " · " + String(e));
			}
		});
	}
	let a = i(!1), o;
	function s(e, t = !1) {
		if (!Number.isFinite(e)) throw Error("采样时间须为有限数值");
		let s = t ? (e % r.durationMs + r.durationMs) % r.durationMs : e, c = vu(n);
		for (let e of t ? o ??= i(!0) : a) {
			let t = e.at(s);
			c.values[e.parameter] = t.value, c.velocities[e.parameter] = t.velocity;
		}
		return c;
	}
	return {
		motion: r,
		intent: s,
		sample(e, t = !1) {
			return _u(n, s(e, t));
		}
	};
}
// packages/rig-core/dist/geometry.js
var X = hl([K(), K()]), bu = {
	parameter: G(),
	minArea: K().positive(),
	minRatio: K().positive()
}, xu = dl("kind", [J({
	...bu,
	kind: Y("ffd"),
	size: ll([Y(3), Y(4)]),
	offsets: q(X),
	locked: q(Zc().nonnegative()).optional(),
	maxDisplacementPx: K().nonnegative().optional()
}), J({
	...bu,
	kind: Y("ribbon"),
	line: q(hl([
		K(),
		K(),
		K().positive()
	])).min(2),
	bend: K(),
	maxBend: K().nonnegative().optional()
})]), Su = J({
	points: q(X).min(3),
	indices: q(Zc().nonnegative()).min(3)
});
function Cu(e, t, n) {
	let { points: r, indices: i } = e;
	if (i.length % 3 || i.some((e) => e >= r.length) || new Set(i).size !== r.length) throw Error("网格存在缺失顶点或无效的三角索引");
	if (r.some(([e, r]) => e < 0 || r < 0 || e > t || r > n)) throw Error("网格顶点超出切片范围");
	let a = /* @__PURE__ */ new Set();
	for (let e = 0; e < i.length; e += 3) {
		let t = i[e], n = i[e + 1], o = i[e + 2];
		if (Tu(r[t], r[n], r[o]) <= 2e-8) throw Error("网格三角形翻面或退化 " + e / 3);
		let s = [
			t,
			n,
			o
		].sort((e, t) => e - t).join(",");
		if (a.has(s)) throw Error("网格三角形重复 " + e / 3);
		a.add(s);
	}
	let o = r.flat();
	return Au(o, o, i, 1e-8, 0), {
		vertices: o,
		indices: i,
		uv: r.flatMap(([e, r]) => [e / t, r / n])
	};
}
var wu = class extends Error {
	polygons;
	constructor(e, t) {
		super(e), this.polygons = t;
	}
};
function Tu(e, t, n) {
	return (t[0] - e[0]) * (n[1] - e[1]) - (t[1] - e[1]) * (n[0] - e[0]);
}
function Eu(e, t, n, r, i, a) {
	return (n - e) * (a - t) - (r - t) * (i - e);
}
function Du(e, t, n, r, i, a) {
	return Eu(e, t, n, r, i, a) === 0 && i >= (e < n ? e : n) && i <= (e > n ? e : n) && a >= (t < r ? t : r) && a <= (t > r ? t : r);
}
function Ou(e, t, n, r, i, a, o, s) {
	let c = Eu(n, r, i, a, e, t), l = Eu(i, a, o, s, e, t), u = Eu(o, s, n, r, e, t);
	return c > 0 && l > 0 && u > 0 || c < 0 && l < 0 && u < 0;
}
function ku(e) {
	return [
		[e.xs[0], e.ys[0]],
		[e.xs[1], e.ys[1]],
		[e.xs[2], e.ys[2]]
	];
}
function Au(e, t, n, r, i) {
	let a = n.length / 3, o = Array(a);
	for (let s = 0; s < a; s++) {
		let a = s * 3, c = n[a], l = n[a + 1], u = n[a + 2], d = Eu(e[2 * c], e[2 * c + 1], e[2 * l], e[2 * l + 1], e[2 * u], e[2 * u + 1]) * .5, f = t[2 * c], p = t[2 * c + 1], m = t[2 * l], h = t[2 * l + 1], g = t[2 * u], _ = t[2 * u + 1], v = Eu(f, p, m, h, g, _) * .5;
		if (!(Math.abs(d) > r && v * Math.sign(d) > r && v / d > i)) throw new wu("三角形 " + s + " 翻面或退化", [[
			[f, p],
			[m, h],
			[g, _]
		]]);
		o[s] = {
			tri: s,
			ids: [
				c,
				l,
				u
			],
			xs: [
				f,
				m,
				g
			],
			ys: [
				p,
				h,
				_
			],
			minX: f < m ? f < g ? f : g : m < g ? m : g,
			minY: p < h ? p < _ ? p : _ : h < _ ? h : _,
			maxX: f > m ? f > g ? f : g : m > g ? m : g,
			maxY: p > h ? p > _ ? p : _ : h > _ ? h : _
		};
	}
	a > 1 && o.sort((e, t) => e.minX - t.minX);
	for (let e = 0; e < a; e++) {
		let t = o[e], n = t.maxX, r = t.minY, i = t.maxY, s = t.xs, c = t.ys, l = t.ids;
		for (let u = e + 1; u < a; u++) {
			let e = o[u];
			if (e.minX > n) break;
			if (r > e.maxY || e.minY > i) continue;
			let a = e.xs, d = e.ys, f = e.ids, p = Ou(s[0], c[0], a[0], d[0], a[1], d[1], a[2], d[2]) || Ou(s[1], c[1], a[0], d[0], a[1], d[1], a[2], d[2]) || Ou(s[2], c[2], a[0], d[0], a[1], d[1], a[2], d[2]) || Ou(a[0], d[0], s[0], c[0], s[1], c[1], s[2], c[2]) || Ou(a[1], d[1], s[0], c[0], s[1], c[1], s[2], c[2]) || Ou(a[2], d[2], s[0], c[0], s[1], c[1], s[2], c[2]);
			for (let e = 0; e < 3 && !p; e++) {
				let t = e === 2 ? 0 : e + 1, n = s[e], r = c[e], i = s[t], o = c[t], u = l[e], m = l[t], h = n < i ? n : i, g = n > i ? n : i, _ = r < o ? r : o, v = r > o ? r : o;
				for (let e = 0; e < 3 && !p; e++) {
					let t = e === 2 ? 0 : e + 1, s = a[e], c = d[e], l = a[t], y = d[t], b = f[e], x = f[t];
					g < (s < l ? s : l) || (s > l ? s : l) < h || v < (c < y ? c : y) || (c > y ? c : y) < _ || (p = Eu(n, r, i, o, s, c) * Eu(n, r, i, o, l, y) < 0 && Eu(s, c, l, y, n, r) * Eu(s, c, l, y, i, o) < 0, !p && u !== b && u !== x && (p = Du(s, c, l, y, n, r)), !p && b !== u && b !== m && (p = Du(n, r, i, o, s, c)));
				}
			}
			if (p) {
				let n = t.tri < e.tri ? t : e, r = t.tri < e.tri ? e : t;
				throw new wu("三角形 " + n.tri + " / " + r.tri + " 自交", [ku(n), ku(r)]);
			}
		}
	}
}
function ju(e, t) {
	let n = 1 - t;
	return e === 3 ? [
		n * n,
		2 * t * n,
		t * t
	] : [
		n * n * n,
		3 * t * n * n,
		3 * t * t * n,
		t * t * t
	];
}
function Mu(e, t) {
	let n = [];
	for (let r = 0; r < t - 1; r++) for (let t = 0; t < e - 1; t++) {
		let i = r * e + t;
		n.push(i, i + 1, i + e, i + 1, i + e + 1, i + e);
	}
	return n;
}
function Nu(e, t, n, r, i) {
	return .5 * (2 * t + (-e + n) * i + (2 * e - 5 * t + 4 * n - r) * i * i + (-e + 3 * t - 3 * n + r) * i * i * i);
}
function Pu(e, t, n, r, i = !0) {
	let a = [], o = [], s = [], c;
	if (e.kind === "ffd") {
		if (e.offsets.length !== e.size ** 2) throw Error("晶格控制点数量不符");
		for (let t of e.locked ?? []) if (!e.offsets[t] || e.offsets[t].some((e) => e !== 0)) throw Error("锁定晶格点必须属于网格并保持原位 " + t);
		let i = 2 * e.size - 1, l = r?.uv ?? Array.from({ length: i * i }, (e, t) => [t % i / (i - 1), Math.floor(t / i) / (i - 1)]).flat();
		for (let r = 0; r < l.length; r += 2) {
			let i = l[r], c = l[r + 1], u = ju(e.size, i), d = ju(e.size, c), f = 0, p = 0;
			e.offsets.forEach(([t, n], r) => {
				let i = u[r % e.size] * d[Math.floor(r / e.size)];
				f += i * t, p += i * n;
			}), a.push(i * t, c * n), o.push(f, p), s.push(i, c);
		}
		c = r?.indices ?? Mu(i, i);
	} else {
		let i = e.line, l = 4 * (i.length - 1) + 1, u = Array.from({ length: l }, (e, t) => {
			let n = Math.min(Math.floor(t / 4), i.length - 2), r = t / 4 - n, a = i[Math.max(0, n - 1)], o = i[n], s = i[n + 1], c = i[Math.min(i.length - 1, n + 2)];
			return [
				Nu(a[0], o[0], s[0], c[0], r),
				Nu(a[1], o[1], s[1], c[1], r),
				o[2] * (1 - r) + s[2] * r
			];
		});
		if (u.forEach(([e, r, i], c) => {
			let d = u[Math.max(0, c - 1)], f = u[Math.min(l - 1, c + 1)], p = f[0] - d[0], m = f[1] - d[1], h = Math.hypot(p, m);
			if (!h) throw Error("丝带中心线有重合点");
			let g = -m / h, _ = p / h, v = (c / (l - 1)) ** 2;
			for (let c of [-1, 1]) {
				let l = e + c * i * g, u = r + c * i * _;
				a.push(l, u), s.push(l / t, u / n), o.push(g * v, _ * v);
			}
		}), c = Mu(2, l), r) {
			let e = o.slice();
			a.length = o.length = s.length = 0;
			for (let t = 0; t < r.vertices.length; t += 2) {
				let n = r.vertices[t], i = r.vertices[t + 1], c = Infinity, l = 0, d = 0;
				for (let t = 1; t < u.length; t++) {
					let r = u[t - 1], a = u[t], o = a[0] - r[0], s = a[1] - r[1], f = Math.max(0, Math.min(1, ((n - r[0]) * o + (i - r[1]) * s) / (o * o + s * s || 1))), p = (n - r[0] - f * o) ** 2 + (i - r[1] - f * s) ** 2;
					p >= c || (c = p, l = (1 - f) * e[(t - 1) * 4] + f * e[t * 4], d = (1 - f) * e[(t - 1) * 4 + 1] + f * e[t * 4 + 1]);
				}
				a.push(n, i), o.push(l, d), s.push(r.uv[t], r.uv[t + 1]);
			}
			c = r.indices;
		}
	}
	return (t) => {
		let n = e.kind === "ribbon" ? t * e.bend : t, r = a.map((e, t) => e + o[t] * n);
		return i && Au(a, r, c, e.minArea, e.minRatio), {
			vertices: r,
			indices: c,
			uv: s
		};
	};
}
// packages/rig-core/dist/skeleton.js
var Fu = K(), Iu = hl([
	Fu,
	Fu,
	Fu,
	Fu,
	Fu,
	Fu
]), Lu = [
	1,
	0,
	0,
	1,
	0,
	0
];
function Ru(e, t, n) {
	return [e[0] * t + e[2] * n + e[4], e[1] * t + e[3] * n + e[5]];
}
function zu(e, t) {
	return [
		e[0] * t[0] + e[2] * t[1],
		e[1] * t[0] + e[3] * t[1],
		e[0] * t[2] + e[2] * t[3],
		e[1] * t[2] + e[3] * t[3],
		...Ru(e, t[4], t[5])
	];
}
var Bu = (e, t) => [
	1,
	0,
	0,
	1,
	e,
	t
];
function Vu(e) {
	let [t, n, r, i, a, o] = e, s = t * i - n * r;
	if (!Number.isFinite(s) || s === 0) throw Error("变换矩阵不可逆");
	return [
		i / s,
		-n / s,
		-r / s,
		t / s,
		(r * o - i * a) / s,
		(n * a - t * o) / s
	];
}
var Hu = G().min(1), Uu = J({
	boneId: Hu,
	name: Hu.optional(),
	parentBoneId: Hu.nullable().optional(),
	x: Fu,
	y: Fu,
	rotation: Fu,
	length: Fu.nonnegative(),
	drives: q(J({
		parameter: Hu,
		degrees: Fu
	})).optional()
});
J({
	x: Fu.optional(),
	y: Fu.optional(),
	rotation: Fu.optional(),
	scaleX: Fu.positive().optional(),
	scaleY: Fu.positive().optional()
});
function Wu(e, t) {
	let n = new Map(e.map((e) => [e.boneId, e])), r = [], i = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Set();
	function o(e) {
		if (!a.has(e.boneId)) {
			if (i.has(e.boneId)) throw Error("循环骨架 " + e.boneId);
			if (i.add(e.boneId), e.parentBoneId) {
				let t = n.get(e.parentBoneId);
				if (!t) throw Error(e.boneId + " 缺少父骨 " + e.parentBoneId);
				o(t);
			}
			for (let n of e.drives ?? []) if (!Object.hasOwn(t, n.parameter)) throw Error(e.boneId + " 未知驱动参数 " + n.parameter);
			r.push(e), i.delete(e.boneId), a.add(e.boneId);
		}
	}
	for (let t of e) {
		if (n.get(t.boneId) !== t) throw Error("重复骨骼 " + t.boneId);
		o(t);
	}
	function s(e, i = {}, a = {}) {
		let o = /* @__PURE__ */ new Map();
		for (let [e, t] of Object.entries(i)) if (!n.has(e) || !Number.isFinite(t)) throw Error("试转骨骼或角度无效 " + e);
		for (let [e, t] of Object.entries(a)) {
			if (!n.has(e)) throw Error("未知骨骼变换 " + e);
			let { x: r = 0, y: i = 0, rotation: a = 0, scaleX: o = 1, scaleY: s = 1 } = t;
			if (![
				r,
				i,
				a,
				o,
				s
			].every(Number.isFinite)) throw Error("骨骼变换包含非有限数值 " + e);
			if (o <= 0 || s <= 0) throw Error("骨骼缩放必须大于 0 · " + e);
		}
		for (let n of r) {
			let r = n.parentBoneId ? o.get(n.parentBoneId).matrix : Lu, s = Object.hasOwn(a, n.boneId) ? a[n.boneId] : void 0, c = (Object.hasOwn(i, n.boneId) ? i[n.boneId] : 0) + (s?.rotation ?? 0);
			for (let r of n.drives ?? []) c += (e[r.parameter] - t[r.parameter]) * r.degrees;
			let l = s?.x ?? 0, u = s?.y ?? 0, d = s?.scaleX ?? 1, f = s?.scaleY ?? 1, p = (n.rotation % 360 + c % 360) * Math.PI / 180, m = Math.cos(p), h = Math.sin(p), g = zu(r, [
				m * d,
				h * d,
				-h * f,
				m * f,
				n.x + l,
				n.y + u
			]), _ = Ru(g, n.length, 0);
			if (![...g, ..._].every(Number.isFinite)) throw Error("非有限骨骼姿势 " + n.boneId);
			o.set(n.boneId, {
				boneId: n.boneId,
				matrix: g,
				start: [g[4], g[5]],
				end: _
			});
		}
		return o;
	}
	return {
		byId: n,
		rest: s(t),
		evaluate: s
	};
}
// packages/rig-core/dist/chain.js
function Gu(e, t) {
	return {
		vertices: [
			0,
			0,
			e,
			0,
			0,
			t,
			e,
			t
		],
		uv: [
			0,
			0,
			1,
			0,
			0,
			1,
			1,
			1
		],
		indices: [
			0,
			1,
			2,
			1,
			3,
			2
		]
	};
}
function Ku(e, t, n) {
	let r = e.vertices.slice(), i = e.uv.slice(), a = [];
	for (let t = 0; t < e.indices.length; t += 3) a.push(e.indices.slice(t, t + 3));
	for (let { origin: e, axis: o } of n) {
		let n = [], s = /* @__PURE__ */ new Map();
		for (let i = 0; i < r.length; i += 2) {
			let [a, s] = Ru(t, r[i], r[i + 1]), c = (a - e[0]) * o[0] + (s - e[1]) * o[1];
			n.push(Math.abs(c) < 1e-8 ? 0 : c);
		}
		let c = [];
		for (let e of a) {
			if (!e.some((e) => n[e] < 0) || !e.some((e) => n[e] > 0)) {
				c.push(e);
				continue;
			}
			let t = [], a = [];
			for (let o = 0; o < e.length; o++) {
				let c = e[o], l = e[(o + 1) % e.length], u = n[c], d = n[l];
				if (u <= 0 && t.push(c), u >= 0 && a.push(c), u * d >= 0) continue;
				let f = Math.min(c, l) + "," + Math.max(c, l), p = s.get(f);
				if (p === void 0) {
					p = r.length / 2, s.set(f, p);
					let e = u / (u - d);
					for (let t of [r, i]) for (let n of [0, 1]) t.push(t[2 * c + n] + e * (t[2 * l + n] - t[2 * c + n]));
				}
				t.push(p), a.push(p);
			}
			c.push(t, a);
		}
		a = c;
	}
	let o = [];
	for (let e of a) for (let t = 1; t + 1 < e.length; t++) o.push(e[0], e[t], e[t + 1]);
	return {
		vertices: r,
		uv: i,
		indices: o
	};
}
function qu(e, t, n, r, i, a) {
	if (e.length < 2 || new Set(e).size !== e.length) throw Error("骨链需要至少两根不同的骨骼");
	let o = [], s = 0;
	for (let [t, i] of e.entries()) {
		let a = n.get(i), c = r.get(i);
		if (!a || !c || t && a.parentBoneId !== e[t - 1]) throw Error("骨链必须按直接父子顺序连接 · " + i);
		let l = t + 1 < e.length ? r.get(e[t + 1])?.start : c.end;
		if (!l) throw Error("未知骨链成员 " + e[t + 1]);
		let u = l[0] - c.start[0], d = l[1] - c.start[1], f = Math.hypot(u, d);
		if (f < 1e-7) throw Error("骨链投影段长度为零 · " + i);
		o.push({
			start: c.start,
			axis: [u / f, d / f],
			length: f,
			at: s
		}), s += f;
	}
	let c = o.reduce((e, t) => Math.min(e, t.length / 4), Infinity), l = [], u = o.slice(1).map((e, n) => {
		let r = o[n], i = Math.min(r.length, e.length), a = Math.min(t ?? c, i / 2);
		for (let t of [
			-1,
			-.5,
			0,
			.5,
			1
		]) {
			let n = t < 0 ? r.axis : e.axis;
			l.push({
				axis: n,
				origin: [e.start[0] + t * a * n[0], e.start[1] + t * a * n[1]]
			});
		}
		return a;
	}), d = Ku(a, i, l);
	function f(e, t) {
		let n = Ru(i, e, t), r = Infinity, a = 0, s = 0;
		for (let [e, { start: t, axis: i, length: c, at: l }] of o.entries()) {
			let o = n[0] - t[0], u = n[1] - t[1], d = Math.max(0, Math.min(c, o * i[0] + u * i[1])), f = (o - d * i[0]) ** 2 + (u - d * i[1]) ** 2;
			f < r && (r = f, a = l + d, s = e);
		}
		for (let e = 0; e < u.length; e++) {
			let t = u[e], n = a - o[e + 1].at;
			if (Math.abs(n) > t) continue;
			let r = (n / t + 1) / 2;
			return {
				left: e,
				right: e + 1,
				weight: r * r * (3 - 2 * r)
			};
		}
		return {
			left: s,
			right: s,
			weight: 0
		};
	}
	let p = [];
	for (let e = 0; e < d.vertices.length; e += 2) p.push(f(d.vertices[e], d.vertices[e + 1]));
	let m = e.map((e) => zu(Vu(r.get(e).matrix), i));
	function h(t) {
		let n = e.map((e, n) => zu(t.get(e).matrix, m[n])), r = Vu(n[0]), i = n.map((e) => zu(r, e));
		function a(e, t, { left: n, right: r, weight: a }) {
			let o = Ru(i[n], e, t), s = Ru(i[r], e, t);
			return [o[0] + a * (s[0] - o[0]), o[1] + a * (s[1] - o[1])];
		}
		return {
			point(e, t) {
				return a(...t, f(...e));
			},
			geometry(e) {
				let t = p.flatMap((t, n) => a(e.vertices[2 * n], e.vertices[2 * n + 1], t));
				return {
					...e,
					vertices: t
				};
			}
		};
	}
	function g(t, n = !1) {
		let r = [];
		for (let e = 0; e < t.vertices.length; e += 2) r.push(f(t.vertices[e], t.vertices[e + 1]));
		return (t, i) => {
			let a = e.map((e, n) => zu(t.get(e).matrix, m[n])), o = Vu(a[0]), s = a.map((e) => zu(o, e));
			if (n) for (let e of s) e[4] = 0, e[5] = 0;
			let c = Array(i.vertices.length);
			for (let e = 0; e < r.length; e++) {
				let { left: t, right: n, weight: a } = r[e], o = i.vertices[2 * e], l = i.vertices[2 * e + 1], u = Ru(s[t], o, l), d = Ru(s[n], o, l);
				c[2 * e] = u[0] + a * (d[0] - u[0]), c[2 * e + 1] = u[1] + a * (d[1] - u[1]);
			}
			return {
				vertices: c,
				uv: i.uv,
				indices: i.indices
			};
		};
	}
	return {
		geometry: d,
		posed: h,
		skinFor: g
	};
}
// packages/rig-core/dist/mesh-field.js
var Ju = [6, 6];
function Yu(e, t) {
	let n = typeof e == "function" ? { field: e } : e;
	if (!n || typeof n.field != "function") throw Error(`Mesh Field 缺少有效位移函数 · ${t}`);
	let [r, i] = n.grid ?? Ju;
	if (!Number.isInteger(r) || !Number.isInteger(i) || r < 1 || i < 1 || r > 16 || i > 16) throw Error(`Mesh Field 细分密度 grid 须为 1..16 的整数 · ${t}`);
	if (n.minRatio !== void 0 && (!Number.isFinite(n.minRatio) || n.minRatio <= 0)) throw Error(`Mesh Field minRatio 须为正有限数 · ${t}`);
	return {
		field: n.field,
		cols: r,
		rows: i,
		minRatio: n.minRatio
	};
}
function Xu(e, t, n, r) {
	let i = n + 1, a = i * (r + 1), o = Array(a * 2), s = Array(a * 2), c = 0;
	for (let i = 0; i <= r; i++) {
		let a = i / r, l = a * t;
		for (let t = 0; t <= n; t++) {
			let r = t / n;
			o[c] = r * e, o[c + 1] = l, s[c] = r, s[c + 1] = a, c += 2;
		}
	}
	let l = [];
	for (let e = 0; e < r; e++) for (let t = 0; t < n; t++) {
		let n = e * i + t;
		l.push(n, n + 1, n + i, n + 1, n + i + 1, n + i);
	}
	return {
		vertices: o,
		uv: s,
		indices: l
	};
}
function Zu(e, t, n, r) {
	let i = e[2 * t], a = e[2 * t + 1], o = e[2 * n], s = e[2 * n + 1], c = e[2 * r], l = e[2 * r + 1];
	return (o - i) * (l - a) - (s - a) * (c - i);
}
function Qu(e, t) {
	e.length && e[e.length - 1] === t || e.push(t);
}
function $u(e) {
	return e.length > 1 && e[0] === e[e.length - 1] && e.pop(), e;
}
function ed(e, t) {
	let n = 0;
	for (let r = 0; r < t.length; r++) {
		let i = t[r], a = t[(r + 1) % t.length];
		n += e[2 * i] * e[2 * a + 1] - e[2 * a] * e[2 * i + 1];
	}
	return n * .5;
}
function td(e, t, n, r, i, a) {
	let o = e.vertices.slice(), s = e.uv.slice(), c = [];
	for (let t = 0; t < e.indices.length; t += 3) c.push([
		e.indices[t],
		e.indices[t + 1],
		e.indices[t + 2]
	]);
	let l = [];
	for (let e = 1; e < r; e++) l.push({
		axis: 0,
		coord: t * e / r
	});
	for (let e = 1; e < i; e++) l.push({
		axis: 1,
		coord: n * e / i
	});
	let u = Math.min(.4, t / r * .05, n / i * .05);
	for (let { axis: e, coord: t } of l) {
		let n = o.length / 2, r = Array(n);
		for (let i = 0; i < n; i++) {
			let n = o[2 * i + e] - t;
			r[i] = Math.abs(n) <= u ? 0 : n;
		}
		let i = /* @__PURE__ */ new Map(), l = [];
		for (let e of c) {
			let t = !1, n = !1;
			for (let i of e) {
				let e = r[i];
				e < 0 ? t = !0 : e > 0 && (n = !0);
			}
			if (!t || !n) {
				l.push(e);
				continue;
			}
			let c = [], u = [];
			for (let t = 0; t < e.length; t++) {
				let n = e[t], l = e[(t + 1) % e.length], d = r[n], f = r[l];
				if (d <= 0 && Qu(c, n), d >= 0 && Qu(u, n), d * f >= 0) continue;
				let p = n < l ? `${n},${l}` : `${l},${n}`, m = i.get(p);
				if (m === void 0) {
					m = o.length / 2, i.set(p, m);
					let e = d / (d - f);
					a?.push([
						n,
						l,
						e
					]), o.push(o[2 * n] + e * (o[2 * l] - o[2 * n]), o[2 * n + 1] + e * (o[2 * l + 1] - o[2 * n + 1])), s.push(s[2 * n] + e * (s[2 * l] - s[2 * n]), s[2 * n + 1] + e * (s[2 * l + 1] - s[2 * n + 1]));
				}
				Qu(c, m), Qu(u, m);
			}
			$u(c), $u(u), c.length >= 3 && l.push(c), u.length >= 3 && l.push(u);
		}
		c = l;
	}
	let d = [], f = 1e-4;
	for (let e of c) {
		if (e.length < 3) continue;
		let t = ed(o, e);
		if (Math.abs(t) <= f) continue;
		let n = 0, r = -1;
		for (let t = 0; t < e.length; t++) {
			let i = e[(t + e.length - 1) % e.length], a = e[t], s = e[(t + 1) % e.length], c = Math.abs(Zu(o, i, a, s));
			c > r && (r = c, n = t);
		}
		let i = e[n];
		for (let t = 1; t + 1 < e.length; t++) {
			let r = e[(n + t) % e.length], a = e[(n + t + 1) % e.length], s = Zu(o, i, r, a) * .5;
			Math.abs(s) <= f || (s > 0 ? d.push(i, r, a) : d.push(i, a, r));
		}
	}
	return {
		vertices: o,
		uv: s,
		indices: d
	};
}
function nd(e, t, n, r, i) {
	let [a, o, s, c] = t, l = e.vertices, u = e.uv, d = Array(l.length);
	for (let e = 0; e < l.length; e += 2) {
		let t = u[e], f = u[e + 1], p = n(t, f, a + t * s, o + f * c);
		if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) throw Error(`${r} @ ${i} ms · Mesh Field 返回了非有限位移`);
		d[e] = l[e] + p[0], d[e + 1] = l[e + 1] + p[1];
	}
	return {
		vertices: d,
		uv: u,
		indices: e.indices
	};
}
// packages/rig-core/dist/morph.js
var rd = J({
	parameter: G().min(1),
	samples: q(K().finite()).min(2).refine((e) => e.every((t, n) => n === 0 || t > e[n - 1]), "Morph 轴采样值须严格递增")
}), id = Zc().min(1).max(16), ad = J({
	layerId: G().min(1),
	autoHead: Y("roll").optional(),
	grid: hl([id, id]),
	axes: ll([hl([rd]), hl([rd, rd])]),
	deltas: q(q(K().finite()).nullable()),
	minRatio: K().positive().optional()
}).superRefine(({ layerId: e, grid: t, axes: n, deltas: r }, i) => {
	let [a, o] = n;
	a.parameter === o?.parameter && i.addIssue({
		code: "custom",
		path: ["axes"],
		message: e + " Morph 两个轴必须不同"
	}), r.length !== a.samples.length * (o?.samples.length ?? 1) && i.addIssue({
		code: "custom",
		path: ["deltas"],
		message: e + " Morph 姿态样本数量不符"
	});
	let s = 2 * (t[0] + 1) * (t[1] + 1);
	r.forEach((t, n) => {
		t && t.length !== s && i.addIssue({
			code: "custom",
			path: ["deltas", n],
			message: e + " Morph 晶格位移数量不符"
		});
	});
});
function od(e, t) {
	let n = e.length - 1;
	if (t <= e[0]) return [0, 0];
	if (t >= e[n]) return [n, 0];
	let r = 0, i = n;
	for (; i - r > 1;) {
		let n = Math.floor((r + i) / 2);
		t < e[n] ? i = n : r = n;
	}
	return [r, (t - e[r]) / (e[i] - e[r])];
}
function sd(e, t) {
	let [n, r] = e.axes, [i, a] = od(n.samples, t[n.parameter]), [o, s] = r ? od(r.samples, t[r.parameter]) : [0, 0], c = o * n.samples.length + i;
	if (!a && !s) return e.deltas[c];
	let l = null;
	function u(t, n) {
		let r = e.deltas[t];
		if (n && r) {
			l ??= new Float64Array(r.length);
			for (let e = 0; e < r.length; e++) l[e] = l[e] + n * r[e];
		}
	}
	return u(c, (1 - a) * (1 - s)), u(c + 1, a * (1 - s)), u(c + n.samples.length, (1 - a) * s), u(c + n.samples.length + 1, a * s), l;
}
function cd(e, [t, n], r, i) {
	let a = (t + 1) * 2;
	for (let o = 0; o < e.length; o += 2) {
		let s = Math.max(0, Math.min(1, e[o])) * t, c = Math.max(0, Math.min(1, e[o + 1])) * n, l = Math.min(Math.floor(s), t - 1), u = Math.min(Math.floor(c), n - 1), d = s - l, f = c - u, p = u * a + l * 2, m = p + a;
		for (let e = 0; e < 2; e++) {
			let t = p + e, n = m + e;
			i[o + e] = i[o + e] + (1 - f) * ((1 - d) * r[t] + d * r[t + 2]) + f * ((1 - d) * r[n] + d * r[n + 2]);
		}
	}
}
function ld(e, t, n, r, i) {
	let a = [], o = e ? r === 1 && i === 1 ? e : td(e, t, n, r, i, a) : Xu(t, n, r, i);
	function s(e) {
		if (!e) return o.vertices.slice();
		let t = e.vertices.slice();
		for (let [e, n, r] of a) {
			let i = t[e * 2], a = t[e * 2 + 1];
			t.push(i + r * (t[n * 2] - i), a + r * (t[n * 2 + 1] - a));
		}
		return t;
	}
	return {
		geometry: o,
		posedVertices: s
	};
}
// packages/rig-core/dist/head-morph.js
var ud = G().min(1), dd = Zc().min(1).max(16), fd = K().positive().lt(45), pd = hl([
	K(),
	K(),
	K().positive(),
	K().positive()
]), md = J({
	role: yl([
		"face",
		"neck",
		"crown",
		"sideburn",
		"front_bang",
		"ahoge",
		"ear",
		"accessory",
		"horn",
		"back_hair"
	]),
	feature: yl([
		"contour",
		"eye",
		"nose",
		"mouth"
	]).optional(),
	grid: hl([dd, dd]).optional(),
	zRatio: K().optional(),
	rootZRatio: K().optional(),
	tipZRatio: K().optional(),
	outerZRatio: K().optional(),
	pitchScale: K().min(0).max(1.5).optional(),
	followPoint: X.optional(),
	eyePairCenters: hl([X, X]).optional()
}), hd = J({
	left: X.optional(),
	right: X.optional(),
	up: X.optional(),
	down: X.optional(),
	leftUp: X.optional(),
	rightUp: X.optional(),
	leftDown: X.optional(),
	rightDown: X.optional()
}), gd = J({
	crown: ud,
	rear: q(J({
		layerId: ud,
		side: yl([
			"left",
			"right",
			"both"
		])
	})).min(1),
	center: X,
	radii: hl([K().positive(), K().positive()]),
	releaseY: X.refine(([e, t]) => t > e, "穹顶释放终点须低于起点"),
	rearTurnY: X.refine(([e, t]) => t > e, "后脑过渡终点须低于起点").optional(),
	sampleRows: q(K()).min(2).optional(),
	maxThicknessDeltaPx: K().nonnegative().optional()
}).refine((e) => e.maxThicknessDeltaPx === void 0 || e.sampleRows !== void 0, "壳厚验收需要采样高度"), _d = J({
	id: ud,
	deg: fd
});
J({
	format: Y("koma-rig.auto-head.v1"),
	parameters: J({
		yaw: J({
			id: ud,
			deg: fd
		}).optional(),
		roll: _d.optional(),
		pitch: J({
			id: ud,
			upDeg: fd,
			downDeg: fd
		}).optional()
	}).optional(),
	geometry: J({
		faceLayer: ud,
		faceBox: pd.optional(),
		faceCenterX: K().optional(),
		neckAnchor: X.optional(),
		neckSeatRatio: K().min(0).max(.5).optional(),
		pinNeck: $c().default(!1),
		eyeCenters: hl([X, X]).optional(),
		headDepthRatio: K().positive().default(.3),
		skullSwingRatio: K().min(0).max(.5).default(0),
		faceRelief: K().min(0).max(1.5).default(0),
		crownDome: K().min(0).max(1.5).default(0),
		belowNeckFadePx: K().positive().optional(),
		shellDome: gd.optional(),
		cheekArc: K().min(0).max(1).optional(),
		eyeArch: K().min(0).max(1).optional()
	}),
	layers: _l(ud, md),
	adjustments: _l(ud, hd).optional()
});
var vd = J({
	faceLayer: ud,
	center: X,
	neckAnchor: X,
	pinNeck: $c(),
	yaw: J({
		id: ud,
		deg: fd
	}),
	roll: _d.optional(),
	pitch: J({
		id: ud,
		upDeg: fd,
		downDeg: fd
	}),
	headDepthRatio: K().positive(),
	skullSwingRatio: K().min(0).max(.5)
}), Z = G().min(1), yd = J({
	parameter: Z,
	degrees: K().optional(),
	x: K().optional(),
	y: K().optional(),
	opacity: K().optional()
}), bd = J({
	parameter: Z,
	stiffness: K().positive(),
	damping: K().positive(),
	amplitude: K(),
	hz: K().nonnegative(),
	phase: K(),
	limit: K().positive().optional()
}), xd = J({
	layerId: Z,
	pivot: X,
	parentId: Z.nullable().optional(),
	boneId: Z.optional(),
	boneChain: q(Z).min(2).optional(),
	jointSoftnessPx: K().positive().optional(),
	restOffset: Iu.optional(),
	bindOrigin: X.optional(),
	restDegrees: K().optional(),
	drives: q(yd).optional(),
	deformer: xu.optional(),
	mesh: Su.optional(),
	spring: bd.optional(),
	variant: J({
		slot: Z,
		state: Z,
		contact: q(Z).optional()
	}).optional()
}), Sd = J({
	iris: Z,
	white: Z,
	closed: Z,
	head: Z,
	center: X,
	radius: X,
	travel: X,
	units: hl([K().positive(), K().positive()]).optional(),
	inner: X.optional(),
	outer: X.optional(),
	pupil: X.optional(),
	x: Z,
	y: Z,
	blink: Z,
	threshold: K().positive().max(1),
	corners: hl([
		X,
		X,
		X,
		X
	])
}), Cd = J({
	parameter: Z,
	min: K(),
	max: K()
}), wd = J({
	layerId: Z,
	local: X
}), Td = J({
	slot: Z,
	from: Z,
	to: Z,
	ranges: q(Cd).optional(),
	anchors: q(J({
		from: wd,
		to: wd,
		tolerancePx: K().nonnegative()
	})).optional()
}), Ed = J({
	layerId: Z,
	locked: $c().optional(),
	visible: $c().optional(),
	peekOpacity: K().min(0).max(1).optional(),
	peekAfter: Z.optional(),
	clipTo: Z.optional()
}), Dd = J({
	casters: q(Z).min(1),
	receivers: q(Z).min(1),
	offset: X,
	color: K().int().min(0).max(16777215).optional(),
	opacity: K().min(0).max(1).optional(),
	blur: K().min(0).max(64).optional(),
	blendMode: yl(["multiply", "normal"]).optional()
}), Od = ol({
	morphs: q(ad).default([]),
	headCalibration: vd.optional(),
	layerSettings: q(Ed).default([]),
	castShadows: q(Dd).default([]),
	bindings: q(xd).default([]),
	bones: q(Uu).default([]),
	drawOrder: q(Z).optional(),
	eyes: q(Sd).default([]),
	gates: q(Td).default([]),
	semantics: ol({ ellipses: q(ol({
		x: Z,
		y: Z,
		a: K().positive(),
		b: K().positive()
	})).default([]) })
}), kd = K().min(0).max(1), Ad = Zc().min(0).max(16777215), jd = K().positive(), Md = J({
	dirX: K().min(-1).max(1),
	dirY: K().min(-1).max(1).optional(),
	surface: hl([
		K(),
		K(),
		jd,
		jd
	]).optional(),
	unlitEllipses: q(hl([
		K(),
		K(),
		jd,
		jd
	])).max(2).optional(),
	shadeColor: Ad.optional(),
	shadeOpacity: kd.optional(),
	shadeSoftness: jd.max(1).optional(),
	specularColor: Ad.optional(),
	specularOpacity: kd.optional(),
	specularCenter: hl([K(), K()]).optional(),
	specularRadius: hl([jd, jd]).optional(),
	specularShift: K().min(-1).max(1).optional()
});
function Nd(e, t, n) {
	let r = e.geometry;
	if (r) for (let i = 0; i < r.indices.length; i += 3) {
		let [a, o, s] = [
			r.indices[i] * 2,
			r.indices[i + 1] * 2,
			r.indices[i + 2] * 2
		], c = n[0] / t[0] - r.uv[a], l = n[1] / t[1] - r.uv[a + 1], u = r.uv[o] - r.uv[a], d = r.uv[o + 1] - r.uv[a + 1], f = r.uv[s] - r.uv[a], p = r.uv[s + 1] - r.uv[a + 1], m = u * p - d * f, h = (c * p - l * f) / m, g = (u * l - d * c) / m;
		if (!(h >= -1e-9 && g >= -1e-9 && h + g <= 1 + 1e-9)) continue;
		let _ = r.vertices;
		return Ru(e.matrix, (1 - h - g) * _[a] + h * _[o] + g * _[s], (1 - h - g) * _[a + 1] + h * _[o + 1] + g * _[s + 1]);
	}
	return Ru(e.matrix, ...n);
}
function Pd(e, t) {
	let n = ou(t), { bones: r, bindings: i, drawOrder: a, layerSettings: o, castShadows: s, eyes: c, gates: l, semantics: u, morphs: d, headCalibration: f } = Od.parse(t);
	if (n.guidance) for (let e of n.guidance.conditions) e.ranges?.length && l.push({
		slot: e.slot,
		from: e.from,
		to: e.to,
		ranges: e.ranges
	});
	let p = new Map(i.map((e) => [e.layerId, e]));
	if (p.size !== i.length) throw Error("重复图层绑定");
	let m = new Map(e.layers.map((e) => [e.layerId, e])), h = new Map(o.map((e) => [e.layerId, e]));
	for (let e of o) {
		if (!m.has(e.layerId) || h.get(e.layerId) !== e) throw Error("未知或重复的图层设置 " + e.layerId);
		if (e.peekAfter && !m.has(e.peekAfter)) throw Error("未知透发锚点图层 " + e.peekAfter);
		if (e.clipTo) {
			if (!m.has(e.clipTo)) throw Error("未知裁切目标图层 " + e.clipTo);
			if (e.clipTo === e.layerId) throw Error("图层不能自裁切 " + e.layerId);
		}
	}
	let g = (e) => {
		for (let t of e) {
			if (!t.casters.length || !t.receivers.length) throw Error("投影配置须同时指定投射与受影图层");
			for (let e of t.casters) if (!m.has(e)) throw Error("未知投影投射图层 " + e);
			for (let e of t.receivers) if (!m.has(e)) throw Error("未知投影受影图层 " + e);
			if (!Number.isFinite(t.offset[0]) || !Number.isFinite(t.offset[1])) throw Error("投影偏移须为有限数值");
			if (t.opacity !== void 0 && (!Number.isFinite(t.opacity) || t.opacity < 0 || t.opacity > 1)) throw Error("投影不透明度须在 [0, 1] 内");
			if (t.blur !== void 0 && (!Number.isFinite(t.blur) || t.blur < 0 || t.blur > 64)) throw Error("投影模糊半径须在 [0, 64] 内");
			if (t.color !== void 0 && (!Number.isInteger(t.color) || t.color < 0 || t.color > 16777215)) throw Error("投影颜色须为 0x000000..0xffffff 整数");
		}
	};
	g(s);
	let _ = e.layers;
	if (a) {
		if (a.length !== m.size || new Set(a).size !== m.size || a.some((e) => !m.has(e))) throw Error("绘制顺序必须恰好包含每个图层");
		_ = a.map((e) => m.get(e)), pu.parse({
			...e,
			layers: _
		});
	}
	let v = vu(n).values, y = Wu(r, v), b = new Map(n.parameters.map((e) => [e.id, e])), x = /* @__PURE__ */ new Map(), S = /* @__PURE__ */ new Map();
	for (let e of d) {
		if (!m.has(e.layerId)) throw Error("Morph 未知图层 " + e.layerId);
		for (let t of e.axes) if (!b.has(t.parameter)) throw Error(e.layerId + " Morph 未知参数 " + t.parameter);
		if (e.deltas = e.deltas.map((e) => e?.some((e) => e !== 0) ? e : null), !e.deltas.some(Boolean)) continue;
		let t = S.get(e.layerId) ?? {
			grids: [],
			cols: 1,
			rows: 1
		};
		t.grids.push(e), t.cols = Math.max(t.cols, e.grid[0]), t.rows = Math.max(t.rows, e.grid[1]), S.set(e.layerId, t);
	}
	let C = [], w = /* @__PURE__ */ new Set(), T = /* @__PURE__ */ new Set();
	function E(e) {
		if (!w.has(e.layerId)) {
			if (T.has(e.layerId)) throw Error("循环挂载 " + e.layerId);
			if (T.add(e.layerId), e.parentId) {
				let t = p.get(e.parentId);
				if (!t) throw Error(e.layerId + " 缺少父绑定 " + e.parentId);
				E(t);
			}
			T.delete(e.layerId), w.add(e.layerId), C.push(e);
		}
	}
	for (let e of i) {
		if (!m.get(e.layerId)) throw Error("绑定缺少图层 " + e.layerId);
		if ([
			e.parentId,
			e.boneId,
			e.boneChain
		].filter(Boolean).length > 1 || e.jointSoftnessPx !== void 0 && !e.boneChain || e.boneId && !y.byId.has(e.boneId) || e.parentId && e.restOffset || !!e.restOffset != !!e.bindOrigin || e.boneId && !e.restOffset) throw Error(e.layerId + " 骨骼绑定或静止偏移无效 " + (e.boneId ?? ""));
		if (e.restOffset) {
			let [t, n, r, i] = e.restOffset, a = t * i - n * r;
			if (!Number.isFinite(a) || a === 0) throw Error(e.layerId + " 静止偏移不可逆");
		}
		let t = [
			...(e.drives ?? []).map((e) => e.parameter),
			e.deformer?.parameter,
			e.spring?.parameter,
			...e.variant?.contact ?? []
		];
		for (let n of t) if (n !== void 0 && !b.has(n)) throw Error(e.layerId + " 未知参数 " + n);
		if (e.spring && !e.deformer) throw Error(e.layerId + " 次级运动缺少变形器");
		if (e.variant && !n.slots.find((t) => t.id === e.variant.slot)?.states.includes(e.variant.state)) throw Error("未知差分 " + e.layerId);
		E(e);
	}
	let D = Object.fromEntries(n.slots.map((e) => [e.id, e.default])), O = /* @__PURE__ */ new Set();
	for (let e of c) {
		for (let t of [
			e.iris,
			e.white,
			e.closed
		]) {
			if (O.has(t) || t === e.head) throw Error("重复眼部绑定 " + t);
			O.add(t);
		}
		if (!!e.inner != !!e.outer || e.inner && e.outer && e.inner[0] === e.outer[0] && e.inner[1] === e.outer[1]) throw Error("眼角锚点无效 " + e.iris);
		for (let t of [
			e.iris,
			e.white,
			e.closed,
			e.head
		]) if (!m.has(t)) throw Error("眼部图层缺失 " + t);
		let [t, n, r, i] = m.get(e.iris).rect;
		if (e.pupil && (e.pupil[0] < t || e.pupil[1] < n || e.pupil[0] > t + r || e.pupil[1] > n + i)) throw Error("瞳孔中心超出虹膜切片 " + e.iris);
		for (let t of [
			e.x,
			e.y,
			e.blink
		]) if (!b.has(t)) throw Error("眼部参数缺失 " + t);
		if (!p.has(e.head) || [
			e.iris,
			e.white,
			e.closed
		].some((t) => p.get(t)?.parentId !== e.head) || Math.min(...e.radius) <= 0 || Math.min(...e.travel) < 0) throw Error("遮罩挂载或半径无效 " + e.iris);
	}
	for (let e of l) {
		if (!n.slots.find((t) => t.id === e.slot)?.transitions.some((t) => t.from === e.from && t.to === e.to)) throw Error("未知转换条件 " + e.slot);
		for (let t of e.anchors ?? []) for (let e of [t.from, t.to]) if (!m.has(e.layerId)) throw Error("缺少接触部件 " + e.layerId);
	}
	for (let e of l.flatMap((e) => e.ranges ?? [])) if (!b.has(e.parameter) || e.min > e.max) throw Error("无效的条件范围 " + e.parameter);
	function k(e, t, n) {
		let r = e.boneId ?? e.boneChain?.[0];
		if (r && !t.has(r)) throw Error("未知目标骨骼 " + r);
		if (!e.restOffset) return r ? zu(t.get(r).matrix, Vu(y.rest.get(r).matrix)) : e.parentId ? n.get(e.parentId) : Lu;
		let i = r ? t.get(r).matrix : Lu, [a, o] = e.bindOrigin;
		return zu(zu(i, e.restOffset), Bu(-a, -o));
	}
	let A = /* @__PURE__ */ new Map();
	for (let e of C) A.set(e.layerId, k(e, y.rest, A));
	function j(e) {
		let t = m.get(e);
		if (!t) throw Error("未知图层 " + e);
		return [t.rect[2], t.rect[3]];
	}
	function M(e) {
		let t = m.get(e);
		if (!t) throw Error("未知图层 " + e);
		return zu(A.get(e) ?? Lu, Bu(t.rect[0], t.rect[1]));
	}
	function N(e, t) {
		let n = [];
		for (let r = 0; r < e.length; r += 2) n.push(...Ru(t, e[r], e[r + 1]));
		return n;
	}
	for (let e of i) {
		if (!e.mesh && !e.deformer && !e.boneChain) continue;
		let [t, n] = j(e.layerId), r = M(e.layerId), i = e.mesh ? Cu(e.mesh, t, n) : e.deformer ? Pu(e.deformer, t, n)(0) : Gu(t, n), a;
		if (e.boneChain) {
			try {
				a = qu(e.boneChain, e.jointSoftnessPx, y.byId, y.rest, r, i);
			} catch (t) {
				throw Error(e.layerId + " · " + String(t));
			}
			i = a.geometry;
		}
		let o = e.deformer ? Pu(e.deformer, t, n, e.mesh || a ? i : void 0, !1) : () => i;
		x.set(e.layerId, {
			at: o,
			chain: a,
			restGeometry: i,
			restWorld: N(i.vertices, r)
		});
	}
	let P = /* @__PURE__ */ new Map();
	function ee(e, t, n) {
		let r = `${t}x${n}`, i = P.get(e);
		if (i && i.key === r) return i;
		let [a, o] = j(e), s = M(e), c = x.get(e), l = p.get(e), u, d;
		c?.chain ? (u = td(c.chain.geometry, a, o, t, n), d = c.chain.skinFor(u)) : u = c && (l?.mesh || l?.deformer) ? td(c.at(0), a, o, t, n) : Xu(a, o, t, n);
		let f = {
			key: r,
			restGeometry: u,
			restWorld: N(u.vertices, s),
			skin: d
		};
		return P.set(e, f), f;
	}
	let F = /* @__PURE__ */ new Map();
	function te(e, t, n, r) {
		let i = F.get(e);
		if (i && i.source === t && i.cols === n && i.rows === r) return i;
		let [a, o] = j(e), s = ld(t, a, o, n, r), c = {
			...s,
			source: t,
			cols: n,
			rows: r,
			restWorld: N(s.geometry.vertices, M(e)),
			skinVectors: x.get(e)?.chain?.skinFor(s.geometry, !0)
		};
		return F.set(e, c), c;
	}
	function ne(e = v, t = D, i = {}, a = 0, l = {}, d = {}, f, w) {
		for (let t of Object.keys(e)) if (!b.has(t)) throw Error("未知参数 " + t);
		for (let t of n.parameters) if (!Number.isFinite(e[t.id])) throw Error(t.id + " @ " + a + " ms · 非有限或缺失参数");
		if (f) {
			for (let e of Object.keys(f)) if (!m.has(e)) throw Error("未知变形图层 " + e);
		}
		let T = w?.opacity, E = w?.slotMix;
		if (E) for (let [e, t] of Object.entries(E)) {
			let r = n.slots.find((t) => t.id === e);
			if (!r) throw Error("未知混合槽 " + e);
			for (let [n, i] of Object.entries(t)) if (!r.states.includes(n) || !Number.isFinite(i) || i < 0 || i > 1) throw Error("无效槽混合权重 " + e + "/" + n);
		}
		if (T) for (let [e, t] of Object.entries(T)) {
			if (!m.has(e)) throw Error("未知透明度图层 " + e);
			if (!Number.isFinite(t) || t < 0 || t > 1) throw Error(e + " @ " + a + " ms · 透明度须在 [0, 1] 范围内");
		}
		let O = w?.tint;
		if (O) for (let [e, t] of Object.entries(O)) {
			if (!m.has(e)) throw Error("未知着色图层 " + e);
			if (!Number.isInteger(t) || t < 0 || t > 16777215) throw Error(e + " @ " + a + " ms · 着色 tint 须为 0x000000..0xffffff 整数");
		}
		let A = w?.shading;
		if (A) for (let [e, t] of Object.entries(A)) {
			if (!m.has(e)) throw Error("未知动态着色图层 " + e);
			let n = Md.safeParse(t);
			if (!n.success) throw Error(e + " · 无效动态着色参数 " + n.error.message);
		}
		let j = w?.clipTo;
		if (j) for (let [e, t] of Object.entries(j)) {
			if (!m.has(e)) throw Error("未知裁切图层 " + e);
			if (t !== null) {
				if (!m.has(t)) throw Error("未知裁切目标图层 " + t);
				if (t === e) throw Error("图层不能自裁切 " + e);
			}
		}
		let M = w?.validateGeometry !== !1, P = /* @__PURE__ */ new Map(), F = y.evaluate(e, l, d), ne = /* @__PURE__ */ new Map(), re = /* @__PURE__ */ new Map();
		for (let t of C) {
			let [n, r] = t.pivot, i = 0, a = 0, o = 0, s = 1;
			for (let n of t.drives ?? []) {
				let t = e[n.parameter] - v[n.parameter];
				i += t * (n.x ?? 0), a += t * (n.y ?? 0), o += t * (n.degrees ?? 0), s += t * (n.opacity ?? 0);
			}
			if (s !== 1 && re.set(t.layerId, Math.max(0, Math.min(1, s))), t.restDegrees) {
				let e = t.restDegrees * Math.PI / 180, n = i;
				i = n * Math.cos(e) - a * Math.sin(e), a = n * Math.sin(e) + a * Math.cos(e);
			}
			let c = k(t, F, ne), l = o % 360 * Math.PI / 180, u = Math.cos(l), d = Math.sin(l);
			ne.set(t.layerId, zu(c, [
				u,
				d,
				-d,
				u,
				n + i - u * n + d * r,
				r + a - d * n - u * r
			]));
		}
		let I = _.map((n) => {
			let r = ne.get(n.layerId) ?? Lu, o = p.get(n.layerId), s = x.get(n.layerId), [c, l, u, d] = n.rect, m = o?.pivot ?? [c + u / 2, l + d / 2], g = h.get(n.layerId), _ = o?.variant && E?.[o.variant.slot], y = _ && o?.variant ? _[o.variant.state] ?? 0 : void 0, b = {
				layerId: n.layerId,
				pivot: Ru(r, ...m),
				matrix: zu(r, [
					1,
					0,
					0,
					1,
					c,
					l
				]),
				visible: y === void 0 ? o?.variant ? t[o.variant.slot] === o.variant.state : g?.visible ?? n.visible : y > 0
			}, C = re.get(n.layerId), w = T?.[n.layerId];
			(C !== void 0 || w !== void 0 || y !== void 0) && (b.opacity = (C ?? 1) * (w ?? 1) * (y ?? 1));
			let D = O?.[n.layerId];
			D !== void 0 && (b.tint = D), A?.[n.layerId] && (b.shading = A[n.layerId]), g?.peekOpacity && g.peekOpacity > 0 && (b.peekOpacity = g.peekOpacity, g.peekAfter && (b.peekAfter = g.peekAfter));
			let k = j && Object.hasOwn(j, n.layerId) ? j[n.layerId] ?? void 0 : g?.clipTo;
			if (k && (b.clipTo = k), !b.matrix.every(Number.isFinite) || !b.pivot.every(Number.isFinite)) throw Error(n.layerId + " @ " + a + " ms · 非有限世界变换");
			let M = f?.[n.layerId], N, I = 0, ie = 0;
			if (M !== void 0) {
				let { field: e, cols: t, rows: r, minRatio: i } = Yu(M, n.layerId), o = ee(n.layerId, t, r);
				N = o, I = t, ie = r;
				let s = nd(o.restGeometry, n.rect, e, n.layerId, a);
				b.geometry = o.skin ? o.skin(F, s) : s, P.set(n.layerId, {
					restWorld: o.restWorld,
					minRatio: i
				});
			} else if (s) {
				let t = o?.deformer ? e[o.deformer.parameter] - v[o.deformer.parameter] + (i[n.layerId] ?? 0) : 0, r = s.at(t);
				b.geometry = s.chain ? s.chain.posed(F).geometry(r) : r;
			}
			let ae = S.get(n.layerId);
			if (ae) {
				let t, r, i = Math.max(N ? P.get(n.layerId)?.minRatio ?? .01 : 0, o?.deformer?.minRatio ?? 0);
				for (let a of ae.grids) {
					let o = sd(a, e);
					o && (t ??= te(n.layerId, N?.restGeometry ?? s?.restGeometry, I >= ae.cols ? 1 : ae.cols, ie >= ae.rows ? 1 : ae.rows), r ??= Array(t.geometry.uv.length).fill(0), cd(t.geometry.uv, a.grid, o, r), i = Math.max(i, a.minRatio ?? .01));
				}
				if (t && r && r.some((e) => e !== 0)) {
					let e = t.geometry, a = t.posedVertices(b.geometry), o = t.skinVectors?.(F, {
						...e,
						vertices: r
					}).vertices ?? r;
					for (let e = 0; e < a.length; e++) a[e] = a[e] + o[e];
					b.geometry = {
						...e,
						vertices: a
					}, P.set(n.layerId, {
						restWorld: t.restWorld,
						minRatio: i || void 0
					});
				}
			}
			return b;
		}), ie = new Map(I.map((e) => [e.layerId, e]));
		for (let t of c) {
			let n = ne.get(t.head), r = ie.get(t.iris), i = ie.get(t.white), a = ie.get(t.closed), o = u.ellipses.find((e) => e.x === t.x && e.y === t.y), s = e[t.x] / (t.units?.[0] ?? o?.a ?? 1), c = e[t.y] / (t.units?.[1] ?? o?.b ?? 1), l = Math.min(1, Math.max(0, e[t.blink])), d = t.corners[(s < 0 ? 0 : 1) + (c < 0 ? 0 : 2)], f = Math.abs(s * c), p = t.inner && t.outer ? [(t.inner[0] + t.outer[0]) / 2, (t.inner[1] + t.outer[1]) / 2] : t.center, m = t.inner && t.outer ? [t.outer[0] - t.inner[0], t.outer[1] - t.inner[1]] : [1, 0], h = Math.hypot(...m), g = m[0] / h * (m[0] < 0 ? -1 : 1), _ = m[1] / h * (m[0] < 0 ? -1 : 1), v = t.inner ? h / 2 : t.radius[0], y = s * t.travel[0] + d[0] * f, b = (c * t.travel[1] + d[1] * f) * (1 - l), x = y * g - b * _, S = y * _ + b * g, C = n[0] * x + n[2] * S, w = n[1] * x + n[3] * S;
			r.matrix[4] += C, r.matrix[5] += w, r.pivot = [r.pivot[0] + C, r.pivot[1] + w], a.visible = l >= t.threshold, r.visible &&= !a.visible, i.visible &&= !a.visible;
			let T = Array.from({ length: 48 }, (e, r) => {
				let i = r * Math.PI / 24, a = v * Math.cos(i), o = t.radius[1] * (1 - l) * Math.sin(i);
				return Ru(n, p[0] + g * a - _ * o, p[1] + _ * a + g * o);
			});
			r.mask = T, i.mask = T;
		}
		for (let { anchor: t, points: n, layers: r, followMorph: i } of w?.clipPolygons ?? []) {
			if (!ie.has(t)) throw Error("未知裁切锚点 " + t);
			if (n.length < 3 || !n.every(([e, t]) => Number.isFinite(e) && Number.isFinite(t))) throw Error(t + " · 裁切轮廓需要至少三个有限坐标点");
			let a = ne.get(t) ?? Lu, o = n, s = i && S.get(t);
			if (s) {
				let [r, i, a, c] = m.get(t).rect, l = n.flatMap(([e, t]) => [(e - r) / a, (t - i) / c]), u = Array(l.length).fill(0);
				for (let t of s.grids) {
					let n = sd(t, e);
					n && cd(l, t.grid, n, u);
				}
				o = n.map(([e, t], n) => [e + u[2 * n], t + u[2 * n + 1]]);
			}
			let c = o.map(([e, t]) => Ru(a, e, t));
			for (let e of r) {
				let t = ie.get(e);
				if (!t) throw Error("未知裁切图层 " + e);
				t.mask = c;
			}
		}
		for (let e of o) e.visible === !1 && (ie.get(e.layerId).visible = !1);
		if (M) for (let e of I) {
			let t = e.geometry;
			if (!t || !e.visible || e.opacity === 0 || m.get(e.layerId).opacity === 0) continue;
			let n = P.get(e.layerId), r = x.get(e.layerId), i = n?.restWorld ?? r?.restWorld;
			if (!i) continue;
			let o = p.get(e.layerId)?.deformer, s = !!r?.chain, c = e.matrix[0] * e.matrix[3] - e.matrix[1] * e.matrix[2], l = n?.minRatio ?? o?.minRatio ?? .01, u = o?.minArea ?? 1e-8, d = !s && c > 0 ? c : 1;
			try {
				Au(i, N(t.vertices, e.matrix), t.indices, u * Math.min(1, d), l * d);
			} catch (t) {
				throw t instanceof wu ? new wu(e.layerId + " @ " + a + " ms · " + t.message, t.polygons) : t;
			}
		}
		let ae = w?.shadows === void 0 ? s : w.shadows;
		return w?.shadows !== void 0 && w.shadows.length && g(w.shadows), {
			...r.length ? { bones: [...F.values()] } : {},
			parts: I,
			...ae.length ? { shadows: ae } : {},
			parameters: e,
			slots: { ...t }
		};
	}
	return {
		caps: n,
		skeleton: y,
		settings: h,
		layerSize: j,
		controlMapper(e, t) {
			let n = t.parts.find((t) => t.layerId === e), r = x.get(e)?.chain?.posed(new Map(t.bones?.map((e) => [e.boneId, e])));
			return (e, t) => Ru(n.matrix, ...r?.point(e, t) ?? t);
		},
		restLayerMatrix: M,
		bindings: i,
		eyes: c,
		gates: l,
		defaultSlots: D,
		headCalibration: f,
		pose: ne
	};
}
var Fd = (e) => e * e * (3 - 2 * e);
function Id(e, t, n) {
	let r = [{
		at: e,
		first: ""
	}], i = /* @__PURE__ */ new Set([e]);
	for (let e = 0; e < r.length; e++) for (let a of n) {
		let n = r[e];
		if (a.from !== n.at || i.has(a.to)) continue;
		let o = n.first || a.to;
		if (a.to === t) return o;
		i.add(a.to), r.push({
			at: a.to,
			first: o
		});
	}
	throw Error("差分路径不存在 " + e + " → " + t);
}
function Ld(e, t) {
	return e.clip.intent(t - e.start, e.loop);
}
function Rd(e, t, n, r = !1) {
	let i = {
		clip: yu(t, n),
		start: 0,
		loop: r
	}, a, o = 0, s = 0, c = -1, l = new Map(e.caps.slots.map((e) => [e.id, {
		state: e.default,
		entered: 0,
		queue: [],
		returning: !1,
		requested: 0,
		contact: Object.create(null)
	}])), u = new Map(e.bindings.filter((e) => e.spring).map((e) => [e.layerId, {
		offset: 0,
		speed: 0,
		phase: e.spring.phase
	}])), d = new Map(u);
	function f(t) {
		let n = Ld(i, t);
		if (!a || t >= a.start + a.duration) return n;
		let r = a.source(t), o = Math.max(0, (t - a.start) / a.duration), s = Fd(o), c = 6 * o * (1 - o) / a.duration;
		for (let t of e.caps.parameters) {
			let e = r.values[t.id], i = n.values[t.id];
			n.values[t.id] = e + (i - e) * s, n.velocities[t.id] = r.velocities[t.id] * (1 - s) + n.velocities[t.id] * s + (i - e) * c;
		}
		return n;
	}
	function p(t, n) {
		for (let r of e.caps.slots) {
			let i = l.get(r.id);
			if (i.queue = [], !(i.returning || i.state === r.default)) {
				i.returning = !0, i.requested = (Math.floor(t / 10) + 1) * 10;
				for (let t of e.bindings) if (t.variant?.slot === r.id && t.variant.state === i.state) for (let e of t.variant.contact ?? []) Object.hasOwn(i.contact, e) || (i.contact[e] = n.values[e]);
			}
		}
	}
	function m(t) {
		let n = t - i.start, r = i.clip.motion, a = i.loop ? Math.max(0, Math.floor(Math.max(0, c) / r.durationMs) - 1) : 0, o = i.loop ? Math.floor(n / r.durationMs) : 0;
		for (let i = a; i <= o; i++) for (let a of r.requests) {
			let o = a.timeMs + i * r.durationMs;
			if (o <= c || o > n) continue;
			if (!e.bindings.some((e) => e.variant?.slot === a.slot && e.variant.state === a.to)) throw Error("差分缺少已绑定切片 " + a.slot + " / " + a.to);
			let s = l.get(a.slot);
			!s.queue.length && !s.returning && (s.requested = t), s.queue.push(a.to);
		}
		c = n;
	}
	function h(t, n) {
		m(t), !i.loop && t - i.start > i.clip.motion.durationMs && p(t, n);
		for (let r of e.caps.slots) {
			let i = l.get(r.id), a = i.returning ? Id(i.state, r.default, r.transitions) : i.queue[0];
			if (!a) continue;
			if (a === i.state) {
				i.queue.shift();
				continue;
			}
			let o = r.transitions.find((e) => e.from === i.state && e.to === a);
			if (!o) throw Error("非法差分边 " + r.id + " " + i.state + " → " + a);
			let s = Math.ceil(Math.max(i.requested, i.entered + o.minHoldMs) / 10) * 10, [c, d] = o.exitWindowMs, f = Math.ceil((s + c) / 10) * 10, p = Math.floor((s + d) / 10) * 10;
			if (f > p) throw Error(r.id + " @ " + t + " ms · 退场窗口内没有模拟步");
			let m = e.gates.filter((e) => e.slot === r.id && e.from === i.state && e.to === a);
			if (!(t < f || i.returning && (!m.length || Object.keys(i.contact).length) && t < p)) {
				if (t > p) throw Error(r.id + " @ " + t + " ms · 已错过转换窗口");
				if (m.length) {
					let n = g(t), o = Object.fromEntries([...u].map(([e, t]) => [e, t.offset])), s = Object.fromEntries([...l].map(([e, t]) => [e, t.state])), c = new Map(e.pose(n.values, s, o, t).parts.map((e) => [e.layerId, e])), d = "";
					for (let t of m) {
						for (let e of t.ranges ?? []) (n.values[e.parameter] < e.min || n.values[e.parameter] > e.max) && (d = e.parameter);
						for (let n of t.anchors ?? []) {
							let t = Nd(c.get(n.from.layerId), e.layerSize(n.from.layerId), n.from.local), r = Nd(c.get(n.to.layerId), e.layerSize(n.to.layerId), n.to.local);
							Math.hypot(t[0] - r[0], t[1] - r[1]) > n.tolerancePx && (d = n.from.layerId + " / " + n.to.layerId);
						}
					}
					if (d) {
						if (t >= p) throw Error(r.id + " " + i.state + " → " + a + " @ " + t + " ms · 窗口内未对齐 " + d);
						continue;
					}
				}
				if (i.returning && c === d) {
					for (let [e, a] of Object.entries(i.contact)) if (Math.abs(n.values[e] - a) > 1e-9 || Math.abs(n.velocities[e]) > 1e-9) throw Error(r.id + " @ " + t + " ms · 接触参数 " + e + " 需要非零退场窗口");
				}
				i.state = a, i.entered = t, i.requested = t + 10, i.contact = Object.create(null);
				for (let t of e.bindings) if (t.variant?.slot === r.id && t.variant.state === a) for (let e of t.variant.contact ?? []) i.contact[e] = n.values[e];
				i.returning || i.queue.shift(), i.state === r.default && (i.returning = !1, i.contact = Object.create(null));
			}
		}
	}
	function g(t) {
		let n = f(t);
		for (let r of e.caps.slots) {
			let e = l.get(r.id);
			if (!e.returning) {
				for (let [t, r] of Object.entries(e.contact)) n.values[t] = r, n.velocities[t] = 0;
				continue;
			}
			let i = Id(e.state, r.default, r.transitions), a = r.transitions.find((t) => t.from === e.state && t.to === i), o = Math.ceil(Math.max(e.requested, e.entered + a.minHoldMs) / 10) * 10, [s, c] = a.exitWindowMs, u = c > s ? Math.max(0, Math.min(1, (t - o - s) / (c - s))) : 0;
			for (let [t, r] of Object.entries(e.contact)) {
				if (u === 0) {
					n.values[t] = r, n.velocities[t] = 0;
					continue;
				}
				let e = n.values[t];
				n.values[t] = r + (e - r) * Fd(u), n.velocities[t] = n.velocities[t] * Fd(u) + (c > s ? (e - r) * 6 * u * (1 - u) / (c - s) : 0);
			}
		}
		return _u(e.caps, n);
	}
	function _(t) {
		let n = g(t), r = 10 / 1e3;
		for (let i of e.bindings) {
			if (!i.spring) continue;
			let a = i.spring, o = u.get(i.layerId), s = e.caps.parameters.find((e) => e.id === a.parameter), c = o.phase + r * 2 * Math.PI * a.hz, l = n.values[a.parameter] - s.default + a.amplitude * Math.sin(c), f = (o.speed + r * a.stiffness * (l - o.offset)) / (1 + r * a.damping + r * r * a.stiffness), p = o.offset + r * f;
			if (![
				f,
				p,
				c
			].every(Number.isFinite)) throw Error(i.layerId + " @ " + t + " ms · 非有限次级运动");
			d.set(i.layerId, {
				offset: p,
				speed: f,
				phase: c
			});
		}
	}
	function v(t) {
		let n = g(t), r = Object.fromEntries([...l].map(([e, t]) => [e, t.state])), i = (t - o) / 10, a = Object.fromEntries([...u].map(([e, t]) => {
			let n = d.get(e);
			return [e, {
				offset: t.offset + (n.offset - t.offset) * i,
				speed: t.speed + (n.speed - t.speed) * i,
				phase: t.phase + (n.phase - t.phase) * i
			}];
		})), s = Object.fromEntries(Object.entries(a).map(([e, t]) => [e, t.offset]));
		return {
			timeMs: t,
			...e.pose(n.values, r, s, t),
			velocities: n.velocities,
			secondary: a
		};
	}
	return h(0, f(0)), _(0), {
		advanceTo(t) {
			if (!Number.isFinite(t) || t < s) throw Error("播放器时间无效或倒退");
			for (!u.size && !i.clip.motion.requests.length && e.caps.slots.every((e) => l.get(e.id).state === e.default && !l.get(e.id).queue.length) && (o = Math.floor(t / 10) * 10); o + 10 <= t;) {
				o += 10;
				for (let [e, t] of d) u.set(e, t);
				h(o, f(o)), _(o);
			}
			return s = t, v(s);
		},
		transition(n, r = {}) {
			let o = r.durationMs ?? 180, l = r.phaseMs ?? 0;
			if (!Number.isFinite(o) || o <= 0 || !Number.isFinite(l) || l < 0) throw Error("过渡时长或相位无效");
			let u = yu(t, n), d = r.loop ?? !1;
			u.intent(l, d);
			let m = i, h = f(s), g = s, _ = a && s < a.start + a.duration ? (t) => ({
				values: Object.fromEntries(e.caps.parameters.map((e) => [e.id, h.values[e.id] + (t - g) * h.velocities[e.id]])),
				velocities: h.velocities
			}) : (e) => Ld(m, e);
			return p(s, h), a = {
				start: s,
				duration: o,
				source: _
			}, i = {
				clip: u,
				loop: d,
				start: s - l
			}, c = l - 2 ** -52 * Math.max(1, l), v(s);
		}
	};
}
// packages/rig-core/dist/interaction.js
function zd(e, t, n, r) {
	let i = Rd(e, t, n, !0), a = yu(t, r).motion.durationMs, o;
	function s(e) {
		let t = i.advanceTo(e);
		return o === void 0 ? t : (o = void 0, i.transition(n, {
			loop: !0,
			phaseMs: e
		}));
	}
	function c(e) {
		return o !== void 0 && o <= e && s(o), i.advanceTo(e);
	}
	function l(e) {
		return o !== void 0 && o < e && s(o), s(e);
	}
	function u(e) {
		return c(e), o = e + a, i.transition(r, { loop: !1 });
	}
	return {
		advanceTo: c,
		trigger: u,
		returnToIdle: l
	};
}
// packages/rig-core/dist/release.js
var Bd = G().regex(/^motions\/[^/\\:]+\.json$/), Vd = J({
	format: Y("koma-rig.release.v1"),
	rigId: G().min(1),
	rigVersion: Zc().positive(),
	idle: Bd,
	response: Bd,
	files: _l(G().regex(/^(?:(?:rig|manifest|acceptance|rig-capabilities(?:\.schema)?)\.json|reference\.png|textures\/[A-Za-z0-9_-]+\.png|motions\/[^/\\:]+\.json)$/), G().regex(/^[a-f0-9]{64}$/))
}), Hd = G().min(1), Ud = { layerId: Hd };
sl({
	semantics: sl({ parameters: q(Kl) }),
	bones: q(Uu).default([]),
	bindings: q(xd).default([]),
	drawOrder: q(Hd).optional(),
	layerSettings: q(Ed).optional(),
	castShadows: q(Dd).optional(),
	morphs: q(ad).optional(),
	headCalibration: vd.optional()
}), dl("op", [
	J({
		op: Y("set-parameter"),
		parameter: Kl
	}),
	J({
		op: Y("remove-parameter"),
		parameterId: Hd
	}),
	J({
		op: Y("add-bone"),
		boneId: Hd,
		name: Hd.optional(),
		parentBoneId: Hd.optional(),
		start: X.optional(),
		end: X,
		snap: $c().optional()
	}),
	J({
		op: Y("edit-bone"),
		boneId: Hd,
		changes: Uu.omit({
			boneId: !0,
			parentBoneId: !0
		}).partial()
	}),
	J({
		op: Y("place-bone"),
		boneId: Hd,
		start: X,
		end: X
	}),
	J({
		op: Y("repivot-bone"),
		boneId: Hd,
		pivot: X,
		keepEnd: $c().optional()
	}),
	J({
		op: Y("reparent"),
		boneId: Hd,
		parentBoneId: Hd.nullable()
	}),
	J({
		op: Y("remove-bone"),
		boneId: Hd
	}),
	J({
		op: Y("bind"),
		...Ud,
		boneId: Hd
	}),
	J({
		op: Y("bind-chain"),
		...Ud,
		boneChain: q(Hd).min(2),
		jointSoftnessPx: K().positive().optional()
	}),
	J({
		op: Y("unbind"),
		...Ud
	}),
	Ed.extend({ op: Y("set-layer") }),
	J({
		op: Y("draw-order"),
		layers: q(Hd)
	}),
	J({
		op: Y("create-ffd"),
		...Ud,
		parameter: Hd,
		size: ll([Y(3), Y(4)]),
		locked: q(Zc().nonnegative()).optional(),
		maxDisplacementPx: K().nonnegative().optional(),
		minArea: K().positive(),
		minRatio: K().positive()
	}),
	J({
		op: Y("ffd-point"),
		...Ud,
		index: Zc().nonnegative(),
		offset: X
	}),
	J({
		op: Y("set-mesh"),
		...Ud,
		mesh: Su.nullable()
	}),
	J({
		op: Y("set-deformer"),
		...Ud,
		deformer: xu.nullable()
	}),
	J({
		op: Y("set-cast-shadows"),
		castShadows: q(Dd)
	}),
	J({
		op: Y("set-morphs"),
		morphs: q(ad)
	}),
	J({
		op: Y("set-head-calibration"),
		headCalibration: vd.nullable()
	})
]);
// packages/rig-core/dist/physics.js
var Wd = Math.PI / 180, Gd = 180 / Math.PI, Kd = (e, t, n) => e < t ? t : e > n ? n : e, qd = (e) => {
	let t = Kd(e, 0, 1);
	return t * t * (3 - 2 * t);
};
function Jd(e, t) {
	return !(t > 0) || !Number.isFinite(t) || !Number.isFinite(e) ? 0 : t * Math.tanh(e / t);
}
function Yd(e, t = 0) {
	if (!(e > 0) || !Number.isFinite(e)) throw Error("createLowPass rateHz 必须为正有限数");
	return {
		value: t,
		step(t, n) {
			if (!(n > 0) || !Number.isFinite(n)) return this.value;
			let r = 1 - Math.exp(-e * n);
			return this.value += (t - this.value) * r, this.value;
		},
		reset(e = t) {
			this.value = e;
		}
	};
}
function Xd(e) {
	let { stiffness: t, damping: n, softLimit: r, maxStepSec: i = .01 } = e;
	if (!(t > 0) || !Number.isFinite(t)) throw Error("createDampedSpring stiffness 必须为正有限数");
	if (!(n >= 0) || !Number.isFinite(n)) throw Error("createDampedSpring damping 必须为非负有限数");
	let a = e.max === void 0 ? r === void 0 ? Infinity : r * 1.6 : e.max;
	if (!(a > 0)) throw Error("createDampedSpring max 必须为正数");
	if (r !== void 0 && !(r > 0)) throw Error("createDampedSpring softLimit 必须为正数");
	return {
		stiffness: t,
		damping: n,
		max: a,
		softLimit: r,
		pos: 0,
		vel: 0,
		acc: 0,
		get value() {
			return r === void 0 ? this.pos : Jd(this.pos, r);
		},
		step(e, r) {
			if (!(r > 0) || !Number.isFinite(r)) return this.value;
			let o = Math.min(r, .1), s = Math.max(1, Math.ceil(o / i)), c = o / s;
			for (let r = 0; r < s; r++) {
				let r = t * (e - this.pos) - n * this.vel;
				this.vel += r * c, this.pos += this.vel * c, this.acc = r;
			}
			return this.pos > a ? (this.pos = a, this.vel > 0 && (this.vel *= .25)) : this.pos < -a && (this.pos = -a, this.vel < 0 && (this.vel *= .25)), this.value;
		},
		reset(e = 0) {
			this.pos = Kd(e, -a, a), this.vel = 0, this.acc = 0;
		}
	};
}
function Zd(e) {
	let { stiffness: t, damping: n, maxPx: r, inertiaGain: i = 4.2, angularGain: a = .16, gravityGain: o = .45, breezeGain: s = 2.5, boneLengthPx: c = 260, downwardBone: l = !0, maxBoneDeg: u = 6 } = e;
	if (!(c > 0) || !Number.isFinite(c)) throw Error("createHairStrand boneLengthPx 必须为正有限数");
	let d = Xd({
		stiffness: t,
		damping: n,
		softLimit: r,
		max: r * 1.75
	}), f = l ? -1 : 1;
	return {
		spring: d,
		step(e) {
			let { headYawVel: t = 0, headAngVel: n = 0, headWorldRot: r = 0, breezeX: l = 0, extraTargetX: p = 0, dtSec: m } = e, h = r * o - t * i - n * a + l * s + p, g = d.step(h, m), _ = g / c * f * Gd;
			return {
				dx: g,
				vel: d.vel,
				boneRotationDeg: Jd(_, u)
			};
		},
		reset() {
			d.reset(0);
		}
	};
}
function Qd(e, t) {
	let { rootX: n, rootY: r, spanLenPx: i, pinRatio: a = .22, tipPower: o = 1.6, extraField: s } = t;
	if (!(i > 0) || !Number.isFinite(i)) throw Error("createWeldedMeshField spanLenPx 必须为正有限数");
	let c = Kd(a, 0, .95), l = 1 - c;
	return (t, a, u, d) => {
		let [f, p] = e(t, a, u, d), m = Kd(Math.hypot(u - n, d - r) / i, 0, 1);
		if (m <= c || !s) return [f, p];
		let h = qd((m - c) / l) ** +o;
		if (h <= 1e-6) return [f, p];
		let [g, _] = s(t, a, u, d, h, m);
		return [f + g, p + _];
	};
}
function $d(e, t, n, r, i, a) {
	let [o, s] = e.center, c = t * e.yaw.deg * Wd, l = n * (n >= 0 ? e.pitch.downDeg : e.pitch.upDeg) * Wd, u = Math.cos(c), d = Math.sin(c), f = Math.cos(l), p = Math.sin(l), m = r - o, h = i - s, g = m * u + a * d, _ = -m * d * .3 + a * u, v = h * f + _ * p;
	return [g - m, v - h];
}
function ef() {
	return {
		softClamp: Jd,
		createLowPass: Yd,
		createDampedSpring: Xd,
		createHairStrand: Zd,
		createWeldedMeshField: Qd,
		projectHeadAccessory: $d
	};
}
// packages/rig-core/dist/spec.js
var tf = G().min(1), nf = (e) => Number(e.toFixed(3)), rf = (e) => [nf(e[0]), nf(e[1])], af = J({
	format: Y("koma-rig.spec.v1"),
	rigId: tf,
	rigVersion: Zc().positive(),
	canvas: J({
		width: Zc().positive(),
		height: Zc().positive()
	}),
	coordinates: J({
		origin: Y("top-left"),
		yAxis: Y("down"),
		rotation: Y("clockwise-degrees"),
		translateSpace: Y("parent-local"),
		scaleDefault: Y(1)
	}),
	bones: q(J({
		boneId: tf,
		name: tf,
		parentBoneId: tf.nullable(),
		length: K().nonnegative(),
		restRotation: K(),
		restStart: X,
		restEnd: X
	})),
	layers: q(J({
		layerId: tf,
		name: G(),
		visible: $c(),
		boundTo: J({
			boneId: tf.optional(),
			boneChain: q(tf).min(2).optional()
		}).optional(),
		deformerKind: yl(["ffd", "ribbon"]).optional(),
		hasMesh: $c()
	})),
	slots: ru.shape.slots,
	parameters: q(J({
		id: tf,
		meaning: G().min(1),
		unit: G(),
		default: K(),
		referenceRange: hl([K(), K()])
	})).optional(),
	headCalibration: vd.optional()
});
function of(e, t) {
	let n = pu.parse(e), r = Pd(n, t), i = r.pose(), a = new Map(n.layers.map((e) => [e.layerId, e.name])), o = new Map(r.bindings.map((e) => [e.layerId, e])), s = [];
	for (let [e, t] of r.skeleton.rest) {
		let n = r.skeleton.byId.get(e);
		s.push({
			boneId: e,
			name: n.name ?? n.boneId,
			parentBoneId: n.parentBoneId ?? null,
			length: nf(n.length),
			restRotation: nf(n.rotation),
			restStart: rf(t.start),
			restEnd: rf(t.end)
		});
	}
	let c = i.parts.map((e) => {
		let t = o.get(e.layerId), n = t?.boneChain ? { boneChain: [...t.boneChain] } : t?.boneId ? { boneId: t.boneId } : void 0;
		return {
			layerId: e.layerId,
			name: a.get(e.layerId) ?? e.layerId,
			visible: e.visible,
			...n ? { boundTo: n } : {},
			...t?.deformer ? { deformerKind: t.deformer.kind } : {},
			hasMesh: !!t?.mesh
		};
	}), l = r.caps.parameters.length ? r.caps.parameters.map((e) => ({
		id: e.id,
		meaning: e.meaning,
		unit: e.unit,
		default: e.default,
		referenceRange: e.referenceRange
	})) : void 0;
	return af.parse({
		format: "koma-rig.spec.v1",
		rigId: r.caps.rigId,
		rigVersion: r.caps.rigVersion,
		canvas: n.canvas,
		coordinates: {
			origin: "top-left",
			yAxis: "down",
			rotation: "clockwise-degrees",
			translateSpace: "parent-local",
			scaleDefault: 1
		},
		bones: s,
		layers: c,
		slots: r.caps.slots,
		...l ? { parameters: l } : {},
		...r.headCalibration ? { headCalibration: r.headCalibration } : {}
	});
}
// packages/rig-core/dist/work.js
var sf = G().min(1), cf = J({
	fit: yl(["contain", "cover"]).default("contain"),
	anchor: hl([K().min(0).max(1), K().min(0).max(1)]).default([.5, .5]),
	paddingPx: K().nonnegative().default(0)
}), lf = cf.partial(), uf = J({
	format: Y("koma-rig.work.v1"),
	id: sf,
	title: G().min(1).optional(),
	rig: G().min(1),
	performance: G().min(1).optional(),
	poster: G().min(1).optional(),
	viewport: lf.optional(),
	defaultState: sf.optional()
}), df = J({
	format: Y("koma-rig.performance.v1"),
	title: G().min(1).optional(),
	author: G().min(1).optional(),
	states: q(sf).optional(),
	triggers: q(sf).optional(),
	layers: J({
		back: ll([Y("2d"), Y(!1)]).optional(),
		front: ll([Y("2d"), Y(!1)]).optional()
	}).optional()
});
function ff(e) {
	return cf.parse(e ?? {});
}
function pf(e, t, n, r, i) {
	if (!(n > 0 && r > 0)) throw Error("画布尺寸必须大于 0");
	let { fit: a, anchor: o, paddingPx: s } = ff(i), c = Math.max(0, e - s * 2), l = Math.max(0, t - s * 2);
	if (c <= 0 || l <= 0) return {
		scale: 0,
		offsetX: s,
		offsetY: s,
		width: 0,
		height: 0
	};
	let u = c / n, d = l / r, f = a === "cover" ? Math.max(u, d) : Math.min(u, d), p = n * f, m = r * f;
	return {
		scale: f,
		offsetX: s + (c - p) * o[0],
		offsetY: s + (l - m) * o[1],
		width: p,
		height: m
	};
}
function mf(e, t, n, r, i, a, o, s, c) {
	if (!(i > 0 && a > 0 && o > 0 && s > 0)) return {
		inside: !1,
		down: c,
		x: 0,
		y: 0,
		nx: 0,
		ny: 0
	};
	let l = (e - n) / i * o, u = (t - r) / a * s;
	return {
		inside: l >= 0 && l <= o && u >= 0 && u <= s,
		down: c,
		x: l,
		y: u,
		nx: (l / o - .5) * 2,
		ny: (u / s - .5) * 2
	};
}
function hf(e, t, n, r, i = 2, a = 4096, o = 1) {
	let s = Number.isFinite(e) && e > 0 ? e : 1, c = Number.isFinite(t) && t > 0 ? t : 1, l = Number.isFinite(i) && i >= 1 ? i : 1, u = Number.isFinite(o) && o > 0 ? Math.min(1, o) : 1, d = Math.max(n, r), f = d > 0 && a > 0 ? Math.max(1, a / d) : l, p = Math.max(1, s * c);
	return Math.min(p, l, f) * u;
}
function gf(e, t = 10) {
	if (!Number.isFinite(e) || e < 0) throw Error("目标时间必须为非负有限数");
	if (!Number.isFinite(t) || t <= 0) throw Error("步长必须为正数");
	if (e === 0) return [{
		timeMs: 0,
		dtMs: 0
	}];
	let n = Math.floor(e / t), r = [];
	for (let e = 1; e <= n; e++) r.push({
		timeMs: e * t,
		dtMs: t
	});
	let i = e - n * t;
	return i > 1e-9 && r.push({
		timeMs: e,
		dtMs: i
	}), r;
}
function _f(e = "pause", t = 1e3) {
	let n = !1, r, i = -Infinity;
	function a(e) {
		return e instanceof Error ? `${e.name}:${e.message}` : String(e);
	}
	return {
		report(o, s) {
			if (e === "pause") return n ? {
				notify: !1,
				shouldPause: !0
			} : (n = !0, r = a(o), i = s, {
				notify: !0,
				shouldPause: !0
			});
			let c = a(o), l = Number.isFinite(t) && t >= 0 ? t : 1e3;
			return c === r && s - i < l ? {
				notify: !1,
				shouldPause: !1
			} : (r = c, i = s, {
				notify: !0,
				shouldPause: !1
			});
		},
		clear() {
			n = !1, r = void 0, i = -Infinity;
		}
	};
}
function vf(e) {
	let t = e.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, (e) => e.startsWith("/") ? " " : "\"\"");
	if (/(^|[;\n])\s*import\s+(?:[\s\S]*?\s+from\s+)?""/m.test(t) || /(^|[;\n])\s*export\s+(?:\*|\{[^}]*\})\s+from\s+""/m.test(t) || /\bimport\s*\(/.test(t)) throw Error("演出脚本必须为单文件自包含 ES Module，不支持外部 import / export-from / 动态 import()，请内联依赖或打包为单文件");
}
// node_modules/pixi.js/lib/environment-browser/browserExt.mjs
var yf = {
	extension: {
		type: T.Environment,
		name: "browser",
		priority: -1
	},
	test: () => !0,
	load: async () => {
		await import("./browserAll-Dj2BIuJL.js");
	}
}, bf = {
	extension: {
		type: T.Environment,
		name: "webworker",
		priority: 0
	},
	test: () => typeof self < "u" && self.WorkerGlobalScope !== void 0,
	load: async () => {
		await import("./webworkerAll-hBsfzomn.js");
	}
}, xf = /* @__PURE__ */ new Set(), Sf = !1;
function Cf(e, t, n = 2) {
	let r = t && t.length, i = r ? t[0] * n : e.length;
	xf.size && xf.clear();
	let a = wf(e, 0, i, n, !0), o = [];
	if (!a || a.next === a.prev) return o;
	let s = 0, c = 0, l = 0;
	if (r && (a = Mf(e, t, a, n)), e.length > 80 * n) {
		s = e[0], c = e[1];
		let t = s, r = c;
		for (let a = n; a < i; a += n) {
			let n = e[a], i = e[a + 1];
			n < s && (s = n), i < c && (c = i), n > t && (t = n), i > r && (r = i);
		}
		l = Math.max(t - s, r - c), l = l === 0 ? 0 : 32767 / l;
	}
	return Ef(a, o, s, c, l), o;
}
function wf(e, t, n, r, i) {
	let a = null;
	if (i === gp(e, t, n, r) > 0) for (let i = t; i < n; i += r) a = pp(i / r | 0, e[i], e[i + 1], a);
	else for (let i = n - r; i >= t; i -= r) a = pp(i / r | 0, e[i], e[i + 1], a);
	return a && op(a, a.next) && (mp(a), a = a.next), a;
}
function Tf(e, t = e) {
	let n = t === e, r = e, i;
	do
		i = !1, r !== r.next && (xf.size === 0 || !xf.has(r)) && (op(r, r.next) || ap(r.prev, r, r.next) === 0) ? ((n || r === t) && (t = r.prev), Sf = !0, mp(r), r = r.prev, i = !0) : (n || r !== t) && (r = r.next, i = !n);
	while (i || r !== t);
	return t;
}
function Ef(e, t, n, r, i) {
	i && Qf(e, n, r, i);
	let a = e, o = !1;
	for (; e.prev !== e.next;) {
		let s = e.prev, c = e.next;
		if (ap(s, e, c) < 0 && (i ? Of(e, n, r, i) : Df(e))) t.push(s.i, e.i, c.i), mp(e), e = c, a = c;
		else if (e = c, e === a) {
			if (Sf = !1, e = Tf(e), Sf) {
				a = e;
				continue;
			}
			if (!o) {
				e = kf(e, t), a = e, o = !0;
				continue;
			}
			Af(e, t, n, r, i);
			break;
		}
	}
}
function Df(e) {
	let t = e.prev, n = e, r = e.next, i = t.x, a = n.x, o = r.x, s = t.y, c = n.y, l = r.y, u = Math.min(i, a, o), d = Math.min(s, c, l), f = Math.max(i, a, o), p = Math.max(s, c, l), m = r.next;
	for (; m !== t;) {
		if (m.x >= u && m.x <= f && m.y >= d && m.y <= p && (i !== m.x || s !== m.y) && rp(i, s, a, c, o, l, m.x, m.y) && ap(m.prev, m, m.next) >= 0) return !1;
		m = m.next;
	}
	return !0;
}
function Of(e, t, n, r) {
	let i = e.prev, a = e, o = e.next, s = i.x, c = a.x, l = o.x, u = i.y, d = a.y, f = o.y, p = Math.min(s, c, l), m = Math.min(u, d, f), h = Math.max(s, c, l), g = Math.max(u, d, f), _ = tp(p, m, t, n, r), v = tp(h, g, t, n, r), y = e.prevZ;
	for (; y && y.z >= _;) {
		if (y.x >= p && y.x <= h && y.y >= m && y.y <= g && y !== o && (s !== y.x || u !== y.y) && rp(s, u, c, d, l, f, y.x, y.y) && ap(y.prev, y, y.next) >= 0) return !1;
		y = y.prevZ;
	}
	let b = e.nextZ;
	for (; b && b.z <= v;) {
		if (b.x >= p && b.x <= h && b.y >= m && b.y <= g && b !== o && (s !== b.x || u !== b.y) && rp(s, u, c, d, l, f, b.x, b.y) && ap(b.prev, b, b.next) >= 0) return !1;
		b = b.nextZ;
	}
	return !0;
}
function kf(e, t) {
	let n = e, r = !1;
	do {
		let i = n.prev, a = n.next.next;
		sp(i, n, n.next, a, !1) && up(i, a) && up(a, i) && (t.push(i.i, n.i, a.i), mp(n), mp(n.next), n = e = a, r = !0), n = n.next;
	} while (n !== e);
	return r ? Tf(n) : n;
}
function Af(e, t, n, r, i) {
	let a = e;
	do {
		let e = a.next.next;
		for (; e !== a.prev;) {
			if (a.i !== e.i && ip(a, e)) {
				let o = fp(a, e);
				a = Tf(a, a.next), o = Tf(o, o.next), Ef(a, t, n, r, i), Ef(o, t, n, r, i);
				return;
			}
			e = e.next;
		}
		a = a.next;
	} while (a !== e);
}
var jf = !1;
function Mf(e, t, n, r) {
	let i = [];
	for (let n = 0, a = t.length; n < a; n++) {
		let o = wf(e, t[n] * r, n < a - 1 ? t[n + 1] * r : e.length, r, !1);
		o === o.next && xf.add(o), i.push(np(o));
	}
	i.sort(Nf), Bf(e.length / r, t.length), Vf(n, n), jf = !0;
	for (let e = 0; e < i.length; e++) n = Pf(i[e], n);
	return jf = !1, Tf(n);
}
function Nf(e, t) {
	return e.x - t.x || e.y - t.y || (e.next.y - e.y) / (e.next.x - e.x) - (t.next.y - t.y) / (t.next.x - t.x);
}
function Pf(e, t) {
	let n = Gf(e, t);
	if (!n) return t;
	let r = fp(n, e), i = r.next;
	return Vf(n, i.next), Tf(r, r.next), Tf(n, n.next);
}
var Ff = 16, If = /* @__PURE__ */ new Float64Array(), Lf = 0, Rf = [], zf = [];
function Bf(e, t) {
	let n = Math.ceil((e + 2 * t) / Ff) + t + 2;
	If.length < n * 4 && (If = new Float64Array(n * 4)), Lf = 0;
}
function Vf(e, t) {
	let n = e;
	do {
		let e = Lf++;
		Rf[e] = n;
		let r = n.x, i = n.y, a = n.x, o = n.y, s = 0;
		do {
			let t = n.next;
			n.z = e, t.x < r && (r = t.x), t.x > a && (a = t.x), t.y < i && (i = t.y), t.y > o && (o = t.y), n = t;
		} while (++s < Ff && n !== t);
		zf[e] = n;
		let c = e * 4;
		If[c] = r, If[c + 1] = i, If[c + 2] = a, If[c + 3] = o;
	} while (n !== t);
}
function Hf(e, t) {
	let n = e.z * 4;
	t.x < If[n] && (If[n] = t.x), t.y < If[n + 1] && (If[n + 1] = t.y), t.x > If[n + 2] && (If[n + 2] = t.x), t.y > If[n + 3] && (If[n + 3] = t.y);
}
function Uf(e) {
	let t = zf[e];
	for (; t.prev.next !== t;) t = t.next;
	return zf[e] = t, t;
}
function Wf(e) {
	let t = Rf[e];
	for (; t.prev.next !== t;) t = t.next;
	return Rf[e] = t, t;
}
function Gf(e, t) {
	let n = t, r = e.x, i = e.y, a = -Infinity, o;
	if (op(e, n)) return n;
	for (let t = 0, s = 0; t < Lf; t++, s += 4) {
		if (i < If[s + 1] || i > If[s + 3] || If[s] > r || If[s + 2] <= a) continue;
		let c = Uf(t);
		n = Wf(t);
		do {
			if (n.prev.next === n) {
				if (op(e, n.next)) return n.next;
				if (i <= n.y && i >= n.next.y && n.next.y !== n.y) {
					let e = n.x + (i - n.y) * (n.next.x - n.x) / (n.next.y - n.y);
					if (e <= r && e > a && (a = e, o = n.x < n.next.x ? n : n.next, e === r)) return o;
				}
			}
			n = n.next;
		} while (n !== c);
	}
	if (!o) return null;
	let s = o.x, c = o.y, l = Math.min(i, c), u = Math.max(i, c), d = Infinity;
	for (let t = 0, f = 0; t < Lf; t++, f += 4) {
		if (If[f + 2] < s || If[f] > r || If[f + 3] < l || If[f + 1] > u) continue;
		let p = Uf(t);
		n = Wf(t);
		do {
			if (n.prev.next === n && r >= n.x && n.x >= s && r !== n.x && rp(i < c ? r : a, i, s, c, i < c ? a : r, i, n.x, n.y)) {
				let t = Math.abs(i - n.y) / (r - n.x);
				(up(n, e) || n.y === i && n.next.y === i && n.next.x > r) && (t < d || t === d && (n.x > o.x || n.x === o.x && Kf(o, n))) && (o = n, d = t);
			}
			n = n.next;
		} while (n !== p);
	}
	return o;
}
function Kf(e, t) {
	return ap(e.prev, e, t.prev) < 0 && ap(t.next, e, e.next) < 0;
}
var qf = [], Jf = [], Yf = /* @__PURE__ */ new Uint32Array(), Xf = /* @__PURE__ */ new Uint32Array(), Zf = /* @__PURE__ */ new Uint32Array(256);
function Qf(e, t, n, r) {
	let i = e, a = 0;
	do
		i.z = tp(i.x, i.y, t, n, r), qf[a++] = i, i = i.next;
	while (i !== e);
	$f(a);
	let o = null;
	for (let e = 0; e < a; e++) {
		let t = qf[e];
		t.prevZ = o, o && (o.nextZ = t), o = t;
	}
	o.nextZ = null, qf.fill(null, 0, a), Jf.fill(null, 0, a);
}
function $f(e) {
	if (e <= 32) for (let t = 1; t < e; t++) {
		let e = qf[t], n = e.z, r = t - 1;
		for (; r >= 0 && qf[r].z > n;) qf[r + 1] = qf[r], r--;
		qf[r + 1] = e;
	}
	else {
		Yf.length < e && (Yf = new Uint32Array(e), Xf = new Uint32Array(e), Jf = Array(e));
		for (let t = 0; t < e; t++) Yf[t] = qf[t].z;
		ep(e, qf, Yf, Jf, Xf, 0), ep(e, Jf, Xf, qf, Yf, 8), ep(e, qf, Yf, Jf, Xf, 16), ep(e, Jf, Xf, qf, Yf, 24);
	}
}
function ep(e, t, n, r, i, a) {
	Zf.fill(0);
	for (let t = 0; t < e; t++) Zf[n[t] >>> a & 255]++;
	let o = 0;
	for (let e = 0; e < 256; e++) {
		let t = Zf[e];
		Zf[e] = o, o += t;
	}
	for (let o = 0; o < e; o++) {
		let e = n[o], s = Zf[e >>> a & 255]++;
		r[s] = t[o], i[s] = e;
	}
}
function tp(e, t, n, r, i) {
	return e = (e - n) * i | 0, t = (t - r) * i | 0, e = (e | e << 8) & 16711935, e = (e | e << 4) & 252645135, e = (e | e << 2) & 858993459, e = (e | e << 1) & 1431655765, t = (t | t << 8) & 16711935, t = (t | t << 4) & 252645135, t = (t | t << 2) & 858993459, t = (t | t << 1) & 1431655765, e | t << 1;
}
function np(e) {
	let t = e, n = e;
	do
		(t.x < n.x || t.x === n.x && t.y < n.y) && (n = t), t = t.next;
	while (t !== e);
	return n;
}
function rp(e, t, n, r, i, a, o, s) {
	return (i - o) * (t - s) >= (e - o) * (a - s) && (e - o) * (r - s) >= (n - o) * (t - s) && (n - o) * (a - s) >= (i - o) * (r - s);
}
function ip(e, t) {
	let n = op(e, t) && ap(e.prev, e, e.next) > 0 && ap(t.prev, t, t.next) > 0;
	return e.next.i !== t.i && (n || up(e, t) && up(t, e) && (ap(e.prev, e, t.prev) !== 0 || ap(e, t.prev, t) !== 0)) && !lp(e, t) && (n || dp(e, t));
}
function ap(e, t, n) {
	return (t.y - e.y) * (n.x - t.x) - (t.x - e.x) * (n.y - t.y);
}
function op(e, t) {
	return e.x === t.x && e.y === t.y;
}
function sp(e, t, n, r, i = !0) {
	let a = ap(e, t, n), o = ap(e, t, r), s = ap(n, r, e), c = ap(n, r, t);
	return (a > 0 && o < 0 || a < 0 && o > 0) && (s > 0 && c < 0 || s < 0 && c > 0) ? !0 : i ? !!(a === 0 && cp(e, n, t) || o === 0 && cp(e, r, t) || s === 0 && cp(n, e, r) || c === 0 && cp(n, t, r)) : !1;
}
function cp(e, t, n) {
	return t.x <= Math.max(e.x, n.x) && t.x >= Math.min(e.x, n.x) && t.y <= Math.max(e.y, n.y) && t.y >= Math.min(e.y, n.y);
}
function lp(e, t) {
	let n = Math.min(e.x, t.x), r = Math.max(e.x, t.x), i = Math.min(e.y, t.y), a = Math.max(e.y, t.y), o = e;
	do {
		let s = o.next;
		if (o.x > r && s.x > r || o.x < n && s.x < n || o.y > a && s.y > a || o.y < i && s.y < i) o = s;
		else {
			if (o.i !== e.i && s.i !== e.i && o.i !== t.i && s.i !== t.i && sp(o, s, e, t)) return !0;
			o = s;
		}
	} while (o !== e);
	return !1;
}
function up(e, t) {
	return ap(e.prev, e, e.next) < 0 ? ap(e, t, e.next) >= 0 && ap(e, e.prev, t) >= 0 : ap(e, t, e.prev) < 0 || ap(e, e.next, t) < 0;
}
function dp(e, t) {
	let n = e, r = !1, i = (e.x + t.x) / 2, a = (e.y + t.y) / 2;
	do {
		let e = n.next;
		n.y > a != e.y > a && i < (e.x - n.x) * (a - n.y) / (e.y - n.y) + n.x && (r = !r), n = e;
	} while (n !== e);
	return r;
}
function fp(e, t) {
	let n = hp(e.i, e.x, e.y), r = hp(t.i, t.x, t.y), i = e.next, a = t.prev;
	return e.next = t, t.prev = e, n.next = i, i.prev = n, r.next = n, n.prev = r, a.next = r, r.prev = a, r;
}
function pp(e, t, n, r) {
	let i = hp(e, t, n);
	return r ? (i.next = r.next, i.prev = r, r.next.prev = i, r.next = i) : (i.prev = i, i.next = i), i;
}
function mp(e) {
	e.next.prev = e.prev, e.prev.next = e.next, e.prevZ && (e.prevZ.nextZ = e.nextZ), e.nextZ && (e.nextZ.prevZ = e.prevZ), jf && Hf(e.prev, e.next);
}
function hp(e, t, n) {
	return {
		i: e,
		x: t,
		y: n,
		prev: null,
		next: null,
		z: 0,
		prevZ: null,
		nextZ: null
	};
}
function gp(e, t, n, r) {
	let i = 0;
	for (let a = t, o = n - r; a < n; a += r) i += (e[o] - e[a]) * (e[a + 1] + e[o + 1]), o = a;
	return i;
}
// node_modules/pixi.js/lib/utils/utils.mjs
var _p = Cf.default || Cf, vp;
function yp(e) {
	return vp === void 0 && (vp = (() => {
		let t = {
			stencil: !0,
			failIfMajorPerformanceCaveat: e ?? fe.defaultOptions.failIfMajorPerformanceCaveat
		};
		try {
			if (!oe.get().getWebGLRenderingContext()) return !1;
			let e = oe.get().createCanvas().getContext("webgl", t), n = !!e?.getContextAttributes()?.stencil;
			if (e) {
				let t = e.getExtension("WEBGL_lose_context");
				t && t.loseContext();
			}
			return e = null, n;
		} catch {
			return !1;
		}
	})()), vp;
}
// node_modules/pixi.js/lib/utils/browser/isWebGPUSupported.mjs
var bp;
async function xp(e = {}) {
	return bp === void 0 && (bp = await (async () => {
		let t = oe.get().getNavigator().gpu;
		if (!t) return !1;
		try {
			return await (await t.requestAdapter(e)).requestDevice(), !0;
		} catch {
			return !1;
		}
	})()), bp;
}
// node_modules/pixi.js/lib/rendering/renderers/autoDetectRenderer.mjs
var Sp = [
	"webgl",
	"webgpu",
	"canvas"
];
async function Cp(e) {
	let t = [];
	e.preference ? Array.isArray(e.preference) ? t = e.preference.slice() : (t.push(e.preference), Sp.forEach((n) => {
		n !== e.preference && t.push(n);
	})) : t = Sp.slice();
	let n, r = {};
	for (let i = 0; i < t.length; i++) {
		let a = t[i];
		if (a === "webgpu" && await xp()) {
			let { WebGPURenderer: t } = await Promise.resolve().then(() => sb);
			n = t, r = {
				...e,
				...e.webgpu
			};
			break;
		}
		if (a === "webgl" && yp(e.failIfMajorPerformanceCaveat ?? fe.defaultOptions.failIfMajorPerformanceCaveat)) {
			let { WebGLRenderer: t } = await Promise.resolve().then(() => Rv);
			n = t, r = {
				...e,
				...e.webgl
			};
			break;
		}
		if (a === "canvas") {
			let { CanvasRenderer: t } = await Promise.resolve().then(() => Xg);
			n = t, r = {
				...e,
				...e.canvasOptions
			};
			break;
		}
	}
	if (delete r.webgpu, delete r.webgl, delete r.canvasOptions, !n) throw Error("No available renderer for the current environment");
	let i = new n();
	return await i.init(r), i;
}
// node_modules/pixi.js/lib/app/ResizePlugin.mjs
var wp = class {
	static init(e) {
		Object.defineProperty(this, "resizeTo", {
			configurable: !0,
			set(e) {
				globalThis.removeEventListener("resize", this.queueResize), this._resizeTo = e, e && (globalThis.addEventListener("resize", this.queueResize), this.resize());
			},
			get() {
				return this._resizeTo;
			}
		}), this.queueResize = () => {
			this._resizeTo && (this._cancelResize(), this._resizeId = requestAnimationFrame(() => this.resize()));
		}, this._cancelResize = () => {
			this._resizeId &&= (cancelAnimationFrame(this._resizeId), null);
		}, this.resize = () => {
			if (!this._resizeTo) return;
			this._cancelResize();
			let e, t;
			if (this._resizeTo === globalThis.window) e = globalThis.innerWidth, t = globalThis.innerHeight;
			else {
				let { clientWidth: n, clientHeight: r } = this._resizeTo;
				e = n, t = r;
			}
			this.renderer.resize(e, t), this.render();
		}, this._resizeId = null, this._resizeTo = null, this.resizeTo = e.resizeTo || null;
	}
	static destroy() {
		globalThis.removeEventListener("resize", this.queueResize), this._cancelResize(), this._cancelResize = null, this.queueResize = null, this.resizeTo = null, this.resize = null;
	}
};
wp.extension = T.Application;
// node_modules/pixi.js/lib/app/TickerPlugin.mjs
var Tp = class {
	static init(e) {
		e = Object.assign({
			autoStart: !0,
			sharedTicker: !1
		}, e), Object.defineProperty(this, "ticker", {
			configurable: !0,
			set(e) {
				this._ticker && this._ticker.remove(this.render, this), this._ticker = e, e && e.add(this.render, this, se.LOW);
			},
			get() {
				return this._ticker;
			}
		}), this.stop = () => {
			this._ticker.stop();
		}, this.start = () => {
			this._ticker.start();
		}, this._ticker = null, this.ticker = e.sharedTicker ? ae.shared : new ae(), e.autoStart && this.start();
	}
	static destroy() {
		if (this._ticker) {
			let e = this._ticker;
			this.ticker = null, e.destroy();
		}
	}
};
Tp.extension = T.Application, _.add(wp), _.add(Tp);
// node_modules/pixi.js/lib/app/Application.mjs
var Ep = class e {
	constructor(...e) {
		this.stage = new L(), e[0] !== void 0 && s(p, "Application constructor options are deprecated, please use Application.init() instead.");
	}
	async init(t) {
		t = { ...t }, this.stage ||= new L(), this.renderer = await Cp(t), e._plugins.forEach((e) => {
			e.init.call(this, t);
		});
	}
	render() {
		this.renderer.render({ container: this.stage });
	}
	get canvas() {
		return this.renderer.canvas;
	}
	get view() {
		return s(p, "Application.view is deprecated, please use Application.canvas instead."), this.renderer.canvas;
	}
	get screen() {
		return this.renderer.screen;
	}
	get domContainerRoot() {
		return this.renderer.renderPipes.dom?._domElement;
	}
	destroy(t = !1, n = !1) {
		let r = e._plugins.slice(0);
		r.reverse(), r.forEach((e) => {
			e.destroy.call(this);
		}), this.stage.destroy(n), this.stage = null, this.renderer.destroy(t), this.renderer = null;
	}
};
Ep._plugins = [];
var Dp = Ep;
_.handleByList(T.Application, Dp._plugins), _.add(ue);
// node_modules/parse-svg-path/dist/index.mjs
var Op = {
	a: 7,
	c: 6,
	h: 1,
	l: 2,
	m: 2,
	q: 4,
	s: 4,
	t: 2,
	v: 1,
	z: 0
}, kp = /([astvzqmhlc])([^astvzqmhlc]*)/gi, Ap = /-?[0-9]*\.?[0-9]+(?:e[-+]?\d+)?/gi;
function jp(e) {
	let t = [];
	return e.replace(kp, (e, n, r) => {
		let i = n.toLowerCase(), a = n, o = Mp(r);
		for (i === "m" && o.length > 2 && (t.push([a, ...o.splice(0, 2)]), i = "l", a = a === "m" ? "l" : "L");;) {
			if (o.length === Op[i]) return t.push([a, ...o]), "";
			if (o.length < Op[i]) throw Error("malformed path data");
			t.push([a, ...o.splice(0, Op[i])]);
		}
	}), t;
}
function Mp(e) {
	let t = e.match(Ap);
	return t ? t.map(Number) : [];
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/parseSVGPath.mjs
function Np(e, t) {
	let n = jp(e), r = [], i = null, a = 0, o = 0;
	for (let e = 0; e < n.length; e++) {
		let s = n[e], c = s[0], l = s;
		switch (c) {
			case "M":
				a = l[1], o = l[2], t.moveTo(a, o);
				break;
			case "m":
				a += l[1], o += l[2], t.moveTo(a, o);
				break;
			case "H":
				a = l[1], t.lineTo(a, o);
				break;
			case "h":
				a += l[1], t.lineTo(a, o);
				break;
			case "V":
				o = l[1], t.lineTo(a, o);
				break;
			case "v":
				o += l[1], t.lineTo(a, o);
				break;
			case "L":
				a = l[1], o = l[2], t.lineTo(a, o);
				break;
			case "l":
				a += l[1], o += l[2], t.lineTo(a, o);
				break;
			case "C":
				a = l[5], o = l[6], t.bezierCurveTo(l[1], l[2], l[3], l[4], a, o);
				break;
			case "c":
				t.bezierCurveTo(a + l[1], o + l[2], a + l[3], o + l[4], a + l[5], o + l[6]), a += l[5], o += l[6];
				break;
			case "S":
				a = l[3], o = l[4], t.bezierCurveToShort(l[1], l[2], a, o);
				break;
			case "s":
				t.bezierCurveToShort(a + l[1], o + l[2], a + l[3], o + l[4]), a += l[3], o += l[4];
				break;
			case "Q":
				a = l[3], o = l[4], t.quadraticCurveTo(l[1], l[2], a, o);
				break;
			case "q":
				t.quadraticCurveTo(a + l[1], o + l[2], a + l[3], o + l[4]), a += l[3], o += l[4];
				break;
			case "T":
				a = l[1], o = l[2], t.quadraticCurveToShort(a, o);
				break;
			case "t":
				a += l[1], o += l[2], t.quadraticCurveToShort(a, o);
				break;
			case "A":
				a = l[6], o = l[7], t.arcToSvg(l[1], l[2], l[3], l[4], l[5], a, o);
				break;
			case "a":
				a += l[6], o += l[7], t.arcToSvg(l[1], l[2], l[3], l[4], l[5], a, o);
				break;
			case "Z":
			case "z":
				t.closePath(), r.length > 0 && (i = r.pop(), i ? (a = i.startX, o = i.startY) : (a = 0, o = 0)), i = null;
				break;
			default: R(`Unknown SVG path command: ${c}`);
		}
		c !== "Z" && c !== "z" && i === null && (i = {
			startX: a,
			startY: o
		}, r.push(i));
	}
	return t;
}
// node_modules/pixi.js/lib/maths/shapes/Circle.mjs
var Pp = class t {
	constructor(e = 0, t = 0, n = 0) {
		this.type = "circle", this.x = e, this.y = t, this.radius = n;
	}
	clone() {
		return new t(this.x, this.y, this.radius);
	}
	contains(e, t) {
		if (this.radius <= 0) return !1;
		let n = this.radius * this.radius, r = this.x - e, i = this.y - t;
		return r *= r, i *= i, r + i <= n;
	}
	strokeContains(e, t, n, r = .5) {
		if (this.radius === 0) return !1;
		let i = this.x - e, a = this.y - t, o = this.radius, s = (1 - r) * n, c = Math.sqrt(i * i + a * a);
		return c <= o + s && c > o - (n - s);
	}
	getBounds(t) {
		return t ||= new e(), t.x = this.x - this.radius, t.y = this.y - this.radius, t.width = this.radius * 2, t.height = this.radius * 2, t;
	}
	copyFrom(e) {
		return this.x = e.x, this.y = e.y, this.radius = e.radius, this;
	}
	copyTo(e) {
		return e.copyFrom(this), e;
	}
	toString() {
		return `[pixi.js/math:Circle x=${this.x} y=${this.y} radius=${this.radius}]`;
	}
}, Fp = class t {
	constructor(e = 0, t = 0, n = 0, r = 0) {
		this.type = "ellipse", this.x = e, this.y = t, this.halfWidth = n, this.halfHeight = r;
	}
	clone() {
		return new t(this.x, this.y, this.halfWidth, this.halfHeight);
	}
	contains(e, t) {
		if (this.halfWidth <= 0 || this.halfHeight <= 0) return !1;
		let n = (e - this.x) / this.halfWidth, r = (t - this.y) / this.halfHeight;
		return n *= n, r *= r, n + r <= 1;
	}
	strokeContains(e, t, n, r = .5) {
		let { halfWidth: i, halfHeight: a } = this;
		if (i <= 0 || a <= 0) return !1;
		let o = n * (1 - r), s = n - o, c = i - s, l = a - s, u = i + o, d = a + o, f = e - this.x, p = t - this.y;
		return f * f / (u * u) + p * p / (d * d) > 1 ? !1 : c <= 0 || l <= 0 || f * f / (c * c) + p * p / (l * l) > 1;
	}
	getBounds(t) {
		return t ||= new e(), t.x = this.x - this.halfWidth, t.y = this.y - this.halfHeight, t.width = this.halfWidth * 2, t.height = this.halfHeight * 2, t;
	}
	copyFrom(e) {
		return this.x = e.x, this.y = e.y, this.halfWidth = e.halfWidth, this.halfHeight = e.halfHeight, this;
	}
	copyTo(e) {
		return e.copyFrom(this), e;
	}
	toString() {
		return `[pixi.js/math:Ellipse x=${this.x} y=${this.y} halfWidth=${this.halfWidth} halfHeight=${this.halfHeight}]`;
	}
};
// node_modules/pixi.js/lib/maths/misc/getOrientationOfPoints.mjs
function Ip(e) {
	let t = e.length;
	if (t < 6) return 1;
	let n = 0;
	for (let r = 0, i = e[t - 2], a = e[t - 1]; r < t; r += 2) {
		let t = e[r], o = e[r + 1];
		n += (t - i) * (o + a), i = t, a = o;
	}
	return n < 0 ? -1 : 1;
}
// node_modules/pixi.js/lib/maths/misc/squaredDistanceToLineSegment.mjs
function Lp(e, t, n, r, i, a) {
	let o = e - n, s = t - r, c = i - n, l = a - r, u = o * c + s * l, d = c * c + l * l, f = -1;
	d !== 0 && (f = u / d);
	let p, m;
	f < 0 ? (p = n, m = r) : f > 1 ? (p = i, m = a) : (p = n + f * c, m = r + f * l);
	let h = e - p, g = t - m;
	return h * h + g * g;
}
// node_modules/pixi.js/lib/maths/shapes/Polygon.mjs
var Rp, zp, Bp = class t {
	constructor(...e) {
		this.type = "polygon";
		let t = Array.isArray(e[0]) ? e[0] : e;
		if (typeof t[0] != "number") {
			let e = [];
			for (let n = 0, r = t.length; n < r; n++) e.push(t[n].x, t[n].y);
			t = e;
		}
		this.points = t, this.closePath = !0;
	}
	isClockwise() {
		let e = 0, t = this.points, n = t.length;
		for (let r = 0; r < n; r += 2) {
			let i = t[r], a = t[r + 1], o = t[(r + 2) % n], s = t[(r + 3) % n];
			e += (o - i) * (s + a);
		}
		return e < 0;
	}
	containsPolygon(e) {
		let t = this.getBounds(Rp), n = e.getBounds(zp);
		if (!t.containsRect(n)) return !1;
		let r = e.points;
		for (let e = 0; e < r.length; e += 2) {
			let t = r[e], n = r[e + 1];
			if (!this.contains(t, n)) return !1;
		}
		return !0;
	}
	clone() {
		let e = this.points.slice(), n = new t(e);
		return n.closePath = this.closePath, n;
	}
	contains(e, t) {
		let n = !1, r = this.points.length / 2;
		for (let i = 0, a = r - 1; i < r; a = i++) {
			let r = this.points[i * 2], o = this.points[i * 2 + 1], s = this.points[a * 2], c = this.points[a * 2 + 1];
			o > t != c > t && e < (s - r) * ((t - o) / (c - o)) + r && (n = !n);
		}
		return n;
	}
	strokeContains(e, t, n, r = .5) {
		let { points: i } = this, a = n * (r === .5 ? r : (r - .5) * Ip(i) + .5), o = n - a, s = a * a, c = o * o, l = i.length - (this.closePath ? 0 : 2);
		for (let n = 0; n < l; n += 2) {
			let r = i[n], a = i[n + 1], o = i[(n + 2) % i.length], l = i[(n + 3) % i.length];
			if (Lp(e, t, r, a, o, l) <= (Math.sign((o - r) * (t - a) - (l - a) * (e - r)) < 0 ? s : c)) return !0;
		}
		return !1;
	}
	getBounds(t) {
		t ||= new e();
		let n = this.points, r = Infinity, i = -Infinity, a = Infinity, o = -Infinity;
		for (let e = 0, t = n.length; e < t; e += 2) {
			let t = n[e], s = n[e + 1];
			r = t < r ? t : r, i = t > i ? t : i, a = s < a ? s : a, o = s > o ? s : o;
		}
		return t.x = r, t.width = i - r, t.y = a, t.height = o - a, t;
	}
	copyFrom(e) {
		return this.points = e.points.slice(), this.closePath = e.closePath, this;
	}
	copyTo(e) {
		return e.copyFrom(this), e;
	}
	toString() {
		return `[pixi.js/math:PolygoncloseStroke=${this.closePath}points=${this.points.reduce((e, t) => `${e}, ${t}`, "")}]`;
	}
	get lastX() {
		return this.points[this.points.length - 2];
	}
	get lastY() {
		return this.points[this.points.length - 1];
	}
	get x() {
		return s("8.11.0", "Polygon.lastX is deprecated, please use Polygon.lastX instead."), this.points[this.points.length - 2];
	}
	get y() {
		return s("8.11.0", "Polygon.y is deprecated, please use Polygon.lastY instead."), this.points[this.points.length - 1];
	}
	get startX() {
		return this.points[0];
	}
	get startY() {
		return this.points[1];
	}
}, Vp = (e, t, n, r, i, a, o) => {
	let s = e - n, c = t - r, l = Math.sqrt(s * s + c * c);
	return l >= i - a && l <= i + o;
}, Hp = class t {
	constructor(e = 0, t = 0, n = 0, r = 0, i = 20) {
		this.type = "roundedRectangle", this.x = e, this.y = t, this.width = n, this.height = r, this.radius = i;
	}
	getBounds(t) {
		return t ||= new e(), t.x = this.x, t.y = this.y, t.width = this.width, t.height = this.height, t;
	}
	clone() {
		return new t(this.x, this.y, this.width, this.height, this.radius);
	}
	copyFrom(e) {
		return this.x = e.x, this.y = e.y, this.width = e.width, this.height = e.height, this.radius = e.radius, this;
	}
	copyTo(e) {
		return e.copyFrom(this), e;
	}
	contains(e, t) {
		if (this.width <= 0 || this.height <= 0) return !1;
		if (e >= this.x && e <= this.x + this.width && t >= this.y && t <= this.y + this.height) {
			let n = Math.max(0, Math.min(this.radius, Math.min(this.width, this.height) / 2));
			if (t >= this.y + n && t <= this.y + this.height - n || e >= this.x + n && e <= this.x + this.width - n) return !0;
			let r = e - (this.x + n), i = t - (this.y + n), a = n * n;
			if (r * r + i * i <= a || (r = e - (this.x + this.width - n), r * r + i * i <= a) || (i = t - (this.y + this.height - n), r * r + i * i <= a) || (r = e - (this.x + n), r * r + i * i <= a)) return !0;
		}
		return !1;
	}
	strokeContains(e, t, n, r = .5) {
		let { x: i, y: a, width: o, height: s } = this, c = Math.max(0, Math.min(this.radius, Math.min(o, s) / 2)), l = n * (1 - r), u = n - l, d = i + c, f = a + c, p = o - c * 2, m = s - c * 2, h = i + o, g = a + s;
		return (e >= i - l && e <= i + u || e >= h - u && e <= h + l) && t >= f && t <= f + m || (t >= a - l && t <= a + u || t >= g - u && t <= g + l) && e >= d && e <= d + p || e < d && t < f && Vp(e, t, d, f, c, u, l) || e > h - c && t < f && Vp(e, t, h - c, f, c, u, l) || e > h - c && t > g - c && Vp(e, t, h - c, g - c, c, u, l) || e < d && t > g - c && Vp(e, t, d, g - c, c, u, l);
	}
	toString() {
		return `[pixi.js/math:RoundedRectangle x=${this.x} y=${this.y}width=${this.width} height=${this.height} radius=${this.radius}]`;
	}
}, Up = class {
	constructor() {
		this.instructions = new r();
	}
	init(e) {
		let t = e.maxTextures;
		this.batcher ? this.batcher._updateMaxTextures(t) : this.batcher = this._createBatcher(t), this.instructions.reset();
	}
	destroy() {
		this.batcher.destroy(), this.instructions.destroy(), this.batcher = null, this.instructions = null;
	}
}, Wp = class {
	constructor() {
		this.batches = [];
	}
	reset() {
		this.batches && this.batches.forEach((e) => {
			l.return(e);
		}), this.graphicsData && l.return(this.graphicsData), this.isBatchable = !1, this.context = null, this.batches.length = 0, this.graphicsData = null;
	}
	destroy() {
		this.reset(), this.batches = null;
	}
}, Gp = class {
	constructor(e, t) {
		this._renderer = e, this._managedContexts = new be({
			renderer: e,
			type: "resource",
			name: t
		});
	}
	getContextRenderData(e) {
		return this._getGpuData(e).graphicsData || this._initContextRenderData(e);
	}
	updateGpuContext(e) {
		let t = !!this._getGpuData(e), n = this._getGpuData(e) || this._initContext(e);
		if (e.dirty || !t) {
			t && (n.reset(), n.context = e), this._buildContextData(e, n);
			let r = e.batchMode;
			n.isBatchable = e.customShader || r === "no-batch" ? !1 : r !== "auto" || this._getGeometrySize(n).attributes < 400, e.dirty = !1;
		}
		return n;
	}
	getGpuContext(e) {
		return this._getGpuData(e) || this._initContext(e);
	}
	_getGpuData(e) {
		return e._gpuData[this._renderer.uid];
	}
	_initContextRenderData(e) {
		let t = this._renderer.limits.maxBatchableTextures, n = this._getGpuData(e), r = this._getRenderData(t, n), { batches: i } = n;
		n.graphicsData = r;
		let { attributes: a, indices: o } = this._getGeometrySize(n);
		for (let e = 0; e < i.length; e++) i[e].applyTransform = !1;
		let s = r.batcher;
		s.ensureAttributeBuffer(a), s.ensureIndexBuffer(o), s.begin();
		for (let e = 0; e < i.length; e++) s.add(i[e]);
		s.finish(r.instructions);
		let c = s.geometry;
		c.indexBuffer.setDataWithSize(s.indexBuffer, s.indexSize, !0), c.buffers[0].setDataWithSize(s.attributeBuffer.float32View, s.attributeSize, !0);
		let l = s.batches;
		for (let e = 0; e < s.batchIndex; e++) {
			let n = l[e];
			n.bindGroup = Re(n.textures.textures, n.textures.count, t);
		}
		return r;
	}
	_initContext(e) {
		let t = this._createGpuContext();
		return t.context = e, e._gpuData[this._renderer.uid] = t, this._managedContexts.add(e), t;
	}
	destroy() {
		this._managedContexts.destroy(), this._renderer = null;
	}
};
// node_modules/pixi.js/lib/rendering/renderers/shared/geometry/utils/buildUvs.mjs
function Kp(e, t, n, r, i, a, o, s = null) {
	let c = 0;
	n *= t, i *= a;
	let l = s.a, u = s.b, d = s.c, f = s.d, p = s.tx, m = s.ty;
	for (; c < o;) {
		let o = e[n], s = e[n + 1];
		r[i] = l * o + d * s + p, r[i + 1] = u * o + f * s + m, i += a, n += t, c++;
	}
}
function qp(e, t, n, r) {
	let i = 0;
	for (t *= n; i < r;) e[t] = 0, e[t + 1] = 0, t += n, i++;
}
// node_modules/pixi.js/lib/rendering/renderers/shared/geometry/utils/transformVertices.mjs
function Jp(e, t, n, r, i) {
	let a = t.a, o = t.b, s = t.c, c = t.d, l = t.tx, u = t.ty;
	n ||= 0, r ||= 2, i ||= e.length / r - n;
	let d = n * r;
	for (let t = 0; t < i; t++) {
		let t = e[d], n = e[d + 1];
		e[d] = a * t + s * n + l, e[d + 1] = o * t + c * n + u, d += r;
	}
}
// node_modules/pixi.js/lib/scene/graphics/shared/AbstractBatchableGraphics.mjs
var Yp = new I(), Xp = class {
	constructor() {
		this.packAsQuad = !1, this.topology = "triangle-list", this.applyTransform = !0, this.roundPixels = 0, this._batcher = null, this._batch = null;
	}
	get blendMode() {
		return this.renderable && this.applyTransform ? this.renderable.groupBlendMode : "normal";
	}
	get color() {
		let e = this.baseColor, t = e >> 16 | e & 65280 | (e & 255) << 16, n = this.renderable;
		return n ? E(t, n.groupColor) + (this.alpha * n.groupAlpha * 255 << 24) : t + (this.alpha * 255 << 24);
	}
	get transform() {
		return this.renderable?.groupTransform || Yp;
	}
	reset() {
		this.applyTransform = !0, this.renderable = null, this.topology = "triangle-list";
	}
	destroy() {
		this.renderable = null, this.texture = null, this._batcher = null, this._batch = null;
	}
}, Zp = class extends Xp {
	constructor() {
		super(...arguments), this.batcherName = "default";
	}
	get uvs() {
		return this.geometryData.uvs;
	}
	get positions() {
		return this.geometryData.vertices;
	}
	get indices() {
		return this.geometryData.indices;
	}
	copyTo(e) {
		e.indexOffset = this.indexOffset, e.indexSize = this.indexSize, e.attributeOffset = this.attributeOffset, e.attributeSize = this.attributeSize, e.baseColor = this.baseColor, e.alpha = this.alpha, e.texture = this.texture, e.geometryData = this.geometryData, e.topology = this.topology;
	}
	destroy() {
		super.destroy(), this.geometryData = null;
	}
}, Qp = {
	extension: {
		type: T.ShapeBuilder,
		name: "circle"
	},
	build(e, t) {
		let n, r, i, a, o, s;
		if (e.type === "circle") {
			let t = e;
			if (o = s = t.radius, o <= 0) return !1;
			n = t.x, r = t.y, i = a = 0;
		} else if (e.type === "ellipse") {
			let t = e;
			if (o = t.halfWidth, s = t.halfHeight, o <= 0 || s <= 0) return !1;
			n = t.x, r = t.y, i = a = 0;
		} else {
			let t = e, c = t.width / 2, l = t.height / 2;
			n = t.x + c, r = t.y + l, o = s = Math.max(0, Math.min(t.radius, Math.min(c, l))), i = c - o, a = l - s;
		}
		if (i < 0 || a < 0) return !1;
		let c = Math.ceil(2.3 * Math.sqrt(o + s)), l = c * 8 + (i ? 4 : 0) + (a ? 4 : 0);
		if (l === 0) return !1;
		if (c === 0) return t[0] = t[6] = n + i, t[1] = t[3] = r + a, t[2] = t[4] = n - i, t[5] = t[7] = r - a, !0;
		let u = 0, d = c * 4 + (i ? 2 : 0) + 2, f = d, p = l, m = i + o, h = a, g = n + m, _ = n - m, v = r + h;
		if (t[u++] = g, t[u++] = v, t[--d] = v, t[--d] = _, a) {
			let e = r - h;
			t[f++] = _, t[f++] = e, t[--p] = e, t[--p] = g;
		}
		for (let e = 1; e < c; e++) {
			let l = Math.PI / 2 * (e / c), m = i + Math.cos(l) * o, h = a + Math.sin(l) * s, g = n + m, _ = n - m, v = r + h, y = r - h;
			t[u++] = g, t[u++] = v, t[--d] = v, t[--d] = _, t[f++] = _, t[f++] = y, t[--p] = y, t[--p] = g;
		}
		m = i, h = a + s, g = n + m, _ = n - m, v = r + h;
		let y = r - h;
		return t[u++] = g, t[u++] = v, t[--p] = y, t[--p] = g, i && (t[u++] = _, t[u++] = v, t[--p] = y, t[--p] = _), !0;
	},
	triangulate(e, t, n, r, i, a) {
		if (e.length === 0) return;
		let o = 0, s = 0;
		for (let t = 0; t < e.length; t += 2) o += e[t], s += e[t + 1];
		o /= e.length / 2, s /= e.length / 2;
		let c = r;
		t[c * n] = o, t[c * n + 1] = s;
		let l = c++;
		for (let r = 0; r < e.length; r += 2) t[c * n] = e[r], t[c * n + 1] = e[r + 1], r > 0 && (i[a++] = c, i[a++] = l, i[a++] = c - 1), c++;
		i[a++] = l + 1, i[a++] = l, i[a++] = c - 1;
	}
}, $p = {
	...Qp,
	extension: {
		...Qp.extension,
		name: "ellipse"
	}
}, em = {
	...Qp,
	extension: {
		...Qp.extension,
		name: "roundedRectangle"
	}
}, tm = 1e-4, nm = 1e-4;
// node_modules/pixi.js/lib/scene/graphics/shared/buildCommands/buildLine.mjs
function rm(e, t, n, r, i, a, o, s) {
	let c = e - n * i, l = t - r * i, u = e + n * a, d = t + r * a, f, p;
	o ? (f = r, p = -n) : (f = -r, p = n);
	let m = c + f, h = l + p, g = u + f, _ = d + p;
	return s.push(m, h), s.push(g, _), 2;
}
function im(e, t, n, r, i, a, o, s) {
	let c = n - e, l = r - t, u = Math.atan2(c, l), d = Math.atan2(i - e, a - t);
	s && u < d ? u += Math.PI * 2 : !s && u > d && (d += Math.PI * 2);
	let f = u, p = d - u, m = Math.abs(p), h = Math.sqrt(c * c + l * l), g = (15 * m * Math.sqrt(h) / Math.PI | 0) + 1, _ = p / g;
	if (f += _, s) {
		o.push(e, t), o.push(n, r);
		for (let n = 1, r = f; n < g; n++, r += _) o.push(e, t), o.push(e + Math.sin(r) * h, t + Math.cos(r) * h);
		o.push(e, t), o.push(i, a);
	} else {
		o.push(n, r), o.push(e, t);
		for (let n = 1, r = f; n < g; n++, r += _) o.push(e + Math.sin(r) * h, t + Math.cos(r) * h), o.push(e, t);
		o.push(i, a), o.push(e, t);
	}
	return g * 2;
}
function am(e, t, n, r, i, a) {
	let o = tm;
	if (e.length === 0) return;
	let s = t, c = s.alignment;
	if (t.alignment !== .5) {
		let t = Ip(e);
		n && (t *= -1), c = (c - .5) * t + .5;
	}
	let l = new j(e[0], e[1]), u = new j(e[e.length - 2], e[e.length - 1]), d = r, f = Math.abs(l.x - u.x) < o && Math.abs(l.y - u.y) < o;
	if (d) {
		e = e.slice(), f && (e.pop(), e.pop(), u.set(e[e.length - 2], e[e.length - 1]));
		let t = (l.x + u.x) * .5, n = (u.y + l.y) * .5;
		e.unshift(t, n), e.push(t, n);
	}
	let p = i, m = e.length / 2, h = e.length, g = p.length / 2, _ = s.width / 2, v = _ * _, y = s.miterLimit * s.miterLimit, b = e[0], x = e[1], S = e[2], C = e[3], w = 0, T = 0, E = -(x - C), D = b - S, O = 0, k = 0, A = Math.sqrt(E * E + D * D);
	E /= A, D /= A, E *= _, D *= _;
	let M = c, N = (1 - M) * 2, P = M * 2;
	d || (s.cap === "round" ? h += im(b - E * (N - P) * .5, x - D * (N - P) * .5, b - E * N, x - D * N, b + E * P, x + D * P, p, !0) + 2 : s.cap === "square" && (h += rm(b, x, E, D, N, P, !0, p))), p.push(b - E * N, x - D * N), p.push(b + E * P, x + D * P);
	for (let t = 1; t < m - 1; ++t) {
		b = e[(t - 1) * 2], x = e[(t - 1) * 2 + 1], S = e[t * 2], C = e[t * 2 + 1], w = e[(t + 1) * 2], T = e[(t + 1) * 2 + 1], E = -(x - C), D = b - S, A = Math.sqrt(E * E + D * D), E /= A, D /= A, E *= _, D *= _, O = -(C - T), k = S - w, A = Math.sqrt(O * O + k * k), O /= A, k /= A, O *= _, k *= _;
		let n = S - b, r = x - C, i = S - w, a = T - C, o = n * i + r * a, c = r * i - a * n, l = c < 0;
		if (Math.abs(c) < .001 * Math.abs(o)) {
			p.push(S - E * N, C - D * N), p.push(S + E * P, C + D * P), o >= 0 && (s.join === "round" ? h += im(S, C, S - E * N, C - D * N, S - O * N, C - k * N, p, !1) + 4 : h += 2, p.push(S - O * P, C - k * P), p.push(S + O * N, C + k * N));
			continue;
		}
		let u = (-E + b) * (-D + C) - (-E + S) * (-D + x), d = (-O + w) * (-k + C) - (-O + S) * (-k + T), f = (n * d - i * u) / c, m = (a * u - r * d) / c, g = (f - S) * (f - S) + (m - C) * (m - C), j = S + (f - S) * N, M = C + (m - C) * N, ee = S - (f - S) * P, F = C - (m - C) * P, te = Math.min(n * n + r * r, i * i + a * a), ne = l ? N : P;
		g <= te + ne * ne * v ? s.join === "bevel" || g / v > y ? (l ? (p.push(j, M), p.push(S + E * P, C + D * P), p.push(j, M), p.push(S + O * P, C + k * P)) : (p.push(S - E * N, C - D * N), p.push(ee, F), p.push(S - O * N, C - k * N), p.push(ee, F)), h += 2) : s.join === "round" ? l ? (p.push(j, M), p.push(S + E * P, C + D * P), h += im(S, C, S + E * P, C + D * P, S + O * P, C + k * P, p, !0) + 4, p.push(j, M), p.push(S + O * P, C + k * P)) : (p.push(S - E * N, C - D * N), p.push(ee, F), h += im(S, C, S - E * N, C - D * N, S - O * N, C - k * N, p, !1) + 4, p.push(S - O * N, C - k * N), p.push(ee, F)) : (p.push(j, M), p.push(ee, F)) : (p.push(S - E * N, C - D * N), p.push(S + E * P, C + D * P), s.join === "round" ? h += l ? im(S, C, S + E * P, C + D * P, S + O * P, C + k * P, p, !0) + 2 : im(S, C, S - E * N, C - D * N, S - O * N, C - k * N, p, !1) + 2 : s.join === "miter" && g / v <= y && (l ? (p.push(ee, F), p.push(ee, F)) : (p.push(j, M), p.push(j, M)), h += 2), p.push(S - O * N, C - k * N), p.push(S + O * P, C + k * P), h += 2);
	}
	b = e[(m - 2) * 2], x = e[(m - 2) * 2 + 1], S = e[(m - 1) * 2], C = e[(m - 1) * 2 + 1], E = -(x - C), D = b - S, A = Math.sqrt(E * E + D * D), E /= A, D /= A, E *= _, D *= _, p.push(S - E * N, C - D * N), p.push(S + E * P, C + D * P), d || (s.cap === "round" ? h += im(S - E * (N - P) * .5, C - D * (N - P) * .5, S - E * N, C - D * N, S + E * P, C + D * P, p, !1) + 2 : s.cap === "square" && (h += rm(S, C, E, D, N, P, !1, p)));
	let ee = nm * nm;
	for (let e = g; e < h + g - 2; ++e) b = p[e * 2], x = p[e * 2 + 1], S = p[(e + 1) * 2], C = p[(e + 1) * 2 + 1], w = p[(e + 2) * 2], T = p[(e + 2) * 2 + 1], Math.abs(b * (C - T) + S * (T - x) + w * (x - C)) < ee || a.push(e, e + 1, e + 2);
}
// node_modules/pixi.js/lib/scene/graphics/shared/buildCommands/buildPixelLine.mjs
function om(e, t, n, r) {
	let i = tm;
	if (e.length === 0) return;
	let a = e[0], o = e[1], s = e[e.length - 2], c = e[e.length - 1], l = t || Math.abs(a - s) < i && Math.abs(o - c) < i, u = n, d = e.length / 2, f = u.length / 2;
	for (let t = 0; t < d; t++) u.push(e[t * 2]), u.push(e[t * 2 + 1]);
	for (let e = 0; e < d - 1; e++) r.push(f + e, f + e + 1);
	l && r.push(f + d - 1, f);
}
// node_modules/pixi.js/lib/scene/graphics/shared/utils/triangulateWithHoles.mjs
function sm(e, t, n, r, i, a, o) {
	let s = _p(e, t, 2);
	if (!s) return;
	for (let e = 0; e < s.length; e += 3) a[o++] = s[e] + i, a[o++] = s[e + 1] + i, a[o++] = s[e + 2] + i;
	let c = i * r;
	for (let t = 0; t < e.length; t += 2) n[c] = e[t], n[c + 1] = e[t + 1], c += r;
}
// node_modules/pixi.js/lib/scene/graphics/shared/buildCommands/buildPolygon.mjs
var cm = [], lm = {
	extension: {
		type: T.ShapeBuilder,
		name: "polygon"
	},
	build(e, t) {
		for (let n = 0; n < e.points.length; n++) t[n] = e.points[n];
		return !0;
	},
	triangulate(e, t, n, r, i, a) {
		sm(e, cm, t, n, r, i, a);
	}
}, um = {
	extension: {
		type: T.ShapeBuilder,
		name: "rectangle"
	},
	build(e, t) {
		let n = e, r = n.x, i = n.y, a = n.width, o = n.height;
		return a > 0 && o > 0 && (t[0] = r, t[1] = i, t[2] = r + a, t[3] = i, t[4] = r + a, t[5] = i + o, t[6] = r, t[7] = i + o, !0);
	},
	triangulate(e, t, n, r, i, a) {
		let o = 0;
		r *= n, t[r + o] = e[0], t[r + o + 1] = e[1], o += n, t[r + o] = e[2], t[r + o + 1] = e[3], o += n, t[r + o] = e[6], t[r + o + 1] = e[7], o += n, t[r + o] = e[4], t[r + o + 1] = e[5], o += n;
		let s = r / n;
		i[a++] = s, i[a++] = s + 1, i[a++] = s + 2, i[a++] = s + 1, i[a++] = s + 3, i[a++] = s + 2;
	}
}, dm = {
	extension: {
		type: T.ShapeBuilder,
		name: "triangle"
	},
	build(e, t) {
		return t[0] = e.x, t[1] = e.y, t[2] = e.x2, t[3] = e.y2, t[4] = e.x3, t[5] = e.y3, !0;
	},
	triangulate(e, t, n, r, i, a) {
		let o = 0;
		r *= n, t[r + o] = e[0], t[r + o + 1] = e[1], o += n, t[r + o] = e[2], t[r + o + 1] = e[3], o += n, t[r + o] = e[4], t[r + o + 1] = e[5];
		let s = r / n;
		i[a++] = s, i[a++] = s + 1, i[a++] = s + 2;
	}
}, fm = [{
	offset: 0,
	color: "white"
}, {
	offset: 1,
	color: "black"
}], pm = class e {
	constructor(...t) {
		this.uid = u("fillGradient"), this._tick = 0, this.type = "linear", this.colorStops = [];
		let n = _m(t);
		n = {
			...n.type === "radial" ? e.defaultRadialOptions : e.defaultLinearOptions,
			...c(n)
		}, this._textureSize = n.textureSize, this._wrapMode = n.wrapMode, n.type === "radial" ? (this.center = n.center, this.outerCenter = n.outerCenter ?? this.center, this.innerRadius = n.innerRadius, this.outerRadius = n.outerRadius, this.scale = n.scale, this.rotation = n.rotation) : (this.start = n.start, this.end = n.end), this.textureSpace = n.textureSpace, this.type = n.type, n.colorStops.forEach((e) => {
			this.addColorStop(e.offset, e.color);
		});
	}
	addColorStop(e, n) {
		return this.colorStops.push({
			offset: e,
			color: t.shared.setValue(n).toHexa()
		}), this;
	}
	buildLinearGradient() {
		if (this.texture) return;
		let { x: e, y: t } = this.start, { x: n, y: r } = this.end, i = n - e, a = r - t, s = i < 0 || a < 0;
		if (this._wrapMode === "clamp-to-edge") {
			if (i < 0) {
				let t = e;
				e = n, n = t, i *= -1;
			}
			if (a < 0) {
				let e = t;
				t = r, r = e, a *= -1;
			}
		}
		let c = this.colorStops.length ? this.colorStops : fm, l = this._textureSize, { canvas: u, context: d } = gm(l, 1), f = s ? d.createLinearGradient(this._textureSize, 0, 0, 0) : d.createLinearGradient(0, 0, this._textureSize, 0);
		hm(f, c), d.fillStyle = f, d.fillRect(0, 0, l, 1), this.texture = new o({ source: new Be({
			resource: u,
			addressMode: this._wrapMode
		}) });
		let p = Math.sqrt(i * i + a * a), m = Math.atan2(a, i), h = new I();
		h.scale(p / l, 1), h.rotate(m), h.translate(e, t), this.textureSpace === "local" && h.scale(l, l), this.transform = h;
	}
	buildGradient() {
		this.texture || this._tick++, this.type === "linear" ? this.buildLinearGradient() : this.buildRadialGradient();
	}
	buildRadialGradient() {
		if (this.texture) return;
		let e = this.colorStops.length ? this.colorStops : fm, t = this._textureSize, { canvas: n, context: r } = gm(t, t), { x: i, y: a } = this.center, { x: s, y: c } = this.outerCenter, l = this.innerRadius, u = this.outerRadius, d = s - u, f = c - u, p = t / (u * 2), m = (i - d) * p, h = (a - f) * p, g = r.createRadialGradient(m, h, l * p, (s - d) * p, (c - f) * p, u * p);
		hm(g, e), r.fillStyle = e[e.length - 1].color, r.fillRect(0, 0, t, t), r.fillStyle = g, r.translate(m, h), r.rotate(this.rotation), r.scale(1, this.scale), r.translate(-m, -h), r.fillRect(0, 0, t, t), this.texture = new o({ source: new Be({
			resource: n,
			addressMode: this._wrapMode
		}) });
		let _ = new I();
		this.textureSpace === "local" ? _.scale(2 * u, 2 * u) : _.scale(1 / p, 1 / p), _.translate(d, f), this.transform = _;
	}
	destroy() {
		this.texture?.destroy(!0), this.texture = null, this.transform = null, this.colorStops = [], this.start = null, this.end = null, this.center = null, this.outerCenter = null;
	}
	get styleKey() {
		return `fill-gradient-${this.uid}-${this._tick}`;
	}
};
pm.defaultLinearOptions = {
	start: {
		x: 0,
		y: 0
	},
	end: {
		x: 0,
		y: 1
	},
	colorStops: [],
	textureSpace: "local",
	type: "linear",
	textureSize: 256,
	wrapMode: "clamp-to-edge"
}, pm.defaultRadialOptions = {
	center: {
		x: .5,
		y: .5
	},
	innerRadius: 0,
	outerRadius: .5,
	colorStops: [],
	scale: 1,
	rotation: 0,
	textureSpace: "local",
	type: "radial",
	textureSize: 256,
	wrapMode: "clamp-to-edge"
};
var mm = pm;
function hm(e, t) {
	for (let n = 0; n < t.length; n++) {
		let r = t[n];
		e.addColorStop(r.offset, r.color);
	}
}
function gm(e, t) {
	let n = oe.get().createCanvas(e, t);
	return {
		canvas: n,
		context: n.getContext("2d")
	};
}
function _m(e) {
	let t = e[0] ?? {};
	return (typeof t == "number" || e[1]) && (s("8.5.2", "use options object instead"), t = {
		type: "linear",
		start: {
			x: e[0],
			y: e[1]
		},
		end: {
			x: e[2],
			y: e[3]
		},
		textureSpace: e[4],
		textureSize: e[5] ?? mm.defaultLinearOptions.textureSize
	}), t;
}
// node_modules/pixi.js/lib/scene/graphics/shared/utils/generateTextureFillMatrix.mjs
var vm = new I(), ym = new e(), bm = new I();
function xm(e, t, n, r) {
	let i = t.matrix ? e.copyFrom(t.matrix).invert() : e.identity();
	if (t.textureSpace === "local") {
		let e = n.getBounds(ym);
		t.width && e.pad(t.width);
		let { x: r, y: a } = e, o = 1 / e.width, s = 1 / e.height, c = -r * o, l = -a * s, u = i.a, d = i.b, f = i.c, p = i.d;
		i.a *= o, i.b *= o, i.c *= s, i.d *= s, i.tx = c * u + l * f + i.tx, i.ty = c * d + l * p + i.ty;
	} else if (t.texture.rotate) {
		let { uvs: e, orig: n } = t.texture;
		i.scale(1 / n.width, 1 / n.height), i.prepend(bm.set(e.x1 - e.x0, e.y1 - e.y0, e.x3 - e.x0, e.y3 - e.y0, e.x0, e.y0));
	} else i.translate(t.texture.frame.x, t.texture.frame.y), i.scale(1 / t.texture.source.width, 1 / t.texture.source.height);
	let a = t.texture.source.style;
	return !(t.fill instanceof mm) && a.addressMode === "clamp-to-edge" && (a.addressMode = "repeat", a.update()), r && i.append(vm.copyFrom(r).invert()), i;
}
// node_modules/pixi.js/lib/scene/graphics/shared/utils/buildContextBatches.mjs
var Sm = {};
_.handleByMap(T.ShapeBuilder, Sm), _.add(um, lm, dm, Qp, $p, em);
var Cm = new e(), wm = new I();
function Tm(e, t) {
	let { geometryData: n, batches: r } = t;
	r.length = 0, n.indices.length = 0, n.vertices.length = 0, n.uvs.length = 0;
	for (let t = 0; t < e.instructions.length; t++) {
		let i = e.instructions[t];
		if (i.action === "texture") Em(i.data, r, n);
		else if (i.action === "fill" || i.action === "stroke") {
			let e = i.action === "stroke", t = i.data.path.shapePath, a = i.data.style, o = i.data.hole;
			e && o && Dm(o.shapePath, a, !0, r, n), o && (t.shapePrimitives[t.shapePrimitives.length - 1].holes = o.shapePath.shapePrimitives), Dm(t, a, e, r, n);
		}
	}
}
function Em(e, t, n) {
	let r = [], i = Sm.rectangle, a = Cm;
	a.x = e.dx, a.y = e.dy, a.width = e.dw, a.height = e.dh;
	let o = e.transform;
	if (!i.build(a, r)) return;
	let { vertices: s, uvs: c, indices: u } = n, d = u.length, f = s.length / 2;
	o && Jp(r, o), i.triangulate(r, s, 2, f, u, d);
	let p = e.image, m = p.uvs;
	c.push(m.x0, m.y0, m.x1, m.y1, m.x3, m.y3, m.x2, m.y2);
	let h = l.get(Zp);
	h.indexOffset = d, h.indexSize = u.length - d, h.attributeOffset = f, h.attributeSize = s.length / 2 - f, h.baseColor = e.style, h.alpha = e.alpha, h.texture = p, h.geometryData = n, t.push(h);
}
function Dm(e, t, n, r, i) {
	let { vertices: a, uvs: s, indices: c } = i;
	e.shapePrimitives.forEach(({ shape: e, transform: u, holes: d }) => {
		let f = [], p = Sm[e.type];
		if (!p.build(e, f)) return;
		let m = c.length, h = a.length / 2, g = "triangle-list";
		if (u && Jp(f, u), n) {
			let n = e.closePath ?? !0, r = t;
			r.pixelLine ? (om(f, n, a, c), g = "line-list") : am(f, r, !1, n, a, c);
		} else if (d) {
			let e = [], t = f.slice();
			Om(d).forEach((n) => {
				e.push(t.length / 2), t.push(...n);
			}), sm(t, e, a, 2, h, c, m);
		} else p.triangulate(f, a, 2, h, c, m);
		let _ = s.length / 2, v = t.texture;
		if (v !== o.WHITE) {
			let n = xm(wm, t, e, u);
			Kp(a, 2, h, s, _, 2, a.length / 2 - h, n);
		} else qp(s, _, 2, a.length / 2 - h);
		let y = l.get(Zp);
		y.indexOffset = m, y.indexSize = c.length - m, y.attributeOffset = h, y.attributeSize = a.length / 2 - h, y.baseColor = t.color, y.alpha = t.alpha, y.texture = v, y.geometryData = i, y.topology = g, r.push(y);
	});
}
function Om(e) {
	let t = [];
	for (let n = 0; n < e.length; n++) {
		let r = e[n].shape, i = [];
		Sm[r.type].build(r, i) && t.push(i);
	}
	return t;
}
// node_modules/pixi.js/lib/scene/graphics/shared/GraphicsContextSystem.mjs
var km = class extends Wp {
	constructor() {
		super(...arguments), this.geometryData = {
			vertices: [],
			uvs: [],
			indices: []
		};
	}
	reset() {
		super.reset(), this.geometryData.indices.length = 0, this.geometryData.vertices.length = 0, this.geometryData.uvs.length = 0;
	}
	destroy() {
		super.destroy(), this.geometryData = null;
	}
}, Am = class extends Up {
	get geometry() {
		return s(m, "GraphicsContextRenderData#geometry is deprecated, please use batcher.geometry instead."), this.batcher.geometry;
	}
	_createBatcher(e) {
		return new ke({ maxTextures: e });
	}
}, jm = class e extends Gp {
	constructor(e) {
		super(e, "graphicsContext");
	}
	init(t) {
		e.defaultOptions.bezierSmoothness = t?.bezierSmoothness ?? e.defaultOptions.bezierSmoothness;
	}
	_createGpuContext() {
		return new km();
	}
	_buildContextData(e, t) {
		Tm(e, t);
	}
	_getGeometrySize(e) {
		let { vertices: t, indices: n } = e.geometryData;
		return {
			attributes: t.length,
			indices: n.length
		};
	}
	_getRenderData(e) {
		return l.get(Am, { maxTextures: e });
	}
};
jm.extension = {
	type: [T.WebGLSystem, T.WebGPUSystem],
	name: "graphicsContext"
}, jm.defaultOptions = { bezierSmoothness: .5 };
var Mm = jm, Nm = 8, Pm = 1.1920929e-7, Fm = 1;
function Im(e, t, n, r, i, a, o, s, c, l) {
	let u = (Fm - Math.min(.99, Math.max(0, l ?? Mm.defaultOptions.bezierSmoothness))) / 1;
	return u *= u, Lm(t, n, r, i, a, o, s, c, e, u), e;
}
function Lm(e, t, n, r, i, a, o, s, c, l) {
	Rm(e, t, n, r, i, a, o, s, c, l, 0), c.push(o, s);
}
function Rm(e, t, n, r, i, a, o, s, c, l, u) {
	if (u > Nm) return;
	let d = (e + n) / 2, f = (t + r) / 2, p = (n + i) / 2, m = (r + a) / 2, h = (i + o) / 2, g = (a + s) / 2, _ = (d + p) / 2, v = (f + m) / 2, y = (p + h) / 2, b = (m + g) / 2, x = (_ + y) / 2, S = (v + b) / 2;
	if (u > 0) {
		let u = o - e, d = s - t, f = Math.abs((n - o) * d - (r - s) * u), p = Math.abs((i - o) * d - (a - s) * u);
		if (f > Pm && p > Pm) {
			if ((f + p) * (f + p) <= l * (u * u + d * d)) {
				c.push(x, S);
				return;
			}
		} else if (f > Pm) {
			if (f * f <= l * (u * u + d * d)) {
				c.push(x, S);
				return;
			}
		} else if (p > Pm) {
			if (p * p <= l * (u * u + d * d)) {
				c.push(x, S);
				return;
			}
		} else if (u = x - (e + o) / 2, d = S - (t + s) / 2, u * u + d * d <= l) {
			c.push(x, S);
			return;
		}
	}
	Rm(e, t, d, f, _, v, x, S, c, l, u + 1), Rm(x, S, y, b, h, g, o, s, c, l, u + 1);
}
// node_modules/pixi.js/lib/scene/graphics/shared/buildCommands/buildAdaptiveQuadratic.mjs
var zm = 8, Bm = 1.1920929e-7, Vm = 1;
function Hm(e, t, n, r, i, a, o, s) {
	let c = (Vm - Math.min(.99, Math.max(0, s ?? Mm.defaultOptions.bezierSmoothness))) / 1;
	return c *= c, Um(t, n, r, i, a, o, e, c), e;
}
function Um(e, t, n, r, i, a, o, s) {
	Wm(o, e, t, n, r, i, a, s, 0), o.push(i, a);
}
function Wm(e, t, n, r, i, a, o, s, c) {
	if (c > zm) return;
	let l = (t + r) / 2, u = (n + i) / 2, d = (r + a) / 2, f = (i + o) / 2, p = (l + d) / 2, m = (u + f) / 2, h = a - t, g = o - n, _ = Math.abs((r - a) * g - (i - o) * h);
	if (_ > Bm) {
		if (_ * _ <= s * (h * h + g * g)) {
			e.push(p, m);
			return;
		}
	} else if (h = p - (t + a) / 2, g = m - (n + o) / 2, h * h + g * g <= s) {
		e.push(p, m);
		return;
	}
	Wm(e, t, n, l, u, p, m, s, c + 1), Wm(e, p, m, d, f, a, o, s, c + 1);
}
// node_modules/pixi.js/lib/scene/graphics/shared/buildCommands/buildArc.mjs
function Gm(e, t, n, r, i, a, o, s) {
	let c = Math.abs(i - a);
	(!o && i > a || o && a > i) && (c = 2 * Math.PI - c), s ||= Math.max(6, Math.floor(6 * r ** (1 / 3) * (c / Math.PI))), s = Math.max(s, 3);
	let l = c / s, u = i;
	l *= o ? -1 : 1;
	for (let i = 0; i < s + 1; i++) {
		let i = Math.cos(u), a = Math.sin(u), o = t + i * r, s = n + a * r;
		e.push(o, s), u += l;
	}
}
// node_modules/pixi.js/lib/scene/graphics/shared/buildCommands/buildArcTo.mjs
function Km(e, t, n, r, i, a) {
	let o = e[e.length - 2], s = e[e.length - 1] - n, c = o - t, l = i - n, u = r - t, d = Math.abs(s * u - c * l);
	if (d < 1e-8 || a === 0) {
		(e[e.length - 2] !== t || e[e.length - 1] !== n) && e.push(t, n);
		return;
	}
	let f = s * s + c * c, p = l * l + u * u, m = s * l + c * u, h = a * Math.sqrt(f) / d, g = a * Math.sqrt(p) / d, _ = h * m / f, v = g * m / p, y = h * u + g * c, b = h * l + g * s, x = c * (g + _), S = s * (g + _), C = u * (h + v), w = l * (h + v), T = Math.atan2(S - b, x - y), E = Math.atan2(w - b, C - y);
	Gm(e, y + t, b + n, a, T, E, c * l > u * s);
}
// node_modules/pixi.js/lib/scene/graphics/shared/buildCommands/buildArcToSvg.mjs
var qm = Math.PI * 2, Jm = {
	centerX: 0,
	centerY: 0,
	ang1: 0,
	ang2: 0
}, Ym = ({ x: e, y: t }, n, r, i, a, o, s, c) => {
	e *= n, t *= r;
	let l = i * e - a * t, u = a * e + i * t;
	return c.x = l + o, c.y = u + s, c;
};
function Xm(e, t) {
	let n = t === -1.5707963267948966 ? -.551915024494 : 4 / 3 * Math.tan(t / 4), r = t === 1.5707963267948966 ? .551915024494 : n, i = Math.cos(e), a = Math.sin(e), o = Math.cos(e + t), s = Math.sin(e + t);
	return [
		{
			x: i - a * r,
			y: a + i * r
		},
		{
			x: o + s * r,
			y: s - o * r
		},
		{
			x: o,
			y: s
		}
	];
}
var Zm = (e, t, n, r) => {
	let i = e * r - t * n < 0 ? -1 : 1, a = e * n + t * r;
	return a > 1 && (a = 1), a < -1 && (a = -1), i * Math.acos(a);
}, Qm = (e, t, n, r, i, a, o, s, c, l, u, d, f) => {
	let p = i ** 2, m = a ** 2, h = u ** 2, g = d ** 2, _ = p * m - p * g - m * h;
	_ < 0 && (_ = 0), _ /= p * g + m * h, _ = Math.sqrt(_) * (o === s ? -1 : 1);
	let v = _ * i / a * d, y = _ * -a / i * u, b = l * v - c * y + (e + n) / 2, x = c * v + l * y + (t + r) / 2, S = (u - v) / i, C = (d - y) / a, w = (-u - v) / i, T = (-d - y) / a, E = Zm(1, 0, S, C), D = Zm(S, C, w, T);
	s === 0 && D > 0 && (D -= qm), s === 1 && D < 0 && (D += qm), f.centerX = b, f.centerY = x, f.ang1 = E, f.ang2 = D;
};
function $m(e, t, n, r, i, a, o, s = 0, c = 0, l = 0) {
	if (a === 0 || o === 0) return;
	let u = Math.sin(s * qm / 360), d = Math.cos(s * qm / 360), f = d * (t - r) / 2 + u * (n - i) / 2, p = -u * (t - r) / 2 + d * (n - i) / 2;
	if (f === 0 && p === 0) return;
	a = Math.abs(a), o = Math.abs(o);
	let m = f ** 2 / a ** 2 + p ** 2 / o ** 2;
	m > 1 && (a *= Math.sqrt(m), o *= Math.sqrt(m)), Qm(t, n, r, i, a, o, c, l, u, d, f, p, Jm);
	let { ang1: h, ang2: g } = Jm, { centerX: _, centerY: v } = Jm, y = Math.abs(g) / (qm / 4);
	Math.abs(1 - y) < 1e-7 && (y = 1);
	let b = Math.max(Math.ceil(y), 1);
	g /= b;
	let x = e[e.length - 2], S = e[e.length - 1], C = {
		x: 0,
		y: 0
	};
	for (let t = 0; t < b; t++) {
		let t = Xm(h, g), { x: n, y: r } = Ym(t[0], a, o, d, u, _, v, C), { x: i, y: s } = Ym(t[1], a, o, d, u, _, v, C), { x: c, y: l } = Ym(t[2], a, o, d, u, _, v, C);
		Im(e, x, S, n, r, i, s, c, l), x = c, S = l, h += g;
	}
}
// node_modules/pixi.js/lib/scene/graphics/shared/path/roundShape.mjs
function eh(e, t, n) {
	let r = (e, t) => {
		let n = t.x - e.x, r = t.y - e.y, i = Math.sqrt(n * n + r * r);
		return {
			len: i,
			nx: n / i,
			ny: r / i
		};
	}, i = (t, n) => {
		t === 0 ? e.moveTo(n.x, n.y) : e.lineTo(n.x, n.y);
	}, a = t[t.length - 1];
	for (let o = 0; o < t.length; o++) {
		let s = t[o % t.length], c = s.radius ?? n;
		if (c <= 0) {
			i(o, s), a = s;
			continue;
		}
		let l = t[(o + 1) % t.length], u = r(s, a), d = r(s, l);
		if (u.len < 1e-4 || d.len < 1e-4) {
			i(o, s), a = s;
			continue;
		}
		let f = Math.asin(u.nx * d.ny - u.ny * d.nx), p = 1, m = !1;
		u.nx * d.nx - u.ny * -d.ny < 0 ? f < 0 ? f = Math.PI + f : (f = Math.PI - f, p = -1, m = !0) : f > 0 && (p = -1, m = !0);
		let h = f / 2, g, _ = Math.abs(Math.cos(h) * c / Math.sin(h));
		_ > Math.min(u.len / 2, d.len / 2) ? (_ = Math.min(u.len / 2, d.len / 2), g = Math.abs(_ * Math.sin(h) / Math.cos(h))) : g = c;
		let v = s.x + d.nx * _ + -d.ny * g * p, y = s.y + d.ny * _ + d.nx * g * p, b = Math.atan2(u.ny, u.nx) + Math.PI / 2 * p, x = Math.atan2(d.ny, d.nx) - Math.PI / 2 * p;
		o === 0 && e.moveTo(v + Math.cos(b) * g, y + Math.sin(b) * g), e.arc(v, y, g, b, x, m), a = s;
	}
}
function th(e, t, n, r) {
	let i = (e, t) => Math.sqrt((e.x - t.x) ** 2 + (e.y - t.y) ** 2), a = (e, t, n) => ({
		x: e.x + (t.x - e.x) * n,
		y: e.y + (t.y - e.y) * n
	}), o = t.length;
	for (let s = 0; s < o; s++) {
		let c = t[(s + 1) % o], l = c.radius ?? n;
		if (l <= 0) {
			s === 0 ? e.moveTo(c.x, c.y) : e.lineTo(c.x, c.y);
			continue;
		}
		let u = t[s], d = t[(s + 2) % o], f = i(u, c), p;
		p = f < 1e-4 ? c : a(c, u, Math.min(f / 2, l) / f);
		let m = i(d, c), h;
		h = m < 1e-4 ? c : a(c, d, Math.min(m / 2, l) / m), s === 0 ? e.moveTo(p.x, p.y) : e.lineTo(p.x, p.y), e.quadraticCurveTo(c.x, c.y, h.x, h.y, r);
	}
}
// node_modules/pixi.js/lib/scene/graphics/shared/path/ShapePath.mjs
var nh = new e(), rh = class {
	constructor(e) {
		this.shapePrimitives = [], this._currentPoly = null, this._bounds = new f(), this._graphicsPath2D = e, this.signed = e.checkForHoles;
	}
	moveTo(e, t) {
		return this.startPoly(e, t), this;
	}
	lineTo(e, t) {
		this._ensurePoly();
		let n = this._currentPoly.points, r = n[n.length - 2], i = n[n.length - 1];
		return (r !== e || i !== t) && n.push(e, t), this;
	}
	arc(e, t, n, r, i, a) {
		this._ensurePoly(!1);
		let o = this._currentPoly.points;
		return Gm(o, e, t, n, r, i, a), this;
	}
	arcTo(e, t, n, r, i) {
		this._ensurePoly();
		let a = this._currentPoly.points;
		return Km(a, e, t, n, r, i), this;
	}
	arcToSvg(e, t, n, r, i, a, o) {
		let s = this._currentPoly.points;
		return $m(s, this._currentPoly.lastX, this._currentPoly.lastY, a, o, e, t, n, r, i), this;
	}
	bezierCurveTo(e, t, n, r, i, a, o) {
		this._ensurePoly();
		let s = this._currentPoly;
		return Im(this._currentPoly.points, s.lastX, s.lastY, e, t, n, r, i, a, o), this;
	}
	quadraticCurveTo(e, t, n, r, i) {
		this._ensurePoly();
		let a = this._currentPoly;
		return Hm(this._currentPoly.points, a.lastX, a.lastY, e, t, n, r, i), this;
	}
	closePath() {
		return this.endPoly(!0), this;
	}
	addPath(e, t) {
		this.endPoly(), t && !t.isIdentity() && (e = e.clone(!0), e.transform(t));
		let n = this.shapePrimitives, r = n.length;
		for (let t = 0; t < e.instructions.length; t++) {
			let n = e.instructions[t];
			this[n.action](...n.data);
		}
		if (e.checkForHoles && n.length - r > 1) {
			let e = null;
			for (let t = r; t < n.length; t++) {
				let r = n[t];
				if (r.shape.type === "polygon") {
					let i = r.shape, a = e?.shape;
					a && a.containsPolygon(i) ? (e.holes || (e.holes = []), e.holes.push(r), n.copyWithin(t, t + 1), n.length--, t--) : e = r;
				}
			}
		}
		return this;
	}
	finish(e = !1) {
		this.endPoly(e);
	}
	rect(t, n, r, i, a) {
		return this.drawShape(new e(t, n, r, i), a), this;
	}
	circle(e, t, n, r) {
		return this.drawShape(new Pp(e, t, n), r), this;
	}
	poly(e, t, n) {
		let r = new Bp(e);
		return r.closePath = t, this.drawShape(r, n), this;
	}
	regularPoly(e, t, n, r, i = 0, a) {
		r = Math.max(r | 0, 3);
		let o = -1 * Math.PI / 2 + i, s = Math.PI * 2 / r, c = [];
		for (let i = 0; i < r; i++) {
			let r = o - i * s;
			c.push(e + n * Math.cos(r), t + n * Math.sin(r));
		}
		return this.poly(c, !0, a), this;
	}
	roundPoly(e, t, n, r, i, a = 0, o) {
		if (r = Math.max(r | 0, 3), i <= 0) return this.regularPoly(e, t, n, r, a);
		let s = n * Math.sin(Math.PI / r) - .001;
		i = Math.min(i, s);
		let c = -1 * Math.PI / 2 + a, l = Math.PI * 2 / r, u = (r - 2) * Math.PI / r / 2;
		for (let a = 0; a < r; a++) {
			let r = a * l + c, s = e + n * Math.cos(r), d = t + n * Math.sin(r), f = r + Math.PI + u, p = r - Math.PI - u, m = s + i * Math.cos(f), h = d + i * Math.sin(f), g = s + i * Math.cos(p), _ = d + i * Math.sin(p);
			a === 0 ? this.moveTo(m, h) : this.lineTo(m, h), this.quadraticCurveTo(s, d, g, _, o);
		}
		return this.closePath();
	}
	roundShape(e, t, n = !1, r) {
		return e.length < 3 ? this : (n ? th(this, e, t, r) : eh(this, e, t), this.closePath());
	}
	filletRect(e, t, n, r, i) {
		if (i === 0) return this.rect(e, t, n, r);
		let a = Math.min(n, r) / 2, o = Math.min(a, Math.max(-a, i)), s = e + n, c = t + r, l = o < 0 ? -o : 0, u = Math.abs(o);
		return this.moveTo(e, t + u).arcTo(e + l, t + l, e + u, t, u).lineTo(s - u, t).arcTo(s - l, t + l, s, t + u, u).lineTo(s, c - u).arcTo(s - l, c - l, e + n - u, c, u).lineTo(e + u, c).arcTo(e + l, c - l, e, c - u, u).closePath();
	}
	chamferRect(e, t, n, r, i, a) {
		if (i <= 0) return this.rect(e, t, n, r);
		let o = Math.min(i, Math.min(n, r) / 2), s = e + n, c = t + r, l = [
			e + o,
			t,
			s - o,
			t,
			s,
			t + o,
			s,
			c - o,
			s - o,
			c,
			e + o,
			c,
			e,
			c - o,
			e,
			t + o
		];
		for (let e = l.length - 1; e >= 2; e -= 2) l[e] === l[e - 2] && l[e - 1] === l[e - 3] && l.splice(e - 1, 2);
		return this.poly(l, !0, a);
	}
	ellipse(e, t, n, r, i) {
		return this.drawShape(new Fp(e, t, n, r), i), this;
	}
	roundRect(e, t, n, r, i, a) {
		return this.drawShape(new Hp(e, t, n, r, i), a), this;
	}
	drawShape(e, t) {
		return this.endPoly(), this.shapePrimitives.push({
			shape: e,
			transform: t
		}), this;
	}
	startPoly(e, t) {
		let n = this._currentPoly;
		return n && this.endPoly(), n = new Bp(), n.points.push(e, t), this._currentPoly = n, this;
	}
	endPoly(e = !1) {
		let t = this._currentPoly;
		return t && t.points.length > 2 && (t.closePath = e, this.shapePrimitives.push({ shape: t })), this._currentPoly = null, this;
	}
	_ensurePoly(e = !0) {
		if (!this._currentPoly && (this._currentPoly = new Bp(), e)) {
			let e = this.shapePrimitives[this.shapePrimitives.length - 1];
			if (e) {
				let t = e.shape.x, n = e.shape.y;
				if (e.transform && !e.transform.isIdentity()) {
					let r = e.transform, i = t;
					t = r.a * t + r.c * n + r.tx, n = r.b * i + r.d * n + r.ty;
				}
				this._currentPoly.points.push(t, n);
			} else this._currentPoly.points.push(0, 0);
		}
	}
	buildPath() {
		let e = this._graphicsPath2D;
		this.shapePrimitives.length = 0, this._currentPoly = null;
		for (let t = 0; t < e.instructions.length; t++) {
			let n = e.instructions[t];
			this[n.action](...n.data);
		}
		this.finish();
	}
	get bounds() {
		let e = this._bounds;
		e.clear();
		let t = this.shapePrimitives;
		for (let n = 0; n < t.length; n++) {
			let r = t[n], i = r.shape.getBounds(nh);
			r.transform ? e.addRect(i, r.transform) : e.addRect(i);
		}
		return e;
	}
}, ih = class e {
	constructor(e, t = !1) {
		this.instructions = [], this.uid = u("graphicsPath"), this._dirty = !0, this.checkForHoles = t, typeof e == "string" ? Np(e, this) : this.instructions = e?.slice() ?? [];
	}
	get shapePath() {
		return this._shapePath ||= new rh(this), this._dirty && (this._dirty = !1, this._shapePath.buildPath()), this._shapePath;
	}
	addPath(e, t) {
		return e = e.clone(), this.instructions.push({
			action: "addPath",
			data: [e, t]
		}), this._dirty = !0, this;
	}
	arc(...e) {
		return this.instructions.push({
			action: "arc",
			data: e
		}), this._dirty = !0, this;
	}
	arcTo(...e) {
		return this.instructions.push({
			action: "arcTo",
			data: e
		}), this._dirty = !0, this;
	}
	arcToSvg(...e) {
		return this.instructions.push({
			action: "arcToSvg",
			data: e
		}), this._dirty = !0, this;
	}
	bezierCurveTo(...e) {
		return this.instructions.push({
			action: "bezierCurveTo",
			data: e
		}), this._dirty = !0, this;
	}
	bezierCurveToShort(e, t, n, r, i) {
		let a = this.instructions[this.instructions.length - 1], o = this.getLastPoint(j.shared), s = 0, c = 0;
		if (!a || a.action !== "bezierCurveTo") s = o.x, c = o.y;
		else {
			s = a.data[2], c = a.data[3];
			let e = o.x, t = o.y;
			s = e + (e - s), c = t + (t - c);
		}
		return this.instructions.push({
			action: "bezierCurveTo",
			data: [
				s,
				c,
				e,
				t,
				n,
				r,
				i
			]
		}), this._dirty = !0, this;
	}
	closePath() {
		return this.instructions.push({
			action: "closePath",
			data: []
		}), this._dirty = !0, this;
	}
	ellipse(...e) {
		return this.instructions.push({
			action: "ellipse",
			data: e
		}), this._dirty = !0, this;
	}
	lineTo(...e) {
		return this.instructions.push({
			action: "lineTo",
			data: e
		}), this._dirty = !0, this;
	}
	moveTo(...e) {
		return this.instructions.push({
			action: "moveTo",
			data: e
		}), this;
	}
	quadraticCurveTo(...e) {
		return this.instructions.push({
			action: "quadraticCurveTo",
			data: e
		}), this._dirty = !0, this;
	}
	quadraticCurveToShort(e, t, n) {
		let r = this.instructions[this.instructions.length - 1], i = this.getLastPoint(j.shared), a = 0, o = 0;
		if (!r || r.action !== "quadraticCurveTo") a = i.x, o = i.y;
		else {
			a = r.data[0], o = r.data[1];
			let e = i.x, t = i.y;
			a = e + (e - a), o = t + (t - o);
		}
		return this.instructions.push({
			action: "quadraticCurveTo",
			data: [
				a,
				o,
				e,
				t,
				n
			]
		}), this._dirty = !0, this;
	}
	rect(e, t, n, r, i) {
		return this.instructions.push({
			action: "rect",
			data: [
				e,
				t,
				n,
				r,
				i
			]
		}), this._dirty = !0, this;
	}
	circle(e, t, n, r) {
		return this.instructions.push({
			action: "circle",
			data: [
				e,
				t,
				n,
				r
			]
		}), this._dirty = !0, this;
	}
	roundRect(...e) {
		return this.instructions.push({
			action: "roundRect",
			data: e
		}), this._dirty = !0, this;
	}
	poly(...e) {
		return this.instructions.push({
			action: "poly",
			data: e
		}), this._dirty = !0, this;
	}
	regularPoly(...e) {
		return this.instructions.push({
			action: "regularPoly",
			data: e
		}), this._dirty = !0, this;
	}
	roundPoly(...e) {
		return this.instructions.push({
			action: "roundPoly",
			data: e
		}), this._dirty = !0, this;
	}
	roundShape(...e) {
		return this.instructions.push({
			action: "roundShape",
			data: e
		}), this._dirty = !0, this;
	}
	filletRect(...e) {
		return this.instructions.push({
			action: "filletRect",
			data: e
		}), this._dirty = !0, this;
	}
	chamferRect(...e) {
		return this.instructions.push({
			action: "chamferRect",
			data: e
		}), this._dirty = !0, this;
	}
	star(e, t, n, r, i, a, o) {
		i ||= r / 2;
		let s = -1 * Math.PI / 2 + a, c = n * 2, l = Math.PI * 2 / c, u = [];
		for (let n = 0; n < c; n++) {
			let a = n % 2 ? i : r, o = n * l + s;
			u.push(e + a * Math.cos(o), t + a * Math.sin(o));
		}
		return this.poly(u, !0, o), this;
	}
	clone(t = !1) {
		let n = new e();
		if (n.checkForHoles = this.checkForHoles, !t) n.instructions = this.instructions.slice();
		else for (let e = 0; e < this.instructions.length; e++) {
			let t = this.instructions[e];
			n.instructions.push({
				action: t.action,
				data: t.data.slice()
			});
		}
		return n;
	}
	clear() {
		return this.instructions.length = 0, this._dirty = !0, this;
	}
	transform(e) {
		if (e.isIdentity()) return this;
		let t = e.a, n = e.b, r = e.c, i = e.d, a = e.tx, o = e.ty, s = 0, c = 0, l = 0, u = 0, d = 0, f = 0, p = 0, m = 0;
		for (let h = 0; h < this.instructions.length; h++) {
			let g = this.instructions[h], _ = g.data;
			switch (g.action) {
				case "moveTo":
				case "lineTo":
					s = _[0], c = _[1], _[0] = t * s + r * c + a, _[1] = n * s + i * c + o;
					break;
				case "bezierCurveTo":
					l = _[0], u = _[1], d = _[2], f = _[3], s = _[4], c = _[5], _[0] = t * l + r * u + a, _[1] = n * l + i * u + o, _[2] = t * d + r * f + a, _[3] = n * d + i * f + o, _[4] = t * s + r * c + a, _[5] = n * s + i * c + o;
					break;
				case "quadraticCurveTo":
					l = _[0], u = _[1], s = _[2], c = _[3], _[0] = t * l + r * u + a, _[1] = n * l + i * u + o, _[2] = t * s + r * c + a, _[3] = n * s + i * c + o;
					break;
				case "arcToSvg":
					s = _[5], c = _[6], p = _[0], m = _[1], _[0] = t * p + r * m, _[1] = n * p + i * m, _[5] = t * s + r * c + a, _[6] = n * s + i * c + o;
					break;
				case "circle":
					_[4] = ah(_[3], e);
					break;
				case "rect":
					_[4] = ah(_[4], e);
					break;
				case "ellipse":
					_[8] = ah(_[8], e);
					break;
				case "roundRect":
					_[5] = ah(_[5], e);
					break;
				case "addPath":
					_[0].transform(e);
					break;
				case "poly":
					_[2] = ah(_[2], e);
					break;
				case "regularPoly":
				case "chamferRect":
					_[5] = ah(_[5], e);
					break;
				case "closePath": break;
				default: R("unknown transform action", g.action);
			}
		}
		return this._dirty = !0, this;
	}
	get bounds() {
		return this.shapePath.bounds;
	}
	getLastPoint(e) {
		let t = this.instructions.length - 1, n = this.instructions[t];
		if (!n) return e.x = 0, e.y = 0, e;
		for (; n.action === "closePath";) {
			if (t--, t < 0) return e.x = 0, e.y = 0, e;
			n = this.instructions[t];
		}
		switch (n.action) {
			case "moveTo":
			case "lineTo":
				e.x = n.data[0], e.y = n.data[1];
				break;
			case "quadraticCurveTo":
				e.x = n.data[2], e.y = n.data[3];
				break;
			case "bezierCurveTo":
				e.x = n.data[4], e.y = n.data[5];
				break;
			case "arc":
			case "arcToSvg":
				e.x = n.data[5], e.y = n.data[6];
				break;
			case "addPath": n.data[0].getLastPoint(e);
		}
		return e;
	}
};
function ah(e, t) {
	return e ? e.prepend(t) : t.clone();
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/parseSVGFloatAttribute.mjs
function oh(e, t, n) {
	let r = e.getAttribute(t);
	return r ? Number(r) : n;
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/parseSVGDefinitions.mjs
function sh(e, t) {
	let n = e.querySelectorAll("defs");
	for (let e = 0; e < n.length; e++) {
		let r = n[e];
		for (let e = 0; e < r.children.length; e++) {
			let n = r.children[e];
			switch (n.nodeName.toLowerCase()) {
				case "lineargradient":
					t.defs[n.id] = dh(n);
					break;
				case "radialgradient": t.defs[n.id] = fh(n);
			}
		}
	}
}
function ch(e, t, n) {
	let r = e.getAttribute(t);
	if (r?.trim().endsWith("%")) {
		let e = Number(r.trim().slice(0, -1));
		return Number.isNaN(e) ? n : e / 100;
	}
	return oh(e, t, n);
}
function lh(e) {
	return (e.getAttribute("gradientUnits") || "objectBoundingBox") === "objectBoundingBox" ? "local" : "global";
}
function uh(e) {
	let n = [];
	for (let r = 0; r < e.children.length; r++) {
		let i = e.children[r], a = ch(i, "offset", 0), o = t.shared.setValue(i.getAttribute("stop-color")).toNumber();
		n.push({
			offset: a,
			color: o
		});
	}
	return n;
}
function dh(e) {
	let t = ch(e, "x1", 0), n = ch(e, "y1", 0), r = ch(e, "x2", 1), i = ch(e, "y2", 0);
	return new mm({
		type: "linear",
		start: {
			x: t,
			y: n
		},
		end: {
			x: r,
			y: i
		},
		textureSpace: lh(e),
		colorStops: uh(e)
	});
}
function fh(e) {
	let t = ch(e, "cx", .5), n = ch(e, "cy", .5), r = ch(e, "r", .5), i = ch(e, "fx", t), a = ch(e, "fy", n), o = ch(e, "fr", 0);
	return new mm({
		type: "radial",
		center: {
			x: i,
			y: a
		},
		innerRadius: o,
		outerCenter: {
			x: t,
			y: n
		},
		outerRadius: r,
		textureSpace: lh(e),
		colorStops: uh(e)
	});
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/utils/extractSvgUrlId.mjs
function ph(e) {
	let t = e.match(/url\s*\(\s*['"]?\s*#([^'"\s)]+)\s*['"]?\s*\)/i);
	return t ? t[1] : "";
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/parseSVGStyle.mjs
var mh = {
	fill: {
		type: "paint",
		default: 0
	},
	"fill-opacity": {
		type: "number",
		default: 1
	},
	stroke: {
		type: "paint",
		default: 0
	},
	"stroke-width": {
		type: "number",
		default: 1
	},
	"stroke-opacity": {
		type: "number",
		default: 1
	},
	"stroke-linecap": {
		type: "string",
		default: "butt"
	},
	"stroke-linejoin": {
		type: "string",
		default: "miter"
	},
	"stroke-miterlimit": {
		type: "number",
		default: 10
	},
	"stroke-dasharray": {
		type: "string",
		default: "none"
	},
	"stroke-dashoffset": {
		type: "number",
		default: 0
	},
	opacity: {
		type: "number",
		default: 1
	}
};
function hh(e, t) {
	let n = e.getAttribute("style"), r = {}, i = {}, a = {
		strokeStyle: r,
		fillStyle: i,
		useFill: !1,
		useStroke: !1
	};
	for (let n in mh) {
		let r = e.getAttribute(n);
		r && gh(t, a, n, r.trim());
	}
	if (n) {
		let e = n.split(";");
		for (let n = 0; n < e.length; n++) {
			let [r, i] = e[n].trim().split(":");
			mh[r] && gh(t, a, r, i.trim());
		}
	}
	return {
		strokeStyle: a.useStroke ? r : null,
		fillStyle: a.useFill ? i : null,
		useFill: a.useFill,
		useStroke: a.useStroke
	};
}
function gh(e, n, r, i) {
	switch (r) {
		case "stroke":
			if (i !== "none") {
				if (i.startsWith("url(")) {
					let t = ph(i);
					n.strokeStyle.fill = e.defs[t];
				} else n.strokeStyle.color = t.shared.setValue(i).toNumber();
				n.useStroke = !0;
			}
			break;
		case "stroke-width":
			n.strokeStyle.width = Number(i);
			break;
		case "fill":
			if (i !== "none") {
				if (i.startsWith("url(")) {
					let t = ph(i);
					n.fillStyle.fill = e.defs[t];
				} else n.fillStyle.color = t.shared.setValue(i).toNumber();
				n.useFill = !0;
			}
			break;
		case "fill-opacity":
			n.fillStyle.alpha = Number(i);
			break;
		case "stroke-opacity":
			n.strokeStyle.alpha = Number(i);
			break;
		case "opacity": n.fillStyle.alpha = Number(i), n.strokeStyle.alpha = Number(i);
	}
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/utils/fillOperations.mjs
function _h(e) {
	if (e.length <= 2) return !0;
	let t = e.map((e) => e.area).sort((e, t) => t - e), [n, r] = t, i = t[t.length - 1], a = n / r, o = r / i;
	return !(a > 3 && o < 2);
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/utils/pathOperations.mjs
function vh(e) {
	return e.split(/(?=[Mm])/).filter((e) => e.trim().length > 0);
}
function yh(e) {
	let t = e.match(/[-+]?[0-9]*\.?[0-9]+/g);
	if (!t || t.length < 4) return 0;
	let n = t.map(Number), r = [], i = [];
	for (let e = 0; e < n.length; e += 2) e + 1 < n.length && (r.push(n[e]), i.push(n[e + 1]));
	if (r.length === 0 || i.length === 0) return 0;
	let a = Math.min(...r), o = Math.max(...r), s = Math.min(...i), c = Math.max(...i);
	return (o - a) * (c - s);
}
function bh(e, t) {
	let n = new ih(e, !1);
	for (let e of n.instructions) t.instructions.push(e);
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/SVGParser.mjs
function xh(e, t) {
	if (typeof e == "string") {
		let t = document.createElement("div");
		t.innerHTML = e.trim(), e = t.querySelector("svg");
	}
	let n = {
		context: t,
		defs: {},
		path: new ih()
	};
	sh(e, n);
	let r = e.children, { fillStyle: i, strokeStyle: a } = hh(e, n);
	for (let e = 0; e < r.length; e++) {
		let t = r[e];
		t.nodeName.toLowerCase() !== "defs" && Sh(t, n, i, a);
	}
	return t;
}
function Sh(e, t, n, r) {
	let i = e.children, { fillStyle: a, strokeStyle: o } = hh(e, t);
	a && n ? n = {
		...n,
		...a
	} : a && (n = a), o && r ? r = {
		...r,
		...o
	} : o && (r = o);
	let s = !n && !r;
	s && (n = { color: 0 });
	let c, l, u, d, f, p, m, h, g, _, v, y, b, x, S, C, w;
	switch (e.nodeName.toLowerCase()) {
		case "path": {
			x = e.getAttribute("d");
			let i = e.getAttribute("fill-rule"), a = vh(x), o = i === "evenodd", s = a.length > 1;
			if (o && s) {
				let e = a.map((e) => ({
					path: e,
					area: yh(e)
				}));
				if (e.sort((e, t) => t.area - e.area), a.length > 3 || !_h(e)) for (let i = 0; i < e.length; i++) {
					let a = e[i], o = i === 0;
					t.context.beginPath();
					let s = new ih(void 0, !0);
					bh(a.path, s), t.context.path(s), o ? (n && t.context.fill(n), r && t.context.stroke(r)) : t.context.cut();
				}
				else for (let i = 0; i < e.length; i++) {
					let a = e[i], o = i % 2 == 1;
					t.context.beginPath();
					let s = new ih(void 0, !0);
					bh(a.path, s), t.context.path(s), o ? t.context.cut() : (n && t.context.fill(n), r && t.context.stroke(r));
				}
			} else S = new ih(x, !i || i === "evenodd"), t.context.path(S), n && t.context.fill(n), r && t.context.stroke(r);
			break;
		}
		case "circle":
			m = oh(e, "cx", 0), h = oh(e, "cy", 0), g = oh(e, "r", 0), t.context.ellipse(m, h, g, g), n && t.context.fill(n), r && t.context.stroke(r);
			break;
		case "rect":
			c = oh(e, "x", 0), l = oh(e, "y", 0), C = oh(e, "width", 0), w = oh(e, "height", 0), _ = oh(e, "rx", 0), v = oh(e, "ry", 0), _ || v ? t.context.roundRect(c, l, C, w, _ || v) : t.context.rect(c, l, C, w), n && t.context.fill(n), r && t.context.stroke(r);
			break;
		case "ellipse":
			m = oh(e, "cx", 0), h = oh(e, "cy", 0), _ = oh(e, "rx", 0), v = oh(e, "ry", 0), t.context.beginPath(), t.context.ellipse(m, h, _, v), n && t.context.fill(n), r && t.context.stroke(r);
			break;
		case "line":
			u = oh(e, "x1", 0), d = oh(e, "y1", 0), f = oh(e, "x2", 0), p = oh(e, "y2", 0), t.context.beginPath(), t.context.moveTo(u, d), t.context.lineTo(f, p), r && t.context.stroke(r);
			break;
		case "polygon":
			b = e.getAttribute("points"), y = b.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi).map(Number), t.context.poly(y, !0), n && t.context.fill(n), r && t.context.stroke(r);
			break;
		case "polyline":
			b = e.getAttribute("points"), y = b.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi).map(Number), t.context.poly(y, !1), r && t.context.stroke(r);
			break;
		case "g":
		case "svg": break;
		default: R(`[SVG parser] <${e.nodeName}> elements unsupported`);
	}
	s && (n = null);
	for (let e = 0; e < i.length; e++) Sh(i[e], t, n, r);
}
// node_modules/pixi.js/lib/scene/graphics/shared/fill/FillPattern.mjs
function Ch(e) {
	return e.texture !== void 0;
}
var wh = {
	repeat: {
		addressModeU: "repeat",
		addressModeV: "repeat"
	},
	"repeat-x": {
		addressModeU: "repeat",
		addressModeV: "clamp-to-edge"
	},
	"repeat-y": {
		addressModeU: "clamp-to-edge",
		addressModeV: "repeat"
	},
	"no-repeat": {
		addressModeU: "clamp-to-edge",
		addressModeV: "clamp-to-edge"
	}
}, Th = class {
	constructor(e, t) {
		this.uid = u("fillPattern"), this._tick = 0, this.transform = new I();
		let n = Ch(e) ? e : {
			texture: e,
			repetition: t
		};
		this.texture = n.texture, this.textureSpace = n.textureSpace ?? "global";
		let r = n.repetition;
		r && (this.texture.source.style.addressModeU = wh[r].addressModeU, this.texture.source.style.addressModeV = wh[r].addressModeV);
	}
	setTransform(e) {
		if (e) {
			if (this.transform.equals(e)) return;
			this.transform.copyFrom(e);
		} else {
			if (this.transform.isIdentity()) return;
			this.transform.identity();
		}
		this._tick++;
	}
	get texture() {
		return this._texture;
	}
	set texture(e) {
		this._texture !== e && (this._texture = e, this._tick++);
	}
	get styleKey() {
		return `fill-pattern-${this.uid}-${this._tick}`;
	}
	destroy() {
		this.texture.destroy(!0), this.texture = null;
	}
};
// node_modules/pixi.js/lib/scene/graphics/shared/utils/convertFillInputToFillStyle.mjs
function Eh(e) {
	return t.isColorLike(e);
}
function Dh(e) {
	return e instanceof Th;
}
function Oh(e) {
	return e instanceof mm;
}
function kh(e) {
	return e instanceof o;
}
function Ah(e, n, r) {
	let i = t.shared.setValue(n ?? 0);
	return e.color = i.toNumber(), e.alpha = i.alpha === 1 ? r.alpha : i.alpha, e.texture = o.WHITE, {
		...r,
		...e
	};
}
function jh(e, t, n) {
	return e.texture = t, {
		...n,
		...e
	};
}
function Mh(e, t, n) {
	return e.fill = t, e.color = 16777215, e.texture = t.texture, e.matrix = t.transform, e.textureSpace = t.textureSpace, {
		...n,
		...e
	};
}
function Nh(e, t, n) {
	return t.buildGradient(), e.fill = t, e.color = 16777215, e.texture = t.texture, e.matrix = t.transform, e.textureSpace = t.textureSpace, {
		...n,
		...e
	};
}
function Ph(e, n) {
	let r = {
		...n,
		...e
	}, i = t.shared.setValue(r.color);
	return r.alpha *= i.alpha, r.color = i.toNumber(), r;
}
function Fh(e, t) {
	if (e == null) return null;
	let n = {}, r = e;
	return Eh(e) ? Ah(n, e, t) : kh(e) ? jh(n, e, t) : Dh(e) ? Mh(n, e, t) : Oh(e) ? Nh(n, e, t) : r.fill && Dh(r.fill) ? Mh(r, r.fill, t) : r.fill && Oh(r.fill) ? Nh(r, r.fill, t) : Ph(r, t);
}
function Ih(e, t) {
	let { width: n, alignment: r, miterLimit: i, cap: a, join: o, pixelLine: s, ...c } = t, l = Fh(e, c);
	return l ? {
		width: n,
		alignment: r,
		miterLimit: i,
		cap: a,
		join: o,
		pixelLine: s,
		...l
	} : null;
}
// node_modules/pixi.js/lib/scene/graphics/shared/utils/getMaxMiterRatio.mjs
function Lh(e, t) {
	let n = 1, r = e.shapePath.shapePrimitives;
	for (let e = 0; e < r.length; e++) {
		let i = r[e].shape;
		if (i.type !== "polygon") continue;
		let a = i.points, o = a.length;
		if (o < 6) continue;
		let s = i.closePath;
		for (let e = 0; e < o; e += 2) {
			if (!s && (e === 0 || e === o - 2)) continue;
			let r = (e - 2 + o) % o, i = (e + 2) % o, c = a[r], l = a[r + 1], u = a[e], d = a[e + 1], f = a[i], p = a[i + 1], m = c - u, h = l - d, g = f - u, _ = p - d, v = m * m + h * h, y = g * g + _ * _;
			if (v < 1e-12 || y < 1e-12) continue;
			let b = (m * g + h * _) / Math.sqrt(v * y);
			b < -1 ? b = -1 : b > 1 && (b = 1);
			let x = Math.sqrt((1 - b) * .5);
			if (x < 1e-6) continue;
			let S = Math.min(1 / x, t);
			S > n && (n = S);
		}
	}
	return n;
}
// node_modules/pixi.js/lib/scene/graphics/shared/GraphicsContext.mjs
var Rh = new j(), zh = new I(), Bh = class e extends te {
	constructor() {
		super(...arguments), this._gpuData = /* @__PURE__ */ Object.create(null), this.autoGarbageCollect = !0, this._gcLastUsed = -1, this.uid = u("graphicsContext"), this.dirty = !0, this.batchMode = "auto", this.instructions = [], this.destroyed = !1, this._activePath = new ih(), this._transform = new I(), this._fillStyle = { ...e.defaultFillStyle }, this._strokeStyle = { ...e.defaultStrokeStyle }, this._stateStack = [], this._tick = 0, this._bounds = new f(), this._boundsDirty = !0;
	}
	clone() {
		let t = new e();
		return t.batchMode = this.batchMode, t.instructions = this.instructions.slice(), t._activePath = this._activePath.clone(), t._transform = this._transform.clone(), t._fillStyle = { ...this._fillStyle }, t._strokeStyle = { ...this._strokeStyle }, t._stateStack = this._stateStack.slice(), t._bounds = this._bounds.clone(), t._boundsDirty = !0, t;
	}
	get fillStyle() {
		return this._fillStyle;
	}
	set fillStyle(t) {
		this._fillStyle = Fh(t, e.defaultFillStyle);
	}
	get strokeStyle() {
		return this._strokeStyle;
	}
	set strokeStyle(t) {
		this._strokeStyle = Ih(t, e.defaultStrokeStyle);
	}
	setFillStyle(t) {
		return this._fillStyle = Fh(t, e.defaultFillStyle), this;
	}
	setStrokeStyle(t) {
		return this._strokeStyle = Fh(t, e.defaultStrokeStyle), this;
	}
	texture(e, n, r, i, a, o) {
		return this.instructions.push({
			action: "texture",
			data: {
				image: e,
				dx: r || 0,
				dy: i || 0,
				dw: a || e.frame.width,
				dh: o || e.frame.height,
				transform: this._transform.clone(),
				alpha: this._fillStyle.alpha,
				style: n || n === 0 ? t.shared.setValue(n).toNumber() : 16777215
			}
		}), this.onUpdate(), this;
	}
	beginPath() {
		return this._activePath = new ih(), this;
	}
	fill(t, n) {
		let r, i = this.instructions[this.instructions.length - 1];
		return r = this._tick === 0 && i?.action === "stroke" ? i.data.path : this._activePath.clone(), r && (t != null && (n !== void 0 && typeof t == "number" && (s(p, "GraphicsContext.fill(color, alpha) is deprecated, use GraphicsContext.fill({ color, alpha }) instead"), t = {
			color: t,
			alpha: n
		}), this._fillStyle = Fh(t, e.defaultFillStyle)), this.instructions.push({
			action: "fill",
			data: {
				style: this.fillStyle,
				path: r
			}
		}), this.onUpdate(), this._initNextPathLocation(), this._tick = 0), this;
	}
	_initNextPathLocation() {
		let { x: e, y: t } = this._activePath.getLastPoint(j.shared);
		this._activePath.clear(), this._activePath.moveTo(e, t);
	}
	stroke(t) {
		let n, r = this.instructions[this.instructions.length - 1];
		return n = this._tick === 0 && r?.action === "fill" ? r.data.path : this._activePath.clone(), n && (t != null && (this._strokeStyle = Ih(t, e.defaultStrokeStyle)), this.instructions.push({
			action: "stroke",
			data: {
				style: this.strokeStyle,
				path: n
			}
		}), this.onUpdate(), this._initNextPathLocation(), this._tick = 0), this;
	}
	cut() {
		for (let e = 0; e < 2; e++) {
			let t = this.instructions[this.instructions.length - 1 - e], n = this._activePath.clone();
			if (t && (t.action === "stroke" || t.action === "fill")) {
				if (t.data.hole) t.data.hole.addPath(n);
				else {
					t.data.hole = n;
					break;
				}
			}
		}
		return this._initNextPathLocation(), this;
	}
	arc(e, t, n, r, i, a) {
		this._tick++;
		let o = this._transform;
		return this._activePath.arc(o.a * e + o.c * t + o.tx, o.b * e + o.d * t + o.ty, n, r, i, a), this;
	}
	arcTo(e, t, n, r, i) {
		this._tick++;
		let a = this._transform;
		return this._activePath.arcTo(a.a * e + a.c * t + a.tx, a.b * e + a.d * t + a.ty, a.a * n + a.c * r + a.tx, a.b * n + a.d * r + a.ty, i), this;
	}
	arcToSvg(e, t, n, r, i, a, o) {
		this._tick++;
		let s = this._transform;
		return this._activePath.arcToSvg(e, t, n, r, i, s.a * a + s.c * o + s.tx, s.b * a + s.d * o + s.ty), this;
	}
	bezierCurveTo(e, t, n, r, i, a, o) {
		this._tick++;
		let s = this._transform;
		return this._activePath.bezierCurveTo(s.a * e + s.c * t + s.tx, s.b * e + s.d * t + s.ty, s.a * n + s.c * r + s.tx, s.b * n + s.d * r + s.ty, s.a * i + s.c * a + s.tx, s.b * i + s.d * a + s.ty, o), this;
	}
	closePath() {
		return this._tick++, this._activePath?.closePath(), this;
	}
	ellipse(e, t, n, r) {
		return this._tick++, this._activePath.ellipse(e, t, n, r, this._transform.clone()), this;
	}
	circle(e, t, n) {
		return this._tick++, this._activePath.circle(e, t, n, this._transform.clone()), this;
	}
	path(e) {
		return this._tick++, this._activePath.addPath(e, this._transform.clone()), this;
	}
	lineTo(e, t) {
		this._tick++;
		let n = this._transform;
		return this._activePath.lineTo(n.a * e + n.c * t + n.tx, n.b * e + n.d * t + n.ty), this;
	}
	moveTo(e, t) {
		this._tick++;
		let n = this._transform, r = this._activePath.instructions, i = n.a * e + n.c * t + n.tx, a = n.b * e + n.d * t + n.ty;
		return r.length === 1 && r[0].action === "moveTo" ? (r[0].data[0] = i, r[0].data[1] = a, this) : (this._activePath.moveTo(i, a), this);
	}
	quadraticCurveTo(e, t, n, r, i) {
		this._tick++;
		let a = this._transform;
		return this._activePath.quadraticCurveTo(a.a * e + a.c * t + a.tx, a.b * e + a.d * t + a.ty, a.a * n + a.c * r + a.tx, a.b * n + a.d * r + a.ty, i), this;
	}
	rect(e, t, n, r) {
		return this._tick++, this._activePath.rect(e, t, n, r, this._transform.clone()), this;
	}
	roundRect(e, t, n, r, i) {
		return this._tick++, this._activePath.roundRect(e, t, n, r, i, this._transform.clone()), this;
	}
	poly(e, t) {
		return this._tick++, this._activePath.poly(e, t, this._transform.clone()), this;
	}
	regularPoly(e, t, n, r, i = 0, a) {
		return this._tick++, this._activePath.regularPoly(e, t, n, r, i, a), this;
	}
	roundPoly(e, t, n, r, i, a) {
		return this._tick++, this._activePath.roundPoly(e, t, n, r, i, a), this;
	}
	roundShape(e, t, n, r) {
		return this._tick++, this._activePath.roundShape(e, t, n, r), this;
	}
	filletRect(e, t, n, r, i) {
		return this._tick++, this._activePath.filletRect(e, t, n, r, i), this;
	}
	chamferRect(e, t, n, r, i, a) {
		return this._tick++, this._activePath.chamferRect(e, t, n, r, i, a), this;
	}
	star(e, t, n, r, i = 0, a = 0) {
		return this._tick++, this._activePath.star(e, t, n, r, i, a, this._transform.clone()), this;
	}
	svg(e) {
		return this._tick++, xh(e, this), this;
	}
	restore() {
		let e = this._stateStack.pop();
		return e && (this._transform = e.transform, this._fillStyle = e.fillStyle, this._strokeStyle = e.strokeStyle), this;
	}
	save() {
		return this._stateStack.push({
			transform: this._transform.clone(),
			fillStyle: { ...this._fillStyle },
			strokeStyle: { ...this._strokeStyle }
		}), this;
	}
	getTransform() {
		return this._transform;
	}
	resetTransform() {
		return this._transform.identity(), this;
	}
	rotate(e) {
		return this._transform.rotate(e), this;
	}
	scale(e, t = e) {
		return this._transform.scale(e, t), this;
	}
	setTransform(e, t, n, r, i, a) {
		return e instanceof I ? (this._transform.set(e.a, e.b, e.c, e.d, e.tx, e.ty), this) : (this._transform.set(e, t, n, r, i, a), this);
	}
	transform(e, t, n, r, i, a) {
		return e instanceof I ? (this._transform.append(e), this) : (zh.set(e, t, n, r, i, a), this._transform.append(zh), this);
	}
	translate(e, t = e) {
		return this._transform.translate(e, t), this;
	}
	clear() {
		return this._activePath.clear(), this.instructions.length = 0, this.resetTransform(), this.onUpdate(), this;
	}
	onUpdate() {
		this._boundsDirty = !0, this.dirty = !0, this.emit("update", this, 16);
	}
	get bounds() {
		if (!this._boundsDirty) return this._bounds;
		this._boundsDirty = !1;
		let e = this._bounds;
		e.clear();
		for (let t = 0; t < this.instructions.length; t++) {
			let n = this.instructions[t], r = n.action;
			if (r === "fill") {
				let t = n.data;
				e.addBounds(t.path.bounds);
			} else if (r === "texture") {
				let t = n.data;
				e.addFrame(t.dx, t.dy, t.dx + t.dw, t.dy + t.dh, t.transform);
			}
			if (r === "stroke") {
				let t = n.data, r = t.style.alignment, i = t.style.width * (1 - r);
				t.style.join === "miter" && (i *= Lh(t.path, t.style.miterLimit));
				let a = t.path.bounds;
				e.addFrame(a.minX - i, a.minY - i, a.maxX + i, a.maxY + i);
			}
		}
		return e.isValid || e.set(0, 0, 0, 0), e;
	}
	containsPoint(e) {
		if (!this.bounds.containsPoint(e.x, e.y)) return !1;
		let t = this.instructions, n = !1;
		for (let r = 0; r < t.length; r++) {
			let i = t[r], a = i.data, o = a.path;
			if (!i.action || !o) continue;
			let s = a.style, c = o.shapePath.shapePrimitives;
			for (let t = 0; t < c.length; t++) {
				let r = c[t].shape;
				if (!s || !r) continue;
				let o = c[t].transform, l = o ? o.applyInverse(e, Rh) : e;
				if (i.action === "fill") n = r.contains(l.x, l.y);
				else {
					let e = s;
					n = r.strokeContains(l.x, l.y, e.width, e.alignment);
				}
				let u = a.hole;
				if (u) {
					let e = u.shapePath?.shapePrimitives;
					if (e) for (let t = 0; t < e.length; t++) e[t].shape.contains(l.x, l.y) && (n = !1);
				}
				if (n) return !0;
			}
		}
		return n;
	}
	unload() {
		this.emit("unload", this);
		for (let e in this._gpuData) this._gpuData[e]?.destroy();
		this._gpuData = /* @__PURE__ */ Object.create(null);
	}
	destroy(e = !1) {
		if (!this.destroyed) {
			if (this.destroyed = !0, this._stateStack.length = 0, this._transform = null, this.unload(), this.emit("destroy", this), this.removeAllListeners(), typeof e == "boolean" ? e : e?.texture) {
				let t = typeof e == "boolean" ? e : e?.textureSource;
				this._fillStyle.texture && (this._fillStyle.fill && "uid" in this._fillStyle.fill ? this._fillStyle.fill.destroy() : this._fillStyle.texture.destroy(t)), this._strokeStyle.texture && (this._strokeStyle.fill && "uid" in this._strokeStyle.fill ? this._strokeStyle.fill.destroy() : this._strokeStyle.texture.destroy(t));
			}
			this._fillStyle = null, this._strokeStyle = null, this.instructions = null, this._activePath = null, this._bounds = null, this._stateStack = null, this.customShader = null, this._transform = null;
		}
	}
};
Bh.defaultFillStyle = {
	color: 16777215,
	alpha: 1,
	texture: o.WHITE,
	matrix: null,
	fill: null,
	textureSpace: "local"
}, Bh.defaultStrokeStyle = {
	width: 1,
	color: 16777215,
	alpha: 1,
	alignment: .5,
	miterLimit: 10,
	cap: "butt",
	join: "miter",
	texture: o.WHITE,
	matrix: null,
	fill: null,
	textureSpace: "local",
	pixelLine: !1
};
var Vh = Bh;
// node_modules/pixi.js/lib/maths/point/pointInTriangle.mjs
function Hh(e, t, n, r, i, a, o, s) {
	let c = o - n, l = s - r, u = i - n, d = a - r, f = e - n, p = t - r, m = c * c + l * l, h = c * u + l * d, g = c * f + l * p, _ = u * u + d * d, v = u * f + d * p, y = 1 / (m * _ - h * h), b = (_ * g - h * v) * y, x = (m * v - h * g) * y;
	return b >= 0 && x >= 0 && b + x < 1;
}
// node_modules/pixi.js/lib/filters/defaults/blur/const.mjs
var Uh = {
	5: [
		.153388,
		.221461,
		.250301
	],
	7: [
		.071303,
		.131514,
		.189879,
		.214607
	],
	9: [
		.028532,
		.067234,
		.124009,
		.179044,
		.20236
	],
	11: [
		.0093,
		.028002,
		.065984,
		.121703,
		.175713,
		.198596
	],
	13: [
		.002406,
		.009255,
		.027867,
		.065666,
		.121117,
		.174868,
		.197641
	],
	15: [
		489e-6,
		.002403,
		.009246,
		.02784,
		.065602,
		.120999,
		.174697,
		.197448
	]
}, Wh = "in vec2 vBlurTexCoords[%size%];\nuniform sampler2D uTexture;\nuniform vec4 uInputClamp;\nout vec4 finalColor;\nvoid main(void)\n{\n    %blur%\n}";
function Gh(e) {
	let t = Uh[e], n = t.length, r = "";
	for (let i = 0; i < e; i++) {
		let a = i === 0 ? "finalColor = " : "    + ", o = i < n ? i : e - i - 1, s = "texture(uTexture, clamp(vBlurTexCoords[%index%], uInputClamp.xy, uInputClamp.zw)) * %value%".replace("%index%", i.toString()).replace("%value%", t[o].toString());
		r += `${a}${s}
`;
	}
	return Wh.replace("%blur%", `${r};`).replace("%size%", e.toString());
}
// node_modules/pixi.js/lib/filters/defaults/blur/gl/generateBlurVertSource.mjs
var Kh = "\n    in vec2 aPosition;\n\n    uniform float uStrength;\n\n    out vec2 vBlurTexCoords[%size%];\n\n    uniform vec4 uInputSize;\n    uniform vec4 uOutputFrame;\n    uniform vec4 uOutputTexture;\n\n    vec4 filterVertexPosition( void )\n{\n    vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;\n\n    position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;\n    position.y = position.y * (2.0*uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;\n\n    return vec4(position, 0.0, 1.0);\n}\n\n    vec2 filterTextureCoord( void )\n    {\n        return aPosition * (uOutputFrame.zw * uInputSize.zw);\n    }\n\n    void main(void)\n    {\n        gl_Position = filterVertexPosition();\n\n        float pixelStrength = uInputSize.%dimension% * uStrength;\n\n        vec2 textureCoord = filterTextureCoord();\n        %blur%\n    }";
function qh(e, t) {
	let n = Math.ceil(e / 2), r = Kh, i = "", a;
	a = t ? "vBlurTexCoords[%index%] =  textureCoord + vec2(%sampleIndex% * pixelStrength, 0.0);" : "vBlurTexCoords[%index%] =  textureCoord + vec2(0.0, %sampleIndex% * pixelStrength);";
	for (let t = 0; t < e; t++) {
		let e = a.replace("%index%", t.toString());
		e = e.replace("%sampleIndex%", `${t - (n - 1)}.0`), i += e, i += "\n";
	}
	return r = r.replace("%blur%", i), r = r.replace("%size%", e.toString()), r = r.replace("%dimension%", t ? "z" : "w"), r;
}
// node_modules/pixi.js/lib/filters/defaults/blur/gl/generateBlurGlProgram.mjs
function Jh(e, t) {
	let n = qh(t, e), r = Gh(t);
	return C.from({
		vertex: n,
		fragment: r,
		name: `blur-${e ? "horizontal" : "vertical"}-pass-filter`
	});
}
// node_modules/pixi.js/lib/filters/defaults/blur/gpu/blur-template.wgsl.mjs
var Yh = "\n\nstruct GlobalFilterUniforms {\n  uInputSize:vec4<f32>,\n  uInputPixel:vec4<f32>,\n  uInputClamp:vec4<f32>,\n  uOutputFrame:vec4<f32>,\n  uGlobalFrame:vec4<f32>,\n  uOutputTexture:vec4<f32>,\n};\n\nstruct BlurUniforms {\n  uStrength:f32,\n};\n\n@group(0) @binding(0) var<uniform> gfu: GlobalFilterUniforms;\n@group(0) @binding(1) var uTexture: texture_2d<f32>;\n@group(0) @binding(2) var uSampler : sampler;\n\n@group(1) @binding(0) var<uniform> blurUniforms : BlurUniforms;\n\n\nstruct VSOutput {\n    @builtin(position) position: vec4<f32>,\n    %blur-struct%\n  };\n\nfn filterVertexPosition(aPosition:vec2<f32>) -> vec4<f32>\n{\n    var position = aPosition * gfu.uOutputFrame.zw + gfu.uOutputFrame.xy;\n\n    position.x = position.x * (2.0 / gfu.uOutputTexture.x) - 1.0;\n    position.y = position.y * (2.0*gfu.uOutputTexture.z / gfu.uOutputTexture.y) - gfu.uOutputTexture.z;\n\n    return vec4(position, 0.0, 1.0);\n}\n\nfn filterTextureCoord( aPosition:vec2<f32> ) -> vec2<f32>\n{\n    return aPosition * (gfu.uOutputFrame.zw * gfu.uInputSize.zw);\n}\n\nfn globalTextureCoord( aPosition:vec2<f32> ) -> vec2<f32>\n{\n  return  (aPosition.xy / gfu.uGlobalFrame.zw) + (gfu.uGlobalFrame.xy / gfu.uGlobalFrame.zw);\n}\n\nfn getSize() -> vec2<f32>\n{\n  return gfu.uGlobalFrame.zw;\n}\n\n\n@vertex\nfn mainVertex(\n  @location(0) aPosition : vec2<f32>,\n) -> VSOutput {\n\n  let filteredCord = filterTextureCoord(aPosition);\n\n  let pixelStrength = gfu.uInputSize.%dimension% * blurUniforms.uStrength;\n\n  return VSOutput(\n   filterVertexPosition(aPosition),\n    %blur-vertex-out%\n  );\n}\n\n@fragment\nfn mainFragment(\n  @builtin(position) position: vec4<f32>,\n  %blur-fragment-in%\n) -> @location(0) vec4<f32> {\n\n    var   finalColor = vec4(0.0);\n\n    %blur-sampling%\n\n    return finalColor;\n}\n";
// node_modules/pixi.js/lib/filters/defaults/blur/gpu/generateBlurProgram.mjs
function Xh(e, t) {
	let n = Uh[t], r = n.length, i = [], a = [], o = [];
	for (let s = 0; s < t; s++) {
		i[s] = `@location(${s}) offset${s}: vec2<f32>,`, e ? a[s] = `filteredCord + vec2(${s - r + 1} * pixelStrength, 0.0),` : a[s] = `filteredCord + vec2(0.0, ${s - r + 1} * pixelStrength),`;
		let c = n[s < r ? s : t - s - 1].toString();
		o[s] = `finalColor += textureSample(uTexture, uSampler,
            clamp(offset${s}, gfu.uInputClamp.xy, gfu.uInputClamp.zw)) * ${c};`;
	}
	let s = i.join("\n"), c = a.join("\n"), l = o.join("\n"), u = Yh.replace("%blur-struct%", s).replace("%blur-vertex-out%", c).replace("%blur-fragment-in%", s).replace("%blur-sampling%", l).replace("%dimension%", e ? "z" : "w");
	return P.from({
		vertex: {
			source: u,
			entryPoint: "mainVertex"
		},
		fragment: {
			source: u,
			entryPoint: "mainFragment"
		}
	});
}
// node_modules/pixi.js/lib/filters/defaults/blur/BlurFilterPass.mjs
var Zh = class e extends g {
	constructor(t) {
		t = {
			...e.defaultOptions,
			...t
		};
		let n = Jh(t.horizontal, t.kernelSize), r = Xh(t.horizontal, t.kernelSize);
		super({
			glProgram: n,
			gpuProgram: r,
			resources: { blurUniforms: { uStrength: {
				value: 0,
				type: "f32"
			} } },
			...t
		}), this.horizontal = t.horizontal, this.legacy = t.legacy ?? !1, this._quality = 0, this.quality = t.quality, this.blur = t.strength, this._blurUniforms = this.resources.blurUniforms, this._uniforms = this._blurUniforms.uniforms;
	}
	apply(e, t, n, r) {
		this.legacy ? this._applyLegacy(e, t, n, r) : this._applyOptimized(e, t, n, r);
	}
	_applyLegacy(e, t, n, r) {
		if (this._uniforms.uStrength = this.strength / this.passes, this.passes === 1) e.applyFilter(this, t, n, r);
		else {
			let a = i.getSameSizeTexture(t), o = t, s = a;
			this._state.blend = !1;
			let c = e.renderer.type === ie.WEBGPU;
			for (let t = 0; t < this.passes - 1; t++) {
				e.applyFilter(this, o, s, t === 0 || c);
				let n = s;
				s = o, o = n;
			}
			this._state.blend = !0, e.applyFilter(this, o, n, r), i.returnTexture(a);
		}
	}
	_applyOptimized(e, t, n, r) {
		if (this._uniforms.uStrength = this._calculateInitialStrength(), this.passes === 1) e.applyFilter(this, t, n, r);
		else {
			let a = i.getSameSizeTexture(t), o = t, s = a;
			this._state.blend = !1;
			let c = e.renderer, l = c.type === ie.WEBGPU, u = l ? c.renderPipes.uniformBatch : null;
			for (let t = 0; t < this.passes - 1; t++) {
				u && this.groups[1].setResource(u.getUboResource(this._blurUniforms), 0), e.applyFilter(this, o, s, l);
				let t = s;
				s = o, o = t, this._uniforms.uStrength *= .5;
			}
			u && this.groups[1].setResource(u.getUboResource(this._blurUniforms), 0), this._state.blend = !0, e.applyFilter(this, o, n, r), i.returnTexture(a);
		}
	}
	_calculateInitialStrength() {
		let e = 1, t = .5;
		for (let n = 1; n < this.passes; n++) e += t * t, t *= .5;
		return this.strength / Math.sqrt(e);
	}
	get blur() {
		return this.strength;
	}
	set blur(e) {
		this.padding = 1 + Math.abs(e) * 2, this.strength = e;
	}
	get quality() {
		return this._quality;
	}
	set quality(e) {
		this._quality = e, this.passes = e;
	}
};
Zh.defaultOptions = {
	strength: 8,
	quality: 4,
	kernelSize: 5,
	legacy: !1
};
var Qh = Zh, $h = class extends g {
	constructor(...e) {
		let t = e[0] ?? {};
		typeof t == "number" && (s(p, "BlurFilter constructor params are now options object. See params: { strength, quality, resolution, kernelSize }"), t = { strength: t }, e[1] !== void 0 && (t.quality = e[1]), e[2] !== void 0 && (t.resolution = e[2] || "inherit"), e[3] !== void 0 && (t.kernelSize = e[3])), t = {
			...Qh.defaultOptions,
			...t
		};
		let { strength: n, strengthX: r, strengthY: i, quality: a, ...o } = t;
		super({
			...o,
			compatibleRenderers: ie.BOTH,
			resources: {}
		}), this._repeatEdgePixels = !1, this.blurXFilter = new Qh({
			horizontal: !0,
			...t
		}), this.blurYFilter = new Qh({
			horizontal: !1,
			...t
		}), this.quality = a, this.strengthX = r ?? n, this.strengthY = i ?? n, this.repeatEdgePixels = !1;
	}
	apply(e, t, n, r) {
		let a = Math.abs(this.blurXFilter.strength), o = Math.abs(this.blurYFilter.strength);
		if (a && o) {
			let a = i.getSameSizeTexture(t);
			this.blurXFilter.blendMode = "normal", this.blurXFilter.apply(e, t, a, !0), this.blurYFilter.blendMode = this.blendMode, this.blurYFilter.apply(e, a, n, r), i.returnTexture(a);
		} else o ? (this.blurYFilter.blendMode = this.blendMode, this.blurYFilter.apply(e, t, n, r)) : (this.blurXFilter.blendMode = this.blendMode, this.blurXFilter.apply(e, t, n, r));
	}
	updatePadding() {
		this.padding = this._repeatEdgePixels ? 0 : Math.max(Math.abs(this.blurXFilter.blur), Math.abs(this.blurYFilter.blur)) * 2;
	}
	get strength() {
		if (this.strengthX !== this.strengthY) throw Error("BlurFilter's strengthX and strengthY are different");
		return this.strengthX;
	}
	set strength(e) {
		this.blurXFilter.blur = this.blurYFilter.blur = e, this.updatePadding();
	}
	get quality() {
		return this.blurXFilter.quality;
	}
	set quality(e) {
		this.blurXFilter.quality = this.blurYFilter.quality = e;
	}
	get strengthX() {
		return this.blurXFilter.blur;
	}
	set strengthX(e) {
		this.blurXFilter.blur = e, this.updatePadding();
	}
	get strengthY() {
		return this.blurYFilter.blur;
	}
	set strengthY(e) {
		this.blurYFilter.blur = e, this.updatePadding();
	}
	get blur() {
		return s("8.3.0", "BlurFilter.blur is deprecated, please use BlurFilter.strength instead."), this.strength;
	}
	set blur(e) {
		s("8.3.0", "BlurFilter.blur is deprecated, please use BlurFilter.strength instead."), this.strength = e;
	}
	get blurX() {
		return s("8.3.0", "BlurFilter.blurX is deprecated, please use BlurFilter.strengthX instead."), this.strengthX;
	}
	set blurX(e) {
		s("8.3.0", "BlurFilter.blurX is deprecated, please use BlurFilter.strengthX instead."), this.strengthX = e;
	}
	get blurY() {
		return s("8.3.0", "BlurFilter.blurY is deprecated, please use BlurFilter.strengthY instead."), this.strengthY;
	}
	set blurY(e) {
		s("8.3.0", "BlurFilter.blurY is deprecated, please use BlurFilter.strengthY instead."), this.strengthY = e;
	}
	get repeatEdgePixels() {
		return this._repeatEdgePixels;
	}
	set repeatEdgePixels(e) {
		this._repeatEdgePixels = e, this.updatePadding();
	}
};
$h.defaultOptions = {
	strength: 8,
	quality: 4,
	kernelSize: 5,
	legacy: !1
};
// node_modules/pixi.js/lib/filters/defaults/color-matrix/colorMatrixFilter.frag.mjs
var eg = "\nin vec2 vTextureCoord;\nin vec4 vColor;\n\nout vec4 finalColor;\n\nuniform float uColorMatrix[20];\nuniform float uAlpha;\n\nuniform sampler2D uTexture;\n\nfloat rand(vec2 co)\n{\n    return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);\n}\n\nvoid main()\n{\n    vec4 color = texture(uTexture, vTextureCoord);\n    float randomValue = rand(gl_FragCoord.xy * 0.2);\n    float diff = (randomValue - 0.5) *  0.5;\n\n    if (uAlpha == 0.0) {\n        finalColor = color;\n        return;\n    }\n\n    if (color.a > 0.0) {\n        color.rgb /= color.a;\n    }\n\n    vec4 result;\n\n    result.r = (uColorMatrix[0] * color.r);\n        result.r += (uColorMatrix[1] * color.g);\n        result.r += (uColorMatrix[2] * color.b);\n        result.r += (uColorMatrix[3] * color.a);\n        result.r += uColorMatrix[4];\n\n    result.g = (uColorMatrix[5] * color.r);\n        result.g += (uColorMatrix[6] * color.g);\n        result.g += (uColorMatrix[7] * color.b);\n        result.g += (uColorMatrix[8] * color.a);\n        result.g += uColorMatrix[9];\n\n    result.b = (uColorMatrix[10] * color.r);\n       result.b += (uColorMatrix[11] * color.g);\n       result.b += (uColorMatrix[12] * color.b);\n       result.b += (uColorMatrix[13] * color.a);\n       result.b += uColorMatrix[14];\n\n    result.a = (uColorMatrix[15] * color.r);\n       result.a += (uColorMatrix[16] * color.g);\n       result.a += (uColorMatrix[17] * color.b);\n       result.a += (uColorMatrix[18] * color.a);\n       result.a += uColorMatrix[19];\n\n    vec3 rgb = mix(color.rgb, result.rgb, uAlpha);\n\n    // Premultiply alpha again.\n    rgb *= result.a;\n\n    finalColor = vec4(rgb, result.a);\n}\n", tg = "struct GlobalFilterUniforms {\n  uInputSize:vec4<f32>,\n  uInputPixel:vec4<f32>,\n  uInputClamp:vec4<f32>,\n  uOutputFrame:vec4<f32>,\n  uGlobalFrame:vec4<f32>,\n  uOutputTexture:vec4<f32>,\n};\n\nstruct ColorMatrixUniforms {\n  uColorMatrix:array<vec4<f32>, 5>,\n  uAlpha:f32,\n};\n\n\n@group(0) @binding(0) var<uniform> gfu: GlobalFilterUniforms;\n@group(0) @binding(1) var uTexture: texture_2d<f32>;\n@group(0) @binding(2) var uSampler : sampler;\n@group(1) @binding(0) var<uniform> colorMatrixUniforms : ColorMatrixUniforms;\n\n\nstruct VSOutput {\n    @builtin(position) position: vec4<f32>,\n    @location(0) uv : vec2<f32>,\n  };\n  \nfn filterVertexPosition(aPosition:vec2<f32>) -> vec4<f32>\n{\n    var position = aPosition * gfu.uOutputFrame.zw + gfu.uOutputFrame.xy;\n\n    position.x = position.x * (2.0 / gfu.uOutputTexture.x) - 1.0;\n    position.y = position.y * (2.0*gfu.uOutputTexture.z / gfu.uOutputTexture.y) - gfu.uOutputTexture.z;\n\n    return vec4(position, 0.0, 1.0);\n}\n\nfn filterTextureCoord( aPosition:vec2<f32> ) -> vec2<f32>\n{\n  return aPosition * (gfu.uOutputFrame.zw * gfu.uInputSize.zw);\n}\n\n@vertex\nfn mainVertex(\n  @location(0) aPosition : vec2<f32>, \n) -> VSOutput {\n  return VSOutput(\n   filterVertexPosition(aPosition),\n   filterTextureCoord(aPosition),\n  );\n}\n\n\n@fragment\nfn mainFragment(\n  @location(0) uv: vec2<f32>,\n) -> @location(0) vec4<f32> {\n\n\n  var c = textureSample(uTexture, uSampler, uv);\n  \n  if (colorMatrixUniforms.uAlpha == 0.0) {\n    return c;\n  }\n\n \n    // Un-premultiply alpha before applying the color matrix. See issue #3539.\n    if (c.a > 0.0) {\n      c.r /= c.a;\n      c.g /= c.a;\n      c.b /= c.a;\n    }\n\n    var cm = colorMatrixUniforms.uColorMatrix;\n\n\n    var result = vec4<f32>(0.);\n\n    result.r = (cm[0][0] * c.r);\n    result.r += (cm[0][1] * c.g);\n    result.r += (cm[0][2] * c.b);\n    result.r += (cm[0][3] * c.a);\n    result.r += cm[1][0];\n\n    result.g = (cm[1][1] * c.r);\n    result.g += (cm[1][2] * c.g);\n    result.g += (cm[1][3] * c.b);\n    result.g += (cm[2][0] * c.a);\n    result.g += cm[2][1];\n\n    result.b = (cm[2][2] * c.r);\n    result.b += (cm[2][3] * c.g);\n    result.b += (cm[3][0] * c.b);\n    result.b += (cm[3][1] * c.a);\n    result.b += cm[3][2];\n\n    result.a = (cm[3][3] * c.r);\n    result.a += (cm[4][0] * c.g);\n    result.a += (cm[4][1] * c.b);\n    result.a += (cm[4][2] * c.a);\n    result.a += cm[4][3];\n\n    var rgb = mix(c.rgb, result.rgb, colorMatrixUniforms.uAlpha);\n\n    rgb.r *= result.a;\n    rgb.g *= result.a;\n    rgb.b *= result.a;\n\n    return vec4(rgb, result.a);\n}", ng = class extends g {
	constructor(e = {}) {
		let t = new S({
			uColorMatrix: {
				value: [
					1,
					0,
					0,
					0,
					0,
					0,
					1,
					0,
					0,
					0,
					0,
					0,
					1,
					0,
					0,
					0,
					0,
					0,
					1,
					0
				],
				type: "f32",
				size: 20
			},
			uAlpha: {
				value: 1,
				type: "f32"
			}
		}), n = P.from({
			vertex: {
				source: tg,
				entryPoint: "mainVertex"
			},
			fragment: {
				source: tg,
				entryPoint: "mainFragment"
			}
		}), r = C.from({
			vertex: ce,
			fragment: eg,
			name: "color-matrix-filter"
		});
		super({
			...e,
			gpuProgram: n,
			glProgram: r,
			resources: { colorMatrixUniforms: t }
		}), this.alpha = 1;
	}
	_loadMatrix(e, t = !1) {
		if (t) {
			let t = [...e];
			this._multiply(t, this.matrix, e), this.resources.colorMatrixUniforms.uniforms.uColorMatrix = t;
		} else this.resources.colorMatrixUniforms.uniforms.uColorMatrix = e;
		this.resources.colorMatrixUniforms.update();
	}
	_multiply(e, t, n) {
		return e[0] = t[0] * n[0] + t[1] * n[5] + t[2] * n[10] + t[3] * n[15], e[1] = t[0] * n[1] + t[1] * n[6] + t[2] * n[11] + t[3] * n[16], e[2] = t[0] * n[2] + t[1] * n[7] + t[2] * n[12] + t[3] * n[17], e[3] = t[0] * n[3] + t[1] * n[8] + t[2] * n[13] + t[3] * n[18], e[4] = t[0] * n[4] + t[1] * n[9] + t[2] * n[14] + t[3] * n[19] + t[4], e[5] = t[5] * n[0] + t[6] * n[5] + t[7] * n[10] + t[8] * n[15], e[6] = t[5] * n[1] + t[6] * n[6] + t[7] * n[11] + t[8] * n[16], e[7] = t[5] * n[2] + t[6] * n[7] + t[7] * n[12] + t[8] * n[17], e[8] = t[5] * n[3] + t[6] * n[8] + t[7] * n[13] + t[8] * n[18], e[9] = t[5] * n[4] + t[6] * n[9] + t[7] * n[14] + t[8] * n[19] + t[9], e[10] = t[10] * n[0] + t[11] * n[5] + t[12] * n[10] + t[13] * n[15], e[11] = t[10] * n[1] + t[11] * n[6] + t[12] * n[11] + t[13] * n[16], e[12] = t[10] * n[2] + t[11] * n[7] + t[12] * n[12] + t[13] * n[17], e[13] = t[10] * n[3] + t[11] * n[8] + t[12] * n[13] + t[13] * n[18], e[14] = t[10] * n[4] + t[11] * n[9] + t[12] * n[14] + t[13] * n[19] + t[14], e[15] = t[15] * n[0] + t[16] * n[5] + t[17] * n[10] + t[18] * n[15], e[16] = t[15] * n[1] + t[16] * n[6] + t[17] * n[11] + t[18] * n[16], e[17] = t[15] * n[2] + t[16] * n[7] + t[17] * n[12] + t[18] * n[17], e[18] = t[15] * n[3] + t[16] * n[8] + t[17] * n[13] + t[18] * n[18], e[19] = t[15] * n[4] + t[16] * n[9] + t[17] * n[14] + t[18] * n[19] + t[19], e;
	}
	brightness(e, t) {
		let n = [
			e,
			0,
			0,
			0,
			0,
			0,
			e,
			0,
			0,
			0,
			0,
			0,
			e,
			0,
			0,
			0,
			0,
			0,
			1,
			0
		];
		this._loadMatrix(n, t);
	}
	tint(e, n) {
		let [r, i, a] = t.shared.setValue(e).toArray(), o = [
			r,
			0,
			0,
			0,
			0,
			0,
			i,
			0,
			0,
			0,
			0,
			0,
			a,
			0,
			0,
			0,
			0,
			0,
			1,
			0
		];
		this._loadMatrix(o, n);
	}
	greyscale(e, t) {
		let n = [
			e,
			e,
			e,
			0,
			0,
			e,
			e,
			e,
			0,
			0,
			e,
			e,
			e,
			0,
			0,
			0,
			0,
			0,
			1,
			0
		];
		this._loadMatrix(n, t);
	}
	grayscale(e, t) {
		this.greyscale(e, t);
	}
	blackAndWhite(e) {
		this._loadMatrix([
			.3,
			.6,
			.1,
			0,
			0,
			.3,
			.6,
			.1,
			0,
			0,
			.3,
			.6,
			.1,
			0,
			0,
			0,
			0,
			0,
			1,
			0
		], e);
	}
	hue(e, t) {
		e = (e || 0) / 180 * Math.PI;
		let n = Math.cos(e), r = Math.sin(e), i = Math.sqrt, a = 1 / 3, o = i(a), s = [
			n + (1 - n) * a,
			a * (1 - n) - o * r,
			a * (1 - n) + o * r,
			0,
			0,
			a * (1 - n) + o * r,
			n + a * (1 - n),
			a * (1 - n) - o * r,
			0,
			0,
			a * (1 - n) - o * r,
			a * (1 - n) + o * r,
			n + a * (1 - n),
			0,
			0,
			0,
			0,
			0,
			1,
			0
		];
		this._loadMatrix(s, t);
	}
	contrast(e, t) {
		let n = (e || 0) + 1, r = -.5 * (n - 1), i = [
			n,
			0,
			0,
			0,
			r,
			0,
			n,
			0,
			0,
			r,
			0,
			0,
			n,
			0,
			r,
			0,
			0,
			0,
			1,
			0
		];
		this._loadMatrix(i, t);
	}
	saturate(e = 0, t) {
		let n = e * 2 / 3 + 1, r = (n - 1) * -.5, i = [
			n,
			r,
			r,
			0,
			0,
			r,
			n,
			r,
			0,
			0,
			r,
			r,
			n,
			0,
			0,
			0,
			0,
			0,
			1,
			0
		];
		this._loadMatrix(i, t);
	}
	desaturate() {
		this.saturate(-1);
	}
	negative(e) {
		this._loadMatrix([
			-1,
			0,
			0,
			1,
			0,
			0,
			-1,
			0,
			1,
			0,
			0,
			0,
			-1,
			1,
			0,
			0,
			0,
			0,
			1,
			0
		], e);
	}
	sepia(e) {
		this._loadMatrix([
			.393,
			.7689999,
			.18899999,
			0,
			0,
			.349,
			.6859999,
			.16799999,
			0,
			0,
			.272,
			.5339999,
			.13099999,
			0,
			0,
			0,
			0,
			0,
			1,
			0
		], e);
	}
	technicolor(e) {
		this._loadMatrix([
			1.9125277891456083,
			-.8545344976951645,
			-.09155508482755585,
			0,
			.046249425232852304,
			-.3087833385928097,
			1.7658908555458428,
			-.10601743074722245,
			0,
			-.2758903984886823,
			-.231103377548616,
			-.7501899197440212,
			1.847597816108189,
			0,
			.12137623870388682,
			0,
			0,
			0,
			1,
			0
		], e);
	}
	polaroid(e) {
		this._loadMatrix([
			1.438,
			-.062,
			-.062,
			0,
			0,
			-.122,
			1.378,
			-.122,
			0,
			0,
			-.016,
			-.016,
			1.483,
			0,
			0,
			0,
			0,
			0,
			1,
			0
		], e);
	}
	toBGR(e) {
		this._loadMatrix([
			0,
			0,
			1,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			1,
			0
		], e);
	}
	kodachrome(e) {
		this._loadMatrix([
			1.1285582396593525,
			-.3967382283601348,
			-.03992559172921793,
			0,
			.24991995145868634,
			-.16404339962244616,
			1.0835251566291304,
			-.05498805115633132,
			0,
			.09698983488904393,
			-.16786010706155763,
			-.5603416277695248,
			1.6014850761964943,
			0,
			.13972481597886063,
			0,
			0,
			0,
			1,
			0
		], e);
	}
	browni(e) {
		this._loadMatrix([
			.5997023498159715,
			.34553243048391263,
			-.2708298674538042,
			0,
			.1860075629647401,
			-.037703249837783157,
			.8609577587992641,
			.15059552388459913,
			0,
			-.14497417640467167,
			.24113635128153335,
			-.07441037908422492,
			.44972182064877153,
			0,
			-.029655197167024642,
			0,
			0,
			0,
			1,
			0
		], e);
	}
	vintage(e) {
		this._loadMatrix([
			.6279345635605994,
			.3202183420819367,
			-.03965408211312453,
			0,
			.037848179746251466,
			.02578397704808868,
			.6441188644374771,
			.03259127616149294,
			0,
			.029265996770472907,
			.0466055556782719,
			-.0851232987247891,
			.5241648018700465,
			0,
			.020232119953863904,
			0,
			0,
			0,
			1,
			0
		], e);
	}
	colorTone(e, n, r, i, a) {
		e ||= .2, n ||= .15, r ||= 16770432, i ||= 3375104;
		let o = t.shared, [s, c, l] = o.setValue(r).toArray(), [u, d, f] = o.setValue(i).toArray(), p = [
			.3,
			.59,
			.11,
			0,
			0,
			s,
			c,
			l,
			e,
			0,
			u,
			d,
			f,
			n,
			0,
			s - u,
			c - d,
			l - f,
			0,
			0
		];
		this._loadMatrix(p, a);
	}
	night(e, t) {
		e ||= .1;
		let n = [
			e * -2,
			-e,
			0,
			0,
			0,
			-e,
			0,
			e,
			0,
			0,
			0,
			e,
			e * 2,
			0,
			0,
			0,
			0,
			0,
			1,
			0
		];
		this._loadMatrix(n, t);
	}
	predator(e, t) {
		let n = [
			11.224130630493164 * e,
			-4.794486999511719 * e,
			-2.8746118545532227 * e,
			0 * e,
			.40342438220977783 * e,
			-3.6330697536468506 * e,
			9.193157196044922 * e,
			-2.951810836791992 * e,
			0 * e,
			-1.316135048866272 * e,
			-3.2184197902679443 * e,
			-4.2375030517578125 * e,
			7.476448059082031 * e,
			0 * e,
			.8044459223747253 * e,
			0,
			0,
			0,
			1,
			0
		];
		this._loadMatrix(n, t);
	}
	lsd(e) {
		this._loadMatrix([
			2,
			-.4,
			.5,
			0,
			0,
			-.5,
			2,
			-.4,
			0,
			0,
			-.4,
			-.5,
			3,
			0,
			0,
			0,
			0,
			0,
			1,
			0
		], e);
	}
	reset() {
		this._loadMatrix([
			1,
			0,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			0,
			1,
			0
		], !1);
	}
	get matrix() {
		return this.resources.colorMatrixUniforms.uniforms.uColorMatrix;
	}
	set matrix(e) {
		this.resources.colorMatrixUniforms.uniforms.uColorMatrix = e;
	}
	get alpha() {
		return this.resources.colorMatrixUniforms.uniforms.uAlpha;
	}
	set alpha(e) {
		this.resources.colorMatrixUniforms.uniforms.uAlpha = e;
	}
}, rg = class {
	constructor() {
		this.isBatchable = !1;
	}
	reset() {
		this.isBatchable = !1, this.context = null, this.graphicsData &&= (this.graphicsData.destroy(), null);
	}
	destroy() {
		this.reset();
	}
}, ig = class {
	constructor() {
		this.instructions = new r();
	}
	init() {
		this.instructions.reset();
	}
	destroy() {
		this.instructions.destroy(), this.instructions = null;
	}
}, ag = class e {
	constructor(e) {
		this._renderer = e, this._managedContexts = new be({
			renderer: e,
			type: "resource",
			name: "graphicsContext"
		});
	}
	init(t) {
		e.defaultOptions.bezierSmoothness = t?.bezierSmoothness ?? e.defaultOptions.bezierSmoothness;
	}
	getContextRenderData(e) {
		return this.getGpuContext(e).graphicsData || this._initContextRenderData(e);
	}
	updateGpuContext(e) {
		let t = e._gpuData, n = !!t[this._renderer.uid], r = t[this._renderer.uid] || this._initContext(e);
		return (e.dirty || !n) && (n && r.reset(), r.isBatchable = !1, e.dirty = !1), r;
	}
	getGpuContext(e) {
		return e._gpuData[this._renderer.uid] || this._initContext(e);
	}
	_initContextRenderData(e) {
		let t = new ig(), n = this.getGpuContext(e);
		return n.graphicsData = t, t.init(), t;
	}
	_initContext(e) {
		let t = new rg();
		return t.context = e, e._gpuData[this._renderer.uid] = t, this._managedContexts.add(e), t;
	}
	destroy() {
		this._managedContexts.destroy(), this._renderer = null;
	}
};
ag.extension = {
	type: [T.CanvasSystem],
	name: "graphicsContext"
}, ag.defaultOptions = { bezierSmoothness: .5 };
var og = ag, sg = class {
	constructor(e, t) {
		this.state = ne.for2d(), this.renderer = e, this._adaptor = t, this.renderer.runners.contextChange.add(this), this._managedGraphics = new be({
			renderer: e,
			type: "renderable",
			priority: -1,
			name: "graphics"
		});
	}
	contextChange() {
		this._adaptor.contextChange(this.renderer);
	}
	validateRenderable(e) {
		return !1;
	}
	addRenderable(e, t) {
		this._managedGraphics.add(e), this.renderer.renderPipes.batch.break(t), t.add(e);
	}
	updateRenderable(e) {}
	execute(e) {
		e.isRenderable && this._adaptor.execute(this, e);
	}
	destroy() {
		this._managedGraphics.destroy(), this.renderer = null, this._adaptor.destroy(), this._adaptor = null;
	}
};
sg.extension = {
	type: [T.CanvasPipes],
	name: "graphics"
};
// node_modules/pixi.js/lib/scene/graphics/shared/AbstractGraphicsPipe.mjs
var cg = class {
	constructor() {
		this.batches = [], this.batched = !1;
	}
	destroy() {
		this.batches.forEach((e) => {
			l.return(e);
		}), this.batches.length = 0;
	}
}, lg = class {
	constructor(e, t, n) {
		this.state = ne.for2d(), this.renderer = e, this._adaptor = t, this.renderer.runners.contextChange.add(this), this._managedGraphics = new be({
			renderer: e,
			type: "renderable",
			priority: -1,
			name: n
		});
	}
	contextChange() {
		this._adaptor.contextChange(this.renderer);
	}
	validateRenderable(e) {
		let t = e.context, n = !!e._gpuData, r = this._contextSystem.updateGpuContext(t);
		return !!(r.isBatchable || n !== r.isBatchable);
	}
	addRenderable(e, t) {
		let n = this._contextSystem.updateGpuContext(e.context);
		(e.didViewUpdate || !e._gpuData[this.renderer.uid]) && this._rebuild(e), n.isBatchable ? this._addToBatcher(e, t) : (this.renderer.renderPipes.batch.break(t), t.add(e));
	}
	updateRenderable(e) {
		let t = this._getGpuDataForRenderable(e).batches;
		for (let e = 0; e < t.length; e++) {
			let n = t[e];
			n._batcher.updateElement(n);
		}
	}
	execute(e) {
		if (!e.isRenderable) return;
		let t = this.renderer, n = e.context;
		if (!this._contextSystem.getGpuContext(n).batches.length) return;
		let r = n.customShader || this._adaptor.shader;
		this.state.blendMode = e.groupBlendMode;
		let i = r.resources.localUniforms.uniforms;
		i.uTransformMatrix = e.groupTransform, i.uRound = t._roundPixels | e._roundPixels, ye(e.groupColorAlpha, i.uColor, 0), this._adaptor.execute(this, e);
	}
	_rebuild(e) {
		let t = this._getGpuDataForRenderable(e), n = this._contextSystem.updateGpuContext(e.context);
		t.destroy(), n.isBatchable && this._updateBatchesForRenderable(e, t);
	}
	_addToBatcher(e, t) {
		let n = this.renderer.renderPipes.batch, r = this._getGpuDataForRenderable(e).batches;
		for (let e = 0; e < r.length; e++) {
			let i = r[e];
			n.addToBatch(i, t);
		}
	}
	_getGpuDataForRenderable(e) {
		return e._gpuData[this.renderer.uid] || this._initGpuDataForRenderable(e);
	}
	_initGpuDataForRenderable(e) {
		let t = new cg();
		return e._gpuData[this.renderer.uid] = t, this._managedGraphics.add(e), t;
	}
	_updateBatchesForRenderable(e, t) {
		let n = this._contextSystem.getGpuContext(e.context), r = this.renderer._roundPixels | e._roundPixels;
		t.batches = n.batches.map((t) => {
			let n = l.get(this._batchableClass);
			return t.copyTo(n), n.renderable = e, n.roundPixels = r, n;
		});
	}
	destroy() {
		this._managedGraphics.destroy(), this.renderer = null, this._adaptor.destroy(), this._adaptor = null, this.state = null;
	}
}, ug = class extends lg {
	constructor(e, t) {
		super(e, t, "graphics"), this._batchableClass = Zp;
	}
	get _contextSystem() {
		return this.renderer.graphicsContext;
	}
};
ug.extension = {
	type: [T.WebGLPipes, T.WebGPUPipes],
	name: "graphics"
}, _.add(sg), _.add(ug), _.add(og), _.add(Mm);
// node_modules/pixi.js/lib/scene/graphics/shared/Graphics.mjs
var dg = class e extends n {
	constructor(e) {
		e instanceof Vh && (e = { context: e });
		let { context: t, roundPixels: n, ...r } = e || {};
		super({
			label: "Graphics",
			...r
		}), this.renderPipeId = "graphics", t ? this.context = t : (this.context = this._ownedContext = new Vh(), this.context.autoGarbageCollect = this.autoGarbageCollect), this.didViewUpdate = !0, this.allowChildren = !1, this.roundPixels = n ?? !1;
	}
	set context(e) {
		e !== this._context && (this._context && (this._context.off("update", this.onViewUpdate, this), this._context.off("unload", this.unload, this)), this._context = e, this._context.on("update", this.onViewUpdate, this), this._context.on("unload", this.unload, this), this.onViewUpdate());
	}
	get context() {
		return this._context;
	}
	get bounds() {
		return this._context.bounds;
	}
	updateBounds() {}
	containsPoint(e) {
		return this._context.containsPoint(e);
	}
	destroy(e) {
		this._ownedContext && !e ? this._ownedContext.destroy(e) : (e === !0 || e?.context === !0) && this._context.destroy(e), this._context?.off("update", this.onViewUpdate, this), this._context?.off("unload", this.unload, this), this._ownedContext = null, this._context = null, super.destroy(e);
	}
	_onTouch(e) {
		this._gcLastUsed = e, this._context._gcLastUsed = e;
	}
	_callContextMethod(e, t) {
		return this.context[e](...t), this;
	}
	setFillStyle(...e) {
		return this._callContextMethod("setFillStyle", e);
	}
	setStrokeStyle(...e) {
		return this._callContextMethod("setStrokeStyle", e);
	}
	fill(...e) {
		return this._callContextMethod("fill", e);
	}
	stroke(...e) {
		return this._callContextMethod("stroke", e);
	}
	texture(...e) {
		return this._callContextMethod("texture", e);
	}
	beginPath() {
		return this._callContextMethod("beginPath", []);
	}
	cut() {
		return this._callContextMethod("cut", []);
	}
	arc(...e) {
		return this._callContextMethod("arc", e);
	}
	arcTo(...e) {
		return this._callContextMethod("arcTo", e);
	}
	arcToSvg(...e) {
		return this._callContextMethod("arcToSvg", e);
	}
	bezierCurveTo(...e) {
		return this._callContextMethod("bezierCurveTo", e);
	}
	closePath() {
		return this._callContextMethod("closePath", []);
	}
	ellipse(...e) {
		return this._callContextMethod("ellipse", e);
	}
	circle(...e) {
		return this._callContextMethod("circle", e);
	}
	path(...e) {
		return this._callContextMethod("path", e);
	}
	lineTo(...e) {
		return this._callContextMethod("lineTo", e);
	}
	moveTo(...e) {
		return this._callContextMethod("moveTo", e);
	}
	quadraticCurveTo(...e) {
		return this._callContextMethod("quadraticCurveTo", e);
	}
	rect(...e) {
		return this._callContextMethod("rect", e);
	}
	roundRect(...e) {
		return this._callContextMethod("roundRect", e);
	}
	poly(...e) {
		return this._callContextMethod("poly", e);
	}
	regularPoly(...e) {
		return this._callContextMethod("regularPoly", e);
	}
	roundPoly(...e) {
		return this._callContextMethod("roundPoly", e);
	}
	roundShape(...e) {
		return this._callContextMethod("roundShape", e);
	}
	filletRect(...e) {
		return this._callContextMethod("filletRect", e);
	}
	chamferRect(...e) {
		return this._callContextMethod("chamferRect", e);
	}
	star(...e) {
		return this._callContextMethod("star", e);
	}
	svg(...e) {
		return this._callContextMethod("svg", e);
	}
	restore(...e) {
		return this._callContextMethod("restore", e);
	}
	save() {
		return this._callContextMethod("save", []);
	}
	getTransform() {
		return this.context.getTransform();
	}
	resetTransform() {
		return this._callContextMethod("resetTransform", []);
	}
	rotateTransform(...e) {
		return this._callContextMethod("rotate", e);
	}
	scaleTransform(...e) {
		return this._callContextMethod("scale", e);
	}
	setTransform(...e) {
		return this._callContextMethod("setTransform", e);
	}
	transform(...e) {
		return this._callContextMethod("transform", e);
	}
	translateTransform(...e) {
		return this._callContextMethod("translate", e);
	}
	clear() {
		return this._callContextMethod("clear", []);
	}
	get fillStyle() {
		return this._context.fillStyle;
	}
	set fillStyle(e) {
		this._context.fillStyle = e;
	}
	get strokeStyle() {
		return this._context.strokeStyle;
	}
	set strokeStyle(e) {
		this._context.strokeStyle = e;
	}
	clone(t = !1) {
		return t ? new e(this._context.clone()) : (this._ownedContext = null, new e(this._context));
	}
	lineStyle(e, t, n) {
		s(p, "Graphics#lineStyle is no longer needed. Use Graphics#setStrokeStyle to set the stroke style.");
		let r = {};
		return e && (r.width = e), t && (r.color = t), n && (r.alpha = n), this.context.strokeStyle = r, this;
	}
	beginFill(e, t) {
		s(p, "Graphics#beginFill is no longer needed. Use Graphics#fill to fill the shape with the desired style.");
		let n = {};
		return e !== void 0 && (n.color = e), t !== void 0 && (n.alpha = t), this.context.fillStyle = n, this;
	}
	endFill() {
		s(p, "Graphics#endFill is no longer needed. Use Graphics#fill to fill the shape with the desired style."), this.context.fill();
		let e = this.context.strokeStyle;
		return (e.width !== Vh.defaultStrokeStyle.width || e.color !== Vh.defaultStrokeStyle.color || e.alpha !== Vh.defaultStrokeStyle.alpha) && this.context.stroke(), this;
	}
	drawCircle(...e) {
		return s(p, "Graphics#drawCircle has been renamed to Graphics#circle"), this._callContextMethod("circle", e);
	}
	drawEllipse(...e) {
		return s(p, "Graphics#drawEllipse has been renamed to Graphics#ellipse"), this._callContextMethod("ellipse", e);
	}
	drawPolygon(...e) {
		return s(p, "Graphics#drawPolygon has been renamed to Graphics#poly"), this._callContextMethod("poly", e);
	}
	drawRect(...e) {
		return s(p, "Graphics#drawRect has been renamed to Graphics#rect"), this._callContextMethod("rect", e);
	}
	drawRoundedRect(...e) {
		return s(p, "Graphics#drawRoundedRect has been renamed to Graphics#roundRect"), this._callContextMethod("roundRect", e);
	}
	drawStar(...e) {
		return s(p, "Graphics#drawStar has been renamed to Graphics#star"), this._callContextMethod("star", e);
	}
}, fg = class e extends A {
	constructor(...t) {
		let n = t[0] ?? {};
		n instanceof Float32Array && (s(p, "use new MeshGeometry({ positions, uvs, indices }) instead"), n = {
			positions: n,
			uvs: t[1],
			indices: t[2]
		}), n = {
			...e.defaultOptions,
			...n
		};
		let r = n.positions || new Float32Array([
			0,
			0,
			1,
			0,
			1,
			1,
			0,
			1
		]), i = n.uvs;
		i ||= n.positions ? new Float32Array(r.length) : new Float32Array([
			0,
			0,
			1,
			0,
			1,
			1,
			0,
			1
		]);
		let a = n.indices || new Uint32Array([
			0,
			1,
			2,
			0,
			2,
			3
		]), o = n.shrinkBuffersToFit, c = new F({
			data: r,
			label: "attribute-mesh-positions",
			shrinkToFit: o,
			usage: w.VERTEX | w.COPY_DST
		}), l = new F({
			data: i,
			label: "attribute-mesh-uvs",
			shrinkToFit: o,
			usage: w.VERTEX | w.COPY_DST
		}), u = new F({
			data: a,
			label: "index-mesh-buffer",
			shrinkToFit: o,
			usage: w.INDEX | w.COPY_DST
		});
		super({
			attributes: {
				aPosition: {
					buffer: c,
					format: "float32x2",
					stride: 8,
					offset: 0
				},
				aUV: {
					buffer: l,
					format: "float32x2",
					stride: 8,
					offset: 0
				}
			},
			indexBuffer: u,
			topology: n.topology
		}), this.batchMode = "auto";
	}
	get positions() {
		return this.attributes.aPosition.buffer.data;
	}
	set positions(e) {
		this.attributes.aPosition.buffer.data = e;
	}
	get uvs() {
		return this.attributes.aUV.buffer.data;
	}
	set uvs(e) {
		this.attributes.aUV.buffer.data = e;
	}
	get indices() {
		return this.indexBuffer.data;
	}
	set indices(e) {
		this.indexBuffer.data = e;
	}
};
fg.defaultOptions = {
	topology: "triangle-list",
	shrinkBuffersToFit: !1
};
var pg = fg, mg = class {
	constructor() {
		this.batcherName = "default", this.packAsQuad = !1, this.indexOffset = 0, this.attributeOffset = 0, this.roundPixels = 0, this._batcher = null, this._batch = null, this._textureMatrixUpdateId = -1, this._uvUpdateId = -1;
	}
	get blendMode() {
		return this.renderable.groupBlendMode;
	}
	get topology() {
		return this._topology || this.geometry.topology;
	}
	set topology(e) {
		this._topology = e;
	}
	reset() {
		this.renderable = null, this.texture = null, this._batcher = null, this._batch = null, this.geometry = null, this._uvUpdateId = -1, this._textureMatrixUpdateId = -1;
	}
	setTexture(e) {
		this.texture !== e && (this.texture = e, this._textureMatrixUpdateId = -1);
	}
	get uvs() {
		let e = this.geometry.getBuffer("aUV"), t = e.data, n = t, r = this.texture.textureMatrix;
		return r.isSimple || (n = this._transformedUvs, (this._textureMatrixUpdateId !== r._updateID || this._uvUpdateId !== e._updateID) && ((!n || n.length < t.length) && (n = this._transformedUvs = new Float32Array(t.length)), this._textureMatrixUpdateId = r._updateID, this._uvUpdateId = e._updateID, r.multiplyUvs(t, n))), n;
	}
	get positions() {
		return this.geometry.positions;
	}
	get indices() {
		return this.geometry.indices;
	}
	get color() {
		return this.renderable.groupColorAlpha;
	}
	get groupTransform() {
		return this.renderable.groupTransform;
	}
	get attributeSize() {
		return this.geometry.positions.length / 2;
	}
	get indexSize() {
		return this.geometry.indices.length;
	}
}, hg = class {
	destroy() {}
}, gg = class {
	constructor(e, t) {
		this.localUniforms = new S({
			uTransformMatrix: {
				value: new I(),
				type: "mat3x3<f32>"
			},
			uColor: {
				value: new Float32Array([
					1,
					1,
					1,
					1
				]),
				type: "vec4<f32>"
			},
			uRound: {
				value: 0,
				type: "f32"
			}
		}), this.localUniformsBindGroup = new b({ 0: this.localUniforms }), this.renderer = e, this._adaptor = t, this._adaptor.init();
	}
	validateRenderable(e) {
		let t = this._getMeshData(e), n = t.batched, r = e.batched;
		if (t.batched = r, n !== r) return !0;
		if (r) {
			let n = e._geometry;
			if (n.indices.length !== t.indexSize || n.positions.length !== t.vertexSize) return t.indexSize = n.indices.length, t.vertexSize = n.positions.length, !0;
			let r = this._getBatchableMesh(e);
			return r.texture.uid !== e._texture.uid && (r._textureMatrixUpdateId = -1), !r._batcher.checkAndUpdateTexture(r, e._texture);
		}
		return !1;
	}
	addRenderable(e, t) {
		let n = this.renderer.renderPipes.batch, r = this._getMeshData(e);
		if (e.didViewUpdate && (r.indexSize = e._geometry.indices?.length, r.vertexSize = e._geometry.positions?.length), r.batched) {
			let r = this._getBatchableMesh(e);
			r.setTexture(e._texture), r.geometry = e._geometry, n.addToBatch(r, t);
		} else n.break(t), t.add(e);
	}
	updateRenderable(e) {
		if (e.batched) {
			let t = this._getBatchableMesh(e);
			t.setTexture(e._texture), t.geometry = e._geometry, t._batcher.updateElement(t);
		}
	}
	execute(e) {
		if (!e.isRenderable) return;
		e.state.blend && (e.state.blendMode = Fe(e.groupBlendMode, e.texture._source));
		let t = this.localUniforms;
		t.uniforms.uTransformMatrix = e.groupTransform, t.uniforms.uRound = this.renderer._roundPixels | e._roundPixels, t.update(), ye(e.groupColorAlpha, t.uniforms.uColor, 0), this._adaptor.execute(this, e);
	}
	_getMeshData(e) {
		var t, n;
		return (t = e._gpuData)[n = this.renderer.uid] || (t[n] = new hg()), e._gpuData[this.renderer.uid].meshData || this._initMeshData(e);
	}
	_initMeshData(e) {
		return e._gpuData[this.renderer.uid].meshData = {
			batched: e.batched,
			indexSize: 0,
			vertexSize: 0
		}, e._gpuData[this.renderer.uid].meshData;
	}
	_getBatchableMesh(e) {
		var t, n;
		return (t = e._gpuData)[n = this.renderer.uid] || (t[n] = new hg()), e._gpuData[this.renderer.uid].batchableMesh || this._initBatchableMesh(e);
	}
	_initBatchableMesh(e) {
		let t = new mg();
		return t.renderable = e, t.setTexture(e._texture), t.transform = e.groupTransform, t.roundPixels = this.renderer._roundPixels | e._roundPixels, e._gpuData[this.renderer.uid].batchableMesh = t, t;
	}
	destroy() {
		this.localUniforms = null, this.localUniformsBindGroup = null, this._adaptor.destroy(), this._adaptor = null, this.renderer = null;
	}
};
// node_modules/pixi.js/lib/scene/mesh/init.mjs
gg.extension = {
	type: [T.WebGLPipes, T.WebGPUPipes],
	name: "mesh"
}, _.add(gg);
// node_modules/pixi.js/lib/scene/mesh/shared/Mesh.mjs
var _g = class extends n {
	constructor(...e) {
		let t = e[0];
		t instanceof A && (s(p, "Mesh: use new Mesh({ geometry, shader }) instead"), t = {
			geometry: t,
			shader: e[1]
		}, e[3] && (s(p, "Mesh: drawMode argument has been removed, use geometry.topology instead"), t.geometry.topology = e[3]));
		let { geometry: n, shader: r, texture: i, roundPixels: a, state: c, ...l } = t;
		super({
			label: "Mesh",
			...l
		}), this.renderPipeId = "mesh", this._shader = null, this.allowChildren = !1, this.shader = r ?? null, this.texture = i ?? r?.texture ?? o.WHITE, this.state = c ?? ne.for2d(), this._geometry = n, this._geometry.on("update", this.onViewUpdate, this), this.roundPixels = a ?? !1;
	}
	get material() {
		return s(p, "mesh.material property has been removed, use mesh.shader instead"), this._shader;
	}
	set shader(e) {
		this._shader !== e && (this._shader = e, this.onViewUpdate());
	}
	get shader() {
		return this._shader;
	}
	set geometry(e) {
		this._geometry !== e && (this._geometry?.off("update", this.onViewUpdate, this), e.on("update", this.onViewUpdate, this), this._geometry = e, this.onViewUpdate());
	}
	get geometry() {
		return this._geometry;
	}
	set texture(e) {
		e ||= o.EMPTY;
		let t = this._texture;
		t !== e && (t && t.dynamic && t.off("update", this.onViewUpdate, this), e.dynamic && e.on("update", this.onViewUpdate, this), this.shader && (this.shader.texture = e), this._texture = e, this.onViewUpdate());
	}
	get texture() {
		return this._texture;
	}
	get batched() {
		return this._shader || this.state.data & 12 ? !1 : this._geometry instanceof pg ? this._geometry.batchMode === "auto" ? this._geometry.positions.length / 2 <= 100 : this._geometry.batchMode === "batch" : !1;
	}
	get bounds() {
		return this._geometry.bounds;
	}
	updateBounds() {
		this._bounds = this._geometry.bounds;
	}
	containsPoint(e) {
		let { x: t, y: n } = e;
		if (!this.bounds.containsPoint(t, n)) return !1;
		let r = this.geometry.getBuffer("aPosition").data, i = this.geometry.topology === "triangle-strip" ? 3 : 1;
		if (this.geometry.getIndex()) {
			let e = this.geometry.getIndex().data, a = e.length;
			for (let o = 0; o + 2 < a; o += i) {
				let i = e[o] * 2, a = e[o + 1] * 2, s = e[o + 2] * 2;
				if (Hh(t, n, r[i], r[i + 1], r[a], r[a + 1], r[s], r[s + 1])) return !0;
			}
		} else {
			let e = r.length / 2;
			for (let a = 0; a + 2 < e; a += i) {
				let e = a * 2, i = (a + 1) * 2, o = (a + 2) * 2;
				if (Hh(t, n, r[e], r[e + 1], r[i], r[i + 1], r[o], r[o + 1])) return !0;
			}
		}
		return !1;
	}
	destroy(e) {
		if (super.destroy(e), typeof e == "boolean" ? e : e?.texture) {
			let t = typeof e == "boolean" ? e : e?.textureSource;
			this._texture.destroy(t);
		}
		this._geometry?.off("update", this.onViewUpdate, this), this._texture = null, this._geometry = null, this._shader = null;
	}
};
// node_modules/pixi.js/lib/utils/browser/isSafari.mjs
function vg() {
	let { userAgent: e } = oe.get().getNavigator();
	return /^((?!chrome|android).)*safari/i.test(e);
}
// node_modules/pixi.js/lib/rendering/batcher/canvas/CanvasBatchAdaptor.mjs
var yg = class e {
	static _getPatternRepeat(e, t) {
		let n = e && e !== "clamp-to-edge", r = t && t !== "clamp-to-edge";
		return n && r ? "repeat" : n ? "repeat-x" : r ? "repeat-y" : "no-repeat";
	}
	start(e, t, n) {}
	execute(t, n) {
		let r = n.elements;
		if (!r || !r.length) return;
		let i = t.renderer, a = i.canvasContext, o = a.activeContext;
		for (let t = 0; t < r.length; t++) {
			let s = r[t];
			if (!s.packAsQuad) continue;
			let c = s, l = c.texture, u = l ? Ve.getCanvasSource(l) : null;
			if (!u) continue;
			let d = l.source.style, f = a.smoothProperty, p = d.scaleMode !== "nearest";
			o[f] !== p && (o[f] = p), a.setBlendMode(n.blendMode);
			let m = i.globalUniforms.globalUniformData?.worldColor ?? 4294967295, h = c.color, g = (m >>> 24 & 255) / 255, _ = (h >>> 24 & 255) / 255, v = i.filter?.alphaMultiplier ?? 1, y = g * _ * v;
			if (y <= 0) continue;
			o.globalAlpha = y;
			let b = m & 16777215, S = h & 16777215, C = D(E(S, b)), w = l.frame, T = d.addressModeU ?? d.addressMode, O = d.addressModeV ?? d.addressMode, k = e._getPatternRepeat(T, O), A = l.source._resolution ?? l.source.resolution ?? 1, j = c.renderable?.renderGroup?.isCachedAsTexture, M = w.x * A, N = w.y * A, P = w.width * A, ee = w.height * A, F = c.bounds, te = i.renderTarget.renderTarget.isRoot, ne = F.minX, re = F.minY, I = F.maxX - F.minX, ie = F.maxY - F.minY, ae = l.rotate, L = l.uvs, oe = Math.min(L.x0, L.x1, L.x2, L.x3, L.y0, L.y1, L.y2, L.y3), se = Math.max(L.x0, L.x1, L.x2, L.x3, L.y0, L.y1, L.y2, L.y3), R = k !== "no-repeat" && (oe < 0 || se > 1), ce = ae && (!!R || C === 16777215 && !ae);
			ce ? (e._tempPatternMatrix.copyFrom(c.transform), x.matrixAppendRotationInv(e._tempPatternMatrix, ae, ne, re, I, ie), a.setContextTransform(e._tempPatternMatrix, c.roundPixels === 1, void 0, j && te)) : a.setContextTransform(c.transform, c.roundPixels === 1, void 0, j && te);
			let le = I, ue = ie, de = ce ? 0 : ne, fe = ce ? 0 : re;
			if (!ce && c.roundPixels === 1 && (de |= 0, fe |= 0), R) {
				let t = u, n = C !== 16777215 && !ae, r = w.width <= l.source.width && w.height <= l.source.height;
				n && r && (t = Ve.getTintedCanvas({ texture: l }, C));
				let i = o.createPattern(t, k);
				if (!i) continue;
				let a = le, s = ue;
				if (a === 0 || s === 0) continue;
				let c = 1 / a, d = 1 / s, f = (L.x1 - L.x0) * c, p = (L.y1 - L.y0) * c, m = (L.x3 - L.x0) * d, h = (L.y3 - L.y0) * d, g = L.x0 - f * de - m * fe, _ = L.y0 - p * de - h * fe, v = l.source.pixelWidth, y = l.source.pixelHeight;
				e._tempPatternMatrix.set(f * v, p * y, m * v, h * y, g * v, _ * y), Ve.applyPatternTransform(i, e._tempPatternMatrix), o.fillStyle = i, o.fillRect(de, fe, le, ue);
			} else {
				let e = C !== 16777215 || ae ? Ve.getTintedCanvas({ texture: l }, C) : u, t = e !== u;
				o.drawImage(e, t ? 0 : M, t ? 0 : N, t ? e.width : P, t ? e.height : ee, de, fe, le, ue);
			}
		}
	}
};
yg._tempPatternMatrix = new I(), yg.extension = {
	type: [T.CanvasPipesAdaptor],
	name: "batch"
};
var bg = yg, xg = class {
	constructor() {
		this._tempState = ne.for2d(), this._didUploadHash = {};
	}
	init(e) {
		e.renderer.runners.contextChange.add(this);
	}
	contextChange() {
		this._didUploadHash = {};
	}
	start(e, t, n) {
		let r = e.renderer, i = this._didUploadHash[n.uid];
		r.shader.bind(n, i), i || (this._didUploadHash[n.uid] = !0), r.shader.updateUniformGroup(r.globalUniforms.uniformGroup), r.geometry.bind(t, n.glProgram);
	}
	execute(e, t) {
		let n = e.renderer;
		this._tempState.blendMode = t.blendMode, n.state.set(this._tempState);
		let r = t.textures.textures;
		for (let e = 0; e < t.textures.count; e++) n.texture.bind(r[e], e);
		n.texture.unbindIntegerTextures(t.textures.count), n.geometry.draw(t.topology, t.size, t.start);
	}
};
xg.extension = {
	type: [T.WebGLPipesAdaptor],
	name: "batch"
};
// node_modules/pixi.js/lib/rendering/batcher/gpu/GpuBatchAdaptor.mjs
var Sg = ne.for2d(), Cg = class {
	start(e, t, n) {
		let r = e.renderer, i = r.encoder, a = n.gpuProgram;
		this._shader = n, this._geometry = t, i.setGeometry(t, a), Sg.blendMode = "normal", r.pipeline.getPipeline(t, a, Sg, void 0, n._overrides);
		let o = r.globalUniforms.bindGroup;
		i.resetBindGroup(1), i.setBindGroup(0, o, a);
	}
	execute(e, t) {
		let n = this._shader.gpuProgram, r = e.renderer, i = r.encoder;
		if (!t.bindGroup) {
			let e = t.textures;
			t.bindGroup = Re(e.textures, e.count, r.limits.maxBatchableTextures);
		}
		Sg.blendMode = t.blendMode;
		let a = r.bindGroup.getBindGroup(t.bindGroup, n, 1), o = r.pipeline.getPipeline(this._geometry, n, Sg, t.topology, this._shader._overrides);
		t.bindGroup._touch(r.gc.now), i.setPipeline(o), i.renderPassEncoder.setBindGroup(1, a), i.renderPassEncoder.drawIndexed(t.size, 1, t.start);
	}
};
Cg.extension = {
	type: [T.WebGPUPipesAdaptor],
	name: "batch"
};
// node_modules/pixi.js/lib/rendering/mask/color/CanvasColorMaskPipe.mjs
var wg = class {
	constructor(e) {
		this._colorStack = [], this._colorStackIndex = 0, this._currentColor = 0, this._renderer = e;
	}
	buildStart() {
		this._colorStack[0] = 15, this._colorStackIndex = 1, this._currentColor = 15;
	}
	push(e, t, n) {
		this._renderer.renderPipes.batch.break(n);
		let r = this._colorStack;
		r[this._colorStackIndex] = r[this._colorStackIndex - 1] & e.mask;
		let i = this._colorStack[this._colorStackIndex];
		i !== this._currentColor && (this._currentColor = i, n.add({
			renderPipeId: "colorMask",
			colorMask: i,
			canBundle: !1
		})), this._colorStackIndex++;
	}
	pop(e, t, n) {
		this._renderer.renderPipes.batch.break(n);
		let r = this._colorStack;
		this._colorStackIndex--;
		let i = r[this._colorStackIndex - 1];
		i !== this._currentColor && (this._currentColor = i, n.add({
			renderPipeId: "colorMask",
			colorMask: i,
			canBundle: !1
		}));
	}
	execute(e) {}
	destroy() {
		this._renderer = null, this._colorStack = null;
	}
};
wg.extension = {
	type: [T.CanvasPipes],
	name: "colorMask"
};
// node_modules/pixi.js/lib/rendering/mask/stencil/CanvasStencilMaskPipe.mjs
function Tg(e, t, n, r, i, a) {
	a = Math.max(0, Math.min(a, Math.min(r, i) / 2)), e.moveTo(t + a, n), e.lineTo(t + r - a, n), e.quadraticCurveTo(t + r, n, t + r, n + a), e.lineTo(t + r, n + i - a), e.quadraticCurveTo(t + r, n + i, t + r - a, n + i), e.lineTo(t + a, n + i), e.quadraticCurveTo(t, n + i, t, n + i - a), e.lineTo(t, n + a), e.quadraticCurveTo(t, n, t + a, n);
}
function Eg(e, t) {
	switch (t.type) {
		case "rectangle": {
			let n = t;
			e.rect(n.x, n.y, n.width, n.height);
			break;
		}
		case "roundedRectangle": {
			let n = t;
			Tg(e, n.x, n.y, n.width, n.height, n.radius);
			break;
		}
		case "circle": {
			let n = t;
			e.moveTo(n.x + n.radius, n.y), e.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
			break;
		}
		case "ellipse": {
			let n = t;
			e.ellipse ? (e.moveTo(n.x + n.halfWidth, n.y), e.ellipse(n.x, n.y, n.halfWidth, n.halfHeight, 0, 0, Math.PI * 2)) : (e.save(), e.translate(n.x, n.y), e.scale(n.halfWidth, n.halfHeight), e.moveTo(1, 0), e.arc(0, 0, 1, 0, Math.PI * 2), e.restore());
			break;
		}
		case "triangle": {
			let n = t;
			e.moveTo(n.x, n.y), e.lineTo(n.x2, n.y2), e.lineTo(n.x3, n.y3), e.closePath();
			break;
		}
		default: {
			let n = t, r = n.points;
			if (!r?.length) break;
			e.moveTo(r[0], r[1]);
			for (let t = 2; t < r.length; t += 2) e.lineTo(r[t], r[t + 1]);
			n.closePath && e.closePath();
			break;
		}
	}
}
function Dg(e, t, n) {
	let r = [], i = [], a = [];
	if (!Sm[t.type]?.build(t, r)) return !1;
	am(r, n, !1, t.closePath ?? !0, i, a);
	for (let t = 0; t < a.length; t += 3) {
		let n = a[t] * 2, r = a[t + 1] * 2, o = a[t + 2] * 2;
		e.moveTo(i[n], i[n + 1]), e.lineTo(i[r], i[r + 1]), e.lineTo(i[o], i[o + 1]), e.closePath();
	}
	return !0;
}
function Og(e, t) {
	if (!t?.length) return !1;
	for (let n = 0; n < t.length; n++) {
		let r = t[n];
		if (!r?.shape) continue;
		let i = r.transform, a = i && !i.isIdentity();
		a && (e.save(), e.transform(i.a, i.b, i.c, i.d, i.tx, i.ty)), Eg(e, r.shape), a && e.restore();
	}
	return !0;
}
var kg = class {
	constructor(e) {
		this._warnedMaskTypes = /* @__PURE__ */ new Set(), this._canvasMaskStack = [], this._renderer = e;
	}
	push(e, t, n) {
		this._renderer.renderPipes.batch.break(n), n.add({
			renderPipeId: "stencilMask",
			action: "pushMaskBegin",
			mask: e,
			inverse: t._maskOptions.inverse,
			canBundle: !1
		});
	}
	pop(e, t, n) {
		this._renderer.renderPipes.batch.break(n), n.add({
			renderPipeId: "stencilMask",
			action: "popMaskEnd",
			mask: e,
			inverse: t._maskOptions.inverse,
			canBundle: !1
		});
	}
	execute(e) {
		if (e.action !== "pushMaskBegin" && e.action !== "popMaskEnd") return;
		let t = this._renderer, n = t.canvasContext, r = n?.activeContext;
		if (!r) return;
		if (e.action === "popMaskEnd") {
			this._canvasMaskStack.pop() && r.restore();
			return;
		}
		e.inverse && this._warnOnce("inverse", "CanvasRenderer: inverse masks are not supported on Canvas2D; ignoring inverse flag.");
		let i = e.mask.mask;
		if (!(i instanceof dg)) {
			this._warnOnce("nonGraphics", "CanvasRenderer: only Graphics masks are supported in Canvas2D; skipping mask."), this._canvasMaskStack.push(!1);
			return;
		}
		let a = i, o = a.context?.instructions;
		if (!o?.length) {
			this._canvasMaskStack.push(!1);
			return;
		}
		r.save(), n.setContextTransform(a.groupTransform, (t._roundPixels | a._roundPixels) === 1), r.beginPath();
		let s = !1, c = !1;
		for (let e = 0; e < o.length; e++) {
			let t = o[e], n = t.action;
			if (n !== "fill" && n !== "stroke") continue;
			let i = t.data, a = i?.path?.shapePath;
			if (!a?.shapePrimitives?.length) continue;
			let l = n === "stroke", u = a.shapePrimitives;
			for (let e = 0; e < u.length; e++) {
				let t = u[e];
				if (!t?.shape) continue;
				let n = t.transform, a = n && !n.isIdentity();
				a && (r.save(), r.transform(n.a, n.b, n.c, n.d, n.tx, n.ty)), l && i.style ? s = Dg(r, t.shape, i.style) || s : (Eg(r, t.shape), c = Og(r, t.holes) || c, s = !0), a && r.restore();
			}
		}
		s ? (c ? r.clip("evenodd") : r.clip(), this._canvasMaskStack.push(!0)) : (r.restore(), this._canvasMaskStack.push(!1));
	}
	destroy() {
		this._renderer = null, this._warnedMaskTypes = null, this._canvasMaskStack = null;
	}
	_warnOnce(e, t) {
		this._warnedMaskTypes.has(e) || (this._warnedMaskTypes.add(e), R(t));
	}
};
kg.extension = {
	type: [T.CanvasPipes],
	name: "stencilMask"
};
// node_modules/pixi.js/lib/rendering/renderers/canvas/utils/mapCanvasBlendModesToPixi.mjs
var Q = "source-over";
function Ag() {
	let e = ze(), t = /* @__PURE__ */ Object.create(null);
	return t.inherit = Q, t.none = Q, t.normal = "source-over", t.add = "lighter", t.multiply = e ? "multiply" : Q, t.screen = e ? "screen" : Q, t.overlay = e ? "overlay" : Q, t.darken = e ? "darken" : Q, t.lighten = e ? "lighten" : Q, t["color-dodge"] = e ? "color-dodge" : Q, t["color-burn"] = e ? "color-burn" : Q, t["hard-light"] = e ? "hard-light" : Q, t["soft-light"] = e ? "soft-light" : Q, t.difference = e ? "difference" : Q, t.exclusion = e ? "exclusion" : Q, t.saturation = e ? "saturation" : Q, t.color = e ? "color" : Q, t.luminosity = e ? "luminosity" : Q, t["linear-burn"] = e ? "color-burn" : Q, t["linear-dodge"] = e ? "color-dodge" : Q, t["linear-light"] = e ? "hard-light" : Q, t["pin-light"] = e ? "hard-light" : Q, t["vivid-light"] = e ? "hard-light" : Q, t["hard-mix"] = Q, t.negation = e ? "difference" : Q, t["normal-npm"] = t.normal, t["add-npm"] = t.add, t["screen-npm"] = t.screen, t.erase = "destination-out", t.subtract = Q, t.divide = Q, t.min = Q, t.max = Q, t;
}
// node_modules/pixi.js/lib/rendering/renderers/canvas/CanvasContextSystem.mjs
var jg = new I(), Mg = class {
	constructor(e) {
		this.activeResolution = 1, this.smoothProperty = "imageSmoothingEnabled", this.blendModes = Ag(), this._activeBlendMode = "normal", this._projTransform = null, this._outerBlend = !1, this._warnedBlendModes = /* @__PURE__ */ new Set(), this._renderer = e;
	}
	resolutionChange(e) {
		this.activeResolution = e;
	}
	init() {
		let e = this._renderer.background.alpha < 1;
		if (this.rootContext = this._renderer.canvas.getContext("2d", { alpha: e }), this.activeContext = this.rootContext, this.activeResolution = this._renderer.resolution, !this.rootContext.imageSmoothingEnabled) {
			let e = this.rootContext;
			e.webkitImageSmoothingEnabled ? this.smoothProperty = "webkitImageSmoothingEnabled" : e.mozImageSmoothingEnabled ? this.smoothProperty = "mozImageSmoothingEnabled" : e.oImageSmoothingEnabled ? this.smoothProperty = "oImageSmoothingEnabled" : e.msImageSmoothingEnabled && (this.smoothProperty = "msImageSmoothingEnabled");
		}
	}
	setContextTransform(e, t, n, r) {
		let i = r ? I.IDENTITY : this._renderer.globalUniforms.globalUniformData?.worldTransformMatrix || I.IDENTITY, a = jg;
		a.copyFrom(i), a.append(e);
		let o = this._projTransform, s = this.activeResolution;
		if (n ||= s, o) {
			let e = I.shared;
			e.copyFrom(a), e.prepend(o), a = e;
		}
		t ? this.activeContext.setTransform(a.a * n, a.b * n, a.c * n, a.d * n, a.tx * s | 0, a.ty * s | 0) : this.activeContext.setTransform(a.a * n, a.b * n, a.c * n, a.d * n, a.tx * s, a.ty * s);
	}
	clear(e, n) {
		let r = this.activeContext, i = this._renderer;
		if (r.clearRect(0, 0, i.width, i.height), e) {
			let a = t.shared.setValue(e);
			r.globalAlpha = n ?? a.alpha, r.fillStyle = a.toHex(), r.fillRect(0, 0, i.width, i.height), r.globalAlpha = 1;
		}
	}
	setBlendMode(e) {
		if (this._activeBlendMode === e) return;
		this._activeBlendMode = e, this._outerBlend = !1;
		let t = this.blendModes[e];
		t ? this.activeContext.globalCompositeOperation = t : (this._warnedBlendModes.has(e) || (console.warn(`CanvasRenderer: blend mode "${e}" is not supported in Canvas2D; falling back to "source-over".`), this._warnedBlendModes.add(e)), this.activeContext.globalCompositeOperation = "source-over");
	}
	destroy() {
		this.rootContext = null, this.activeContext = null, this._warnedBlendModes.clear();
	}
};
Mg.extension = {
	type: [T.CanvasSystem],
	name: "canvasContext"
};
// node_modules/pixi.js/lib/rendering/renderers/canvas/CanvasLimitsSystem.mjs
var Ng = class {
	constructor() {
		this.maxTextures = 16, this.maxBatchableTextures = 16, this.maxUniformBindings = 0, this.minUniformBufferOffsetAlignment = 0;
	}
	init() {}
};
Ng.extension = {
	type: [T.CanvasSystem],
	name: "limits"
};
// node_modules/pixi.js/lib/scene/graphics/canvas/CanvasGraphicsAdaptor.mjs
var Pg = "#808080", Fg = new I(), Ig = new I(), Lg = new I(), Rg = new I(), zg = new I();
function Bg(e, t, n) {
	e.beginPath();
	for (let r = 0; r < n.length; r += 3) {
		let i = n[r] * 2, a = n[r + 1] * 2, o = n[r + 2] * 2;
		e.moveTo(t[i], t[i + 1]), e.lineTo(t[a], t[a + 1]), e.lineTo(t[o], t[o + 1]), e.closePath();
	}
	e.fill();
}
function Vg(e) {
	return `#${(e & 16777215).toString(16).padStart(6, "0")}`;
}
function Hg(e, t, n, r, i, a) {
	a = Math.max(0, Math.min(a, Math.min(r, i) / 2)), e.moveTo(t + a, n), e.lineTo(t + r - a, n), e.quadraticCurveTo(t + r, n, t + r, n + a), e.lineTo(t + r, n + i - a), e.quadraticCurveTo(t + r, n + i, t + r - a, n + i), e.lineTo(t + a, n + i), e.quadraticCurveTo(t, n + i, t, n + i - a), e.lineTo(t, n + a), e.quadraticCurveTo(t, n, t + a, n);
}
function Ug(e, t) {
	switch (t.type) {
		case "rectangle": {
			let n = t;
			e.rect(n.x, n.y, n.width, n.height);
			break;
		}
		case "roundedRectangle": {
			let n = t;
			Hg(e, n.x, n.y, n.width, n.height, n.radius);
			break;
		}
		case "circle": {
			let n = t;
			e.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
			break;
		}
		case "ellipse": {
			let n = t;
			e.ellipse ? e.ellipse(n.x, n.y, n.halfWidth, n.halfHeight, 0, 0, Math.PI * 2) : (e.save(), e.translate(n.x, n.y), e.scale(n.halfWidth, n.halfHeight), e.arc(0, 0, 1, 0, Math.PI * 2), e.restore());
			break;
		}
		case "triangle": {
			let n = t;
			e.moveTo(n.x, n.y), e.lineTo(n.x2, n.y2), e.lineTo(n.x3, n.y3), e.closePath();
			break;
		}
		default: {
			let n = t, r = n.points;
			if (!r?.length) break;
			e.moveTo(r[0], r[1]);
			for (let t = 2; t < r.length; t += 2) e.lineTo(r[t], r[t + 1]);
			n.closePath && e.closePath();
			break;
		}
	}
}
function Wg(e, t) {
	if (!t?.length) return !1;
	for (let n = 0; n < t.length; n++) {
		let r = t[n];
		if (!r?.shape) continue;
		let i = r.transform, a = i && !i.isIdentity();
		a && (e.save(), e.transform(i.a, i.b, i.c, i.d, i.tx, i.ty)), Ug(e, r.shape), a && e.restore();
	}
	return !0;
}
function Gg(e, t, n, r) {
	let i = e.fill;
	if (i instanceof mm) {
		i.buildGradient();
		let a = i.texture;
		if (a) {
			let o = Ve.getTintedPattern(a, t), s = n ? Rg.copyFrom(n).scale(a.source.pixelWidth, a.source.pixelHeight) : Rg.copyFrom(i.transform);
			return r && !e.textureSpace && s.append(r), Ve.applyPatternTransform(o, s), o;
		}
	}
	if (i instanceof Th) {
		let e = Ve.getTintedPattern(i.texture, t);
		return Ve.applyPatternTransform(e, i.transform, !1), e;
	}
	let a = e.texture;
	if (a && a !== o.WHITE) {
		if (!a.source.resource) return Pg;
		let r = Ve.getTintedPattern(a, t), i = e.matrix;
		if (n) {
			let { resolution: e } = a.source;
			if (i = Rg.copyFrom(n), a.rotate) {
				let { uvs: t, orig: n } = a;
				i.prepend(zg.set(t.x1 - t.x0, t.y1 - t.y0, t.x3 - t.x0, t.y3 - t.y0, t.x0, t.y0).invert()).scale(n.width * e, n.height * e);
			} else i.scale(a.source.pixelWidth, a.source.pixelHeight).translate(-a.frame.x * e, -a.frame.y * e);
		}
		return Ve.applyPatternTransform(r, i), r;
	}
	return Vg(t);
}
var Kg = class {
	constructor() {
		this.shader = null;
	}
	contextChange(e) {}
	execute(e, t) {
		let n = e.renderer, r = n.canvasContext, i = r.activeContext, a = t.groupTransform, s = n.globalUniforms.globalUniformData?.worldColor ?? 4294967295, c = t.groupColorAlpha, l = (s >>> 24 & 255) / 255, u = (c >>> 24 & 255) / 255, d = n.filter?.alphaMultiplier ?? 1, f = l * u * d;
		if (f <= 0) return;
		let p = s & 16777215, m = c & 16777215, h = D(E(m, p)), g = n._roundPixels | t._roundPixels;
		i.save(), r.setContextTransform(a, g === 1), r.setBlendMode(t.groupBlendMode);
		let _ = t.context.instructions;
		for (let e = 0; e < _.length; e++) {
			let t = _[e];
			if (t.action === "texture") {
				let e = t.data, n = e.image, o = n ? Ve.getCanvasSource(n) : null;
				if (!o) continue;
				let s = e.alpha * f;
				if (s <= 0) continue;
				let c = E(e.style, h);
				i.globalAlpha = s;
				let l = o;
				c !== 16777215 && (l = Ve.getTintedCanvas({ texture: n }, c));
				let u = n.frame, d = n.source._resolution ?? n.source.resolution ?? 1, p = u.x * d, m = u.y * d, _ = u.width * d, v = u.height * d;
				l !== o && (p = 0, m = 0);
				let y = e.transform, b = y && !y.isIdentity(), S = n.rotate;
				b || S ? (Fg.copyFrom(a), b && Fg.append(y), S && x.matrixAppendRotationInv(Fg, S, e.dx, e.dy, e.dw, e.dh), r.setContextTransform(Fg, g === 1)) : r.setContextTransform(a, g === 1), i.drawImage(l, p, m, l === o ? _ : l.width, l === o ? v : l.height, S ? 0 : e.dx, S ? 0 : e.dy, e.dw, e.dh), (b || S) && r.setContextTransform(a, g === 1);
				continue;
			}
			let n = t.data, s = n?.path?.shapePath;
			if (!s?.shapePrimitives?.length) continue;
			let c = n.style, l = E(c.color, h), u = c.alpha * f;
			if (u <= 0) continue;
			let d = t.action === "stroke";
			if (i.globalAlpha = u, d) {
				let e = c;
				i.lineWidth = e.width, i.lineCap = e.cap, i.lineJoin = e.join, i.miterLimit = e.miterLimit;
			}
			let p = s.shapePrimitives;
			if (!d && n.hole?.shapePath?.shapePrimitives?.length) {
				let e = p[p.length - 1];
				e.holes = n.hole.shapePath.shapePrimitives;
			}
			for (let e = 0; e < p.length; e++) {
				let t = p[e];
				if (!t?.shape) continue;
				let n = t.transform, r = n && !n.isIdentity(), s = c.texture && c.texture !== o.WHITE, u = c.textureSpace === "global" ? n : null, f = Gg(c, l, s ? xm(Ig, c, t.shape, u) : null, r ? Lg.copyFrom(a).append(n) : a);
				if (r && (i.save(), i.transform(n.a, n.b, n.c, n.d, n.tx, n.ty)), d) {
					let e = c;
					if (e.alignment !== .5 && !e.pixelLine) {
						let n = [], r = [], a = [];
						Sm[t.shape.type]?.build(t.shape, n) ? (am(n, e, !1, t.shape.closePath ?? !0, r, a), i.fillStyle = f, Bg(i, r, a)) : (i.strokeStyle = f, i.beginPath(), Ug(i, t.shape), i.stroke());
					} else i.strokeStyle = f, i.beginPath(), Ug(i, t.shape), i.stroke();
				} else i.fillStyle = f, i.beginPath(), Ug(i, t.shape), Wg(i, t.holes) ? i.fill("evenodd") : i.fill();
				r && i.restore();
			}
		}
		i.restore();
	}
	destroy() {
		this.shader = null;
	}
};
Kg.extension = {
	type: [T.CanvasPipesAdaptor],
	name: "graphics"
};
// node_modules/pixi.js/lib/rendering/renderers/canvas/renderTarget/CanvasRenderTargetAdaptor.mjs
var qg = class {
	init(e, t) {
		this._renderer = e, this._renderTargetSystem = t;
	}
	initGpuRenderTarget(e) {
		let t = e.colorTexture, { canvas: n, context: r } = this._ensureCanvas(t);
		return {
			canvas: n,
			context: r,
			width: n.width,
			height: n.height
		};
	}
	resizeGpuRenderTarget(e) {
		let t = e.colorTexture, { canvas: n } = this._ensureCanvas(t);
		n.width = e.pixelWidth, n.height = e.pixelHeight;
	}
	startRenderPass(e, t, n, r) {
		let i = this._renderTargetSystem.getGpuRenderTarget(e);
		this._renderer.canvasContext.activeContext = i.context, this._renderer.canvasContext.activeResolution = e.resolution, t && this.clear(e, t, n, r);
	}
	clear(e, n, r, i) {
		let a = this._renderTargetSystem.getGpuRenderTarget(e).context, o = i || {
			x: 0,
			y: 0,
			width: e.pixelWidth,
			height: e.pixelHeight
		};
		if (a.setTransform(1, 0, 0, 1, 0, 0), a.clearRect(o.x, o.y, o.width, o.height), r) {
			let e = t.shared.setValue(r);
			e.alpha > 0 && (a.globalAlpha = e.alpha, a.fillStyle = e.toHex(), a.fillRect(o.x, o.y, o.width, o.height), a.globalAlpha = 1);
		}
	}
	finishRenderPass() {}
	copyToTexture(e, t, n, r, i) {
		let a = this._renderTargetSystem.getGpuRenderTarget(e).canvas, o = t.source, { context: s } = this._ensureCanvas(o), c = i?.x ?? 0, l = i?.y ?? 0;
		return s.drawImage(a, n.x, n.y, r.width, r.height, c, l, r.width, r.height), o.update(), t;
	}
	copyDepthTexture(e, t, n, r, i) {
		R("[CanvasRenderTargetAdaptor] copyDepthTexture is not supported in the canvas renderer");
	}
	destroyGpuRenderTarget(e) {}
	_ensureCanvas(e) {
		let t = e.resource;
		t && v.test(t) || (t = oe.get().createCanvas(e.pixelWidth, e.pixelHeight), e.resource = t), (t.width !== e.pixelWidth || t.height !== e.pixelHeight) && (t.width = e.pixelWidth, t.height = e.pixelHeight);
		let n = t.getContext("2d");
		return {
			canvas: t,
			context: n
		};
	}
}, Jg = class extends Me {
	constructor(e) {
		super(e), this.adaptor = new qg(), this.adaptor.init(e, this);
	}
};
Jg.extension = {
	type: [T.CanvasSystem],
	name: "renderTarget"
};
// node_modules/pixi.js/lib/rendering/renderers/canvas/texture/CanvasTextureSystem.mjs
var Yg = class {
	constructor(e) {}
	init() {}
	initSource(e) {}
	generateCanvas(e) {
		let t = oe.get().createCanvas(), n = t.getContext("2d"), r = Ve.getCanvasSource(e);
		if (!r) return t;
		let i = e.frame, a = e.source._resolution ?? e.source.resolution ?? 1, o = i.x * a, s = i.y * a, c = i.width * a, l = i.height * a;
		return t.width = Math.ceil(c), t.height = Math.ceil(l), n.drawImage(r, o, s, c, l, 0, 0, c, l), t;
	}
	getPixels(e) {
		let t = this.generateCanvas(e);
		return {
			pixels: t.getContext("2d", { willReadFrequently: !0 }).getImageData(0, 0, t.width, t.height).data,
			width: t.width,
			height: t.height
		};
	}
	destroy() {}
};
Yg.extension = {
	type: [T.CanvasSystem],
	name: "texture"
};
// node_modules/pixi.js/lib/rendering/renderers/canvas/CanvasRenderer.mjs
var Xg = /* @__PURE__ */ N({ CanvasRenderer: () => i_ }), Zg = [
	...Ae,
	Mg,
	Ng,
	Yg,
	Jg
], Qg = [
	ge,
	Ne,
	Oe,
	je,
	Te,
	kg,
	wg,
	ve
], $g = [bg, Kg], e_ = [], t_ = [], n_ = [], r_ = [];
_.handleByNamedList(T.CanvasSystem, e_), _.handleByNamedList(T.CanvasPipes, t_), _.handleByNamedList(T.CanvasPipesAdaptor, n_), _.handleByNamedList(T.CanvasLoader, r_), _.add(...Zg, ...Qg, ...$g);
var i_ = class extends fe {
	constructor() {
		let e = {
			name: "canvas",
			type: ie.CANVAS,
			systems: e_,
			renderPipes: t_,
			renderPipeAdaptors: n_,
			loaders: r_
		};
		super(e);
	}
}, a_ = /* @__PURE__ */ ((e) => (e[e.ELEMENT_ARRAY_BUFFER = 34963] = "ELEMENT_ARRAY_BUFFER", e[e.ARRAY_BUFFER = 34962] = "ARRAY_BUFFER", e[e.UNIFORM_BUFFER = 35345] = "UNIFORM_BUFFER", e))(a_ || {}), o_ = class {
	constructor(e, t) {
		this.buffer = e || null, this.updateID = -1, this.byteLength = -1, this.type = t;
	}
	destroy() {
		this.buffer = null, this.updateID = -1, this.byteLength = -1, this.type = -1;
	}
}, s_ = class {
	constructor(e) {
		this._boundBuffers = [], this._boundOffsets = [], this._boundSizes = [], this._renderer = e, this._managedBuffers = new be({
			renderer: e,
			type: "resource",
			onUnload: this.onBufferUnload.bind(this),
			name: "glBuffer"
		});
	}
	destroy() {
		this._managedBuffers.destroy(), this._renderer = null, this._gl = null, this._boundBuffers.length = 0;
	}
	contextChange() {
		this._gl = this._renderer.gl, this.destroyAll(!0), this._boundBuffers.length = 0;
	}
	getGlBuffer(e) {
		return e._gcLastUsed = this._renderer.gc.now, e._gpuData[this._renderer.uid] || this.createGLBuffer(e);
	}
	bind(e) {
		let { _gl: t } = this, n = this.getGlBuffer(e);
		t.bindBuffer(n.type, n.buffer);
	}
	bindBufferBase(e, t) {
		(this._boundBuffers[t] !== e || this._boundSizes[t] !== -1) && (this._boundBuffers[t] = e, this._boundOffsets[t] = 0, this._boundSizes[t] = -1, this._gl.bindBufferBase(this._gl.UNIFORM_BUFFER, t, e.buffer));
	}
	bindBufferRange(e, t = 0, n = 0, r) {
		r ??= e.byteLength - n, (this._boundBuffers[t] !== e || this._boundOffsets[t] !== n || this._boundSizes[t] !== r) && (this._boundBuffers[t] = e, this._boundOffsets[t] = n, this._boundSizes[t] = r, this._gl.bindBufferRange(this._gl.UNIFORM_BUFFER, t, e.buffer, n, r));
	}
	updateBuffer(e) {
		let t = this.getGlBuffer(e);
		return this._upload(e, t, t.type), t;
	}
	_upload(e, t, n) {
		let { _gl: r } = this;
		if (e._updateID === t.updateID) return;
		t.updateID = e._updateID, r.bindBuffer(n, t.buffer);
		let i = e.data, a = e.descriptor.usage & w.STATIC ? r.STATIC_DRAW : r.DYNAMIC_DRAW;
		if (i) {
			if (t.byteLength >= i.byteLength) {
				let t = e._updateOffset / i.BYTES_PER_ELEMENT, a = (e._updateSize || i.byteLength) / i.BYTES_PER_ELEMENT;
				this._renderer.context.webGLVersion === 2 ? r.bufferSubData(n, e._updateOffset, i, t, a) : r.bufferSubData(n, e._updateOffset, a === i.length ? i : i.subarray(t, t + a));
			} else t.byteLength = i.byteLength, r.bufferData(n, i, a);
		} else t.byteLength = e.descriptor.size, r.bufferData(n, t.byteLength, a);
	}
	destroyAll(e = !1) {
		this._managedBuffers.removeAll(e);
	}
	onBufferUnload(e, t = !1) {
		e.off("update", this.updateBuffer, this), e.off("update", this._updateIndexBuffer, this);
		let n = e._gpuData[this._renderer.uid];
		n && (t || this._gl.deleteBuffer(n.buffer));
	}
	createGLBuffer(e) {
		let { _gl: t } = this, n = a_.ARRAY_BUFFER;
		e.descriptor.usage & w.INDEX ? n = a_.ELEMENT_ARRAY_BUFFER : e.descriptor.usage & w.UNIFORM && (n = a_.UNIFORM_BUFFER);
		let r = new o_(t.createBuffer(), n);
		return e._gpuData[this._renderer.uid] = r, this._managedBuffers.add(e) && (n === a_.ELEMENT_ARRAY_BUFFER ? e.on("update", this._updateIndexBuffer, this) : e.on("update", this.updateBuffer, this)), r;
	}
	_updateIndexBuffer(e) {
		let t = this.getGlBuffer(e);
		t.byteLength < 0 || (this._renderer.context.webGLVersion === 2 ? this._upload(e, t, this._gl.COPY_WRITE_BUFFER) : (this._renderer.geometry._activeVao && this._renderer.geometry.resetState(), this._upload(e, t, t.type)));
	}
	resetState() {
		this._boundBuffers.length = 0;
	}
};
s_.extension = {
	type: [T.WebGLSystem],
	name: "buffer"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/context/GlContextSystem.mjs
var c_ = class e {
	constructor(e) {
		this.supports = {
			uint32Indices: !0,
			uniformBufferObject: !0,
			vertexArrayObject: !0,
			srgbTextures: !0,
			nonPowOf2wrapping: !0,
			msaa: !0,
			nonPowOf2mipmaps: !0
		}, this._renderer = e, this.extensions = /* @__PURE__ */ Object.create(null), this.handleContextLost = this.handleContextLost.bind(this), this.handleContextRestored = this.handleContextRestored.bind(this);
	}
	get isLost() {
		return !this.gl || this.gl.isContextLost();
	}
	contextChange(e) {
		this.gl = e, this._renderer.gl = e;
	}
	init(t) {
		t = {
			...e.defaultOptions,
			...t
		};
		let n = this.multiView = t.multiView;
		if (t.context && n && (R("Renderer created with both a context and multiview enabled. Disabling multiView as both cannot work together."), n = !1), this.canvas = n ? oe.get().createCanvas(this._renderer.canvas.width, this._renderer.canvas.height) : this._renderer.view.canvas, t.context) this.initFromContext(t.context);
		else {
			let e = this._renderer.background.alpha < 1, n = t.premultipliedAlpha ?? !0, r = t.antialias && !this._renderer.backBuffer.useBackBuffer;
			this.createContext(t.preferWebGLVersion, {
				alpha: e,
				premultipliedAlpha: n,
				antialias: r,
				stencil: !0,
				preserveDrawingBuffer: t.preserveDrawingBuffer,
				powerPreference: t.powerPreference ?? "default"
			});
		}
	}
	ensureCanvasSize(e) {
		if (!this.multiView) {
			e !== this.canvas && R("multiView is disabled, but targetCanvas is not the main canvas");
			return;
		}
		let { canvas: t } = this;
		(t.width < e.width || t.height < e.height) && (t.width = Math.max(e.width, e.width), t.height = Math.max(e.height, e.height));
	}
	initFromContext(e) {
		this.gl = e, this.webGLVersion = e instanceof oe.get().getWebGLRenderingContext() ? 1 : 2, this.getExtensions(), this.validateContext(e), this._renderer.runners.contextChange.emit(e);
		let t = this._renderer.view.canvas;
		t.addEventListener("webglcontextlost", this.handleContextLost, !1), t.addEventListener("webglcontextrestored", this.handleContextRestored, !1);
	}
	createContext(e, t) {
		let n, r = this.canvas;
		if (e === 2 && (n = r.getContext("webgl2", t)), !n && (n = r.getContext("webgl", t), !n)) throw Error("This browser does not support WebGL. Try using the canvas renderer");
		this.gl = n, this.initFromContext(this.gl);
	}
	getExtensions() {
		let { gl: e } = this, t = {
			anisotropicFiltering: e.getExtension("EXT_texture_filter_anisotropic"),
			floatTextureLinear: e.getExtension("OES_texture_float_linear"),
			s3tc: e.getExtension("WEBGL_compressed_texture_s3tc"),
			s3tc_sRGB: e.getExtension("WEBGL_compressed_texture_s3tc_srgb"),
			etc: e.getExtension("WEBGL_compressed_texture_etc"),
			etc1: e.getExtension("WEBGL_compressed_texture_etc1"),
			pvrtc: e.getExtension("WEBGL_compressed_texture_pvrtc") || e.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc"),
			atc: e.getExtension("WEBGL_compressed_texture_atc"),
			astc: e.getExtension("WEBGL_compressed_texture_astc"),
			bptc: e.getExtension("EXT_texture_compression_bptc"),
			rgtc: e.getExtension("EXT_texture_compression_rgtc"),
			loseContext: e.getExtension("WEBGL_lose_context")
		};
		if (this.webGLVersion === 1) this.extensions = {
			...t,
			drawBuffers: e.getExtension("WEBGL_draw_buffers"),
			depthTexture: e.getExtension("WEBGL_depth_texture"),
			vertexArrayObject: e.getExtension("OES_vertex_array_object") || e.getExtension("MOZ_OES_vertex_array_object") || e.getExtension("WEBKIT_OES_vertex_array_object"),
			uint32ElementIndex: e.getExtension("OES_element_index_uint"),
			floatTexture: e.getExtension("OES_texture_float"),
			floatTextureLinear: e.getExtension("OES_texture_float_linear"),
			textureHalfFloat: e.getExtension("OES_texture_half_float"),
			textureHalfFloatLinear: e.getExtension("OES_texture_half_float_linear"),
			vertexAttribDivisorANGLE: e.getExtension("ANGLE_instanced_arrays"),
			srgb: e.getExtension("EXT_sRGB")
		};
		else {
			this.extensions = {
				...t,
				colorBufferFloat: e.getExtension("EXT_color_buffer_float")
			};
			let n = e.getExtension("WEBGL_provoking_vertex");
			n && n.provokingVertexWEBGL(n.FIRST_VERTEX_CONVENTION_WEBGL);
		}
	}
	handleContextLost(e) {
		e.preventDefault(), this._contextLossForced && (this._contextLossForced = !1, setTimeout(() => {
			this.gl.isContextLost() && this.extensions.loseContext?.restoreContext();
		}, 0));
	}
	handleContextRestored() {
		this.getExtensions(), this._renderer.runners.contextChange.emit(this.gl);
	}
	destroy() {
		let e = this._renderer.view.canvas;
		this._renderer = null, e.removeEventListener("webglcontextlost", this.handleContextLost), e.removeEventListener("webglcontextrestored", this.handleContextRestored), this.gl.useProgram(null), this.extensions.loseContext?.loseContext();
	}
	forceContextLoss() {
		this.extensions.loseContext?.loseContext(), this._contextLossForced = !0;
	}
	validateContext(e) {
		let t = e.getContextAttributes();
		t && !t.stencil && R("Provided WebGL context does not have a stencil buffer, masks may not render correctly");
		let n = this.supports, r = this.webGLVersion === 2, i = this.extensions;
		n.uint32Indices = r || !!i.uint32ElementIndex, n.uniformBufferObject = r, n.vertexArrayObject = r || !!i.vertexArrayObject, n.srgbTextures = r || !!i.srgb, n.nonPowOf2wrapping = r, n.nonPowOf2mipmaps = r, n.msaa = r, n.uint32Indices || R("Provided WebGL context does not support 32 index buffer, large scenes may not render correctly");
	}
};
c_.extension = {
	type: [T.WebGLSystem],
	name: "context"
}, c_.defaultOptions = {
	context: null,
	premultipliedAlpha: !0,
	preserveDrawingBuffer: !1,
	powerPreference: void 0,
	preferWebGLVersion: 2,
	multiView: !1
};
var l_ = c_, u_ = /* @__PURE__ */ ((e) => (e[e.RGBA = 6408] = "RGBA", e[e.RGB = 6407] = "RGB", e[e.RG = 33319] = "RG", e[e.RED = 6403] = "RED", e[e.RGBA_INTEGER = 36249] = "RGBA_INTEGER", e[e.RGB_INTEGER = 36248] = "RGB_INTEGER", e[e.RG_INTEGER = 33320] = "RG_INTEGER", e[e.RED_INTEGER = 36244] = "RED_INTEGER", e[e.ALPHA = 6406] = "ALPHA", e[e.LUMINANCE = 6409] = "LUMINANCE", e[e.LUMINANCE_ALPHA = 6410] = "LUMINANCE_ALPHA", e[e.DEPTH_COMPONENT = 6402] = "DEPTH_COMPONENT", e[e.DEPTH_STENCIL = 34041] = "DEPTH_STENCIL", e))(u_ || {}), d_ = /* @__PURE__ */ ((e) => (e[e.TEXTURE_2D = 3553] = "TEXTURE_2D", e[e.TEXTURE_CUBE_MAP = 34067] = "TEXTURE_CUBE_MAP", e[e.TEXTURE_2D_ARRAY = 35866] = "TEXTURE_2D_ARRAY", e[e.TEXTURE_3D = 32879] = "TEXTURE_3D", e[e.TEXTURE_CUBE_MAP_POSITIVE_X = 34069] = "TEXTURE_CUBE_MAP_POSITIVE_X", e[e.TEXTURE_CUBE_MAP_NEGATIVE_X = 34070] = "TEXTURE_CUBE_MAP_NEGATIVE_X", e[e.TEXTURE_CUBE_MAP_POSITIVE_Y = 34071] = "TEXTURE_CUBE_MAP_POSITIVE_Y", e[e.TEXTURE_CUBE_MAP_NEGATIVE_Y = 34072] = "TEXTURE_CUBE_MAP_NEGATIVE_Y", e[e.TEXTURE_CUBE_MAP_POSITIVE_Z = 34073] = "TEXTURE_CUBE_MAP_POSITIVE_Z", e[e.TEXTURE_CUBE_MAP_NEGATIVE_Z = 34074] = "TEXTURE_CUBE_MAP_NEGATIVE_Z", e))(d_ || {}), $ = /* @__PURE__ */ ((e) => (e[e.UNSIGNED_BYTE = 5121] = "UNSIGNED_BYTE", e[e.UNSIGNED_SHORT = 5123] = "UNSIGNED_SHORT", e[e.UNSIGNED_SHORT_5_6_5 = 33635] = "UNSIGNED_SHORT_5_6_5", e[e.UNSIGNED_SHORT_4_4_4_4 = 32819] = "UNSIGNED_SHORT_4_4_4_4", e[e.UNSIGNED_SHORT_5_5_5_1 = 32820] = "UNSIGNED_SHORT_5_5_5_1", e[e.UNSIGNED_INT = 5125] = "UNSIGNED_INT", e[e.UNSIGNED_INT_10F_11F_11F_REV = 35899] = "UNSIGNED_INT_10F_11F_11F_REV", e[e.UNSIGNED_INT_2_10_10_10_REV = 33640] = "UNSIGNED_INT_2_10_10_10_REV", e[e.UNSIGNED_INT_24_8 = 34042] = "UNSIGNED_INT_24_8", e[e.UNSIGNED_INT_5_9_9_9_REV = 35902] = "UNSIGNED_INT_5_9_9_9_REV", e[e.BYTE = 5120] = "BYTE", e[e.SHORT = 5122] = "SHORT", e[e.INT = 5124] = "INT", e[e.FLOAT = 5126] = "FLOAT", e[e.FLOAT_32_UNSIGNED_INT_24_8_REV = 36269] = "FLOAT_32_UNSIGNED_INT_24_8_REV", e[e.HALF_FLOAT = 36193] = "HALF_FLOAT", e))($ || {}), f_ = {
	uint8x2: $.UNSIGNED_BYTE,
	uint8x4: $.UNSIGNED_BYTE,
	sint8x2: $.BYTE,
	sint8x4: $.BYTE,
	unorm8x2: $.UNSIGNED_BYTE,
	unorm8x4: $.UNSIGNED_BYTE,
	snorm8x2: $.BYTE,
	snorm8x4: $.BYTE,
	uint16x2: $.UNSIGNED_SHORT,
	uint16x4: $.UNSIGNED_SHORT,
	sint16x2: $.SHORT,
	sint16x4: $.SHORT,
	unorm16x2: $.UNSIGNED_SHORT,
	unorm16x4: $.UNSIGNED_SHORT,
	snorm16x2: $.SHORT,
	snorm16x4: $.SHORT,
	float16x2: $.HALF_FLOAT,
	float16x4: $.HALF_FLOAT,
	float32: $.FLOAT,
	float32x2: $.FLOAT,
	float32x3: $.FLOAT,
	float32x4: $.FLOAT,
	uint32: $.UNSIGNED_INT,
	uint32x2: $.UNSIGNED_INT,
	uint32x3: $.UNSIGNED_INT,
	uint32x4: $.UNSIGNED_INT,
	sint32: $.INT,
	sint32x2: $.INT,
	sint32x3: $.INT,
	sint32x4: $.INT
};
function p_(e) {
	return f_[e] ?? f_.float32;
}
// node_modules/pixi.js/lib/rendering/renderers/gl/geometry/GlGeometrySystem.mjs
var m_ = {
	"point-list": 0,
	"line-list": 1,
	"line-strip": 3,
	"triangle-list": 4,
	"triangle-strip": 5
}, h_ = class {
	constructor() {
		this.vaoCache = /* @__PURE__ */ Object.create(null);
	}
	destroy() {
		this.vaoCache = /* @__PURE__ */ Object.create(null);
	}
}, g_ = class {
	constructor(e) {
		this._renderer = e, this._activeGeometry = null, this._activeVao = null, this.hasVao = !0, this.hasInstance = !0, this._managedGeometries = new be({
			renderer: e,
			type: "resource",
			onUnload: this.onGeometryUnload.bind(this),
			name: "glGeometry"
		});
	}
	contextChange() {
		let e = this.gl = this._renderer.gl;
		if (!this._renderer.context.supports.vertexArrayObject) throw Error("[PixiJS] Vertex Array Objects are not supported on this device");
		this.destroyAll(!0);
		let t = this._renderer.context.extensions.vertexArrayObject;
		t && (e.createVertexArray = () => t.createVertexArrayOES(), e.bindVertexArray = (e) => t.bindVertexArrayOES(e), e.deleteVertexArray = (e) => t.deleteVertexArrayOES(e));
		let n = this._renderer.context.extensions.vertexAttribDivisorANGLE;
		n && (e.drawArraysInstanced = (e, t, r, i) => {
			n.drawArraysInstancedANGLE(e, t, r, i);
		}, e.drawElementsInstanced = (e, t, r, i, a) => {
			n.drawElementsInstancedANGLE(e, t, r, i, a);
		}, e.vertexAttribDivisor = (e, t) => n.vertexAttribDivisorANGLE(e, t)), this._activeGeometry = null, this._activeVao = null;
	}
	bind(e, t) {
		let n = this.gl;
		this._activeGeometry = e;
		let r = this.getVao(e, t);
		this._activeVao !== r && (this._activeVao = r, n.bindVertexArray(r)), this.updateBuffers();
	}
	resetState() {
		this.unbind();
	}
	updateBuffers() {
		let e = this._activeGeometry, t = this._renderer.buffer;
		for (let n = 0; n < e.buffers.length; n++) {
			let r = e.buffers[n];
			t.updateBuffer(r);
		}
		e._gcLastUsed = this._renderer.gc.now;
	}
	checkCompatibility(e, t) {
		let n = e.attributes, r = t._attributeData;
		for (let e in r) if (!n[e]) throw Error(`shader and geometry incompatible, geometry missing the "${e}" attribute`);
	}
	getSignature(e, t) {
		let n = e.attributes, r = t._attributeData, i = ["g", e.uid];
		for (let e in n) r[e] && i.push(e, r[e].location);
		return i.join("-");
	}
	getVao(e, t) {
		return e._gpuData[this._renderer.uid]?.vaoCache[t._key] || this.initGeometryVao(e, t);
	}
	initGeometryVao(e, t, n = !0) {
		let r = this._renderer.gl, i = this._renderer.buffer;
		this._renderer.shader._getProgramData(t), this.checkCompatibility(e, t);
		let a = this.getSignature(e, t), o = e._gpuData[this._renderer.uid];
		o || (o = new h_(), e._gpuData[this._renderer.uid] = o, this._managedGeometries.add(e));
		let s = o.vaoCache, c = s[a];
		if (c) return s[t._key] = c, c;
		qe(e, t._attributeData);
		let l = e.buffers;
		c = r.createVertexArray(), r.bindVertexArray(c);
		for (let e = 0; e < l.length; e++) {
			let t = l[e];
			i.bind(t);
		}
		return this.activateVao(e, t), s[t._key] = c, s[a] = c, r.bindVertexArray(null), c;
	}
	onGeometryUnload(e, t = !1) {
		let n = e._gpuData[this._renderer.uid];
		if (!n) return;
		let r = n.vaoCache;
		if (!t) for (let e in r) this._activeVao === r[e] && this.resetState(), this.gl.deleteVertexArray(r[e]);
	}
	destroyAll(e = !1) {
		this._managedGeometries.removeAll(e);
	}
	activateVao(e, t) {
		let n = this._renderer.gl, r = this._renderer.buffer, i = e.attributes;
		e.indexBuffer && r.bind(e.indexBuffer);
		let a = null;
		for (let e in i) {
			let o = i[e], s = o.buffer, c = r.getGlBuffer(s), l = t._attributeData[e];
			if (l) {
				a !== c && (r.bind(s), a = c);
				let e = l.location;
				n.enableVertexAttribArray(e);
				let t = k(o.format), i = p_(o.format);
				if (l.format?.substring(1, 4) === "int" ? n.vertexAttribIPointer(e, t.size, i, o.stride, o.offset) : n.vertexAttribPointer(e, t.size, i, t.normalised, o.stride, o.offset), o.instance) {
					if (this.hasInstance) {
						let t = o.divisor ?? 1;
						n.vertexAttribDivisor(e, t);
					} else throw Error("geometry error, GPU Instancing is not supported on this device");
				}
			}
		}
	}
	draw(e, t, n, r) {
		let { gl: i } = this._renderer, a = this._activeGeometry, o = m_[e || a.topology];
		if (r ??= a.instanceCount, a.indexBuffer) {
			let e = a.indexBuffer.data.BYTES_PER_ELEMENT, s = e === 2 ? i.UNSIGNED_SHORT : i.UNSIGNED_INT, c = t || a.indexCount || a.indexBuffer.data.length, l = (n || 0) * e;
			r === 1 ? i.drawElements(o, c, s, l) : i.drawElementsInstanced(o, c, s, l, r);
		} else r === 1 ? i.drawArrays(o, n || 0, t || a.vertexCount) : i.drawArraysInstanced(o, n || 0, t || a.vertexCount, r);
		return this;
	}
	unbind() {
		this.gl.bindVertexArray(null), this._activeVao = null, this._activeGeometry = null;
	}
	destroy() {
		this._managedGeometries.destroy(), this._renderer = null, this.gl = null, this._activeVao = null, this._activeGeometry = null;
	}
};
g_.extension = {
	type: [T.WebGLSystem],
	name: "geometry"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/GlBackBufferSystem.mjs
var __ = new A({ attributes: { aPosition: [
	-1,
	-1,
	3,
	-1,
	-1,
	3
] } }), v_ = class e {
	constructor(e) {
		this.useBackBuffer = !1, this._useBackBufferThisRender = !1, this._renderer = e;
	}
	init(t = {}) {
		let { useBackBuffer: n, antialias: r } = {
			...e.defaultOptions,
			...t
		};
		this.useBackBuffer = n, this._antialias = r, this._renderer.context.supports.msaa || (R("antialiasing, is not supported on when using the back buffer"), this._antialias = !1), this._state = ne.for2d();
		let i = new C({
			vertex: "\n                attribute vec2 aPosition;\n                out vec2 vUv;\n\n                void main() {\n                    gl_Position = vec4(aPosition, 0.0, 1.0);\n\n                    vUv = (aPosition + 1.0) / 2.0;\n\n                    // flip dem UVs\n                    vUv.y = 1.0 - vUv.y;\n                }",
			fragment: "\n                in vec2 vUv;\n                out vec4 finalColor;\n\n                uniform sampler2D uTexture;\n\n                void main() {\n                    finalColor = texture(uTexture, vUv);\n                }",
			name: "big-triangle"
		});
		this._bigTriangleShader = new y({
			glProgram: i,
			resources: { uTexture: o.WHITE.source }
		});
	}
	renderStart(e) {
		let t = this._renderer.renderTarget.getRenderTarget(e.target);
		if (this._useBackBufferThisRender = this.useBackBuffer && !!t.isRoot, this._useBackBufferThisRender) {
			let t = this._renderer.renderTarget.getRenderTarget(e.target);
			this._targetTexture = t.colorTexture, e.target = this._getBackBufferTexture(t.colorTexture);
		}
	}
	renderEnd() {
		this._presentBackBuffer();
	}
	_presentBackBuffer() {
		let e = this._renderer;
		e.renderTarget.finishRenderPass(), this._useBackBufferThisRender && (e.renderTarget.bind({
			target: this._targetTexture,
			clear: !1
		}), this._bigTriangleShader.resources.uTexture = this._backBufferTexture.source, e.encoder.draw({
			geometry: __,
			shader: this._bigTriangleShader,
			state: this._state
		}));
	}
	_getBackBufferTexture(e) {
		return this._backBufferTexture = this._backBufferTexture || new o({ source: new a({
			width: e.width,
			height: e.height,
			resolution: e._resolution,
			antialias: this._antialias
		}) }), this._backBufferTexture.source.resize(e.width, e.height, e._resolution), this._backBufferTexture;
	}
	destroy() {
		this._backBufferTexture &&= (this._backBufferTexture.destroy(), null);
	}
};
v_.extension = {
	type: [T.WebGLSystem],
	name: "backBuffer",
	priority: 1
}, v_.defaultOptions = { useBackBuffer: !1 };
var y_ = v_, b_ = class {
	constructor(e) {
		this._colorMaskCache = 15, this._renderer = e;
	}
	setMask(e) {
		this._colorMaskCache !== e && (this._colorMaskCache = e, this._renderer.gl.colorMask(!!(e & 8), !!(e & 4), !!(e & 2), !!(e & 1)));
	}
};
b_.extension = {
	type: [T.WebGLSystem],
	name: "colorMask"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/GlEncoderSystem.mjs
var x_ = class {
	constructor(e) {
		this.commandFinished = Promise.resolve(), this._renderer = e;
	}
	setGeometry(e, t) {
		this._renderer.geometry.bind(e, t.glProgram);
	}
	finishRenderPass() {}
	draw(e) {
		let t = this._renderer, { geometry: n, shader: r, state: i, skipSync: a, topology: o, size: s, start: c, instanceCount: l } = e;
		t.shader.bind(r, a), t.geometry.bind(n, t.shader._activeProgram), i && t.state.set(i), t.geometry.draw(o, s, c, l ?? n.instanceCount);
	}
	destroy() {
		this._renderer = null;
	}
};
x_.extension = {
	type: [T.WebGLSystem],
	name: "encoder"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/GlLimitsSystem.mjs
var S_ = class {
	constructor(e) {
		this._renderer = e;
	}
	contextChange() {
		let e = this._renderer.gl;
		this.maxTextures = e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS), this.maxBatchableTextures = le(this.maxTextures, e);
		let t = this._renderer.context.webGLVersion === 2;
		this.maxUniformBindings = t ? e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS) : 0, this.minUniformBufferOffsetAlignment = t ? e.getParameter(e.UNIFORM_BUFFER_OFFSET_ALIGNMENT) : 0;
	}
	destroy() {}
};
S_.extension = {
	type: [T.WebGLSystem],
	name: "limits"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/GlRenderTarget.mjs
var C_ = class {
	constructor() {
		this.width = -1, this.height = -1, this.msaa = !1, this._attachedMipLevel = 0, this._attachedLayer = 0, this._drawBuffersMask = -1, this._attachedDepthStencilRenderBuffer = null, this.stencilMode = me.DISABLED, this.stencilReference = 0, this.maskStackIndex = 0;
	}
}, w_ = class {
	constructor(e) {
		this._stencilCache = {
			enabled: !1,
			stencilReference: 0,
			stencilMode: me.NONE
		}, this._renderer = e, e.renderTarget.onRenderTargetChange.add(this);
	}
	contextChange(e) {
		this._gl = e, this._comparisonFuncMapping = {
			always: e.ALWAYS,
			never: e.NEVER,
			equal: e.EQUAL,
			"not-equal": e.NOTEQUAL,
			less: e.LESS,
			"less-equal": e.LEQUAL,
			greater: e.GREATER,
			"greater-equal": e.GEQUAL
		}, this._stencilOpsMapping = {
			keep: e.KEEP,
			zero: e.ZERO,
			replace: e.REPLACE,
			invert: e.INVERT,
			"increment-clamp": e.INCR,
			"decrement-clamp": e.DECR,
			"increment-wrap": e.INCR_WRAP,
			"decrement-wrap": e.DECR_WRAP
		}, this._activeGpuRenderTarget = null, this.resetState();
	}
	onRenderTargetChange(e) {
		if (this._activeRenderTarget === e) return;
		this._activeRenderTarget = e;
		let t = this._renderer.renderTarget.getGpuRenderTarget(e);
		this._activeGpuRenderTarget = t, this.setStencilMode(t.stencilMode, t.stencilReference);
	}
	resetState() {
		this._stencilCache.enabled = !1, this._stencilCache.stencilMode = me.NONE, this._stencilCache.stencilReference = 0;
	}
	setStencilMode(e, t) {
		let n = this._activeGpuRenderTarget ??= this._renderer.renderTarget.getGpuRenderTarget(this._activeRenderTarget), r = this._gl, i = Ue[e], a = this._stencilCache;
		n.stencilMode = e, n.stencilReference = t, e === me.DISABLED ? this._stencilCache.enabled && (this._stencilCache.enabled = !1, r.disable(r.STENCIL_TEST)) : (this._stencilCache.enabled || (this._stencilCache.enabled = !0, r.enable(r.STENCIL_TEST)), (e !== a.stencilMode || a.stencilReference !== t) && (a.stencilMode = e, a.stencilReference = t, r.stencilFunc(this._comparisonFuncMapping[i.stencilBack.compare], t, 255), r.stencilOp(r.KEEP, r.KEEP, this._stencilOpsMapping[i.stencilBack.passOp])));
	}
	destroy() {
		this._renderer.renderTarget.onRenderTargetChange.remove(this), this._renderer = null, this._gl = null, this._activeRenderTarget = null, this._activeGpuRenderTarget = null;
	}
};
w_.extension = {
	type: [T.WebGLSystem],
	name: "stencil"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/utils/createUboElementsSTD40.mjs
var T_ = {
	f32: 4,
	i32: 4,
	"vec2<f32>": 8,
	"vec3<f32>": 12,
	"vec4<f32>": 16,
	"vec2<i32>": 8,
	"vec3<i32>": 12,
	"vec4<i32>": 16,
	u32: 4,
	"vec2<u32>": 8,
	"vec3<u32>": 12,
	"vec4<u32>": 16,
	"mat2x2<f32>": 32,
	"mat3x3<f32>": 48,
	"mat4x4<f32>": 64
};
function E_(e) {
	let t = e.map((e) => ({
		data: e,
		offset: 0,
		size: 0
	})), n = 0, r = 0;
	for (let e = 0; e < t.length; e++) {
		let i = t[e];
		if (n = T_[i.data.type], !n) throw Error(`Unknown type ${i.data.type}`);
		i.data.size > 1 && (n = Math.max(n, 16) * i.data.size);
		let a = n === 12 ? 16 : n;
		i.size = n;
		let o = r % 16;
		o > 0 && 16 - o < a ? r += (16 - o) % 16 : r += (n - o % n) % n, i.offset = r, r += n;
	}
	return r = Math.ceil(r / 16) * 16, {
		uboElements: t,
		size: r
	};
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/utils/generateArraySyncSTD40.mjs
function D_(e, t) {
	let n = Math.max(T_[e.data.type] / 16, 1), r = e.data.value.length / e.data.size, i = (4 - r % 4) % 4, a = e.data.type.indexOf("i32") >= 0 ? "dataInt32" : "data";
	return `
        v = uv.${e.data.name};
        offset += ${t};

        arrayOffset = offset;

        t = 0;

        for(var i=0; i < ${e.data.size * n}; i++)
        {
            for(var j = 0; j < ${r}; j++)
            {
                ${a}[arrayOffset++] = v[t++];
            }
            ${i === 0 ? "" : `arrayOffset += ${i};`}
        }
    `;
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/utils/createUboSyncSTD40.mjs
function O_(e) {
	return He(e, Qe, D_);
}
// node_modules/pixi.js/lib/rendering/renderers/gl/GlUboSystem.mjs
var k_ = class extends $e {
	constructor() {
		super({
			createUboElements: E_,
			generateUboSync: O_
		});
	}
};
k_.extension = {
	type: [T.WebGLSystem],
	name: "ubo"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/renderTarget/GlRenderTargetAdaptor.mjs
var A_ = class {
	constructor() {
		this._clearColorCache = [
			0,
			0,
			0,
			0
		], this._viewPortCache = new e(), this._boundFramebuffer = void 0, this._canvasMultisampled = !1, this._clearUint = /* @__PURE__ */ new Uint32Array(4), this._clearInt = /* @__PURE__ */ new Int32Array(4);
	}
	init(e, t) {
		this._renderer = e, this._renderTargetSystem = t, e.runners.contextChange.add(this);
	}
	contextChange() {
		this._clearColorCache = [
			0,
			0,
			0,
			0
		], this._viewPortCache = new e(), this._boundFramebuffer = void 0;
		let t = this._renderer.gl;
		this._canvasMultisampled = !!t.getContextAttributes()?.antialias, this._drawBuffersCache = [];
	}
	copyToTexture(e, t, n, r, i) {
		let a = this._renderTargetSystem, o = this._renderer, s = a.getGpuRenderTarget(e), c = o.gl;
		return this.finishRenderPass(e), c.bindFramebuffer(c.FRAMEBUFFER, s.resolveTargetFramebuffer), this._boundFramebuffer = s.resolveTargetFramebuffer, o.texture.bind(t, 0), c.copyTexSubImage2D(c.TEXTURE_2D, 0, i.x, i.y, n.x, n.y, r.width, r.height), t;
	}
	copyDepthTexture(e, t, n, r, i) {
		let a = this._renderTargetSystem, o = this._renderer.gl;
		this.finishRenderPass(e);
		let s = a.getRenderTarget(t), c = a.getGpuRenderTarget(e), l = a.getGpuRenderTarget(s), u = c.framebuffer;
		(c.msaa || e.isRoot && this._canvasMultisampled) && (n.x !== i.x || n.y !== i.y) && (c.resolveTargetFramebuffer ??= o.createFramebuffer(), o.bindFramebuffer(o.FRAMEBUFFER, c.resolveTargetFramebuffer), this._attachDepthStencilTexture(e, 0, 0), o.bindFramebuffer(o.READ_FRAMEBUFFER, c.framebuffer), o.blitFramebuffer(n.x, n.y, n.x + r.width, n.y + r.height, n.x, n.y, n.x + r.width, n.y + r.height, o.DEPTH_BUFFER_BIT, o.NEAREST), u = c.resolveTargetFramebuffer), o.bindFramebuffer(o.READ_FRAMEBUFFER, u), o.bindFramebuffer(o.DRAW_FRAMEBUFFER, l.framebuffer), this._boundFramebuffer = void 0, o.blitFramebuffer(n.x, n.y, n.x + r.width, n.y + r.height, i.x, i.y, i.x + r.width, i.y + r.height, o.DEPTH_BUFFER_BIT, o.NEAREST);
	}
	startRenderPass(e, t = !0, n, r, i = 0, a = 0) {
		let o = this._renderTargetSystem.getGpuRenderTarget(e);
		if (a !== 0 && this._renderer.context.webGLVersion < 2) throw Error("[RenderTargetSystem] Rendering to array layers requires WebGL2.");
		if (i > 0) {
			if (o.msaa) throw Error("[RenderTargetSystem] Rendering to mip levels is not supported with MSAA render targets.");
			if (this._renderer.context.webGLVersion < 2) throw Error("[RenderTargetSystem] Rendering to mip levels requires WebGL2.");
		}
		e.colorAttachments.forEach((e) => {
			this._renderer.texture.unbind(e.texture);
		});
		let s = this._renderer.gl;
		this.bindFramebuffer(o.framebuffer), !e.isRoot && e.colorAttachments.length > 0 && (o._attachedMipLevel !== i || o._attachedLayer !== a) && (e.colorAttachments.forEach((e, t) => {
			let n = e.texture, r = this._renderer.texture.getGlSource(n);
			if (r.target === s.TEXTURE_2D) {
				if (a !== 0) throw Error("[RenderTargetSystem] layer must be 0 when rendering to 2D textures in WebGL.");
				s.framebufferTexture2D(s.FRAMEBUFFER, s.COLOR_ATTACHMENT0 + t, s.TEXTURE_2D, r.texture, i);
			} else if (r.target === s.TEXTURE_2D_ARRAY || r.target === s.TEXTURE_3D) s.framebufferTextureLayer(s.FRAMEBUFFER, s.COLOR_ATTACHMENT0 + t, r.texture, i, a);
			else if (r.target === s.TEXTURE_CUBE_MAP) {
				if (a < 0 || a > 5) throw Error("[RenderTargetSystem] Cube map layer must be between 0 and 5.");
				s.framebufferTexture2D(s.FRAMEBUFFER, s.COLOR_ATTACHMENT0 + t, s.TEXTURE_CUBE_MAP_POSITIVE_X + a, r.texture, i);
			} else throw Error("[RenderTargetSystem] Unsupported texture target for render-to-layer in WebGL.");
		}), o._attachedMipLevel = i, o._attachedLayer = a), o.framebuffer && (e.depthStencilAttachment ? o.msaa ? this._attachMsaaDepthStencil(e, o) : this._attachDepthStencilTexture(e, i, a) : !o.depthStencilRenderBuffer && (e.stencil || e.depth) && this._initStencil(o));
		let c = e.colorAttachments.length;
		c > 1 && o._drawBuffersMask === -1 && this._setDrawBuffers(e, (1 << c) - 1);
		let l = r.y;
		e.isRoot && (l = e.pixelHeight - r.height - r.y);
		let u = this._viewPortCache;
		(u.x !== r.x || u.y !== l || u.width !== r.width || u.height !== r.height) && (u.x = r.x, u.y = l, u.width = r.width, u.height = r.height, s.viewport(r.x, l, r.width, r.height)), this.clear(e, t, n);
		let d = this._renderer.shader._activeProgram;
		c > 1 && d && this.setFragmentOutputs(d);
	}
	setFragmentOutputs(e) {
		let t = this._renderTargetSystem.renderTarget, n = t?.colorAttachments.length ?? 0;
		if (n < 2 || this._renderer.context.webGLVersion === 1) return;
		let r = (1 << n) - 1;
		this._setDrawBuffers(t, (e.fragmentOutputMask ?? r) & r);
	}
	_setDrawBuffers(e, t) {
		if (e.colorAttachments.length < 2) return;
		let n = this._renderTargetSystem.getGpuRenderTarget(e);
		if (n.framebuffer !== this._boundFramebuffer || n._drawBuffersMask === t) return;
		n._drawBuffersMask = t;
		let r = this._getDrawBuffers(t);
		if (this._renderer.context.webGLVersion === 1) {
			let e = this._renderer.context.extensions.drawBuffers;
			e ? e.drawBuffersWEBGL(r) : R("[RenderTexture] This WebGL1 context does not support rendering to multiple targets");
		} else this._renderer.gl.drawBuffers(r);
	}
	_getDrawBuffers(e) {
		let t = this._drawBuffersCache[e];
		if (!t) {
			let n = this._renderer.gl;
			t = this._drawBuffersCache[e] = [];
			for (let r = 0; e >> r > 0; r++) t[r] = e & 1 << r ? n.COLOR_ATTACHMENT0 + r : n.NONE;
			t.length === 0 && (t[0] = n.NONE);
		}
		return t;
	}
	finishRenderPass(e) {
		let t = this._renderTargetSystem.getGpuRenderTarget(e);
		if (!t.msaa || e.colorAttachments.length === 0) return;
		let n = this._renderer.gl;
		n.bindFramebuffer(n.FRAMEBUFFER, t.resolveTargetFramebuffer), n.bindFramebuffer(n.READ_FRAMEBUFFER, t.framebuffer);
		let r = e.colorAttachments.length;
		if (r === 1) n.blitFramebuffer(0, 0, t.width, t.height, 0, 0, t.width, t.height, n.COLOR_BUFFER_BIT, n.NEAREST);
		else {
			for (let e = 0; e < r; e++) n.readBuffer(n.COLOR_ATTACHMENT0 + e), n.drawBuffers(this._getDrawBuffers(1 << e)), n.blitFramebuffer(0, 0, t.width, t.height, 0, 0, t.width, t.height, n.COLOR_BUFFER_BIT, n.NEAREST);
			n.readBuffer(n.COLOR_ATTACHMENT0), n.drawBuffers(this._getDrawBuffers(1));
		}
		n.bindFramebuffer(n.FRAMEBUFFER, t.framebuffer), this._boundFramebuffer = t.framebuffer;
	}
	initGpuRenderTarget(e) {
		let t = this._renderer.gl, n = new C_();
		n._attachedMipLevel = 0, n._attachedLayer = 0;
		let r = e.colorTexture;
		return r instanceof v ? (this._renderer.context.ensureCanvasSize(r.resource), n.framebuffer = null, n) : (n.width = e.pixelWidth, n.height = e.pixelHeight, e.colorAttachments.length === 0 ? this._initDepth(e, n) : this._initColor(e, n), e.depthStencilAttachment && !n.msaa && this._attachDepthStencilTexture(e, 0, 0), t.bindFramebuffer(t.FRAMEBUFFER, null), this._boundFramebuffer = null, n);
	}
	destroyGpuRenderTarget(e) {
		let t = this._renderer.gl;
		e.framebuffer &&= (t.deleteFramebuffer(e.framebuffer), null), e.resolveTargetFramebuffer &&= (t.deleteFramebuffer(e.resolveTargetFramebuffer), null), e.depthStencilRenderBuffer &&= (t.deleteRenderbuffer(e.depthStencilRenderBuffer), null);
	}
	clear(e, t, n, r, i = 0, a = 0) {
		if (a !== 0) throw Error("[RenderTargetSystem] Clearing array layers is not supported in WebGL renderer.");
		typeof t == "boolean" && (t = t ? we.ALL : we.NONE);
		let o = e.colorAttachments, s = 0;
		if (t & we.COLOR) for (let e = 0; e < o.length; e++) o[e].loadOp !== "load" && (s |= 1 << e);
		if (s || (t &= ~we.COLOR), !t) return;
		let c = this._renderer.gl, l = !!(t & we.DEPTH) && !this._renderer.state.depthMaskEnabled;
		if (l && c.depthMask(!0), t & we.COLOR) {
			let r = this._renderTargetSystem.getGpuRenderTarget(e);
			if (this._renderer.context.webGLVersion === 2 && (o.length > 1 || ee(o[0].texture.format)) && r.framebuffer === this._boundFramebuffer) {
				let i = r._drawBuffersMask;
				this._setDrawBuffers(e, (1 << o.length) - 1), this._clearEachAttachment(e, s, n), i !== -1 && this._setDrawBuffers(e, i), t &= ~we.COLOR;
			} else {
				let e = o[0].clearValue ?? n ?? this._renderTargetSystem.defaultClearColor, t = this._clearColorCache;
				(t[0] !== e[0] || t[1] !== e[1] || t[2] !== e[2] || t[3] !== e[3]) && (t[0] = e[0], t[1] = e[1], t[2] = e[2], t[3] = e[3], c.clearColor(e[0], e[1], e[2], e[3]));
			}
		}
		t && c.clear(t), l && c.depthMask(!1);
	}
	_clearEachAttachment(e, t, n) {
		let r = this._renderer.gl, i = e.colorAttachments, a = n ?? this._renderTargetSystem.defaultClearColor;
		for (let e = 0; e < i.length; e++) {
			if (!(t & 1 << e)) continue;
			let n = i[e].texture.format, o = i[e].clearValue ?? a;
			n.endsWith("uint") ? (this._clearUint.set(o), r.clearBufferuiv(r.COLOR, e, this._clearUint)) : n.endsWith("sint") ? (this._clearInt.set(o), r.clearBufferiv(r.COLOR, e, this._clearInt)) : r.clearBufferfv(r.COLOR, e, o);
		}
	}
	resizeGpuRenderTarget(e) {
		if (e.isRoot) return;
		let t = this._renderTargetSystem.getGpuRenderTarget(e);
		t.width = e.pixelWidth, t.height = e.pixelHeight, e.colorAttachments.length > 0 && this._resizeColor(e, t), t.depthStencilRenderBuffer && this._resizeStencil(t), this._boundFramebuffer = void 0;
	}
	_initColor(e, t) {
		let n = this._renderer, r = n.gl, i = r.createFramebuffer();
		t.resolveTargetFramebuffer = i, r.bindFramebuffer(r.FRAMEBUFFER, i), e.colorAttachments.forEach((e, i) => {
			let a = e.texture;
			a.antialias && (n.context.supports.msaa ? t.msaa = !0 : R("[RenderTexture] Antialiasing on textures is not supported in WebGL1")), n.texture.bindSource(a, 0);
			let o = n.texture.getGlSource(a), s = o.texture;
			if (o.target === r.TEXTURE_2D) r.framebufferTexture2D(r.FRAMEBUFFER, r.COLOR_ATTACHMENT0 + i, r.TEXTURE_2D, s, 0);
			else if (o.target === r.TEXTURE_2D_ARRAY || o.target === r.TEXTURE_3D) r.framebufferTextureLayer(r.FRAMEBUFFER, r.COLOR_ATTACHMENT0 + i, s, 0, 0);
			else if (o.target === r.TEXTURE_CUBE_MAP) r.framebufferTexture2D(r.FRAMEBUFFER, r.COLOR_ATTACHMENT0 + i, r.TEXTURE_CUBE_MAP_POSITIVE_X, s, 0);
			else throw Error("[RenderTargetSystem] Unsupported texture target for framebuffer attachment.");
		}), t.framebuffer = t.msaa ? r.createFramebuffer() : i, this._resizeColor(e, t);
	}
	_initDepth(e, t) {
		let n = this._renderer;
		if (n.context.webGLVersion < 2) throw Error("[RenderTargetSystem] Depth-only render targets require WebGL2.");
		let r = n.gl, i = r.createFramebuffer();
		t.resolveTargetFramebuffer = i, t.framebuffer = i, r.bindFramebuffer(r.FRAMEBUFFER, i), r.drawBuffers([r.NONE]), r.readBuffer(r.NONE);
	}
	_resizeColor(e, t) {
		let n = e.colorAttachments[0].texture;
		if (t._attachedMipLevel = 0, t._attachedLayer = 0, e.colorAttachments.forEach((e, t) => {
			t !== 0 && e.texture.resize(n.width, n.height, n._resolution);
		}), t.msaa) {
			let n = this._renderer, r = n.gl;
			r.bindFramebuffer(r.FRAMEBUFFER, t.framebuffer), e.colorAttachments.forEach((e, t) => {
				r.framebufferRenderbuffer(r.FRAMEBUFFER, r.COLOR_ATTACHMENT0 + t, r.RENDERBUFFER, n.texture.getMsaaRenderBuffer(e.texture));
			});
		}
	}
	_attachMsaaDepthStencil(e, t) {
		let n = this._renderer.gl, r = this._renderer.texture, i = e.depthStencilAttachment.texture, a = t.depthStencilRenderBuffer;
		if (a) {
			let e = r.getGlSource(i);
			!e.msaaRenderBuffer && e.internalFormat === n.DEPTH24_STENCIL8 ? (e.msaaRenderBuffer = a, e.msaaWidth = t.width, e.msaaHeight = t.height, t._attachedDepthStencilRenderBuffer = a) : n.deleteRenderbuffer(a), t.depthStencilRenderBuffer = null;
		}
		let o = r.getMsaaRenderBuffer(i);
		t._attachedDepthStencilRenderBuffer !== o && (t._attachedDepthStencilRenderBuffer = o, n.framebufferRenderbuffer(n.FRAMEBUFFER, this._getDepthStencilAttachmentPoint(e), n.RENDERBUFFER, o));
	}
	_attachDepthStencilTexture(e, t, n) {
		let r = this._renderer, i = r.gl, a = e.depthStencilAttachment.texture, o = r.texture.getGlSource(a), s = o.texture, c = this._getDepthStencilAttachmentPoint(e);
		o.target === i.TEXTURE_2D ? i.framebufferTexture2D(i.FRAMEBUFFER, c, i.TEXTURE_2D, s, t) : o.target === i.TEXTURE_2D_ARRAY || o.target === i.TEXTURE_3D ? i.framebufferTextureLayer(i.FRAMEBUFFER, c, s, t, n) : o.target === i.TEXTURE_CUBE_MAP && i.framebufferTexture2D(i.FRAMEBUFFER, c, i.TEXTURE_CUBE_MAP_POSITIVE_X + n, s, t);
	}
	_getDepthStencilAttachmentPoint(e) {
		let t = this._renderer.gl, n = e.depthStencilAttachment.texture.format;
		return n === "depth24plus-stencil8" || n === "depth32float-stencil8" ? t.DEPTH_STENCIL_ATTACHMENT : n === "stencil8" ? t.STENCIL_ATTACHMENT : t.DEPTH_ATTACHMENT;
	}
	_initStencil(e) {
		if (e.framebuffer === null) return;
		let t = this._renderer.gl, n = t.createRenderbuffer();
		e.depthStencilRenderBuffer = n, t.bindRenderbuffer(t.RENDERBUFFER, n), t.framebufferRenderbuffer(t.FRAMEBUFFER, t.DEPTH_STENCIL_ATTACHMENT, t.RENDERBUFFER, n), this._resizeStencil(e);
	}
	_resizeStencil(e) {
		let t = this._renderer.gl;
		t.bindRenderbuffer(t.RENDERBUFFER, e.depthStencilRenderBuffer), e.msaa ? t.renderbufferStorageMultisample(t.RENDERBUFFER, 4, t.DEPTH24_STENCIL8, e.width, e.height) : t.renderbufferStorage(t.RENDERBUFFER, this._renderer.context.webGLVersion === 2 ? t.DEPTH24_STENCIL8 : t.DEPTH_STENCIL, e.width, e.height);
	}
	prerender(e) {
		if (e.colorAttachments.length === 0) return;
		let t = e.colorAttachments[0].texture.resource;
		this._renderer.context.multiView && v.test(t) && this._renderer.context.ensureCanvasSize(t);
	}
	postrender(e) {
		if (!this._renderer.context.multiView || e.colorAttachments.length === 0) return;
		let t = e.colorAttachments[0].texture;
		if (v.test(t.resource)) {
			let e = this._renderer.context.canvas, n = t;
			n.context2D.drawImage(e, 0, n.pixelHeight - e.height);
		}
	}
	resetState() {
		this._boundFramebuffer = void 0, this._viewPortCache = new e(), this._clearColorCache = [
			0,
			0,
			0,
			0
		];
	}
	bindFramebuffer(e) {
		this._boundFramebuffer !== e && (this._boundFramebuffer = e, this._renderer.gl.bindFramebuffer(this._renderer.gl.FRAMEBUFFER, e));
	}
}, j_ = class extends Me {
	constructor(e) {
		super(e), this.adaptor = new A_(), this.adaptor.init(e, this);
	}
	resetState() {
		this.adaptor.resetState();
	}
};
j_.extension = {
	type: [T.WebGLSystem],
	name: "renderTarget"
};
// node_modules/pixi.js/lib/rendering/renderers/shared/texture/TextureView.mjs
var M_ = class extends te {
	constructor(e, t) {
		super(), this._resourceType = "textureView", this._resourceId = u("resource"), this.source = e, this.viewDescriptor = t, this._onChange = this._onChange.bind(this), this._onDestroy = this._onDestroy.bind(this), this.source.on("change", this._onChange), this.source.on("destroy", this._onDestroy);
	}
	_onChange() {
		this.emit("change", this);
	}
	_onDestroy() {
		this.destroy();
	}
	get destroyed() {
		return this.source.destroyed;
	}
	destroy() {
		this.source && (this.source.off("change", this._onChange), this.source.off("destroy", this._onDestroy)), this.emit("destroy", this), this.removeAllListeners();
	}
};
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/GenerateShaderSyncCode.mjs
function N_(e) {
	let t = {};
	for (let n in e) t[e[n]] = n;
	return t;
}
function P_(e, t) {
	let n = [], r = ["\n        var g = s.groups;\n        var sS = r.shader;\n        var p = s.glProgram;\n        var ugS = r.uniformGroup;\n        var resources;\n    "], i = !1, o = 0, s = t._getProgramData(e.glProgram);
	for (let c in e.groups) {
		let l = e.groups[c], u = l.layout ? N_(l.layout) : e._uniformBindMap[c];
		n.push(`
            resources = g[${c}].resources;
        `);
		for (let c in l.resources) {
			let d = l.resources[c];
			if (d instanceof S && !d.ubo) n.push(`
                    ugS.updateUniformGroup(resources[${c}], p, sD);
                `);
			else if (d instanceof S || d instanceof Ye) {
				let t = u[Number(c)];
				e.glProgram._uniformBlockData[t] && n.push(`
                        sS.bindUniformBlock(
                            resources[${c}],
                            '${t}'
                        );
                    `);
			} else if (d instanceof a || d instanceof M_) {
				let e = u[Number(c)], a = s.uniformData[e];
				a && (i || (i = !0, r.push("\n                        var tS = r.texture;\n                        ")), t._gl.uniform1i(a.location, o), n.push(`
                        tS.bind(resources[${c}], ${o});
                    `), o++);
			}
		}
	}
	let c = [...r, ...n].join("\n");
	return Function("r", "s", "sD", c);
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/GlProgramData.mjs
var F_ = class {
	constructor(e, t) {
		this.program = e, this.uniformData = t, this.uniformGroups = {}, this.uniformDirtyGroups = {};
	}
	destroy() {
		this.uniformData = null, this.uniformGroups = null, this.uniformDirtyGroups = null, this.program = null;
	}
};
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/program/compileShader.mjs
function I_(e, t, n) {
	let r = e.createShader(t);
	return e.shaderSource(r, n), e.compileShader(r), r;
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/program/defaultValue.mjs
function L_(e) {
	let t = Array(e);
	for (let e = 0; e < t.length; e++) t[e] = !1;
	return t;
}
function R_(e, t) {
	switch (e) {
		case "float": return 0;
		case "vec2": return new Float32Array(2 * t);
		case "vec3": return new Float32Array(3 * t);
		case "vec4": return new Float32Array(4 * t);
		case "int":
		case "uint":
		case "sampler2D":
		case "sampler2DArray":
		case "sampler3D": return 0;
		case "ivec2": return new Int32Array(2 * t);
		case "ivec3": return new Int32Array(3 * t);
		case "ivec4": return new Int32Array(4 * t);
		case "uvec2": return new Uint32Array(2 * t);
		case "uvec3": return new Uint32Array(3 * t);
		case "uvec4": return new Uint32Array(4 * t);
		case "bool": return !1;
		case "bvec2": return L_(2 * t);
		case "bvec3": return L_(3 * t);
		case "bvec4": return L_(4 * t);
		case "mat2": return new Float32Array([
			1,
			0,
			0,
			1
		]);
		case "mat3": return new Float32Array([
			1,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			1
		]);
		case "mat4": return new Float32Array([
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1
		]);
	}
	return null;
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/program/mapType.mjs
var z_ = null, B_ = {
	FLOAT: "float",
	FLOAT_VEC2: "vec2",
	FLOAT_VEC3: "vec3",
	FLOAT_VEC4: "vec4",
	INT: "int",
	INT_VEC2: "ivec2",
	INT_VEC3: "ivec3",
	INT_VEC4: "ivec4",
	UNSIGNED_INT: "uint",
	UNSIGNED_INT_VEC2: "uvec2",
	UNSIGNED_INT_VEC3: "uvec3",
	UNSIGNED_INT_VEC4: "uvec4",
	BOOL: "bool",
	BOOL_VEC2: "bvec2",
	BOOL_VEC3: "bvec3",
	BOOL_VEC4: "bvec4",
	FLOAT_MAT2: "mat2",
	FLOAT_MAT3: "mat3",
	FLOAT_MAT4: "mat4",
	SAMPLER_2D: "sampler2D",
	INT_SAMPLER_2D: "sampler2D",
	UNSIGNED_INT_SAMPLER_2D: "sampler2D",
	SAMPLER_2D_SHADOW: "sampler2DShadow",
	SAMPLER_CUBE: "samplerCube",
	INT_SAMPLER_CUBE: "samplerCube",
	UNSIGNED_INT_SAMPLER_CUBE: "samplerCube",
	SAMPLER_CUBE_SHADOW: "samplerCubeShadow",
	SAMPLER_2D_ARRAY: "sampler2DArray",
	INT_SAMPLER_2D_ARRAY: "sampler2DArray",
	UNSIGNED_INT_SAMPLER_2D_ARRAY: "sampler2DArray",
	SAMPLER_2D_ARRAY_SHADOW: "sampler2DArrayShadow",
	SAMPLER_3D: "sampler3D",
	INT_SAMPLER_3D: "sampler3D",
	UNSIGNED_INT_SAMPLER_3D: "sampler3D"
}, V_ = {
	float: "float32",
	vec2: "float32x2",
	vec3: "float32x3",
	vec4: "float32x4",
	int: "sint32",
	ivec2: "sint32x2",
	ivec3: "sint32x3",
	ivec4: "sint32x4",
	uint: "uint32",
	uvec2: "uint32x2",
	uvec3: "uint32x3",
	uvec4: "uint32x4",
	bool: "uint32",
	bvec2: "uint32x2",
	bvec3: "uint32x3",
	bvec4: "uint32x4"
};
function H_(e, t) {
	if (!z_) {
		let t = Object.keys(B_);
		z_ = {};
		for (let n = 0; n < t.length; ++n) {
			let r = t[n];
			z_[e[r]] = B_[r];
		}
	}
	return z_[t];
}
function U_(e, t) {
	return V_[H_(e, t)] || "float32";
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/program/extractAttributesFromGlProgram.mjs
function W_(e, t, n = !1) {
	let r = {}, i = t.getProgramParameter(e, t.ACTIVE_ATTRIBUTES);
	for (let n = 0; n < i; n++) {
		let i = t.getActiveAttrib(e, n);
		if (i.name.startsWith("gl_")) continue;
		let a = U_(t, i.type);
		r[i.name] = {
			location: 0,
			format: a,
			stride: k(a).stride,
			offset: 0,
			instance: !1,
			start: 0
		};
	}
	let a = Object.keys(r);
	if (n) {
		a.sort((e, t) => e > t ? 1 : -1);
		for (let n = 0; n < a.length; n++) r[a[n]].location = n, t.bindAttribLocation(e, n, a[n]);
		t.linkProgram(e);
	} else for (let n = 0; n < a.length; n++) r[a[n]].location = t.getAttribLocation(e, a[n]);
	return r;
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/program/getUboData.mjs
function G_(e, t, n = 0) {
	if (!t.ACTIVE_UNIFORM_BLOCKS) return {};
	let r = {}, i = t.getProgramParameter(e, t.ACTIVE_UNIFORM_BLOCKS);
	for (let a = 0; a < i; a++) {
		let i = t.getActiveUniformBlockName(e, a), o = t.getUniformBlockIndex(e, i), s = t.getActiveUniformBlockParameter(e, a, t.UNIFORM_BLOCK_DATA_SIZE);
		r[i] = {
			name: i,
			index: o,
			binding: o + n,
			size: s
		};
	}
	return r;
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/program/getUniformData.mjs
function K_(e, t) {
	let n = {}, r = t.getProgramParameter(e, t.ACTIVE_UNIFORMS);
	for (let i = 0; i < r; i++) {
		let r = t.getActiveUniform(e, i), a = r.name.replace(/\[.*?\]$/, ""), o = !!r.name.match(/\[.*?\]$/), s = H_(t, r.type);
		n[a] = {
			name: a,
			index: i,
			type: s,
			size: r.size,
			isArray: o,
			value: R_(s, r.size)
		};
	}
	return n;
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/program/logProgramError.mjs
function q_(e, t) {
	let n = e.getShaderSource(t);
	if (n === null) {
		console.error("PixiJS Error: Could not retrieve shader source (WebGL context may be lost).");
		return;
	}
	let r = n.split("\n").map((e, t) => `${t}: ${e}`), i = e.getShaderInfoLog(t) ?? "", a = i.split("\n"), o = {}, s = a.map((e) => parseFloat(e.replace(/^ERROR\: 0\:([\d]+)\:.*$/, "$1"))).filter((e) => e && !o[e] ? (o[e] = !0, !0) : !1), c = [""];
	s.forEach((e) => {
		r[e - 1] = `%c${r[e - 1]}%c`, c.push("background: #FF0000; color:#FFFFFF; font-size: 10px", "font-size: 10px");
	}), c[0] = r.join("\n"), console.error(i), console.groupCollapsed("click to view full shader code"), console.warn(...c), console.groupEnd();
}
function J_(e, t, n, r) {
	e.getProgramParameter(t, e.LINK_STATUS) || (e.getShaderParameter(n, e.COMPILE_STATUS) || q_(e, n), e.getShaderParameter(r, e.COMPILE_STATUS) || q_(e, r), console.error("PixiJS Error: Could not initialize shader."), e.getProgramInfoLog(t) !== "" && console.warn("PixiJS Warning: gl.getProgramInfoLog()", e.getProgramInfoLog(t)));
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/program/generateProgram.mjs
function Y_(e, t) {
	let n = I_(e, e.VERTEX_SHADER, t.vertex), r = I_(e, e.FRAGMENT_SHADER, t.fragment), i = e.createProgram();
	e.attachShader(i, n), e.attachShader(i, r);
	let a = t.transformFeedbackVaryings;
	a && (typeof e.transformFeedbackVaryings == "function" ? e.transformFeedbackVaryings(i, a.names, a.bufferMode === "separate" ? e.SEPARATE_ATTRIBS : e.INTERLEAVED_ATTRIBS) : R("TransformFeedback is not supported but TransformFeedbackVaryings are given.")), e.linkProgram(i), e.getProgramParameter(i, e.LINK_STATUS) || J_(e, i, n, r), t._attributeData = W_(i, e, !/^[ \t]*#[ \t]*version[ \t]+300[ \t]+es[ \t]*$/m.test(t.vertex)), t._uniformData = K_(i, e), t._uniformBlockData = G_(i, e, +!!a);
	for (let n in t._uniformBlockData) {
		let { index: r, binding: a } = t._uniformBlockData[n];
		e.uniformBlockBinding(i, r, a);
	}
	e.deleteShader(n), e.deleteShader(r);
	let o = {};
	for (let n in t._uniformData) {
		let r = t._uniformData[n];
		o[n] = {
			location: e.getUniformLocation(i, n),
			value: R_(r.type, r.size)
		};
	}
	return new F_(i, o);
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/GlShaderSystem.mjs
var X_ = { textureCount: 0 }, Z_ = class {
	constructor(e) {
		this._activeProgram = null, this._programDataHash = /* @__PURE__ */ Object.create(null), this._shaderSyncFunctions = /* @__PURE__ */ Object.create(null), this._renderer = e;
	}
	contextChange(e) {
		this._gl = e, this._programDataHash = /* @__PURE__ */ Object.create(null), this._shaderSyncFunctions = /* @__PURE__ */ Object.create(null), this._activeProgram = null;
	}
	bind(e, t) {
		if (this._setProgram(e.glProgram), t) return;
		X_.textureCount = 0;
		let n = this._shaderSyncFunctions[e.glProgram._key];
		n ||= this._shaderSyncFunctions[e.glProgram._key] = this._generateShaderSync(e, this), n(this._renderer, e, X_);
	}
	updateUniformGroup(e) {
		this._renderer.uniformGroup.updateUniformGroup(e, this._activeProgram, X_);
	}
	bindUniformBlock(e, t) {
		let n = this._renderer.buffer, { binding: r } = this._activeProgram._uniformBlockData[t], i = e._bufferResource;
		i || this._renderer.ubo.updateUniformGroup(e);
		let a = n.updateBuffer(e.buffer);
		if (!i) {
			n.bindBufferBase(a, r);
			return;
		}
		let { offset: o, size: s } = e;
		if (o === 0 && (s === void 0 || s === a.byteLength)) {
			n.bindBufferBase(a, r);
			return;
		}
		let c = this._renderer.limits.minUniformBufferOffsetAlignment;
		o % c !== 0 && R(`[GlShaderSystem] uniform block "${t}" has a BufferResource offset of ${o}, which is not a multiple of renderer.limits.minUniformBufferOffsetAlignment (${c}). WebGL will not bind it.`), n.bindBufferRange(a, r, o, s);
	}
	_setProgram(e) {
		if (this._activeProgram === e) return;
		this._activeProgram = e;
		let t = this._getProgramData(e);
		this._gl.useProgram(t.program), this._renderer.renderTarget.adaptor.setFragmentOutputs(e);
	}
	_getProgramData(e) {
		return this._programDataHash[e._key] || this._createProgramData(e);
	}
	_createProgramData(e) {
		let t = e._key;
		return this._programDataHash[t] = Y_(this._gl, e), this._programDataHash[t];
	}
	destroy() {
		for (let e of Object.keys(this._programDataHash)) this._programDataHash[e].destroy();
		this._programDataHash = null, this._shaderSyncFunctions = null, this._activeProgram = null, this._renderer = null, this._gl = null;
	}
	_generateShaderSync(e, t) {
		return P_(e, t);
	}
	resetState() {
		this._activeProgram = null;
	}
};
Z_.extension = {
	type: [T.WebGLSystem],
	name: "shader"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/utils/generateUniformsSyncTypes.mjs
var Q_ = {
	f32: "if (cv !== v) {\n            cu.value = v;\n            gl.uniform1f(location, v);\n        }",
	"vec2<f32>": "if (cv[0] !== v[0] || cv[1] !== v[1]) {\n            cv[0] = v[0];\n            cv[1] = v[1];\n            gl.uniform2f(location, v[0], v[1]);\n        }",
	"vec3<f32>": "if (cv[0] !== v[0] || cv[1] !== v[1] || cv[2] !== v[2]) {\n            cv[0] = v[0];\n            cv[1] = v[1];\n            cv[2] = v[2];\n            gl.uniform3f(location, v[0], v[1], v[2]);\n        }",
	"vec4<f32>": "if (cv[0] !== v[0] || cv[1] !== v[1] || cv[2] !== v[2] || cv[3] !== v[3]) {\n            cv[0] = v[0];\n            cv[1] = v[1];\n            cv[2] = v[2];\n            cv[3] = v[3];\n            gl.uniform4f(location, v[0], v[1], v[2], v[3]);\n        }",
	i32: "if (cv !== v) {\n            cu.value = v;\n            gl.uniform1i(location, v);\n        }",
	"vec2<i32>": "if (cv[0] !== v[0] || cv[1] !== v[1]) {\n            cv[0] = v[0];\n            cv[1] = v[1];\n            gl.uniform2i(location, v[0], v[1]);\n        }",
	"vec3<i32>": "if (cv[0] !== v[0] || cv[1] !== v[1] || cv[2] !== v[2]) {\n            cv[0] = v[0];\n            cv[1] = v[1];\n            cv[2] = v[2];\n            gl.uniform3i(location, v[0], v[1], v[2]);\n        }",
	"vec4<i32>": "if (cv[0] !== v[0] || cv[1] !== v[1] || cv[2] !== v[2] || cv[3] !== v[3]) {\n            cv[0] = v[0];\n            cv[1] = v[1];\n            cv[2] = v[2];\n            cv[3] = v[3];\n            gl.uniform4i(location, v[0], v[1], v[2], v[3]);\n        }",
	u32: "if (cv !== v) {\n            cu.value = v;\n            gl.uniform1ui(location, v);\n        }",
	"vec2<u32>": "if (cv[0] !== v[0] || cv[1] !== v[1]) {\n            cv[0] = v[0];\n            cv[1] = v[1];\n            gl.uniform2ui(location, v[0], v[1]);\n        }",
	"vec3<u32>": "if (cv[0] !== v[0] || cv[1] !== v[1] || cv[2] !== v[2]) {\n            cv[0] = v[0];\n            cv[1] = v[1];\n            cv[2] = v[2];\n            gl.uniform3ui(location, v[0], v[1], v[2]);\n        }",
	"vec4<u32>": "if (cv[0] !== v[0] || cv[1] !== v[1] || cv[2] !== v[2] || cv[3] !== v[3]) {\n            cv[0] = v[0];\n            cv[1] = v[1];\n            cv[2] = v[2];\n            cv[3] = v[3];\n            gl.uniform4ui(location, v[0], v[1], v[2], v[3]);\n        }",
	bool: "if (cv !== v) {\n            cu.value = v;\n            gl.uniform1i(location, v);\n        }",
	"vec2<bool>": "if (cv[0] !== v[0] || cv[1] !== v[1]) {\n            cv[0] = v[0];\n            cv[1] = v[1];\n            gl.uniform2i(location, v[0], v[1]);\n        }",
	"vec3<bool>": "if (cv[0] !== v[0] || cv[1] !== v[1] || cv[2] !== v[2]) {\n            cv[0] = v[0];\n            cv[1] = v[1];\n            cv[2] = v[2];\n            gl.uniform3i(location, v[0], v[1], v[2]);\n        }",
	"vec4<bool>": "if (cv[0] !== v[0] || cv[1] !== v[1] || cv[2] !== v[2] || cv[3] !== v[3]) {\n            cv[0] = v[0];\n            cv[1] = v[1];\n            cv[2] = v[2];\n            cv[3] = v[3];\n            gl.uniform4i(location, v[0], v[1], v[2], v[3]);\n        }",
	"mat2x2<f32>": "gl.uniformMatrix2fv(location, false, v);",
	"mat3x3<f32>": "gl.uniformMatrix3fv(location, false, v);",
	"mat4x4<f32>": "gl.uniformMatrix4fv(location, false, v);"
}, $_ = {
	f32: "gl.uniform1fv(location, v);",
	"vec2<f32>": "gl.uniform2fv(location, v);",
	"vec3<f32>": "gl.uniform3fv(location, v);",
	"vec4<f32>": "gl.uniform4fv(location, v);",
	"mat2x2<f32>": "gl.uniformMatrix2fv(location, false, v);",
	"mat3x3<f32>": "gl.uniformMatrix3fv(location, false, v);",
	"mat4x4<f32>": "gl.uniformMatrix4fv(location, false, v);",
	i32: "gl.uniform1iv(location, v);",
	"vec2<i32>": "gl.uniform2iv(location, v);",
	"vec3<i32>": "gl.uniform3iv(location, v);",
	"vec4<i32>": "gl.uniform4iv(location, v);",
	u32: "gl.uniform1iv(location, v);",
	"vec2<u32>": "gl.uniform2iv(location, v);",
	"vec3<u32>": "gl.uniform3iv(location, v);",
	"vec4<u32>": "gl.uniform4iv(location, v);",
	bool: "gl.uniform1iv(location, v);",
	"vec2<bool>": "gl.uniform2iv(location, v);",
	"vec3<bool>": "gl.uniform3iv(location, v);",
	"vec4<bool>": "gl.uniform4iv(location, v);"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/utils/generateUniformsSync.mjs
function ev(e, t) {
	let n = ["\n        var v = null;\n        var cv = null;\n        var cu = null;\n        var t = 0;\n        var gl = renderer.gl;\n        var name = null;\n    "];
	for (let r in e.uniforms) {
		if (!t[r]) {
			e.uniforms[r] instanceof S ? e.uniforms[r].ubo ? n.push(`
                        renderer.shader.bindUniformBlock(uv.${r}, "${r}");
                    `) : n.push(`
                        renderer.shader.updateUniformGroup(uv.${r});
                    `) : e.uniforms[r] instanceof Ye && n.push(`
                        renderer.shader.bindBufferResource(uv.${r}, "${r}");
                    `);
			continue;
		}
		let i = e.uniformStructures[r], a = !1;
		for (let e = 0; e < Xe.length; e++) {
			let t = Xe[e];
			if (i.type === t.type && t.test(i)) {
				n.push(`name = "${r}";`, Xe[e].uniform), a = !0;
				break;
			}
		}
		if (!a) {
			let e = (i.size === 1 ? Q_ : $_)[i.type].replace("location", `ud["${r}"].location`);
			n.push(`
            cu = ud["${r}"];
            cv = cu.value;
            v = uv["${r}"];
            ${e};`);
		}
	}
	return Function("ud", "uv", "renderer", "syncData", n.join("\n"));
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/GlUniformGroupSystem.mjs
var tv = class {
	constructor(e) {
		this._cache = {}, this._uniformGroupSyncHash = {}, this._renderer = e, this.gl = null, this._cache = {};
	}
	contextChange(e) {
		this.gl = e;
	}
	updateUniformGroup(e, t, n) {
		let r = this._renderer.shader._getProgramData(t);
		e.isStatic && e._dirtyId === r.uniformDirtyGroups[e.uid] || (r.uniformDirtyGroups[e.uid] = e._dirtyId, this._getUniformSyncFunction(e, t)(r.uniformData, e.uniforms, this._renderer, n));
	}
	_getUniformSyncFunction(e, t) {
		return this._uniformGroupSyncHash[e._signature]?.[t._key] || this._createUniformSyncFunction(e, t);
	}
	_createUniformSyncFunction(e, t) {
		let n = this._uniformGroupSyncHash[e._signature] || (this._uniformGroupSyncHash[e._signature] = {}), r = this._getSignature(e, t._uniformData, "u");
		return this._cache[r] || (this._cache[r] = this._generateUniformsSync(e, t._uniformData)), n[t._key] = this._cache[r], n[t._key];
	}
	_generateUniformsSync(e, t) {
		return ev(e, t);
	}
	_getSignature(e, t, n) {
		let r = e.uniforms, i = [`${n}-`];
		for (let e in r) i.push(e), t[e] && i.push(t[e].type);
		return i.join("-");
	}
	destroy() {
		this._renderer = null, this._cache = null;
	}
};
tv.extension = {
	type: [T.WebGLSystem],
	name: "uniformGroup"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/state/mapWebGLBlendModesToPixi.mjs
function nv(e) {
	let t = {};
	if (t.normal = [e.ONE, e.ONE_MINUS_SRC_ALPHA], t.add = [e.ONE, e.ONE], t.multiply = [
		e.DST_COLOR,
		e.ONE_MINUS_SRC_ALPHA,
		e.ONE,
		e.ONE_MINUS_SRC_ALPHA
	], t.screen = [
		e.ONE,
		e.ONE_MINUS_SRC_COLOR,
		e.ONE,
		e.ONE_MINUS_SRC_ALPHA
	], t.none = [0, 0], t["normal-npm"] = [
		e.SRC_ALPHA,
		e.ONE_MINUS_SRC_ALPHA,
		e.ONE,
		e.ONE_MINUS_SRC_ALPHA
	], t["add-npm"] = [
		e.SRC_ALPHA,
		e.ONE,
		e.ONE,
		e.ONE
	], t["screen-npm"] = [
		e.SRC_ALPHA,
		e.ONE_MINUS_SRC_COLOR,
		e.ONE,
		e.ONE_MINUS_SRC_ALPHA
	], t.erase = [e.ZERO, e.ONE_MINUS_SRC_ALPHA], !(e instanceof oe.get().getWebGLRenderingContext())) t.min = [
		e.ONE,
		e.ONE,
		e.ONE,
		e.ONE,
		e.MIN,
		e.MIN
	], t.max = [
		e.ONE,
		e.ONE,
		e.ONE,
		e.ONE,
		e.MAX,
		e.MAX
	];
	else {
		let n = e.getExtension("EXT_blend_minmax");
		n && (t.min = [
			e.ONE,
			e.ONE,
			e.ONE,
			e.ONE,
			n.MIN_EXT,
			n.MIN_EXT
		], t.max = [
			e.ONE,
			e.ONE,
			e.ONE,
			e.ONE,
			n.MAX_EXT,
			n.MAX_EXT
		]);
	}
	return t;
}
// node_modules/pixi.js/lib/rendering/renderers/gl/state/GlStateSystem.mjs
var { BLEND: rv, OFFSET: iv, CULLING: av, DEPTH_TEST: ov, WINDING: sv, DEPTH_MASK: cv } = M, lv = class e {
	constructor(e) {
		this._invertFrontFace = !1, this._renderer = e, this.gl = null, this.stateId = 0, this.polygonOffset = 0, this.blendMode = "none", this._blendEq = !1, this.map = [], this.map[rv] = this.setBlend, this.map[iv] = this.setOffset, this.map[av] = this.setCullFace, this.map[ov] = this.setDepthTest, this.map[sv] = this.setFrontFace, this.map[cv] = this.setDepthMask, this.checks = [], this.defaultState = ne.for2d(), e.renderTarget.onRenderTargetChange.add(this);
	}
	onRenderTargetChange(e) {
		this._invertFrontFace = this._renderer.renderTarget.isFrontFaceInverted(e, e.flipY), this._cullFace ? this.setFrontFace(this._frontFace) : this._frontFaceDirty = !0;
	}
	contextChange(e) {
		this.gl = e, this.blendModesMap = nv(e), this.resetState();
	}
	set(e) {
		if (e ||= this.defaultState, this.stateId !== e.data) {
			let t = this.stateId ^ e.data, n = 0;
			for (; t;) t & 1 && this.map[n].call(this, !!(e.data & 1 << n)), t >>= 1, n++;
			this.stateId = e.data;
		}
		for (let t = 0; t < this.checks.length; t++) this.checks[t](this, e);
	}
	forceState(e) {
		e ||= this.defaultState;
		for (let t = 0; t < this.map.length; t++) this.map[t].call(this, !!(e.data & 1 << t));
		for (let t = 0; t < this.checks.length; t++) this.checks[t](this, e);
		this.stateId = e.data;
	}
	setBlend(t) {
		this._updateCheck(e._checkBlendMode, t), this.gl[t ? "enable" : "disable"](this.gl.BLEND);
	}
	setOffset(t) {
		this._updateCheck(e._checkPolygonOffset, t), this.gl[t ? "enable" : "disable"](this.gl.POLYGON_OFFSET_FILL);
	}
	setDepthTest(e) {
		this.gl[e ? "enable" : "disable"](this.gl.DEPTH_TEST);
	}
	setDepthMask(e) {
		this.gl.depthMask(e);
	}
	get depthMaskEnabled() {
		return !!(this.stateId & 1 << cv);
	}
	setCullFace(e) {
		this._cullFace = e, this.gl[e ? "enable" : "disable"](this.gl.CULL_FACE), this._cullFace && this._frontFaceDirty && this.setFrontFace(this._frontFace);
	}
	setFrontFace(e) {
		this._frontFace = e, this._frontFaceDirty = !1;
		let t = this._invertFrontFace ? !e : e;
		this._glFrontFace !== t && (this._glFrontFace = t, this.gl.frontFace(this.gl[t ? "CW" : "CCW"]));
	}
	setBlendMode(e) {
		if (this.blendModesMap[e] || (e = "normal"), e === this.blendMode) return;
		this.blendMode = e;
		let t = this.blendModesMap[e], n = this.gl;
		t.length === 2 ? n.blendFunc(t[0], t[1]) : n.blendFuncSeparate(t[0], t[1], t[2], t[3]), t.length === 6 ? (this._blendEq = !0, n.blendEquationSeparate(t[4], t[5])) : this._blendEq && (this._blendEq = !1, n.blendEquationSeparate(n.FUNC_ADD, n.FUNC_ADD));
	}
	setPolygonOffset(e, t) {
		this.gl.polygonOffset(e, t);
	}
	resetState() {
		this._glFrontFace = !1, this._frontFace = !1, this._cullFace = !1, this._frontFaceDirty = !1, this._invertFrontFace = !1, this.gl.frontFace(this.gl.CCW), this.gl.pixelStorei(this.gl.UNPACK_FLIP_Y_WEBGL, !1), this.forceState(this.defaultState), this._blendEq = !0, this.blendMode = "", this.setBlendMode("normal");
	}
	_updateCheck(e, t) {
		let n = this.checks.indexOf(e);
		t && n === -1 ? this.checks.push(e) : !t && n !== -1 && this.checks.splice(n, 1);
	}
	static _checkBlendMode(e, t) {
		e.setBlendMode(t.blendMode);
	}
	static _checkPolygonOffset(e, t) {
		e.setPolygonOffset(1, t.polygonOffset);
	}
	destroy() {
		this.gl = null, this.checks.length = 0, this._renderer = null;
	}
};
lv.extension = {
	type: [T.WebGLSystem],
	name: "state"
};
var uv = lv, dv = class {
	constructor(e) {
		this.target = d_.TEXTURE_2D, this._layerInitMask = 0, this.msaaRenderBuffer = null, this.msaaWidth = -1, this.msaaHeight = -1, this.texture = e, this.width = -1, this.height = -1, this.type = $.UNSIGNED_BYTE, this.internalFormat = u_.RGBA, this.format = u_.RGBA, this.samplerType = 0;
	}
	destroy() {}
}, fv = [
	new e(),
	new e(),
	new e()
], pv = {
	id: "buffer",
	upload(e, t, n, r, i, a = !1) {
		let o = i || t.target, s = e.resource;
		if (o === d_.TEXTURE_3D || o === d_.TEXTURE_2D_ARRAY) {
			a || t.width !== e.width || t.height !== e.height ? n.texImage3D(o, 0, t.internalFormat, e.width, e.height, e.depthOrArrayLayers, 0, t.format, t.type, s) : n.texSubImage3D(o, 0, 0, 0, 0, e.width, e.height, e.depthOrArrayLayers, t.format, t.type, s), t.width = e.width, t.height = e.height;
			return;
		}
		let c = e.width * e.height, l = a || t.width !== e.width || t.height !== e.height, u = e._updateStart > 0 || e._updateEnd < c;
		if (l) n.texImage2D(o, 0, t.internalFormat, e.width, e.height, 0, t.format, t.type, s);
		else if (u) {
			let r = s.length / c, i = et(e._updateStart, e._updateEnd, e.width, e.height, fv);
			for (let a = 0; a < i; a++) {
				let i = fv[a], c = (i.y * e.width + i.x) * r;
				n.texSubImage2D(o, 0, i.x, i.y, i.width, i.height, t.format, t.type, s.subarray(c, c + i.width * i.height * r));
			}
		} else n.texSubImage2D(o, 0, 0, 0, e.width, e.height, t.format, t.type, s);
		t.width = e.width, t.height = e.height;
	}
}, mv = {
	"bc1-rgba-unorm": !0,
	"bc1-rgba-unorm-srgb": !0,
	"bc2-rgba-unorm": !0,
	"bc2-rgba-unorm-srgb": !0,
	"bc3-rgba-unorm": !0,
	"bc3-rgba-unorm-srgb": !0,
	"bc4-r-unorm": !0,
	"bc4-r-snorm": !0,
	"bc5-rg-unorm": !0,
	"bc5-rg-snorm": !0,
	"bc6h-rgb-ufloat": !0,
	"bc6h-rgb-float": !0,
	"bc7-rgba-unorm": !0,
	"bc7-rgba-unorm-srgb": !0,
	"etc2-rgb8unorm": !0,
	"etc2-rgb8unorm-srgb": !0,
	"etc2-rgb8a1unorm": !0,
	"etc2-rgb8a1unorm-srgb": !0,
	"etc2-rgba8unorm": !0,
	"etc2-rgba8unorm-srgb": !0,
	"eac-r11unorm": !0,
	"eac-r11snorm": !0,
	"eac-rg11unorm": !0,
	"eac-rg11snorm": !0,
	"astc-4x4-unorm": !0,
	"astc-4x4-unorm-srgb": !0,
	"astc-5x4-unorm": !0,
	"astc-5x4-unorm-srgb": !0,
	"astc-5x5-unorm": !0,
	"astc-5x5-unorm-srgb": !0,
	"astc-6x5-unorm": !0,
	"astc-6x5-unorm-srgb": !0,
	"astc-6x6-unorm": !0,
	"astc-6x6-unorm-srgb": !0,
	"astc-8x5-unorm": !0,
	"astc-8x5-unorm-srgb": !0,
	"astc-8x6-unorm": !0,
	"astc-8x6-unorm-srgb": !0,
	"astc-8x8-unorm": !0,
	"astc-8x8-unorm-srgb": !0,
	"astc-10x5-unorm": !0,
	"astc-10x5-unorm-srgb": !0,
	"astc-10x6-unorm": !0,
	"astc-10x6-unorm-srgb": !0,
	"astc-10x8-unorm": !0,
	"astc-10x8-unorm-srgb": !0,
	"astc-10x10-unorm": !0,
	"astc-10x10-unorm-srgb": !0,
	"astc-12x10-unorm": !0,
	"astc-12x10-unorm-srgb": !0,
	"astc-12x12-unorm": !0,
	"astc-12x12-unorm-srgb": !0
}, hv = {
	id: "compressed",
	upload(e, t, n, r, i, a) {
		let o = i ?? t.target;
		n.pixelStorei(n.UNPACK_ALIGNMENT, 4);
		let s = e.pixelWidth, c = e.pixelHeight, l = !!mv[e.format];
		for (let r = 0; r < e.resource.length; r++) {
			let i = e.resource[r];
			l ? n.compressedTexImage2D(o, r, t.internalFormat, s, c, 0, i) : n.texImage2D(o, r, t.internalFormat, s, c, 0, t.format, t.type, i), s = Math.max(s >> 1, 1), c = Math.max(c >> 1, 1);
		}
	}
}, gv = [
	"right",
	"left",
	"top",
	"bottom",
	"front",
	"back"
];
function _v(e) {
	return {
		id: "cube",
		upload(t, n, r, i) {
			let a = t.faces;
			for (let t = 0; t < gv.length; t++) {
				let o = a[gv[t]];
				o.resource && ((e[o.uploadMethodId] || e.image).upload(o, n, r, i, d_.TEXTURE_CUBE_MAP_POSITIVE_X + t, !(n._layerInitMask & 1 << t)), n._layerInitMask |= 1 << t);
			}
			n.width = t.pixelWidth, n.height = t.pixelHeight;
		}
	};
}
// node_modules/pixi.js/lib/rendering/renderers/gl/texture/uploaders/glUploadImageResource.mjs
var vv = {
	id: "image",
	upload(e, t, n, r, i, a = !1) {
		let o = i || t.target, s = e.pixelWidth, c = e.pixelHeight, l = e.resourceWidth, u = e.resourceHeight, d = r === 2, f = a || t.width !== s || t.height !== c, p = l >= s && u >= c, m = e.resource;
		(d ? yv : bv)(n, o, t, s, c, l, u, m, f, p), t.width = s, t.height = c;
	}
};
function yv(e, t, n, r, i, a, o, s, c, l) {
	l ? c ? e.texImage2D(t, 0, n.internalFormat, r, i, 0, n.format, n.type, s) : e.texSubImage2D(t, 0, 0, 0, n.format, n.type, s) : (c && e.texImage2D(t, 0, n.internalFormat, r, i, 0, n.format, n.type, null), e.texSubImage2D(t, 0, 0, 0, a, o, n.format, n.type, s));
}
function bv(e, t, n, r, i, a, o, s, c, l) {
	l ? c ? e.texImage2D(t, 0, n.internalFormat, n.format, n.type, s) : e.texSubImage2D(t, 0, 0, 0, n.format, n.type, s) : (c && e.texImage2D(t, 0, n.internalFormat, r, i, 0, n.format, n.type, null), e.texSubImage2D(t, 0, 0, 0, n.format, n.type, s));
}
// node_modules/pixi.js/lib/rendering/renderers/gl/texture/uploaders/glUploadVideoResource.mjs
var xv = vg(), Sv = {
	id: "video",
	upload(e, t, n, r, i, a = xv) {
		if (e.isValid) vv.upload(e, t, n, r, i, a);
		else {
			let e = i ?? t.target;
			n.texImage2D(e, 0, t.internalFormat, 1, 1, 0, t.format, t.type, null);
		}
	}
}, Cv = {
	linear: 9729,
	nearest: 9728
}, wv = {
	linear: {
		linear: 9987,
		nearest: 9985
	},
	nearest: {
		linear: 9986,
		nearest: 9984
	}
}, Tv = {
	"clamp-to-edge": 33071,
	repeat: 10497,
	"mirror-repeat": 33648
}, Ev = {
	never: 512,
	less: 513,
	equal: 514,
	"less-equal": 515,
	greater: 516,
	"not-equal": 517,
	"greater-equal": 518,
	always: 519
};
// node_modules/pixi.js/lib/rendering/renderers/gl/texture/utils/applyStyleParams.mjs
function Dv(e, t, n, r, i, a, o, s) {
	let c = a;
	if (!s || e.addressModeU !== "repeat" || e.addressModeV !== "repeat" || e.addressModeW !== "repeat") {
		let n = Tv[o ? "clamp-to-edge" : e.addressModeU], r = Tv[o ? "clamp-to-edge" : e.addressModeV], a = Tv[o ? "clamp-to-edge" : e.addressModeW];
		t[i](c, t.TEXTURE_WRAP_S, n), t[i](c, t.TEXTURE_WRAP_T, r), t.TEXTURE_WRAP_R && t[i](c, t.TEXTURE_WRAP_R, a);
	}
	if (s && e.magFilter === "linear" || t[i](c, t.TEXTURE_MAG_FILTER, Cv[e.magFilter]), n) {
		if (!s || e.mipmapFilter !== "linear") {
			let n = wv[e.minFilter][e.mipmapFilter];
			t[i](c, t.TEXTURE_MIN_FILTER, n);
		}
	} else t[i](c, t.TEXTURE_MIN_FILTER, Cv[e.minFilter]);
	if (r && e.maxAnisotropy > 1) {
		let n = Math.min(e.maxAnisotropy, t.getParameter(r.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
		t[i](c, r.TEXTURE_MAX_ANISOTROPY_EXT, n);
	}
	e.compare ? (t[i](c, t.TEXTURE_COMPARE_FUNC, Ev[e.compare]), t[i](c, t.TEXTURE_COMPARE_MODE, t.COMPARE_REF_TO_TEXTURE)) : !s && t.TEXTURE_COMPARE_MODE && t[i](c, t.TEXTURE_COMPARE_MODE, t.NONE);
}
// node_modules/pixi.js/lib/rendering/renderers/gl/texture/utils/mapFormatToGlFormat.mjs
function Ov(e) {
	return {
		r8unorm: e.RED,
		r8snorm: e.RED,
		r8uint: e.RED_INTEGER,
		r8sint: e.RED_INTEGER,
		r16uint: e.RED_INTEGER,
		r16sint: e.RED_INTEGER,
		r16float: e.RED,
		rg8unorm: e.RG,
		rg8snorm: e.RG,
		rg8uint: e.RG_INTEGER,
		rg8sint: e.RG_INTEGER,
		r32uint: e.RED_INTEGER,
		r32sint: e.RED_INTEGER,
		r32float: e.RED,
		rg16uint: e.RG_INTEGER,
		rg16sint: e.RG_INTEGER,
		rg16float: e.RG,
		rgba8unorm: e.RGBA,
		"rgba8unorm-srgb": e.RGBA,
		rgba8snorm: e.RGBA,
		rgba8uint: e.RGBA_INTEGER,
		rgba8sint: e.RGBA_INTEGER,
		bgra8unorm: e.RGBA,
		"bgra8unorm-srgb": e.RGBA,
		rgb9e5ufloat: e.RGB,
		rgb10a2unorm: e.RGBA,
		rg11b10ufloat: e.RGB,
		rg32uint: e.RG_INTEGER,
		rg32sint: e.RG_INTEGER,
		rg32float: e.RG,
		rgba16uint: e.RGBA_INTEGER,
		rgba16sint: e.RGBA_INTEGER,
		rgba16float: e.RGBA,
		rgba32uint: e.RGBA_INTEGER,
		rgba32sint: e.RGBA_INTEGER,
		rgba32float: e.RGBA,
		stencil8: e.STENCIL_INDEX8,
		depth16unorm: e.DEPTH_COMPONENT,
		depth24plus: e.DEPTH_COMPONENT,
		"depth24plus-stencil8": e.DEPTH_STENCIL,
		depth32float: e.DEPTH_COMPONENT,
		"depth32float-stencil8": e.DEPTH_STENCIL
	};
}
// node_modules/pixi.js/lib/rendering/renderers/gl/texture/utils/mapFormatToGlInternalFormat.mjs
function kv(e, t) {
	let n = {}, r = e.RGBA;
	return e instanceof oe.get().getWebGLRenderingContext() ? t.srgb && (n = {
		"rgba8unorm-srgb": t.srgb.SRGB8_ALPHA8_EXT,
		"bgra8unorm-srgb": t.srgb.SRGB8_ALPHA8_EXT
	}) : (n = {
		"rgba8unorm-srgb": e.SRGB8_ALPHA8,
		"bgra8unorm-srgb": e.SRGB8_ALPHA8
	}, r = e.RGBA8), {
		r8unorm: e.R8,
		r8snorm: e.R8_SNORM,
		r8uint: e.R8UI,
		r8sint: e.R8I,
		r16uint: e.R16UI,
		r16sint: e.R16I,
		r16float: e.R16F,
		rg8unorm: e.RG8,
		rg8snorm: e.RG8_SNORM,
		rg8uint: e.RG8UI,
		rg8sint: e.RG8I,
		r32uint: e.R32UI,
		r32sint: e.R32I,
		r32float: e.R32F,
		rg16uint: e.RG16UI,
		rg16sint: e.RG16I,
		rg16float: e.RG16F,
		rgba8unorm: e.RGBA,
		...n,
		rgba8snorm: e.RGBA8_SNORM,
		rgba8uint: e.RGBA8UI,
		rgba8sint: e.RGBA8I,
		bgra8unorm: r,
		rgb9e5ufloat: e.RGB9_E5,
		rgb10a2unorm: e.RGB10_A2,
		rg11b10ufloat: e.R11F_G11F_B10F,
		rg32uint: e.RG32UI,
		rg32sint: e.RG32I,
		rg32float: e.RG32F,
		rgba16uint: e.RGBA16UI,
		rgba16sint: e.RGBA16I,
		rgba16float: e.RGBA16F,
		rgba32uint: e.RGBA32UI,
		rgba32sint: e.RGBA32I,
		rgba32float: e.RGBA32F,
		stencil8: e.STENCIL_INDEX8,
		depth16unorm: e.DEPTH_COMPONENT16,
		depth24plus: e.DEPTH_COMPONENT24,
		"depth24plus-stencil8": e.DEPTH24_STENCIL8,
		depth32float: e.DEPTH_COMPONENT32F,
		"depth32float-stencil8": e.DEPTH32F_STENCIL8,
		...t.s3tc ? {
			"bc1-rgba-unorm": t.s3tc.COMPRESSED_RGBA_S3TC_DXT1_EXT,
			"bc2-rgba-unorm": t.s3tc.COMPRESSED_RGBA_S3TC_DXT3_EXT,
			"bc3-rgba-unorm": t.s3tc.COMPRESSED_RGBA_S3TC_DXT5_EXT
		} : {},
		...t.s3tc_sRGB ? {
			"bc1-rgba-unorm-srgb": t.s3tc_sRGB.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT,
			"bc2-rgba-unorm-srgb": t.s3tc_sRGB.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT,
			"bc3-rgba-unorm-srgb": t.s3tc_sRGB.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT
		} : {},
		...t.rgtc ? {
			"bc4-r-unorm": t.rgtc.COMPRESSED_RED_RGTC1_EXT,
			"bc4-r-snorm": t.rgtc.COMPRESSED_SIGNED_RED_RGTC1_EXT,
			"bc5-rg-unorm": t.rgtc.COMPRESSED_RED_GREEN_RGTC2_EXT,
			"bc5-rg-snorm": t.rgtc.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT
		} : {},
		...t.bptc ? {
			"bc6h-rgb-float": t.bptc.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT,
			"bc6h-rgb-ufloat": t.bptc.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT,
			"bc7-rgba-unorm": t.bptc.COMPRESSED_RGBA_BPTC_UNORM_EXT,
			"bc7-rgba-unorm-srgb": t.bptc.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT
		} : {},
		...t.etc ? {
			"etc2-rgb8unorm": t.etc.COMPRESSED_RGB8_ETC2,
			"etc2-rgb8unorm-srgb": t.etc.COMPRESSED_SRGB8_ETC2,
			"etc2-rgb8a1unorm": t.etc.COMPRESSED_RGB8_PUNCHTHROUGH_ALPHA1_ETC2,
			"etc2-rgb8a1unorm-srgb": t.etc.COMPRESSED_SRGB8_PUNCHTHROUGH_ALPHA1_ETC2,
			"etc2-rgba8unorm": t.etc.COMPRESSED_RGBA8_ETC2_EAC,
			"etc2-rgba8unorm-srgb": t.etc.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC,
			"eac-r11unorm": t.etc.COMPRESSED_R11_EAC,
			"eac-rg11unorm": t.etc.COMPRESSED_SIGNED_RG11_EAC
		} : {},
		...t.astc ? {
			"astc-4x4-unorm": t.astc.COMPRESSED_RGBA_ASTC_4x4_KHR,
			"astc-4x4-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR,
			"astc-5x4-unorm": t.astc.COMPRESSED_RGBA_ASTC_5x4_KHR,
			"astc-5x4-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR,
			"astc-5x5-unorm": t.astc.COMPRESSED_RGBA_ASTC_5x5_KHR,
			"astc-5x5-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR,
			"astc-6x5-unorm": t.astc.COMPRESSED_RGBA_ASTC_6x5_KHR,
			"astc-6x5-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR,
			"astc-6x6-unorm": t.astc.COMPRESSED_RGBA_ASTC_6x6_KHR,
			"astc-6x6-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR,
			"astc-8x5-unorm": t.astc.COMPRESSED_RGBA_ASTC_8x5_KHR,
			"astc-8x5-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR,
			"astc-8x6-unorm": t.astc.COMPRESSED_RGBA_ASTC_8x6_KHR,
			"astc-8x6-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR,
			"astc-8x8-unorm": t.astc.COMPRESSED_RGBA_ASTC_8x8_KHR,
			"astc-8x8-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR,
			"astc-10x5-unorm": t.astc.COMPRESSED_RGBA_ASTC_10x5_KHR,
			"astc-10x5-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR,
			"astc-10x6-unorm": t.astc.COMPRESSED_RGBA_ASTC_10x6_KHR,
			"astc-10x6-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR,
			"astc-10x8-unorm": t.astc.COMPRESSED_RGBA_ASTC_10x8_KHR,
			"astc-10x8-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR,
			"astc-10x10-unorm": t.astc.COMPRESSED_RGBA_ASTC_10x10_KHR,
			"astc-10x10-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR,
			"astc-12x10-unorm": t.astc.COMPRESSED_RGBA_ASTC_12x10_KHR,
			"astc-12x10-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR,
			"astc-12x12-unorm": t.astc.COMPRESSED_RGBA_ASTC_12x12_KHR,
			"astc-12x12-unorm-srgb": t.astc.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR
		} : {}
	};
}
// node_modules/pixi.js/lib/rendering/renderers/gl/texture/utils/mapFormatToGlType.mjs
function Av(e) {
	return {
		r8unorm: e.UNSIGNED_BYTE,
		r8snorm: e.BYTE,
		r8uint: e.UNSIGNED_BYTE,
		r8sint: e.BYTE,
		r16uint: e.UNSIGNED_SHORT,
		r16sint: e.SHORT,
		r16float: e.HALF_FLOAT,
		rg8unorm: e.UNSIGNED_BYTE,
		rg8snorm: e.BYTE,
		rg8uint: e.UNSIGNED_BYTE,
		rg8sint: e.BYTE,
		r32uint: e.UNSIGNED_INT,
		r32sint: e.INT,
		r32float: e.FLOAT,
		rg16uint: e.UNSIGNED_SHORT,
		rg16sint: e.SHORT,
		rg16float: e.HALF_FLOAT,
		rgba8unorm: e.UNSIGNED_BYTE,
		"rgba8unorm-srgb": e.UNSIGNED_BYTE,
		rgba8snorm: e.BYTE,
		rgba8uint: e.UNSIGNED_BYTE,
		rgba8sint: e.BYTE,
		bgra8unorm: e.UNSIGNED_BYTE,
		"bgra8unorm-srgb": e.UNSIGNED_BYTE,
		rgb9e5ufloat: e.UNSIGNED_INT_5_9_9_9_REV,
		rgb10a2unorm: e.UNSIGNED_INT_2_10_10_10_REV,
		rg11b10ufloat: e.UNSIGNED_INT_10F_11F_11F_REV,
		rg32uint: e.UNSIGNED_INT,
		rg32sint: e.INT,
		rg32float: e.FLOAT,
		rgba16uint: e.UNSIGNED_SHORT,
		rgba16sint: e.SHORT,
		rgba16float: e.HALF_FLOAT,
		rgba32uint: e.UNSIGNED_INT,
		rgba32sint: e.INT,
		rgba32float: e.FLOAT,
		stencil8: e.UNSIGNED_BYTE,
		depth16unorm: e.UNSIGNED_SHORT,
		depth24plus: e.UNSIGNED_INT,
		"depth24plus-stencil8": e.UNSIGNED_INT_24_8,
		depth32float: e.FLOAT,
		"depth32float-stencil8": e.FLOAT_32_UNSIGNED_INT_24_8_REV
	};
}
// node_modules/pixi.js/lib/rendering/renderers/gl/texture/utils/mapViewDimensionToGlTarget.mjs
function jv(e) {
	return {
		"2d": e.TEXTURE_2D,
		cube: e.TEXTURE_CUBE_MAP,
		"1d": null,
		"3d": e?.TEXTURE_3D || null,
		"2d-array": e?.TEXTURE_2D_ARRAY || null,
		"cube-array": e?.TEXTURE_CUBE_MAP_ARRAY || null
	};
}
// node_modules/pixi.js/lib/rendering/renderers/gl/texture/GlTextureSystem.mjs
var Mv = 4, Nv = class e {
	constructor(t) {
		this._glSamplers = /* @__PURE__ */ Object.create(null), this._boundTextures = [], this._integerUnits = 0, this._activeTextureLocation = -1, this._boundSamplers = /* @__PURE__ */ Object.create(null), this._premultiplyAlpha = !1, this._useSeparateSamplers = !1, this._renderer = t, this._managedTextures = new be({
			renderer: t,
			type: "resource",
			onUnload: this.onSourceUnload.bind(this),
			name: "glTexture"
		});
		let n = {
			image: vv,
			buffer: pv,
			video: Sv,
			compressed: hv,
			...e.uploadExtensions
		};
		this._uploads = {
			...n,
			cube: _v(n)
		};
	}
	get managedTextures() {
		return Object.values(this._managedTextures.items);
	}
	contextChange(e) {
		this._gl = e, this._mapFormatToInternalFormat || (this._mapFormatToInternalFormat = kv(e, this._renderer.context.extensions), this._mapFormatToType = Av(e), this._mapFormatToFormat = Ov(e), this._mapViewDimensionToGlTarget = jv(e)), this._managedTextures.removeAll(!0), this._glSamplers = /* @__PURE__ */ Object.create(null), this._boundSamplers = /* @__PURE__ */ Object.create(null), this._premultiplyAlpha = !1;
		for (let e = 0; e < 16; e++) this.bind(o.EMPTY, e);
	}
	initSource(e) {
		this.bind(e);
	}
	bind(e, t = 0) {
		let n = e.source;
		e ? (this.bindSource(n, t), this._useSeparateSamplers && this._bindSampler(n.style, t)) : (this.bindSource(null, t), this._useSeparateSamplers && this._bindSampler(null, t));
	}
	bindSource(e, t = 0) {
		let n = this._gl;
		if (e._gcLastUsed = this._renderer.gc.now, this._boundTextures[t] !== e) {
			this._setBoundTexture(t, e), this._activateLocation(t), e ||= o.EMPTY.source;
			let r = this.getGlSource(e);
			n.bindTexture(r.target, r.texture);
		}
	}
	unbindIntegerTextures(e) {
		if (e >= 32) return;
		let t = this._integerUnits >>> e << e;
		for (; t;) {
			let e = 31 - Math.clz32(t);
			t &= ~(1 << e), this.bind(o.EMPTY, e);
		}
	}
	_setBoundTexture(e, t) {
		this._boundTextures[e] = t, e < 0 || e > 31 || t && t.viewDimension === "2d" && (ee(t.format) ? this._integerUnits |= 1 << e : this._integerUnits &= ~(1 << e));
	}
	_bindSampler(e, t = 0) {
		let n = this._gl;
		if (!e) {
			this._boundSamplers[t] = null, n.bindSampler(t, null);
			return;
		}
		let r = this._getGlSampler(e);
		this._boundSamplers[t] !== r && (this._boundSamplers[t] = r, n.bindSampler(t, r));
	}
	unbind(e) {
		let t = e.source, n = this._boundTextures, r = this._gl;
		for (let e = 0; e < n.length; e++) if (n[e] === t) {
			this._activateLocation(e);
			let n = this.getGlSource(t);
			r.bindTexture(n.target, null), this._setBoundTexture(e, null);
		}
	}
	_activateLocation(e) {
		this._activeTextureLocation !== e && (this._activeTextureLocation = e, this._gl.activeTexture(this._gl.TEXTURE0 + e));
	}
	_initSource(e) {
		let t = this._gl, n = new dv(t.createTexture());
		if (n.type = this._mapFormatToType[e.format], n.internalFormat = this._mapFormatToInternalFormat[e.format], n.format = this._mapFormatToFormat[e.format], n.target = this._mapViewDimensionToGlTarget[e.viewDimension], n.target === null) throw Error(`Unsupported view dimension: ${e.viewDimension} with this webgl version: ${this._renderer.context.webGLVersion}`);
		if (e.autoGenerateMipmaps && (this._renderer.context.supports.nonPowOf2mipmaps || e.isPowerOfTwo)) {
			let t = Math.max(e.width, e.height, e.depth);
			e.mipLevelCount = Math.floor(Math.log2(t)) + 1;
		}
		return e._gpuData[this._renderer.uid] = n, this._managedTextures.add(e) && (e.on("update", this.onSourceUpdate, this), e.on("resize", this.onSourceUpdate, this), e.on("styleChange", this.onStyleChange, this), e.on("updateMipmaps", this.onUpdateMipmaps, this)), this.onSourceUpdate(e), this.updateStyle(e, !1), n;
	}
	onStyleChange(e) {
		this.updateStyle(e, !1);
	}
	updateStyle(e, t) {
		let n = this._gl, r = this.getGlSource(e);
		n.bindTexture(r.target, r.texture), this._setBoundTexture(this._activeTextureLocation, e), Dv(e.style, n, e.mipLevelCount > 1, this._renderer.context.extensions.anisotropicFiltering, "texParameteri", r.target, !this._renderer.context.supports.nonPowOf2wrapping && !e.isPowerOfTwo, t);
	}
	onSourceUnload(e, t = !1) {
		let n = e._gpuData[this._renderer.uid];
		n && (t || (this.unbind(e), this._gl.deleteTexture(n.texture), n.msaaRenderBuffer && this._gl.deleteRenderbuffer(n.msaaRenderBuffer)), e.off("update", this.onSourceUpdate, this), e.off("resize", this.onSourceUpdate, this), e.off("styleChange", this.onStyleChange, this), e.off("updateMipmaps", this.onUpdateMipmaps, this));
	}
	onSourceUpdate(e) {
		let t = this._gl, n = this.getGlSource(e);
		t.bindTexture(n.target, n.texture), this._setBoundTexture(this._activeTextureLocation, e);
		let r = e.alphaMode === "premultiply-alpha-on-upload" && !ee(e.format) && n.target !== t.TEXTURE_3D && n.target !== t.TEXTURE_2D_ARRAY;
		if (this._premultiplyAlpha !== r && (this._premultiplyAlpha = r, t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL, r)), this._uploads[e.uploadMethodId]) this._uploads[e.uploadMethodId].upload(e, n, t, this._renderer.context.webGLVersion);
		else if (n.target === t.TEXTURE_2D) this._initEmptyTexture2D(n, e);
		else if (n.target === t.TEXTURE_2D_ARRAY || n.target === t.TEXTURE_3D) this._initEmptyTexture3D(n, e);
		else if (n.target === t.TEXTURE_CUBE_MAP) this._initEmptyTextureCube(n, e);
		else throw Error("[GlTextureSystem] Unsupported texture target for empty allocation.");
		this._applyMipRange(n, e), e.autoGenerateMipmaps && e.mipLevelCount > 1 && this.onUpdateMipmaps(e, !1);
	}
	onUpdateMipmaps(e, t = !0) {
		t && this.bindSource(e, 0);
		let n = this.getGlSource(e);
		this._gl.generateMipmap(n.target);
	}
	_initEmptyTexture2D(e, t) {
		let n = this._gl;
		n.texImage2D(n.TEXTURE_2D, 0, e.internalFormat, t.pixelWidth, t.pixelHeight, 0, e.format, e.type, null);
		let r = Math.max(t.pixelWidth >> 1, 1), i = Math.max(t.pixelHeight >> 1, 1);
		for (let a = 1; a < t.mipLevelCount; a++) n.texImage2D(n.TEXTURE_2D, a, e.internalFormat, r, i, 0, e.format, e.type, null), r = Math.max(r >> 1, 1), i = Math.max(i >> 1, 1);
	}
	_initEmptyTexture3D(e, t) {
		let n = this._gl, r = e.target === n.TEXTURE_3D, i = t.pixelWidth, a = t.pixelHeight, o = t.depthOrArrayLayers;
		for (let s = 0; s < t.mipLevelCount; s++) n.texImage3D(e.target, s, e.internalFormat, i, a, o, 0, e.format, e.type, null), i = Math.max(i >> 1, 1), a = Math.max(a >> 1, 1), r && (o = Math.max(o >> 1, 1));
	}
	_initEmptyTextureCube(e, t) {
		let n = this._gl;
		for (let r = 0; r < 6; r++) n.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X + r, 0, e.internalFormat, t.pixelWidth, t.pixelHeight, 0, e.format, e.type, null);
		let r = Math.max(t.pixelWidth >> 1, 1), i = Math.max(t.pixelHeight >> 1, 1);
		for (let a = 1; a < t.mipLevelCount; a++) {
			for (let t = 0; t < 6; t++) n.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X + t, a, e.internalFormat, r, i, 0, e.format, e.type, null);
			r = Math.max(r >> 1, 1), i = Math.max(i >> 1, 1);
		}
	}
	_applyMipRange(e, t) {
		if (this._renderer.context.webGLVersion !== 2 || t.mipLevelCount <= 1) return;
		let n = this._gl, r = Math.max((t.mipLevelCount | 0) - 1, 0);
		n.texParameteri(e.target, n.TEXTURE_BASE_LEVEL, 0), n.texParameteri(e.target, n.TEXTURE_MAX_LEVEL, r);
	}
	_initSampler(e) {
		let t = this._gl, n = this._gl.createSampler();
		return this._glSamplers[e._resourceId] = n, Dv(e, t, this._boundTextures[this._activeTextureLocation].mipLevelCount > 1, this._renderer.context.extensions.anisotropicFiltering, "samplerParameteri", n, !1, !0), this._glSamplers[e._resourceId];
	}
	_getGlSampler(e) {
		return this._glSamplers[e._resourceId] || this._initSampler(e);
	}
	getGlSource(e) {
		return e._gcLastUsed = this._renderer.gc.now, e._gpuData[this._renderer.uid] || this._initSource(e);
	}
	getMsaaRenderBuffer(e) {
		let t = this._gl, n = this.getGlSource(e);
		return n.msaaRenderBuffer ??= t.createRenderbuffer(), (n.msaaWidth !== e.pixelWidth || n.msaaHeight !== e.pixelHeight) && (n.msaaWidth = e.pixelWidth, n.msaaHeight = e.pixelHeight, t.bindRenderbuffer(t.RENDERBUFFER, n.msaaRenderBuffer), t.renderbufferStorageMultisample(t.RENDERBUFFER, 4, n.internalFormat, e.pixelWidth, e.pixelHeight)), n.msaaRenderBuffer;
	}
	generateCanvas(e) {
		let { pixels: t, width: n, height: r } = this.getPixels(e), i = oe.get().createCanvas();
		i.width = n, i.height = r;
		let a = i.getContext("2d");
		if (a) {
			let e = a.createImageData(n, r);
			e.data.set(t), a.putImageData(e, 0, 0);
		}
		return i;
	}
	getPixels(e) {
		let t = e.source.resolution, n = e.frame, r = Math.max(Math.round(n.width * t), 1), i = Math.max(Math.round(n.height * t), 1), a = new Uint8Array(Mv * r * i), o = this._renderer, s = o.renderTarget.getRenderTarget(e), c = o.renderTarget.getGpuRenderTarget(s), l = o.gl;
		return o.renderTarget.adaptor.bindFramebuffer(c.resolveTargetFramebuffer), l.readPixels(Math.round(n.x * t), Math.round(n.y * t), r, i, l.RGBA, l.UNSIGNED_BYTE, a), {
			pixels: new Uint8ClampedArray(a.buffer),
			width: r,
			height: i
		};
	}
	destroy() {
		this._managedTextures.destroy(), this._glSamplers = null, this._boundTextures = null, this._boundSamplers = null, this._mapFormatToInternalFormat = null, this._mapFormatToType = null, this._mapFormatToFormat = null, this._uploads = null, this._renderer = null;
	}
	resetState() {
		let e = this._renderer.limits.maxTextures;
		this._activeTextureLocation = -1, this._boundTextures.fill(null), this._integerUnits = e >= 32 ? -1 : (1 << e) - 1, this._boundSamplers = /* @__PURE__ */ Object.create(null);
		let t = this._gl;
		this._premultiplyAlpha = !1, t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL, this._premultiplyAlpha);
	}
};
Nv.extension = {
	type: [T.WebGLSystem],
	name: "texture"
}, Nv.uploadExtensions = /* @__PURE__ */ Object.create(null);
var Pv = Nv;
_.handleByMap(T.TextureUploaderWebGL, Pv.uploadExtensions);
// node_modules/pixi.js/lib/scene/graphics/gl/AbstractGlGraphicsAdaptor.mjs
var Fv = class {
	_getShader(e) {
		return this.shader;
	}
	execute(e, t) {
		let n = t.context, r = e.renderer, i = this._getRenderData(r, n), { batcher: a, instructions: o } = i, s = n.customShader || this._getShader(i);
		s.groups[0] = r.globalUniforms.bindGroup, r.state.set(e.state), r.shader.bind(s), r.geometry.bind(a.geometry, s.glProgram);
		let c = o.instructions;
		for (let e = 0; e < o.instructionSize; e++) {
			let t = c[e];
			if (t.size) {
				for (let e = 0; e < t.textures.count; e++) r.texture.bind(t.textures.textures[e], e);
				r.texture.unbindIntegerTextures(t.textures.count), r.geometry.draw(t.topology, t.size, t.start);
			}
		}
	}
	destroy() {
		this.shader.destroy(!0), this.shader = null;
	}
}, Iv = class extends Fv {
	contextChange(e) {
		let t = new S({
			uColor: {
				value: new Float32Array([
					1,
					1,
					1,
					1
				]),
				type: "vec4<f32>"
			},
			uTransformMatrix: {
				value: new I(),
				type: "mat3x3<f32>"
			},
			uRound: {
				value: 0,
				type: "f32"
			}
		}), n = e.limits.maxBatchableTextures, r = Ie({
			name: "graphics",
			bits: [
				_e,
				Pe(n),
				Ze,
				xe
			]
		});
		this.shader = new y({
			glProgram: r,
			resources: {
				localUniforms: t,
				batchSamplers: Ee(n)
			}
		});
	}
	_getRenderData(e, t) {
		return e.graphicsContext.getContextRenderData(t);
	}
};
Iv.extension = {
	type: [T.WebGLPipesAdaptor],
	name: "graphics"
};
// node_modules/pixi.js/lib/scene/mesh/gl/GlMeshAdaptor.mjs
var Lv = class {
	init() {
		let e = Ie({
			name: "mesh",
			bits: [
				Ze,
				We,
				xe
			]
		});
		this._shader = new y({
			glProgram: e,
			resources: {
				uTexture: o.EMPTY.source,
				textureUniforms: { uTextureMatrix: {
					type: "mat3x3<f32>",
					value: new I()
				} }
			}
		});
	}
	execute(e, t) {
		let n = e.renderer, r = t._shader;
		if (!r) {
			r = this._shader;
			let e = t.texture, n = e.source;
			r.resources.uTexture = n, r.resources.uSampler = n.style, r.resources.textureUniforms.uniforms.uTextureMatrix = e.textureMatrix.mapCoord;
		} else if (!r.glProgram) {
			R("Mesh shader has no glProgram", t.shader);
			return;
		}
		r.groups[100] = n.globalUniforms.bindGroup, r.groups[101] = e.localUniformsBindGroup, n.encoder.draw({
			geometry: t._geometry,
			shader: r,
			state: t.state
		});
	}
	destroy() {
		this._shader.destroy(!0), this._shader = null;
	}
};
Lv.extension = {
	type: [T.WebGLPipesAdaptor],
	name: "mesh"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/WebGLRenderer.mjs
var Rv = /* @__PURE__ */ N({ WebGLRenderer: () => Kv }), zv = [
	...Ae,
	k_,
	y_,
	l_,
	S_,
	s_,
	Pv,
	j_,
	g_,
	tv,
	Z_,
	x_,
	uv,
	w_,
	b_
], Bv = [...De], Vv = [
	xg,
	Lv,
	Iv
], Hv = [], Uv = [], Wv = [], Gv = [];
_.handleByNamedList(T.WebGLSystem, Hv), _.handleByNamedList(T.WebGLPipes, Uv), _.handleByNamedList(T.WebGLPipesAdaptor, Wv), _.handleByNamedList(T.WebGLLoader, Gv), _.add(...zv, ...Bv, ...Vv);
var Kv = class extends fe {
	constructor() {
		let e = {
			name: "webgl",
			type: ie.WEBGL,
			systems: Hv,
			renderPipes: Uv,
			renderPipeAdaptors: Wv,
			loaders: Gv
		};
		super(e);
	}
}, qv = 0, Jv = class {
	constructor(e, t, n, r, i, a) {
		this.autoGarbageCollect = !0, this._gpuData = null, this.gpuBindGroup = e, this._gcLastUsed = t, this.keyLow = n, this.keyHigh = r, this.layoutKey = i, this.cacheId = a;
	}
	unload() {
		this.gpuBindGroup = null;
	}
}, Yv = class {
	constructor(e) {
		this._hash = /* @__PURE__ */ Object.create(null), this._cacheId = 0, this._renderer = e, e.gc.addResourceHash(this, "_hash", "resource"), e.gc.addCollection(this, "_hash", "hash");
	}
	contextChange(e) {
		this._gpu = e, this._cacheId = ++qv, this._hash = /* @__PURE__ */ Object.create(null);
	}
	getBindGroup(e, t, n) {
		let r = t._layoutKey << 4 | n, i = e._gpuEntry;
		if (i !== null && e._gpuEntryLayoutKey === r && i.gpuBindGroup !== null && i.cacheId === this._cacheId) return i._gcLastUsed = this._renderer.gc.now, i.gpuBindGroup;
		let a = e._keyLow, o = e._keyHigh, s = (a ^ Math.imul(r + 1, 2654435761)) & 1073741823;
		return i = this._hash[s], i && i.keyLow === a && i.keyHigh === o && i.layoutKey === r ? i._gcLastUsed = this._renderer.gc.now : (i = new Jv(this._createBindGroup(e, t, n), this._renderer.gc.now, a, o, r, this._cacheId), this._hash[s] = i), e._gpuEntry = i, e._gpuEntryLayoutKey = r, i.gpuBindGroup;
	}
	_createBindGroup(e, t, n) {
		let r = this._gpu.device, i = t.layout[n], a = e.layout, o = [], s = this._renderer;
		for (let t in i) {
			let n = e.resources[a ? a[t] : i[t]];
			if (!n || n.destroyed) throw Error(`[BindGroup] no usable resource for the shader's '${t}' binding: it was never set, was destroyed while a shader still uses it, or is missing from the bind group's layout.`);
			let r;
			if (n._resourceType === "uniformGroup") {
				let e = n;
				s.ubo.updateUniformGroup(e);
				let t = e.buffer;
				r = {
					buffer: s.buffer.getGPUBuffer(t),
					offset: 0,
					size: t.descriptor.size
				};
			} else if (n._resourceType === "buffer") {
				let e = n;
				r = {
					buffer: s.buffer.getGPUBuffer(e),
					offset: 0,
					size: e.descriptor.size
				};
			} else if (n._resourceType === "bufferResource") {
				let e = n;
				r = {
					buffer: s.buffer.getGPUBuffer(e.buffer),
					offset: e.offset,
					size: e.size
				};
			} else if (n._resourceType === "textureSampler") {
				let e = n;
				r = s.texture.getGpuSampler(e);
			} else if (n._resourceType === "textureSource") {
				let e = n;
				r = s.texture.getTextureView(e);
			} else if (n._resourceType === "textureView") {
				let e = n;
				r = s.texture.getTextureView(e.source, e.viewDescriptor);
			}
			o.push({
				binding: i[t],
				resource: r
			});
		}
		let c = s.shader.getProgramData(t).bindGroups[n];
		return r.createBindGroup({
			layout: c,
			entries: o
		});
	}
	destroy() {
		this._hash = null, this._renderer = null;
	}
};
Yv.extension = {
	type: [T.WebGPUSystem],
	name: "bindGroup"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/buffer/GpuBufferSystem.mjs
var Xv = class {
	constructor(e) {
		this.gpuBuffer = e;
	}
	destroy() {
		this.gpuBuffer.destroy(), this.gpuBuffer = null;
	}
}, Zv = class {
	constructor(e) {
		this._renderer = e, this._managedBuffers = new be({
			renderer: e,
			type: "resource",
			onUnload: this.onBufferUnload.bind(this),
			name: "gpuBuffer"
		});
	}
	contextChange(e) {
		this._gpu = e, this.destroyAll();
	}
	getGPUBuffer(e) {
		return e._gcLastUsed = this._renderer.gc.now, e._gpuData[this._renderer.uid]?.gpuBuffer || this.createGPUBuffer(e);
	}
	updateBuffer(e) {
		let t = this.getGPUBuffer(e), n = e.data;
		return e._updateID && n && (e._updateID = 0, this._gpu.device.queue.writeBuffer(t, e._updateOffset, n.buffer, n.byteOffset + e._updateOffset, (e._updateSize || n.byteLength) + 3 & -4)), t;
	}
	destroyAll() {
		this._managedBuffers.removeAll();
	}
	onBufferUnload(e) {
		e.off("update", this.updateBuffer, this), e.off("change", this.onBufferChange, this);
	}
	createGPUBuffer(e) {
		let t = this._gpu.device.createBuffer(e.descriptor);
		return e._updateID = 0, e.data && (de(e.data.buffer, t.getMappedRange(), e.data.byteOffset, e.data.byteLength), t.unmap()), e._gpuData[this._renderer.uid] = new Xv(t), this._managedBuffers.add(e) && (e.on("update", this.updateBuffer, this), e.on("change", this.onBufferChange, this)), t;
	}
	onBufferChange(e) {
		this._managedBuffers.remove(e), e._updateID = 0, this.createGPUBuffer(e);
	}
	destroy() {
		this._managedBuffers.destroy(), this._renderer = null, this._gpu = null;
	}
};
Zv.extension = {
	type: [T.WebGPUSystem],
	name: "buffer"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/buffer/UboBatch.mjs
var Qv = class {
	constructor({ minUniformOffsetAlignment: e }) {
		this._minUniformOffsetAlignment = 256, this.byteIndex = 0, this._minUniformOffsetAlignment = e, this.data = /* @__PURE__ */ new Float32Array(65535);
	}
	clear() {
		this.byteIndex = 0;
	}
	addEmptyGroup(e) {
		if (e > this._minUniformOffsetAlignment / 4) throw Error(`UniformBufferBatch: array is too large: ${e * 4}`);
		let t = this.byteIndex, n = t + e * 4;
		if (n = Math.ceil(n / this._minUniformOffsetAlignment) * this._minUniformOffsetAlignment, n > this.data.length * 4) throw Error("UniformBufferBatch: ubo batch got too big");
		return this.byteIndex = n, t;
	}
	addGroup(e) {
		let t = this.addEmptyGroup(e.length);
		for (let n = 0; n < e.length; n++) this.data[t / 4 + n] = e[n];
		return t;
	}
	destroy() {
		this.data = null;
	}
}, $v = class {
	constructor(e) {
		this._colorMaskCache = 15, this._renderer = e;
	}
	setMask(e) {
		this._colorMaskCache !== e && (this._colorMaskCache = e, this._renderer.pipeline.setColorMask(e));
	}
	destroy() {
		this._renderer = null, this._colorMaskCache = null;
	}
};
$v.extension = {
	type: [T.WebGPUSystem],
	name: "colorMask"
};
// node_modules/pixi.js/lib/utils/browser/isWebKit.mjs
function ey(e) {
	let { userAgent: t } = oe.get().getNavigator();
	if (!/AppleWebKit\//.test(t) || /Chrome\/|Chromium\//.test(t)) return !1;
	if (!e) return !0;
	let n = /Version\/([\d.]+)/.exec(t)?.[1];
	return !n || !(e.from && ty(n, e.from) < 0 || e.before && ty(n, e.before) >= 0);
}
function ty(e, t) {
	let n = e.split("."), r = t.split(".");
	for (let e = 0; e < Math.max(n.length, r.length); e++) {
		let t = (parseInt(n[e], 10) || 0) - (parseInt(r[e], 10) || 0);
		if (t) return t;
	}
	return 0;
}
// node_modules/pixi.js/lib/rendering/renderers/gpu/GpuDeviceSystem.mjs
var ny = /* @__PURE__ */ new Set([
	"apple",
	"arm",
	"qualcomm",
	"img-tec"
]), ry = class {
	constructor(e) {
		this._renderer = e;
	}
	async init(e) {
		return this._initPromise ||= (this._options = e, (e.gpu ? Promise.resolve(e.gpu) : this._createDeviceAndAdaptor(e)).then((e) => this._setGpu(e))), this._initPromise;
	}
	_setGpu(e) {
		this.gpu = e, this.extensions = {
			transientAttachment: typeof GPUTextureUsage.TRANSIENT_ATTACHMENT == "number" && !ey({
				from: "27.1",
				before: "28"
			}),
			tileBased: ny.has(e.adapter?.info?.vendor)
		}, this._options.gpu || e.device.lost.then(() => this._restoreDevice()).catch((e) => R("WebGPU device was lost and could not be restored", e)), this._renderer.runners.contextChange.emit(this.gpu);
	}
	async _restoreDevice() {
		if (!this._renderer) return;
		let e = await this._createDeviceAndAdaptor(this._options);
		this._renderer ? this._setGpu(e) : e.device.destroy();
	}
	contextChange(e) {
		this._renderer.gpu = e;
	}
	async _createDeviceAndAdaptor(e) {
		let t = await oe.get().getNavigator().gpu.requestAdapter({
			powerPreference: e.powerPreference,
			forceFallbackAdapter: e.forceFallbackAdapter
		});
		if (!t) throw Error("WebGPU not supported. No GPU adapter was returned by navigator.gpu.requestAdapter().");
		let n = [
			"texture-compression-bc",
			"texture-compression-astc",
			"texture-compression-etc2",
			"indirect-first-instance",
			"bgra8unorm-storage",
			"texture-formats-tier1"
		].filter((e) => t.features.has(e));
		return {
			adapter: t,
			device: await t.requestDevice({
				requiredFeatures: n,
				requiredLimits: {
					maxSampledTexturesPerShaderStage: t.limits.maxSampledTexturesPerShaderStage,
					maxSamplersPerShaderStage: t.limits.maxSamplersPerShaderStage,
					minUniformBufferOffsetAlignment: t.limits.minUniformBufferOffsetAlignment
				}
			})
		};
	}
	destroy() {
		this._options?.gpu || this.gpu?.device.destroy(), this.gpu = null, this.extensions = null, this._renderer = null;
	}
};
ry.extension = {
	type: [T.WebGPUSystem],
	name: "device"
}, ry.defaultOptions = {
	powerPreference: void 0,
	forceFallbackAdapter: !1
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/RenderBundle.mjs
var iy = class {
	constructor(e, t, n, r) {
		this.gpuBundle = e, this.stateKey = t, this.device = n, this.label = r;
	}
}, ay = class {
	constructor(e) {
		this._boundBindGroup = /* @__PURE__ */ Object.create(null), this._boundVertexBuffer = /* @__PURE__ */ Object.create(null), this._renderer = e;
		for (let e = 0; e < 16; e++) this._boundBindGroup[e] = {
			bindGroup: null,
			program: null,
			entry: null
		};
	}
	renderStart() {
		this.commandFinished = new Promise((e) => {
			this._resolveCommandFinished = e;
		}), this.commandEncoder = this._renderer.gpu.device.createCommandEncoder();
	}
	beginRenderPass(e) {
		return this.endRenderPass(), this._clearCache(), this._passEncoder = this.commandEncoder.beginRenderPass(e.descriptor), this.renderPassEncoder = this._passEncoder, this._passEncoder;
	}
	endRenderPass() {
		this._passEncoder && this._passEncoder.end(), this.renderPassEncoder = null, this._passEncoder = null;
	}
	beginBundle(e) {
		if (this._passEncoder !== this.renderPassEncoder) throw Error("Cannot begin a new render bundle while one is already being recorded.");
		this._clearCache();
		let t = this._renderer.pipeline, n = t.getBundleDescriptor();
		n.label = e, this._bundleStateKey = t.bundleStateKey, this._bundleLabel = e, this.renderPassEncoder = this._gpu.device.createRenderBundleEncoder(n);
	}
	endBundle() {
		let e = this.renderPassEncoder;
		if (!e || !("finish" in e)) throw Error("endBundle called without an active render bundle.");
		let t = e.finish({ label: this._bundleLabel });
		return this.renderPassEncoder = this._passEncoder, this._clearCache(), new iy(t, this._bundleStateKey, this._gpu.device, this._bundleLabel);
	}
	isBundleValid(e) {
		return e?.stateKey === this._renderer.pipeline.bundleStateKey && e.device === this._gpu.device;
	}
	executeBundle(e) {
		let t = [];
		if (Array.isArray(e)) for (let n = 0; n < e.length; n++) t[n] = this._getGpuBundle(e[n]);
		else t[0] = this._getGpuBundle(e);
		this._clearCache(), this._passEncoder.executeBundles(t);
	}
	_getGpuBundle(e) {
		return this.isBundleValid(e) || R(`Render bundle ${e?.label ?? "(unlabeled)"} was recorded against a different render target state or on a lost device. Re-record it \u2014 replaying it will either be rejected by WebGPU or draw with the wrong winding. Check encoder.isBundleValid(bundle) before executing.`), e.gpuBundle;
	}
	setViewport(e) {
		this._passEncoder.setViewport(e.x, e.y, e.width, e.height, 0, 1);
	}
	setStencilReference(e) {
		this._passEncoder.setStencilReference(e);
	}
	setPipelineFromGeometryProgramAndState(e, t, n, r, i) {
		let a = this._renderer.pipeline.getPipeline(e, t, n, r, i);
		this.setPipeline(a);
	}
	setPipeline(e) {
		this._boundPipeline !== e && (this._boundPipeline = e, this.renderPassEncoder.setPipeline(e));
	}
	_setVertexBuffer(e, t) {
		this._boundVertexBuffer[e] !== t && (this._boundVertexBuffer[e] = t, this.renderPassEncoder.setVertexBuffer(e, this._renderer.buffer.updateBuffer(t)));
	}
	_setIndexBuffer(e) {
		if (this._boundIndexBuffer === e) return;
		this._boundIndexBuffer = e;
		let t = e.data.BYTES_PER_ELEMENT === 2 ? "uint16" : "uint32";
		this.renderPassEncoder.setIndexBuffer(this._renderer.buffer.updateBuffer(e), t);
	}
	resetBindGroup(e) {
		let t = this._boundBindGroup[e];
		t.bindGroup = null, t.program = null, t.entry = null;
	}
	setBindGroup(e, t, n) {
		let r = this._boundBindGroup[e];
		if (r.bindGroup === t && r.program === n && r.entry === t._gpuEntry) return;
		r.bindGroup = t, r.program = n, t._touch(this._renderer.gc.now);
		let i = this._renderer.bindGroup.getBindGroup(t, n, e);
		r.entry = t._gpuEntry, this.renderPassEncoder.setBindGroup(e, i);
	}
	setGeometry(e, t) {
		let n = this._renderer.pipeline.getBufferNamesToBind(e, t);
		for (let t = 0; t < n.length; t++) this._setVertexBuffer(t, e.attributes[n[t]].buffer);
		e.indexBuffer && this._setIndexBuffer(e.indexBuffer);
	}
	_setShaderBindGroups(e, t) {
		let n = e.gpuProgram, r = n.layout;
		for (let i = 0; i < r.length; i++) {
			let a = e.groups[i];
			r[i] && a && (t || this._syncBindGroup(a), this.setBindGroup(i, a, n));
		}
	}
	_syncBindGroup(e) {
		let t = e.resources, n = e._resourceKeys;
		for (let e = 0; e < n.length; e++) {
			let r = t[n[e]];
			r && r.isUniformGroup && this._renderer.ubo.updateUniformGroup(r);
		}
	}
	draw(e) {
		let { geometry: t, shader: n, state: r, topology: i, size: a, start: o, baseVertex: s, instanceCount: c, skipSync: l, firstInstance: u } = e;
		this.setPipelineFromGeometryProgramAndState(t, n.gpuProgram, r, i, n._overrides), this.setGeometry(t, n.gpuProgram), this._setShaderBindGroups(n, l), t.indexBuffer ? this.renderPassEncoder.drawIndexed(a || t.indexCount || t.indexBuffer.data.length, c ?? t.instanceCount, o || 0, s || 0, u || 0) : this.renderPassEncoder.draw(a || t.vertexCount, c ?? t.instanceCount, o || 0, u || 0);
	}
	drawIndirect(e) {
		let { geometry: t, shader: n, state: r, topology: i, skipSync: a, indirectBuffer: o, indirectOffset: s } = e;
		this.setPipelineFromGeometryProgramAndState(t, n.gpuProgram, r, i, n._overrides), this.setGeometry(t, n.gpuProgram), this._setShaderBindGroups(n, a), t.indexBuffer ? this.renderPassEncoder.drawIndexedIndirect(o, s) : this.renderPassEncoder.drawIndirect(o, s);
	}
	finishRenderPass() {
		this._passEncoder &&= (this._passEncoder.end(), this.renderPassEncoder = null, null);
	}
	postrender() {
		this.finishRenderPass(), this._gpu.device.queue.submit([this.commandEncoder.finish()]), this._resolveCommandFinished(), this.commandEncoder = null;
	}
	_clearCache() {
		for (let e = 0; e < 16; e++) {
			let t = this._boundBindGroup[e];
			t.bindGroup = null, t.program = null, t.entry = null, this._boundVertexBuffer[e] = null;
		}
		this._boundIndexBuffer = null, this._boundPipeline = null;
	}
	destroy() {
		this._renderer = null, this._gpu = null, this._boundBindGroup = null, this._boundVertexBuffer = null, this._boundIndexBuffer = null, this._boundPipeline = null, this.renderPassEncoder = null, this._passEncoder = null;
	}
	contextChange(e) {
		this._gpu = e;
	}
};
ay.extension = {
	type: [T.WebGPUSystem],
	name: "encoder",
	priority: 1
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/GpuLimitsSystem.mjs
var oy = class {
	constructor(e) {
		this.supportsOverrideConstants = !1, this._renderer = e;
	}
	contextChange() {
		let e = this._renderer.device.gpu.device;
		this.maxTextures = Math.min(e.limits.maxSampledTexturesPerShaderStage, e.limits.maxSamplersPerShaderStage), this.maxBatchableTextures = this.maxTextures, this.minUniformBufferOffsetAlignment = e.limits.minUniformBufferOffsetAlignment, this._detectOverrideConstantsSupport(e);
	}
	_detectOverrideConstantsSupport(e) {
		e.pushErrorScope("validation");
		let t = e.createShaderModule({ code: "override TEST_VALUE: f32 = 0.0;\n@compute @workgroup_size(1) fn main() {}" });
		e.createComputePipeline({
			layout: "auto",
			compute: {
				module: t,
				entryPoint: "main",
				constants: { TEST_VALUE: 1 }
			}
		}), e.popErrorScope().then((e) => {
			this.supportsOverrideConstants = !e;
		});
	}
	destroy() {}
};
oy.extension = {
	type: [T.WebGPUSystem],
	name: "limits"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/GpuStencilSystem.mjs
var sy = class {
	constructor(e) {
		this._renderer = e, e.renderTarget.onRenderTargetChange.add(this);
	}
	contextChange() {
		this._activeGpuRenderTarget = null;
	}
	onRenderTargetChange(e) {
		let t = this._renderer.renderTarget.getGpuRenderTarget(e);
		this._activeRenderTarget = e, this._activeGpuRenderTarget = t, this.setStencilMode(t.stencilMode, t.stencilReference);
	}
	setStencilMode(e, t) {
		let n = this._activeGpuRenderTarget ??= this._renderer.renderTarget.getGpuRenderTarget(this._activeRenderTarget);
		n.stencilMode = e, n.stencilReference = t;
		let r = this._renderer;
		r.pipeline.setStencilMode(e), r.encoder.setStencilReference(t);
	}
	destroy() {
		this._renderer.renderTarget.onRenderTargetChange.remove(this), this._renderer = null, this._activeRenderTarget = null, this._activeGpuRenderTarget = null;
	}
};
sy.extension = {
	type: [T.WebGPUSystem],
	name: "stencil"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/shader/utils/createUboElementsWGSL.mjs
var cy = {
	i32: {
		align: 4,
		size: 4
	},
	u32: {
		align: 4,
		size: 4
	},
	f32: {
		align: 4,
		size: 4
	},
	f16: {
		align: 2,
		size: 2
	},
	"vec2<i32>": {
		align: 8,
		size: 8
	},
	"vec2<u32>": {
		align: 8,
		size: 8
	},
	"vec2<f32>": {
		align: 8,
		size: 8
	},
	"vec2<f16>": {
		align: 4,
		size: 4
	},
	"vec3<i32>": {
		align: 16,
		size: 12
	},
	"vec3<u32>": {
		align: 16,
		size: 12
	},
	"vec3<f32>": {
		align: 16,
		size: 12
	},
	"vec3<f16>": {
		align: 8,
		size: 6
	},
	"vec4<i32>": {
		align: 16,
		size: 16
	},
	"vec4<u32>": {
		align: 16,
		size: 16
	},
	"vec4<f32>": {
		align: 16,
		size: 16
	},
	"vec4<f16>": {
		align: 8,
		size: 8
	},
	"mat2x2<f32>": {
		align: 8,
		size: 16
	},
	"mat2x2<f16>": {
		align: 4,
		size: 8
	},
	"mat3x2<f32>": {
		align: 8,
		size: 24
	},
	"mat3x2<f16>": {
		align: 4,
		size: 12
	},
	"mat4x2<f32>": {
		align: 8,
		size: 32
	},
	"mat4x2<f16>": {
		align: 4,
		size: 16
	},
	"mat2x3<f32>": {
		align: 16,
		size: 32
	},
	"mat2x3<f16>": {
		align: 8,
		size: 16
	},
	"mat3x3<f32>": {
		align: 16,
		size: 48
	},
	"mat3x3<f16>": {
		align: 8,
		size: 24
	},
	"mat4x3<f32>": {
		align: 16,
		size: 64
	},
	"mat4x3<f16>": {
		align: 8,
		size: 32
	},
	"mat2x4<f32>": {
		align: 16,
		size: 32
	},
	"mat2x4<f16>": {
		align: 8,
		size: 16
	},
	"mat3x4<f32>": {
		align: 16,
		size: 48
	},
	"mat3x4<f16>": {
		align: 8,
		size: 24
	},
	"mat4x4<f32>": {
		align: 16,
		size: 64
	},
	"mat4x4<f16>": {
		align: 8,
		size: 32
	}
};
function ly(e) {
	let t = e.map((e) => ({
		data: e,
		offset: 0,
		size: 0
	})), n = 0;
	for (let e = 0; e < t.length; e++) {
		let r = t[e], i = cy[r.data.type].size, a = cy[r.data.type].align;
		if (!cy[r.data.type]) throw Error(`[Pixi.js] WebGPU UniformBuffer: Unknown type ${r.data.type}`);
		r.data.size > 1 && (i = Math.max(i, a) * r.data.size), n = Math.ceil(n / a) * a, r.size = i, r.offset = n, n += i;
	}
	return n = Math.ceil(n / 16) * 16, {
		uboElements: t,
		size: n
	};
}
// node_modules/pixi.js/lib/rendering/renderers/gpu/shader/utils/generateArraySyncWGSL.mjs
function uy(e, t) {
	let { size: n, align: r } = cy[e.data.type], i = (Math.max(n, r) - n) / 4, a = e.data.type.indexOf("i32") >= 0 ? "dataInt32" : "data";
	return `
         v = uv.${e.data.name};
         ${t === 0 ? "" : `offset += ${t};`}

         arrayOffset = offset;

         t = 0;

         for(var i=0; i < ${e.data.size}; i++)
         {
             for(var j = 0; j < ${n / 4}; j++)
             {
                 ${a}[arrayOffset++] = v[t++];
             }
             ${i === 0 ? "" : `arrayOffset += ${i};`}
         }
     `;
}
// node_modules/pixi.js/lib/rendering/renderers/gpu/shader/utils/createUboSyncFunctionWGSL.mjs
function dy(e) {
	return He(e, Ke, uy);
}
// node_modules/pixi.js/lib/rendering/renderers/gpu/GpuUboSystem.mjs
var fy = class extends $e {
	constructor() {
		super({
			createUboElements: ly,
			generateUboSync: dy
		});
	}
};
fy.extension = {
	type: [T.WebGPUSystem],
	name: "ubo"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/GpuUniformBatchPipe.mjs
var py = 128, my = class {
	constructor(e) {
		this._bindGroupHash = /* @__PURE__ */ Object.create(null), this._buffers = [], this._bindGroups = [], this._bufferResources = [], this._renderer = e, this._batchBuffer = new Qv({ minUniformOffsetAlignment: py });
		let t = 256 / py;
		for (let e = 0; e < t; e++) this._buffers.push(new F({
			data: this._batchBuffer.data,
			usage: w.UNIFORM | w.COPY_DST
		}));
	}
	renderEnd() {
		this._uploadBindGroups(), this._resetBindGroups();
	}
	_resetBindGroups() {
		this._bindGroupHash = /* @__PURE__ */ Object.create(null), this._batchBuffer.clear();
	}
	getUniformBindGroup(e, t) {
		if (!t && this._bindGroupHash[e.uid]) return this._bindGroupHash[e.uid];
		this._renderer.ubo.ensureUniformGroup(e);
		let n = e.buffer.data, r = this._batchBuffer.addEmptyGroup(n.length);
		return this._renderer.ubo.syncUniformGroup(e, this._batchBuffer.data, r / 4), this._bindGroupHash[e.uid] = this._getBindGroup(r / py), this._bindGroupHash[e.uid];
	}
	getUboResource(e) {
		this._renderer.ubo.updateUniformGroup(e);
		let t = e.buffer.data, n = this._batchBuffer.addGroup(t);
		return this._getBufferResource(n / py);
	}
	getArrayBindGroup(e) {
		let t = this._batchBuffer.addGroup(e);
		return this._getBindGroup(t / py);
	}
	getArrayBufferResource(e) {
		let t = this._batchBuffer.addGroup(e) / py;
		return this._getBufferResource(t);
	}
	_getBufferResource(e) {
		if (!this._bufferResources[e]) {
			let t = this._buffers[e % 2];
			this._bufferResources[e] = new Ye({
				buffer: t,
				offset: (e / 2 | 0) * 256,
				size: py
			});
		}
		return this._bufferResources[e];
	}
	_getBindGroup(e) {
		if (!this._bindGroups[e]) {
			let t = new b({ 0: this._getBufferResource(e) });
			this._bindGroups[e] = t;
		}
		return this._bindGroups[e];
	}
	_uploadBindGroups() {
		let e = this._renderer.buffer, t = this._buffers[0];
		t.update(this._batchBuffer.byteIndex), e.updateBuffer(t);
		let n = this._batchBuffer.data, r = this._batchBuffer.byteIndex - py;
		if (!(r <= 0)) for (let t = 1; t < this._buffers.length; t++) this._renderer.gpu.device.queue.writeBuffer(e.getGPUBuffer(this._buffers[t]), 0, n.buffer, n.byteOffset + py, r);
	}
	destroy() {
		for (let e = 0; e < this._bindGroups.length; e++) this._bindGroups[e]?.destroy();
		this._bindGroups = null, this._bindGroupHash = null;
		for (let e = 0; e < this._buffers.length; e++) this._buffers[e].destroy();
		this._buffers = null;
		for (let e = 0; e < this._bufferResources.length; e++) this._bufferResources[e].destroy();
		this._bufferResources = null, this._batchBuffer.destroy(), this._renderer = null;
	}
};
my.extension = {
	type: [T.WebGPUPipes],
	name: "uniformBatch"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/pipeline/PipelineSystem.mjs
var hy = {
	"point-list": 0,
	"line-list": 1,
	"line-strip": 2,
	"triangle-list": 3,
	"triangle-strip": 4
}, gy = new O({}), _y = {
	"depth24plus-stencil8": {
		depth: !0,
		stencil: !0,
		index: 1
	},
	depth24plus: {
		depth: !0,
		stencil: !1,
		index: 2
	},
	depth32float: {
		depth: !0,
		stencil: !1,
		index: 3
	},
	"depth32float-stencil8": {
		depth: !0,
		stencil: !0,
		index: 4
	},
	depth16unorm: {
		depth: !0,
		stencil: !1,
		index: 5
	},
	stencil8: {
		depth: !1,
		stencil: !0,
		index: 6
	}
}, vy = {
	depth: !1,
	stencil: !1,
	index: 0
};
function yy(e, t) {
	for (let [n, r] of Object.entries(t)) {
		let t = RegExp(`override\\s+${n}\\s*:\\s*(\\w+)\\s*(?:=[^;]*)?;`);
		e = e.replace(t, (e, t) => {
			let i;
			return i = t === "u32" ? `${Math.trunc(r)}u` : t === "i32" ? `${Math.trunc(r)}` : Number.isInteger(r) ? `${r}.0` : `${r}`, `const ${n}: ${t} = ${i};`;
		});
	}
	return e;
}
function by(e, t, n, r, i, a) {
	return e * 35184372088832 + t * 536870912 + a * 16384 + (n << 8) + (r << 3) + i;
}
var xy = /* @__PURE__ */ Object.create(null), Sy = 0;
function Cy(e) {
	let t = xy[e];
	return t === void 0 && (t = xy[e] = Sy++), t;
}
function wy(e, t, n, r, i, a, o) {
	return i << 13 | o << 12 | r << 9 | n << 5 | e << 2 | a << 1 | t;
}
function Ty(e, t, n, r, i, a) {
	return a << 7 | i << 6 | r << 5 | n << 4 | t << 1 | e;
}
var Ey = class {
	constructor(e) {
		this._moduleCache = /* @__PURE__ */ Object.create(null), this._bufferLayoutsCache = /* @__PURE__ */ Object.create(null), this._bindingNamesCache = /* @__PURE__ */ Object.create(null), this._pipeCache = /* @__PURE__ */ new Map(), this._pipeStateCaches = /* @__PURE__ */ Object.create(null), this._colorMask = 15, this._multisampleCount = 1, this._colorFormats = ["bgra8unorm"], this._colorFormatId = Cy("bgra8unorm"), this._depthStencilFormat = "depth24plus-stencil8", this._depthStencilFormatData = vy, this._depthReadOnly = !1, this._stencilReadOnly = !1, this._invertFrontFace = !1, this._renderer = e;
	}
	contextChange(e) {
		this._gpu = e, this._moduleCache = /* @__PURE__ */ Object.create(null), this._pipeStateCaches = /* @__PURE__ */ Object.create(null), this.setStencilMode(me.DISABLED), this._updatePipeHash();
	}
	setMultisampleCount(e) {
		this._multisampleCount !== e && (this._multisampleCount = e, this._updatePipeHash());
	}
	setRenderTarget(e) {
		let t = e.colorAttachments[0]?.texture;
		this._multisampleCount = t?.source.antialias ? 4 : 1, this._setColorFormats(e), this._depthStencilFormat = e.depthStencilAttachment?.texture.format, this._depthStencilFormatData = _y[this._depthStencilFormat] || vy, this._depthReadOnly = e.depthStencilAttachment?.depthReadOnly ?? !1, this._stencilReadOnly = e.depthStencilAttachment?.stencilReadOnly ?? this._depthReadOnly, this._invertFrontFace = this._renderer.renderTarget.isFrontFaceInverted(e, e.flipY), this._updatePipeHash();
	}
	setColorMask(e) {
		this._colorMask !== e && (this._colorMask = e, this._updatePipeHash());
	}
	setStencilMode(e) {
		this._stencilMode !== e && (this._stencilMode = e, this._stencilState = Ue[e], this._updatePipeHash());
	}
	get bundleStateKey() {
		let e = this._depthStencilFormatData;
		return Ty(this._multisampleCount === 1 ? 0 : 1, e.index, e.depth && this._depthReadOnly ? 1 : 0, e.stencil && this._stencilReadOnly ? 1 : 0, +!!this._invertFrontFace, this._colorFormatId);
	}
	getBundleDescriptor() {
		let e = {
			colorFormats: this._colorFormats.slice(),
			sampleCount: this._multisampleCount
		}, t = this._depthStencilFormatData;
		return (t.depth || t.stencil) && (e.depthStencilFormat = this._depthStencilFormat, t.depth && this._depthReadOnly && (e.depthReadOnly = !0), t.stencil && this._stencilReadOnly && (e.stencilReadOnly = !0)), e;
	}
	setPipeline(e, t, n, r) {
		let i = this.getPipeline(e, t, n);
		r.setPipeline(i);
	}
	getPipelineKey(e, t, n, r, i) {
		return e._layoutKey || (qe(e, t.attributeData), this._generateBufferKey(e)), by(e._layoutKey, t._layoutKey, n.data, n._blendModeId, hy[r], i.id);
	}
	getPipeline(e, t, n, r, i) {
		e._layoutKey || (qe(e, t.attributeData), this._generateBufferKey(e)), r ||= e.topology, i ||= gy;
		let a = by(e._layoutKey, t._layoutKey, n.data, n._blendModeId, hy[r], i.id), o = this._pipeCache.get(a);
		return o || (o = this._createPipeline(e, t, n, r, i), this._pipeCache.set(a, o)), o;
	}
	_createPipeline(e, t, n, r, i) {
		let a = this._gpu.device, o = this._createVertexBufferLayouts(e, t), s = this._renderer.state.getColorTargets(n, this._colorFormats), c = this._stencilMode === me.RENDERING_MASK_ADD ? 0 : this._colorMask;
		this._applyFragmentOutputs(s, t, c);
		let l = this._renderer.shader.getProgramData(t).pipeline, u = Object.keys(i.data).length > 0, d = t.vertex.source, f = t.fragment.source, p;
		u && (this._renderer.limits.supportsOverrideConstants ? p = i.data : (d = yy(d, i.data), f = yy(f, i.data)));
		let m = {
			vertex: {
				module: this._getModule(d),
				entryPoint: t.vertex.entryPoint,
				constants: p,
				buffers: o
			},
			fragment: {
				module: this._getModule(f),
				entryPoint: t.fragment.entryPoint,
				targets: s,
				constants: p
			},
			primitive: {
				topology: r,
				cullMode: n.culling ? "back" : "none",
				frontFace: n.clockwiseFrontFace === this._invertFrontFace ? "ccw" : "cw"
			},
			layout: l,
			multisample: { count: this._multisampleCount },
			label: t.name ? `PIXI Pipeline (${t.name})` : "PIXI Pipeline"
		};
		if (this._depthStencilFormatData.depth || this._depthStencilFormatData.stencil) {
			let e = this._depthStencilFormatData;
			m.depthStencil = {
				...this._stencilState,
				format: this._depthStencilFormat,
				depthWriteEnabled: e.depth ? n.depthMask && !this._depthReadOnly : !1,
				depthCompare: e.depth && n.depthTest ? "less" : "always"
			};
		}
		return a.createRenderPipeline(m);
	}
	_getModule(e) {
		return this._moduleCache[e] || this._createModule(e);
	}
	_createModule(e) {
		let t = this._gpu.device;
		return this._moduleCache[e] = t.createShaderModule({ code: e }), this._moduleCache[e];
	}
	_generateBufferKey(e) {
		let t = [], n = 0, r = Object.keys(e.attributes).sort();
		for (let i = 0; i < r.length; i++) {
			let a = e.attributes[r[i]];
			t[n++] = a.offset, t[n++] = a.format, t[n++] = a.stride, t[n++] = a.instance;
		}
		let i = t.join("|");
		return e._layoutKey = h(i, "geometry"), e._layoutKey;
	}
	_generateAttributeLocationsKey(e) {
		let t = [], n = 0, r = Object.keys(e.attributeData).sort();
		for (let i = 0; i < r.length; i++) {
			let a = e.attributeData[r[i]];
			t[n++] = a.location;
		}
		let i = t.join("|");
		return e._attributeLocationsKey = h(i, "programAttributes"), e._attributeLocationsKey;
	}
	getBufferNamesToBind(e, t) {
		e._layoutKey || (qe(e, t.attributeData), this._generateBufferKey(e)), t._attributeLocationsKey || this._generateAttributeLocationsKey(t);
		let n = e._layoutKey << 16 | t._attributeLocationsKey;
		if (this._bindingNamesCache[n]) return this._bindingNamesCache[n];
		let r = this._createVertexBufferLayouts(e, t), i = [], a = t.attributeData;
		for (let e = 0; e < r.length; e++) {
			let t = Object.values(r[e].attributes)[0].shaderLocation;
			for (let n in a) if (a[n].location === t) {
				i[e] = n;
				break;
			}
		}
		return this._bindingNamesCache[n] = i, i;
	}
	_createVertexBufferLayouts(e, t) {
		t._attributeLocationsKey || this._generateAttributeLocationsKey(t);
		let n = e._layoutKey << 16 | t._attributeLocationsKey;
		if (this._bufferLayoutsCache[n]) return this._bufferLayoutsCache[n];
		let r = [];
		return e.buffers.forEach((n) => {
			let i = {
				arrayStride: 0,
				stepMode: "vertex",
				attributes: []
			}, a = i.attributes;
			for (let r in t.attributeData) {
				let o = e.attributes[r];
				(o.divisor ?? 1) !== 1 && R(`Attribute ${r} has an invalid divisor value of '${o.divisor}'. WebGPU only supports a divisor value of 1`), o.buffer === n && (i.arrayStride = o.stride, i.stepMode = o.instance ? "instance" : "vertex", a.push({
					shaderLocation: t.attributeData[r].location,
					offset: o.offset,
					format: o.format
				}));
			}
			a.length && r.push(i);
		}), this._bufferLayoutsCache[n] = r, r;
	}
	_setColorFormats(e) {
		let t = e.colorAttachments, n = this._colorFormats;
		n.length = t.length;
		for (let e = 0; e < t.length; e++) n[e] = t[e].texture.format;
		this._colorFormatId = Cy(n.join("|"));
	}
	_applyFragmentOutputs(e, t, n) {
		let r = t.fragmentOutputMask ?? -1;
		for (let t = 0; t < e.length; t++) {
			let i = !!(r & 1 << t);
			e[t].writeMask = i ? n : 0, i || (e[t].blend = void 0);
		}
	}
	_updatePipeHash() {
		var e;
		let t = wy(this._stencilMode, this._multisampleCount === 1 ? 0 : 1, this._colorMask, this._depthStencilFormatData.index, this._colorFormatId, +!!this._depthReadOnly, +!!this._invertFrontFace);
		this._pipeCache = (e = this._pipeStateCaches)[t] ?? (e[t] = /* @__PURE__ */ new Map());
	}
	destroy() {
		this._bufferLayoutsCache = null, this._pipeCache = null, this._gpu = null, this._renderer = null, this._bindingNamesCache = null, this._pipeStateCaches = null, this._moduleCache = null;
	}
};
Ey.extension = {
	type: [T.WebGPUSystem],
	name: "pipeline"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/renderTarget/GpuDepthCopy.mjs
var Dy = class {
	constructor(e) {
		this._variants = /* @__PURE__ */ Object.create(null), this._bindGroups = /* @__PURE__ */ new WeakMap(), this._depthStencilAttachment = {
			view: null,
			depthLoadOp: "load",
			depthStoreOp: "store"
		}, this._passDescriptor = {
			label: "depth-copy",
			colorAttachments: [],
			depthStencilAttachment: this._depthStencilAttachment
		}, this._renderer = e, this._device = e.gpu.device;
	}
	copy(e, t, n, r, i, a) {
		var o, s;
		let c = this._renderer.texture.getGpuSource(t), l = c.sampleCount, u = (o = this._variants)[l] ?? (o[l] = this._createVariant(l)), d = this._bindGroups.get(c);
		d || (d = this._device.createBindGroup({
			layout: u.layout,
			entries: [{
				binding: 0,
				resource: c.createView({ aspect: "depth-only" })
			}]
		}), this._bindGroups.set(c, d));
		let f = n.format, p = this._depthStencilAttachment, m = f.includes("stencil");
		p.view = this._renderer.texture.getTextureView(n), p.stencilLoadOp = m ? "load" : void 0, p.stencilStoreOp = m ? "store" : void 0;
		let h = e.beginRenderPass(this._passDescriptor);
		p.view = null;
		let g = (r.x - a.x + 32768 | r.y - a.y + 32768 << 16) >>> 0;
		h.setViewport(a.x, a.y, i.width, i.height, 0, 1), h.setPipeline((s = u.pipelines)[f] ?? (s[f] = this._createPipeline(f, u))), h.setBindGroup(0, d), h.draw(3, 1, 0, g), h.end();
	}
	_createVariant(e) {
		let t = e > 1, n = this._device.createBindGroupLayout({ entries: [{
			binding: 0,
			visibility: GPUShaderStage.FRAGMENT,
			texture: {
				sampleType: "depth",
				multisampled: t
			}
		}] }), r = this._device.createShaderModule({
			label: "depth-copy",
			code: `
                @group(0) @binding(0) var source: ${t ? "texture_depth_multisampled_2d" : "texture_depth_2d"};

                struct Varyings {
                    @builtin(position) position: vec4<f32>,
                    @location(0) @interpolate(flat) offset: vec2<i32>,
                };

                @vertex
                fn vertexMain(@builtin(vertex_index) i: u32, @builtin(instance_index) packed: u32) -> Varyings {
                    let pos = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
                    let offset = vec2<i32>(i32(packed & 0xffffu), i32(packed >> 16u)) - vec2<i32>(32768);

                    return Varyings(vec4<f32>(pos[i], 0.0, 1.0), offset);
                }

                @fragment
                fn fragmentMain(varyings: Varyings) -> @builtin(frag_depth) f32 {
                    return textureLoad(source, vec2<i32>(varyings.position.xy) + varyings.offset, 0);
                }
            `
		});
		return {
			layout: n,
			pipelineLayout: this._device.createPipelineLayout({ bindGroupLayouts: [n] }),
			module: r,
			pipelines: /* @__PURE__ */ Object.create(null)
		};
	}
	_createPipeline(e, t) {
		return this._device.createRenderPipeline({
			label: "depth-copy",
			layout: t.pipelineLayout,
			vertex: {
				module: t.module,
				entryPoint: "vertexMain"
			},
			fragment: {
				module: t.module,
				entryPoint: "fragmentMain",
				targets: []
			},
			depthStencil: {
				format: e,
				depthWriteEnabled: !0,
				depthCompare: "always"
			}
		});
	}
}, Oy = class {
	constructor(e) {
		this._pipelines = /* @__PURE__ */ Object.create(null), this._modules = /* @__PURE__ */ Object.create(null), this._bindGroups = /* @__PURE__ */ new WeakMap(), this._renderer = e, this._device = e.gpu.device, this._layout = this._device.createBindGroupLayout({ entries: [{
			binding: 0,
			visibility: GPUShaderStage.FRAGMENT,
			texture: { sampleType: "unfilterable-float" }
		}] }), this._pipelineLayout = this._device.createPipelineLayout({ bindGroupLayouts: [this._layout] });
	}
	copy(e, t, n, r) {
		var i;
		let o = this._renderer.renderTarget.getGpuRenderTarget(t), s = t.colorAttachments[n].texture;
		(i = o.msaaBackTextures)[n] ?? (i[n] = new a({
			label: "msaa-back-texture",
			width: s.width,
			height: s.height,
			resolution: s._resolution,
			format: s.format,
			autoGenerateMipmaps: !1,
			autoGarbageCollect: !0
		}));
		let c = this._renderer.texture.getGpuSource(o.msaaBackTextures[n]);
		e.copyTextureToTexture({ texture: r }, { texture: c }, {
			width: Math.min(r.width, c.width),
			height: Math.min(r.height, c.height)
		});
	}
	draw(e, t, n) {
		var r;
		let i = this._renderer.renderTarget.getGpuRenderTarget(t), a = this._renderer.texture.getGpuSource(i.msaaBackTextures[n]), o = t.depthStencilAttachment?.texture.format ?? "";
		for (let e of t.colorAttachments) o += `|${e.texture.format}`;
		let s = (r = this._pipelines)[o] ?? (r[o] = []), c = this._bindGroups.get(a);
		c || (c = this._device.createBindGroup({
			layout: this._layout,
			entries: [{
				binding: 0,
				resource: a.createView()
			}]
		}), this._bindGroups.set(a, c)), e.setPipeline(s[n] ?? (s[n] = this._createPipeline(t, n))), e.setBindGroup(0, c), e.draw(3);
	}
	_getModule(e) {
		var t;
		return (t = this._modules)[e] ?? (t[e] = this._device.createShaderModule({
			label: "msaa-restore",
			code: `
                @group(0) @binding(0) var resolved: texture_2d<f32>;

                @vertex
                fn vertexMain(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
                    let pos = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));

                    return vec4<f32>(pos[i], 0.0, 1.0);
                }

                @fragment
                fn fragmentMain(@builtin(position) position: vec4<f32>) -> @location(${e}) vec4<f32> {
                    return textureLoad(resolved, vec2<i32>(position.xy), 0);
                }
            `
		})), this._modules[e];
	}
	_createPipeline(e, t) {
		let n = e.depthStencilAttachment?.texture.format, r;
		n && (r = { format: n }, n.includes("depth") && (r.depthWriteEnabled = !1, r.depthCompare = "always"));
		let i = this._getModule(t);
		return this._device.createRenderPipeline({
			label: "msaa-restore",
			layout: this._pipelineLayout,
			vertex: {
				module: i,
				entryPoint: "vertexMain"
			},
			fragment: {
				module: i,
				entryPoint: "fragmentMain",
				targets: e.colorAttachments.map((e, n) => ({
					format: e.texture.format,
					writeMask: n === t ? GPUColorWrite.ALL : 0
				}))
			},
			depthStencil: r,
			multisample: { count: 4 }
		});
	}
}, ky = class {
	constructor() {
		this.contexts = [], this.canvasTextures = [], this.canvasMsaaTextures = [], this.transient = !1, this.msaaSamples = 1, this.msaaBackTextures = [], this.stencilMode = me.DISABLED, this.stencilReference = 0, this.maskStackIndex = 0;
	}
}, Ay = class {
	constructor(e, t) {
		let { tileBased: n, transientAttachment: r } = e.device.extensions;
		this.transient = n || t.transient;
		let i = GPUTextureUsage.RENDER_ATTACHMENT;
		this.transient && r && (i |= GPUTextureUsage.TRANSIENT_ATTACHMENT), this.texture = e.gpu.device.createTexture({
			label: t.label,
			size: {
				width: t.pixelWidth,
				height: t.pixelHeight,
				depthOrArrayLayers: t.depthOrArrayLayers
			},
			format: t.format,
			sampleCount: 4,
			mipLevelCount: 1,
			usage: i
		}), this.view = this.texture.createView();
	}
	destroy() {
		this.texture.destroy(), this.texture = null, this.view = null;
	}
}, jy = {
	bgra8unorm: !0,
	rgba8unorm: !0,
	rgba16float: !0
};
function My(e) {
	if (jy[e]) return e;
	let t = navigator.gpu.getPreferredCanvasFormat();
	return R(`[WebGPU] CanvasSource format '${e}' is not a valid GPUCanvasContext format. Falling back to '${t}'. Allowed formats are: bgra8unorm, rgba8unorm, rgba16float.`), t;
}
var Ny = class {
	constructor() {
		this._activePass = null;
	}
	init(e, t) {
		this._renderer = e, this._renderTargetSystem = t, e.runners.contextChange.add(this), e.runners.destroy.add(this);
	}
	contextChange() {
		this._msaaRestore = null, this._depthCopy = null;
	}
	destroy() {
		this._msaaRestore = null, this._depthCopy = null;
	}
	copyToTexture(e, t, n, r, i) {
		let a = this._renderer;
		this.finishRenderPass();
		let o = this._getGpuColorTexture(e), s = a.texture.getGpuSource(t.source);
		return a.encoder.commandEncoder.copyTextureToTexture({
			texture: o,
			origin: n
		}, {
			texture: s,
			origin: i
		}, r), t;
	}
	copyDepthTexture(e, t, n, r, i) {
		let a = this._renderer;
		this.finishRenderPass();
		let o = e.depthStencilAttachment.texture, s = t.source, c = a.texture.getGpuSource(o), l = a.texture.getGpuSource(s), u = c.sampleCount > 1 || n.x !== 0 || n.y !== 0 || i.x !== 0 || i.y !== 0 || r.width !== c.width || r.height !== c.height || r.width !== l.width || r.height !== l.height;
		if (u) {
			if (o.transient) {
				R("[RenderTargetSystem] copyDepthTexture: the source target is transient, so its multisampled depth is discarded at the end of each pass and there is nothing to copy");
				return;
			}
			if (!o.format.includes("depth") || !s.format.includes("depth")) {
				R(`[RenderTargetSystem] copyDepthTexture: copying from an antialiased target or a region copies depth only, so both textures need a depth aspect (got '${o.format}' to '${s.format}')`);
				return;
			}
		}
		let d = a.encoder.commandEncoder === null, f = d ? a.gpu.device.createCommandEncoder() : a.encoder.commandEncoder;
		u ? (this._depthCopy ??= new Dy(a), this._depthCopy.copy(f, o, s, n, r, i)) : f.copyTextureToTexture({ texture: c }, { texture: l }, r), d && a.gpu.device.queue.submit([f.finish()]);
	}
	startRenderPass(e, t = !0, n, r, i = 0, a = 0) {
		let o = this._renderTargetSystem.getGpuRenderTarget(e);
		if (a !== 0 && o.msaa) throw Error("[RenderTargetSystem] Rendering to array layers is not supported with MSAA render targets.");
		if (i > 0 && o.msaa) throw Error("[RenderTargetSystem] Rendering to mip levels is not supported with MSAA render targets.");
		let s = t;
		typeof t == "boolean" && (s = t ? we.ALL : we.NONE), (e.stencil || e.depth) && !e.depthStencilAttachment && e.ensureDepthStencilTexture();
		let c = !!e.depthStencilAttachment, l = this._activePass, u = l !== null && l.renderTarget === e && l.mipLevel === i && l.layer === a && l.depthStencil === c && this._renderer.encoder.renderPassEncoder !== null && s === we.NONE;
		if (this._renderer.pipeline.setRenderTarget(e), u) {
			this._renderer.encoder.setViewport(r);
			return;
		}
		let { descriptor: d, restore: f } = this._buildDescriptor(e, s, n, i, a);
		o.descriptor = d;
		let p = this._renderer.encoder;
		f ? (p.endRenderPass(), this._beginRestoredPass(e, f, p.commandEncoder, () => p.beginRenderPass(o))) : p.beginRenderPass(o), p.setViewport(r), this._activePass = {
			renderTarget: e,
			mipLevel: i,
			layer: a,
			depthStencil: c
		};
	}
	finishRenderPass() {
		this._renderer.encoder.endRenderPass(), this._activePass = null;
	}
	_beginRestoredPass(e, t, n, r) {
		let i = this._msaaRestore ??= new Oy(this._renderer);
		for (let r of t) i.copy(n, e, r, this._getGpuColorTexture(e, r));
		let a = r();
		for (let n of t) i.draw(a, e, n);
		return a;
	}
	_getGpuColorTexture(e, t = 0) {
		if (e.colorAttachments.length === 0) throw Error("[GpuRenderTargetAdaptor] cannot get gpu color texture from a depth-only render target");
		let n = e.colorAttachments[t].texture;
		return n instanceof v && n._gpuContext ? n._gpuContext.getCurrentTexture() : this._renderer.texture.getGpuSource(n);
	}
	getDescriptor(e, t, n, r = 0, i = 0) {
		return this._buildDescriptor(e, t, n, r, i).descriptor;
	}
	_buildDescriptor(e, t, n, r = 0, i = 0) {
		let a = null;
		typeof t == "boolean" && (t = t ? we.ALL : we.NONE);
		let o = this._renderTargetSystem, s = o.getGpuRenderTarget(e), c = e.colorAttachments.map((e, c) => {
			var l;
			let u = e.texture, d = u instanceof v ? u._gpuContext : null, f, p, m = !1;
			if (d) {
				if (i !== 0) throw Error("[RenderTargetSystem] Rendering to array layers is not supported for canvas targets.");
				let t = d.getCurrentTexture();
				m = s.canvasTextures[c] !== t, s.canvasTextures[c] = t, f = t.createView(e.viewDescriptor);
			} else f = this._renderer.texture.getTextureRenderTargetView(e.texture, r, i, e.viewDescriptor);
			let h = null;
			u.antialias && (h = d ? (l = s.canvasMsaaTextures)[c] ?? (l[c] = new Ay(this._renderer, u)) : this._renderer.texture.getMsaaTexture(u), p = f, f = h.view);
			let g = (t & we.COLOR) !== 0 && e.loadOp !== "load" ? "clear" : "load", _ = !!h?.transient, y = _ && g !== "clear", b = y && !m;
			y && (g = "clear", b && (a ??= []).push(c));
			let x = {
				view: f,
				resolveTarget: p,
				storeOp: _ ? "discard" : e.storeOp ?? "store",
				loadOp: g
			};
			u.dimension === "3d" && (x.depthSlice = i), y ? x.clearValue = [
				0,
				0,
				0,
				0
			] : g === "clear" && (x.clearValue = e.clearValue ?? n ?? o.defaultClearColor);
			for (let t in e) t !== "texture" && t !== "viewDescriptor" && t !== "clearValue" && t !== "loadOp" && t !== "storeOp" && (x[t] = e[t]);
			return x;
		}), l;
		if (e.depthStencilAttachment) {
			this._prepareDepthStencil(e, s);
			let n = e.depthStencilAttachment, a = n.texture.format.includes("stencil"), o = n.texture.format.includes("depth"), c = s.transient ? "discard" : "store", u = s.transient ? "clear" : "load";
			l = { view: this._renderer.texture.getTextureRenderTargetView(n.texture, r, i, n.viewDescriptor) };
			let d = n.depthReadOnly ?? !1, f = n.stencilReadOnly ?? d;
			a && !f ? (l.stencilLoadOp = t & we.STENCIL ? "clear" : n.stencilLoadOp ?? u, l.stencilStoreOp = n.stencilStoreOp ?? c, l.stencilLoadOp === "clear" && (l.stencilClearValue = n.stencilClearValue ?? 0)) : a && f && (l.stencilReadOnly = !0), o && !d ? (l.depthLoadOp = t & we.DEPTH ? "clear" : n.depthLoadOp ?? u, l.depthStoreOp = n.depthStoreOp ?? c, l.depthLoadOp === "clear" && (l.depthClearValue = n.depthClearValue ?? 1)) : o && d && (l.depthReadOnly = !0);
			for (let e in n) e !== "texture" && e !== "viewDescriptor" && e !== "stencilLoadOp" && e !== "stencilStoreOp" && e !== "stencilClearValue" && e !== "stencilReadOnly" && e !== "depthLoadOp" && e !== "depthStoreOp" && e !== "depthClearValue" && e !== "depthReadOnly" && (l[e] = n[e]);
		}
		return {
			descriptor: {
				colorAttachments: c,
				depthStencilAttachment: l,
				label: e.label
			},
			restore: a
		};
	}
	clear(e, t = !0, n, r, i = 0, a = 0) {
		if (!t) return;
		let { gpu: o, encoder: s } = this._renderer, c = o.device;
		if (s.commandEncoder === null) {
			let o = c.createCommandEncoder(), { descriptor: s, restore: l } = this._buildDescriptor(e, t, n, i, a), u = () => o.beginRenderPass(s), d = l ? this._beginRestoredPass(e, l, o, u) : u();
			d.setViewport(r.x, r.y, r.width, r.height, 0, 1), d.end();
			let f = o.finish();
			c.queue.submit([f]);
		} else this.startRenderPass(e, t, n, r, i, a);
	}
	initGpuRenderTarget(e) {
		e.isRoot = !0;
		let t = new ky();
		return t.transient = !!e.colorTexture?.antialias && !!e.colorTexture.transient, e.colorAttachments.forEach((e, n) => {
			let r = e.texture;
			if (r instanceof v) {
				let e = r._gpuContext ??= r.resource.getContext("webgpu"), i = r.transparent ? "premultiplied" : "opaque", a = My(r.format);
				try {
					e.configure({
						device: this._renderer.gpu.device,
						usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
						format: a,
						alphaMode: i,
						...a === "rgba16float" ? { toneMapping: { mode: "extended" } } : {}
					});
				} catch (e) {
					console.error(e);
				}
				t.contexts[n] = e;
			}
			t.msaa ||= r.source.antialias;
		}), t.msaa && (t.msaaSamples = 4), t;
	}
	_prepareDepthStencil(e, t) {
		let n = e.depthStencilAttachment?.texture;
		n && t.msaa && (n.sampleCount = 4, n.transient = t.transient);
	}
	destroyGpuRenderTarget(e) {
		e.contexts.forEach((e) => {
			e.unconfigure();
		}), e.canvasMsaaTextures.forEach((e) => {
			e.destroy();
		}), e.msaaBackTextures.forEach((e) => {
			e?.destroy();
		}), e.canvasMsaaTextures.length = 0, e.msaaBackTextures.length = 0, e.contexts.length = 0;
	}
	ensureDepthStencilTexture(e) {
		this._prepareDepthStencil(e, this._renderTargetSystem.getGpuRenderTarget(e));
	}
	resizeGpuRenderTarget(e) {
		let t = this._renderTargetSystem.getGpuRenderTarget(e);
		t.width = e.width, t.height = e.height, t.msaa && e.colorAttachments.forEach((e, n) => {
			let r = e.texture;
			r instanceof v && r.antialias && (t.canvasMsaaTextures[n]?.destroy(), t.canvasMsaaTextures[n] = null), t.msaaBackTextures[n]?.resize(r.width, r.height, r._resolution);
		});
	}
}, Py = class extends Me {
	constructor(e) {
		super(e), this.adaptor = new Ny(), this.adaptor.init(e, this);
	}
};
Py.extension = {
	type: [T.WebGPUSystem],
	name: "renderTarget"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/shader/GpuShaderSystem.mjs
var Fy = class {
	constructor() {
		this._gpuProgramData = /* @__PURE__ */ Object.create(null);
	}
	contextChange(e) {
		this._gpu = e, this._gpuProgramData = /* @__PURE__ */ Object.create(null);
	}
	getProgramData(e) {
		return this._gpuProgramData[e._layoutKey] || this._createGPUProgramData(e);
	}
	_createGPUProgramData(e) {
		let t = this._gpu.device, n = e.gpuLayout.map((e) => t.createBindGroupLayout({ entries: e })), r = { bindGroupLayouts: n };
		return this._gpuProgramData[e._layoutKey] = {
			bindGroups: n,
			pipeline: t.createPipelineLayout(r)
		}, this._gpuProgramData[e._layoutKey];
	}
	destroy() {
		this._gpu = null, this._gpuProgramData = null;
	}
};
Fy.extension = {
	type: [T.WebGPUSystem],
	name: "shader"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/state/GpuBlendModesToPixi.mjs
var Iy = {};
Iy.normal = {
	alpha: {
		srcFactor: "one",
		dstFactor: "one-minus-src-alpha",
		operation: "add"
	},
	color: {
		srcFactor: "one",
		dstFactor: "one-minus-src-alpha",
		operation: "add"
	}
}, Iy.add = {
	alpha: {
		srcFactor: "one",
		dstFactor: "one",
		operation: "add"
	},
	color: {
		srcFactor: "one",
		dstFactor: "one",
		operation: "add"
	}
}, Iy.multiply = {
	alpha: {
		srcFactor: "one",
		dstFactor: "one-minus-src-alpha",
		operation: "add"
	},
	color: {
		srcFactor: "dst",
		dstFactor: "one-minus-src-alpha",
		operation: "add"
	}
}, Iy.screen = {
	alpha: {
		srcFactor: "one",
		dstFactor: "one-minus-src-alpha",
		operation: "add"
	},
	color: {
		srcFactor: "one",
		dstFactor: "one-minus-src",
		operation: "add"
	}
}, Iy.overlay = {
	alpha: {
		srcFactor: "one",
		dstFactor: "one-minus-src-alpha",
		operation: "add"
	},
	color: {
		srcFactor: "one",
		dstFactor: "one-minus-src",
		operation: "add"
	}
}, Iy.none = {
	alpha: {
		srcFactor: "one",
		dstFactor: "one-minus-src-alpha",
		operation: "add"
	},
	color: {
		srcFactor: "zero",
		dstFactor: "zero",
		operation: "add"
	}
}, Iy["normal-npm"] = {
	alpha: {
		srcFactor: "one",
		dstFactor: "one-minus-src-alpha",
		operation: "add"
	},
	color: {
		srcFactor: "src-alpha",
		dstFactor: "one-minus-src-alpha",
		operation: "add"
	}
}, Iy["add-npm"] = {
	alpha: {
		srcFactor: "one",
		dstFactor: "one",
		operation: "add"
	},
	color: {
		srcFactor: "src-alpha",
		dstFactor: "one",
		operation: "add"
	}
}, Iy["screen-npm"] = {
	alpha: {
		srcFactor: "one",
		dstFactor: "one-minus-src-alpha",
		operation: "add"
	},
	color: {
		srcFactor: "src-alpha",
		dstFactor: "one-minus-src",
		operation: "add"
	}
}, Iy.erase = {
	alpha: {
		srcFactor: "zero",
		dstFactor: "one-minus-src-alpha",
		operation: "add"
	},
	color: {
		srcFactor: "zero",
		dstFactor: "one-minus-src-alpha",
		operation: "add"
	}
}, Iy.min = {
	alpha: {
		srcFactor: "one",
		dstFactor: "one",
		operation: "min"
	},
	color: {
		srcFactor: "one",
		dstFactor: "one",
		operation: "min"
	}
}, Iy.max = {
	alpha: {
		srcFactor: "one",
		dstFactor: "one",
		operation: "max"
	},
	color: {
		srcFactor: "one",
		dstFactor: "one",
		operation: "max"
	}
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/state/GpuStateSystem.mjs
var Ly = class {
	constructor() {
		this.defaultState = new ne(), this.defaultState.blend = !0;
	}
	contextChange(e) {
		this.gpu = e;
	}
	getColorTargets(e, t) {
		let n = e.blend ? Iy[e.blendMode] || Iy.normal : void 0, r = [];
		for (let e = 0; e < t.length; e++) {
			let i = t[e];
			r[e] = {
				format: i,
				writeMask: 0,
				blend: ee(i) ? void 0 : n
			};
		}
		return r;
	}
	destroy() {
		this.gpu = null;
	}
};
Ly.extension = {
	type: [T.WebGPUSystem],
	name: "state"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/texture/uploaders/gpuUploadBufferImageResource.mjs
var Ry = [
	new e(),
	new e(),
	new e()
], zy = {
	type: "image",
	upload(e, t, n, r = 0) {
		let i = e.resource, a = e.pixelWidth | 0, o = e.pixelHeight | 0, s = e.depthOrArrayLayers, c = i.byteLength / (a * o * s);
		if (s > 1) {
			n.device.queue.writeTexture({
				texture: t,
				origin: {
					x: 0,
					y: 0,
					z: r
				}
			}, i, {
				offset: 0,
				rowsPerImage: o,
				bytesPerRow: a * c
			}, {
				width: a,
				height: o,
				depthOrArrayLayers: s
			});
			return;
		}
		let l = et(e._updateStart, e._updateEnd, a, o, Ry);
		for (let e = 0; e < l; e++) {
			let o = Ry[e];
			n.device.queue.writeTexture({
				texture: t,
				origin: {
					x: o.x,
					y: o.y,
					z: r
				}
			}, i, {
				offset: (o.y * a + o.x) * c,
				rowsPerImage: o.height,
				bytesPerRow: a * c
			}, {
				width: o.width,
				height: o.height,
				depthOrArrayLayers: 1
			});
		}
	}
}, By = {
	"bc1-rgba-unorm": {
		blockBytes: 8,
		blockWidth: 4,
		blockHeight: 4
	},
	"bc2-rgba-unorm": {
		blockBytes: 16,
		blockWidth: 4,
		blockHeight: 4
	},
	"bc3-rgba-unorm": {
		blockBytes: 16,
		blockWidth: 4,
		blockHeight: 4
	},
	"bc7-rgba-unorm": {
		blockBytes: 16,
		blockWidth: 4,
		blockHeight: 4
	},
	"etc1-rgb-unorm": {
		blockBytes: 8,
		blockWidth: 4,
		blockHeight: 4
	},
	"etc2-rgba8unorm": {
		blockBytes: 16,
		blockWidth: 4,
		blockHeight: 4
	},
	"astc-4x4-unorm": {
		blockBytes: 16,
		blockWidth: 4,
		blockHeight: 4
	}
}, Vy = {
	blockBytes: 4,
	blockWidth: 1,
	blockHeight: 1
}, Hy = {
	type: "compressed",
	upload(e, t, n, r = 0) {
		let i = e.pixelWidth, a = e.pixelHeight, o = By[e.format] || Vy;
		for (let s = 0; s < e.resource.length; s++) {
			let c = e.resource[s], l = Math.ceil(i / o.blockWidth) * o.blockBytes;
			n.device.queue.writeTexture({
				texture: t,
				mipLevel: s,
				origin: {
					x: 0,
					y: 0,
					z: r
				}
			}, c, {
				offset: 0,
				bytesPerRow: l
			}, {
				width: Math.ceil(i / o.blockWidth) * o.blockWidth,
				height: Math.ceil(a / o.blockHeight) * o.blockHeight,
				depthOrArrayLayers: 1
			}), i = Math.max(i >> 1, 1), a = Math.max(a >> 1, 1);
		}
	}
}, Uy = [
	"right",
	"left",
	"top",
	"bottom",
	"front",
	"back"
];
function Wy(e) {
	return {
		type: "cube",
		upload(t, n, r) {
			let i = t.faces;
			for (let t = 0; t < Uy.length; t++) {
				let a = i[Uy[t]];
				(e[a.uploadMethodId] || e.image).upload(a, n, r, t);
			}
		}
	};
}
// node_modules/pixi.js/lib/rendering/renderers/gpu/texture/uploaders/gpuUploadImageSource.mjs
var Gy = {
	type: "image",
	upload(e, t, n, r = 0) {
		let i = e.resource;
		if (!i) return;
		if (globalThis.HTMLImageElement && i instanceof HTMLImageElement) {
			let t = oe.get().createCanvas(i.width, i.height);
			t.getContext("2d").drawImage(i, 0, 0, i.width, i.height), e.resource = t, R("ImageSource: Image element passed, converting to canvas and replacing resource.");
		}
		let a = Math.min(t.width, e.resourceWidth || e.pixelWidth), o = Math.min(t.height, e.resourceHeight || e.pixelHeight), s = e.alphaMode === "premultiply-alpha-on-upload";
		n.device.queue.copyExternalImageToTexture({ source: i }, {
			texture: t,
			origin: {
				x: 0,
				y: 0,
				z: r
			},
			premultipliedAlpha: s
		}, {
			width: a,
			height: o
		});
	}
}, Ky = {
	type: "video",
	upload(e, t, n, r) {
		Gy.upload(e, t, n, r);
	}
}, qy = ["rgba8unorm", "rgba16float"], Jy = 4;
function Yy(e, t) {
	if (!t) throw Error("[Gpu3dMipmapGenerator] generating mipmaps for a 3D texture needs storage: true.");
	if (!qy.includes(e)) throw Error(`[Gpu3dMipmapGenerator] format '${e}' can't be downsampled. Use ${qy.join(", ")}.`);
}
var Xy = class {
	constructor(e) {
		this._pipelines = {}, this._device = e, this._sampler = e.createSampler({
			magFilter: "linear",
			minFilter: "linear"
		});
	}
	_getMipmapPipeline(e) {
		var t;
		return (t = this._pipelines)[e] ?? (t[e] = this._device.createComputePipeline({
			layout: "auto",
			compute: {
				module: this._device.createShaderModule({ code: `
                        @group(0) @binding(0) var srcSampler : sampler;
                        @group(0) @binding(1) var src : texture_3d<f32>;
                        @group(0) @binding(2) var dst : texture_storage_3d<${e}, write>;

                        @compute @workgroup_size(${Jy}, ${Jy}, ${Jy})
                        fn main(@builtin(global_invocation_id) gid : vec3<u32>) {
                            let dstSize = textureDimensions(dst);

                            if (gid.x >= dstSize.x || gid.y >= dstSize.y || gid.z >= dstSize.z) {
                                return;
                            }

                            // centre of the 2x2x2 footprint in the previous mip. When a dimension is
                            // odd its last texel, row or slice is never sampled, as in the 2D generator
                            let uv = (vec3<f32>(gid) * 2.0 + 1.0) / vec3<f32>(textureDimensions(src));

                            textureStore(dst, gid, textureSampleLevel(src, srcSampler, uv, 0.0));
                        }
                    ` }),
				entryPoint: "main"
			}
		})), this._pipelines[e];
	}
	generateMipmap(e) {
		if (e.dimension !== "3d") throw Error("[Gpu3dMipmapGenerator] generateMipmap expects a 3D texture.");
		if (e.mipLevelCount < 2) return;
		Yy(e.format, (e.usage & GPUTextureUsage.STORAGE_BINDING) !== 0);
		let t = this._getMipmapPipeline(e.format), n = t.getBindGroupLayout(0), r = this._device.createCommandEncoder({ label: "Gpu3dMipmapGenerator" }), i = r.beginComputePass();
		i.setPipeline(t);
		let a = e.width, o = e.height, s = e.depthOrArrayLayers, c = e.createView({
			dimension: "3d",
			baseMipLevel: 0,
			mipLevelCount: 1
		});
		for (let t = 1; t < e.mipLevelCount; t++) {
			a = Math.max(1, a >> 1), o = Math.max(1, o >> 1), s = Math.max(1, s >> 1);
			let r = e.createView({
				dimension: "3d",
				baseMipLevel: t,
				mipLevelCount: 1
			});
			i.setBindGroup(0, this._device.createBindGroup({
				layout: n,
				entries: [
					{
						binding: 0,
						resource: this._sampler
					},
					{
						binding: 1,
						resource: c
					},
					{
						binding: 2,
						resource: r
					}
				]
			})), i.dispatchWorkgroups(Math.ceil(a / Jy), Math.ceil(o / Jy), Math.ceil(s / Jy)), c = r;
		}
		i.end(), this._device.queue.submit([r.finish()]);
	}
}, Zy = class {
	constructor(e) {
		this._pipelines = {}, this._device = e, this._sampler = e.createSampler({ minFilter: "linear" });
	}
	_getMipmapPipeline(e) {
		let t = this._pipelines[e];
		return t || (this._mipmapShaderModule ||= this._device.createShaderModule({ code: "\n                        var<private> pos : array<vec2<f32>, 3> = array<vec2<f32>, 3>(\n                        vec2<f32>(-1.0, -1.0), vec2<f32>(-1.0, 3.0), vec2<f32>(3.0, -1.0));\n\n                        struct VertexOutput {\n                        @builtin(position) position : vec4<f32>,\n                        @location(0) texCoord : vec2<f32>,\n                        };\n\n                        @vertex\n                        fn vertexMain(@builtin(vertex_index) vertexIndex : u32) -> VertexOutput {\n                        var output : VertexOutput;\n                        output.texCoord = pos[vertexIndex] * vec2<f32>(0.5, -0.5) + vec2<f32>(0.5);\n                        output.position = vec4<f32>(pos[vertexIndex], 0.0, 1.0);\n                        return output;\n                        }\n\n                        @group(0) @binding(0) var imgSampler : sampler;\n                        @group(0) @binding(1) var img : texture_2d<f32>;\n\n                        @fragment\n                        fn fragmentMain(@location(0) texCoord : vec2<f32>) -> @location(0) vec4<f32> {\n                        return textureSample(img, imgSampler, texCoord);\n                        }\n                    " }), t = this._device.createRenderPipeline({
			layout: "auto",
			vertex: {
				module: this._mipmapShaderModule,
				entryPoint: "vertexMain"
			},
			fragment: {
				module: this._mipmapShaderModule,
				entryPoint: "fragmentMain",
				targets: [{ format: e }]
			}
		}), this._pipelines[e] = t), t;
	}
	generateMipmap(e) {
		if (e.dimension === "3d") throw Error("[GpuMipmapGenerator] a 3D texture uses Gpu3dMipmapGenerator.");
		if (e.dimension === "1d") throw Error("Generating mipmaps for 1d textures is currently unsupported!");
		let t = this._getMipmapPipeline(e.format), n = e, r = e.depthOrArrayLayers || 1, i = e.usage & GPUTextureUsage.RENDER_ATTACHMENT;
		if (!i) {
			let t = {
				size: {
					width: Math.ceil(e.width / 2),
					height: Math.ceil(e.height / 2),
					depthOrArrayLayers: r
				},
				format: e.format,
				usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC | GPUTextureUsage.RENDER_ATTACHMENT,
				mipLevelCount: e.mipLevelCount - 1
			};
			n = this._device.createTexture(t);
		}
		let a = this._device.createCommandEncoder({}), o = t.getBindGroupLayout(0);
		for (let s = 0; s < r; ++s) {
			let r = e.createView({
				baseMipLevel: 0,
				mipLevelCount: 1,
				dimension: "2d",
				baseArrayLayer: s,
				arrayLayerCount: 1
			}), c = +!!i;
			for (let i = 1; i < e.mipLevelCount; ++i) {
				let e = n.createView({
					baseMipLevel: c++,
					mipLevelCount: 1,
					dimension: "2d",
					baseArrayLayer: s,
					arrayLayerCount: 1
				}), i = a.beginRenderPass({ colorAttachments: [{
					view: e,
					storeOp: "store",
					loadOp: "clear",
					clearValue: {
						r: 0,
						g: 0,
						b: 0,
						a: 0
					}
				}] }), l = this._device.createBindGroup({
					layout: o,
					entries: [{
						binding: 0,
						resource: this._sampler
					}, {
						binding: 1,
						resource: r
					}]
				});
				i.setPipeline(t), i.setBindGroup(0, l), i.draw(3, 1, 0, 0), i.end(), r = e;
			}
		}
		if (!i) {
			let t = {
				width: Math.ceil(e.width / 2),
				height: Math.ceil(e.height / 2),
				depthOrArrayLayers: r
			};
			for (let r = 1; r < e.mipLevelCount; ++r) a.copyTextureToTexture({
				texture: n,
				mipLevel: r - 1
			}, {
				texture: e,
				mipLevel: r
			}, t), t.width = Math.ceil(t.width / 2), t.height = Math.ceil(t.height / 2);
		}
		return this._device.queue.submit([a.finish()]), i || n.destroy(), e;
	}
}, Qy = class {
	constructor(e) {
		this.textureView = null, this.textureViews = /* @__PURE__ */ Object.create(null), this.msaa = null, this.gpuTexture = e;
	}
	destroy() {
		this.gpuTexture.destroy(), this.msaa?.destroy(), this.textureView = null, this.textureViews = null, this.gpuTexture = null, this.msaa = null;
	}
}, $y = /^(rgba8|bgra8|bc[1237]-rgba-|etc2-rgb8|etc2-rgb8a1|etc2-rgba8|astc-\d+x\d+-)unorm$/;
function eb(e) {
	return $y.test(e) ? [`${e}-srgb`] : void 0;
}
function tb(e) {
	return `${e.format || ""}.${e.dimension || ""}.${e.aspect || ""}.${e.baseMipLevel || 0}.${e.mipLevelCount || ""}.${e.baseArrayLayer || 0}.${e.arrayLayerCount || ""}`;
}
var nb = class e {
	constructor(t) {
		this._gpuSamplers = /* @__PURE__ */ Object.create(null), this._bindGroupHash = /* @__PURE__ */ Object.create(null), this._renderer = t, t.gc.addCollection(this, "_bindGroupHash", "hash"), this._managedTextures = new be({
			renderer: t,
			type: "resource",
			onUnload: this.onSourceUnload.bind(this),
			name: "gpuTextureSource"
		});
		let n = {
			image: Gy,
			buffer: zy,
			video: Ky,
			compressed: Hy,
			...e.uploadExtensions
		};
		this._uploads = {
			...n,
			cube: Wy(n)
		};
	}
	get managedTextures() {
		return Object.values(this._managedTextures.items);
	}
	contextChange(e) {
		this._gpu = e, this._managedTextures.removeAll(), this._gpuSamplers = /* @__PURE__ */ Object.create(null), this._mipmapGenerator = null, this._mipmap3dGenerator = null;
	}
	initSource(e) {
		return e._gpuData[this._renderer.uid]?.gpuTexture || this._initSource(e);
	}
	_initSource(e) {
		if (e.autoGenerateMipmaps) {
			e.dimension === "3d" && Yy(e.format, e.storage);
			let t = Math.max(e.pixelWidth, e.pixelHeight, e.depth);
			e.mipLevelCount = Math.floor(Math.log2(t)) + 1;
		}
		let t, n;
		e.sampleCount > 1 ? (t = GPUTextureUsage.RENDER_ATTACHMENT, e.transient ? this._renderer.device.extensions.transientAttachment && (t |= GPUTextureUsage.TRANSIENT_ATTACHMENT) : e.format.includes("depth") && (t |= GPUTextureUsage.TEXTURE_BINDING)) : (t = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST, e.uploadMethodId !== "compressed" && (t |= GPUTextureUsage.RENDER_ATTACHMENT, t |= GPUTextureUsage.COPY_SRC), e.storage && (t |= GPUTextureUsage.STORAGE_BINDING), n = eb(e.format));
		let r = By[e.format] || {
			blockBytes: 4,
			blockWidth: 1,
			blockHeight: 1
		}, i = Math.ceil(e.pixelWidth / r.blockWidth) * r.blockWidth, a = Math.ceil(e.pixelHeight / r.blockHeight) * r.blockHeight, o = {
			label: e.label,
			size: {
				width: i,
				height: a,
				depthOrArrayLayers: e.depthOrArrayLayers
			},
			format: e.format,
			viewFormats: n,
			sampleCount: e.sampleCount,
			mipLevelCount: e.mipLevelCount,
			dimension: e.dimension,
			usage: t
		}, s = this._gpu.device.createTexture(o);
		return e._gpuData[this._renderer.uid] = new Qy(s), this._managedTextures.add(e) && (e.on("update", this.onSourceUpdate, this), e.on("resize", this.onSourceResize, this), e.on("updateMipmaps", this.onUpdateMipmaps, this)), this.onSourceUpdate(e), s;
	}
	onSourceUpdate(e) {
		let t = this.getGpuSource(e);
		t && (this._uploads[e.uploadMethodId] && this._uploads[e.uploadMethodId].upload(e, t, this._gpu), e.autoGenerateMipmaps && e.mipLevelCount > 1 && this.onUpdateMipmaps(e));
	}
	onUpdateMipmaps(e) {
		let t = this.getGpuSource(e);
		e.dimension === "3d" ? (this._mipmap3dGenerator ??= new Xy(this._gpu.device), this._mipmap3dGenerator.generateMipmap(t)) : (this._mipmapGenerator ??= new Zy(this._gpu.device), this._mipmapGenerator.generateMipmap(t));
	}
	onSourceUnload(e) {
		e.off("update", this.onSourceUpdate, this), e.off("resize", this.onSourceResize, this), e.off("updateMipmaps", this.onUpdateMipmaps, this);
	}
	onSourceResize(e) {
		e._gcLastUsed = this._renderer.gc.now;
		let t = e._gpuData[this._renderer.uid], n = t?.gpuTexture;
		n ? (n.width !== e.pixelWidth || n.height !== e.pixelHeight) && (t.destroy(), this._bindGroupHash[e.uid] = null, e._gpuData[this._renderer.uid] = null, this.initSource(e)) : this.initSource(e);
	}
	_initSampler(e) {
		return this._gpuSamplers[e._resourceId] = this._gpu.device.createSampler(e), this._gpuSamplers[e._resourceId];
	}
	getGpuSampler(e) {
		return this._gpuSamplers[e._resourceId] || this._initSampler(e);
	}
	getGpuSource(e) {
		return e._gcLastUsed = this._renderer.gc.now, e._gpuData[this._renderer.uid]?.gpuTexture || this.initSource(e);
	}
	getMsaaTexture(e) {
		this.getGpuSource(e);
		let t = e._gpuData[this._renderer.uid];
		return t.msaa ??= new Ay(this._renderer, e), t.msaa;
	}
	getTextureBindGroup(e) {
		return this._bindGroupHash[e.uid] || this._createTextureBindGroup(e);
	}
	_createTextureBindGroup(e) {
		let t = e.source;
		return this._bindGroupHash[e.uid] = new b({
			0: t,
			1: t.style,
			2: new S({ uTextureMatrix: {
				type: "mat3x3<f32>",
				value: e.textureMatrix.mapCoord
			} })
		}), this._bindGroupHash[e.uid];
	}
	getTextureView(e, t) {
		var n;
		let r = e.source;
		r._gcLastUsed = this._renderer.gc.now;
		let i = r._gpuData[this._renderer.uid];
		i ||= (this.initSource(r), r._gpuData[this._renderer.uid]);
		let a = t ? tb(t) : 0;
		return (n = i.textureViews)[a] || (n[a] = i.gpuTexture.createView({
			dimension: r.viewDimension,
			...t
		})), i.textureViews[a];
	}
	getTextureRenderTargetView(e, t = 0, n = 0, r) {
		var i;
		let a = e.source;
		a._gcLastUsed = this._renderer.gc.now;
		let o = a._gpuData[this._renderer.uid];
		o ||= (this.initSource(a), a._gpuData[this._renderer.uid]);
		let s = a.dimension === "3d";
		s && (n = 0);
		let c = n * (a.mipLevelCount || 1) + t + 1;
		return r && (c = `${c}.${tb(r)}`), (i = o.textureViews)[c] || (i[c] = o.gpuTexture.createView({
			dimension: s ? "3d" : "2d",
			baseMipLevel: t,
			mipLevelCount: 1,
			baseArrayLayer: n,
			arrayLayerCount: 1,
			...r
		})), o.textureViews[c];
	}
	generateCanvas(e) {
		let t = this._renderer, n = t.gpu.device.createCommandEncoder(), r = oe.get().createCanvas();
		r.width = e.source.pixelWidth, r.height = e.source.pixelHeight;
		let i = r.getContext("webgpu"), a = e.source.format.replace("-srgb", ""), o = jy[a] ? a : oe.get().getNavigator().gpu.getPreferredCanvasFormat();
		return i.configure({
			device: t.gpu.device,
			usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC,
			format: o,
			alphaMode: "premultiplied"
		}), n.copyTextureToTexture({
			texture: t.texture.getGpuSource(e.source),
			origin: {
				x: 0,
				y: 0
			}
		}, { texture: i.getCurrentTexture() }, {
			width: r.width,
			height: r.height
		}), t.gpu.device.queue.submit([n.finish()]), r;
	}
	getPixels(e) {
		let t = this.generateCanvas(e), n = re.getOptimalCanvasAndContext(t.width, t.height), r = n.context;
		r.drawImage(t, 0, 0);
		let { width: i, height: a } = t, o = r.getImageData(0, 0, i, a), s = new Uint8ClampedArray(o.data.buffer);
		return re.returnCanvasAndContext(n), {
			pixels: s,
			width: i,
			height: a
		};
	}
	destroy() {
		this._managedTextures.destroy();
		for (let e of Object.keys(this._bindGroupHash)) {
			let t = Number(e);
			this._bindGroupHash[t]?.destroy();
		}
		this._renderer = null, this._gpu = null, this._mipmapGenerator = null, this._mipmap3dGenerator = null, this._gpuSamplers = null, this._bindGroupHash = null;
	}
};
nb.extension = {
	type: [T.WebGPUSystem],
	name: "texture"
}, nb.uploadExtensions = /* @__PURE__ */ Object.create(null);
var rb = nb;
_.handleByMap(T.TextureUploaderWebGPU, rb.uploadExtensions);
// node_modules/pixi.js/lib/scene/graphics/gpu/AbstractGpuGraphicsAdaptor.mjs
var ib = class {
	constructor() {
		this._maxTextures = 0;
	}
	_getShader(e) {
		return this.shader;
	}
	execute(e, t) {
		let n = t.context, r = e.renderer, i = this._getRenderData(r, n), { batcher: a, instructions: o } = i, s = n.customShader || this._getShader(i), c = r.encoder;
		c.setGeometry(a.geometry, s.gpuProgram);
		let l = r.globalUniforms.bindGroup;
		c.setBindGroup(0, l, s.gpuProgram);
		let u = r.renderPipes.uniformBatch.getUniformBindGroup(s.resources.localUniforms, !0);
		c.setBindGroup(2, u, s.gpuProgram);
		let d = s.gpuProgram.layout;
		for (let e = 3; e < d.length; e++) {
			let t = s.groups[e];
			if (d[e] && t) {
				for (let e in t.resources) {
					let n = t.resources[e];
					n?.isUniformGroup && r.ubo.updateUniformGroup(n);
				}
				c.setBindGroup(e, t, s.gpuProgram);
			}
		}
		let f = o.instructions, p = null;
		for (let t = 0; t < o.instructionSize; t++) {
			let n = f[t];
			if (n.topology !== p && (p = n.topology, c.setPipelineFromGeometryProgramAndState(a.geometry, s.gpuProgram, e.state, n.topology, s._overrides)), s.groups[1] = n.bindGroup, !n.gpuBindGroup) {
				let e = n.textures;
				n.bindGroup = Re(e.textures, e.count, this._maxTextures), n.gpuBindGroup = r.bindGroup.getBindGroup(n.bindGroup, s.gpuProgram, 1);
			}
			c.setBindGroup(1, n.bindGroup, s.gpuProgram), c.renderPassEncoder.drawIndexed(n.size, 1, n.start);
		}
	}
	destroy() {
		this.shader.destroy(), this.shader = null;
	}
}, ab = class extends ib {
	contextChange(e) {
		let t = new S({
			uTransformMatrix: {
				value: new I(),
				type: "mat3x3<f32>"
			},
			uColor: {
				value: new Float32Array([
					1,
					1,
					1,
					1
				]),
				type: "vec4<f32>"
			},
			uRound: {
				value: 0,
				type: "f32"
			}
		});
		this._maxTextures = e.limits.maxBatchableTextures;
		let n = pe({
			name: "graphics",
			bits: [
				Le,
				he(this._maxTextures),
				Je,
				Se
			]
		});
		this.shader = new y({
			gpuProgram: n,
			resources: { localUniforms: t }
		});
	}
	_getRenderData(e, t) {
		return e.graphicsContext.getContextRenderData(t);
	}
};
ab.extension = {
	type: [T.WebGPUPipesAdaptor],
	name: "graphics"
};
// node_modules/pixi.js/lib/scene/mesh/gpu/GpuMeshAdapter.mjs
var ob = class {
	init() {
		let e = pe({
			name: "mesh",
			bits: [
				Ge,
				tt,
				Se
			]
		});
		this._shader = new y({
			gpuProgram: e,
			resources: {
				uTexture: o.EMPTY._source,
				uSampler: o.EMPTY._source.style,
				textureUniforms: { uTextureMatrix: {
					type: "mat3x3<f32>",
					value: new I()
				} }
			}
		});
	}
	execute(e, t) {
		let n = e.renderer, r = t._shader;
		if (!r) r = this._shader, r.groups[2] = n.texture.getTextureBindGroup(t.texture);
		else if (!r.gpuProgram) {
			R("Mesh shader has no gpuProgram", t.shader);
			return;
		}
		let i = r.gpuProgram;
		if (i.autoAssignGlobalUniforms && (r.groups[0] = n.globalUniforms.bindGroup), i.autoAssignLocalUniforms) {
			let t = e.localUniforms;
			r.groups[1] = n.renderPipes.uniformBatch.getUniformBindGroup(t, !0);
		}
		n.encoder.draw({
			geometry: t._geometry,
			shader: r,
			state: t.state
		});
	}
	destroy() {
		this._shader.destroy(), this._shader = null;
	}
};
ob.extension = {
	type: [T.WebGPUPipesAdaptor],
	name: "mesh"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/WebGPURenderer.mjs
var sb = /* @__PURE__ */ N({ WebGPURenderer: () => hb }), cb = [
	...Ae,
	fy,
	ay,
	ry,
	oy,
	Zv,
	rb,
	Py,
	Fy,
	Ly,
	Ey,
	$v,
	sy,
	Yv
], lb = [...De, my], ub = [
	Cg,
	ob,
	ab
], db = [], fb = [], pb = [], mb = [];
_.handleByNamedList(T.WebGPUSystem, db), _.handleByNamedList(T.WebGPUPipes, fb), _.handleByNamedList(T.WebGPUPipesAdaptor, pb), _.handleByNamedList(T.WebGPULoader, mb), _.add(...cb, ...lb, ...ub);
var hb = class extends fe {
	constructor() {
		let e = {
			name: "webgpu",
			type: ie.WEBGPU,
			systems: db,
			renderPipes: fb,
			renderPipeAdaptors: pb,
			loaders: mb
		};
		super(e);
	}
};
// node_modules/pixi.js/lib/index.mjs
_.add(yf, bf);
// packages/rig-renderer/src/layer-shading.ts
var gb = {
	name: "koma-spherical-lighting",
	fragment: {
		header: "\n      uniform vec4 uSurface;\n      uniform vec4 uLight;\n      uniform vec4 uShade;\n      uniform vec4 uGloss;\n      uniform vec4 uSpot;\n    ",
		end: "\n      vec2 uv = uSurface.xy + vUV * uSurface.zw;\n      vec2 xy = 2.0 * uv - 1.0;\n      vec3 normal = normalize(vec3(xy, sqrt(max(0.01, 1.0 - dot(xy, xy)))));\n      float strength = min(1.0, length(uLight.xy));\n      // Judge the painted color, including at translucent antialiased edges, before multiplying.\n      float luma = dot(outColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / max(outColor.a, 0.00001);\n      float shadowWeight = 1.0 - smoothstep(0.70, 0.90, luma);\n      float incidence = dot(normal.xy, uLight.xy / max(0.001, length(uLight.xy))) - 0.30 * normal.z;\n      float shadow = smoothstep(-uLight.z, uLight.z, incidence) * uShade.a * strength * shadowWeight;\n      vec2 spot = (uv - uSpot.xy - uLight.xy * uLight.w) / uSpot.zw;\n      float gloss = exp(-2.0 * dot(spot, spot)) * uGloss.a * strength;\n      vec3 rgb = outColor.rgb * mix(vec3(1.0), uShade.rgb, shadow);\n      rgb += (outColor.a - rgb) * uGloss.rgb * gloss;\n      finalColor = vec4(rgb, outColor.a) * vColor;\n    "
	}
};
function _b(e, t, n) {
	e[0] = (t >> 16 & 255) / 255, e[1] = (t >> 8 & 255) / 255, e[2] = (t & 255) / 255, e[3] = n;
}
function vb(e, t) {
	let n = () => ({
		value: /* @__PURE__ */ new Float32Array(4),
		type: "vec4<f32>"
	}), r = new S({
		uSurface: n(),
		uLight: n(),
		uShade: n(),
		uGloss: n(),
		uSpot: n()
	});
	return {
		shader: new y({
			glProgram: Ie({
				name: "koma-spherical-layer",
				bits: [
					Ze,
					xe,
					We,
					gb
				]
			}),
			resources: {
				uTexture: e.source,
				textureUniforms: { uTextureMatrix: {
					type: "mat3x3<f32>",
					value: e.textureMatrix.mapCoord
				} },
				lighting: r
			}
		}),
		update(e) {
			let [n, i, a, o] = e.surface ?? t, { uSurface: s, uLight: c, uShade: l, uGloss: u, uSpot: d } = r.uniforms;
			s.set([
				(t[0] - n) / a,
				(t[1] - i) / o,
				t[2] / a,
				t[3] / o
			]), c.set([
				e.dirX,
				e.dirY ?? 0,
				e.shadeSoftness ?? .55,
				e.specularShift ?? -.14
			]), _b(l, e.shadeColor ?? 7049128, e.shadeOpacity ?? .16), _b(u, e.specularColor ?? 16777215, e.specularOpacity ?? .12), d.set(e.specularCenter ?? [.5, .45]), d.set(e.specularRadius ?? [.29, .14], 2), r.update();
		}
	};
}
// packages/rig-renderer/src/character.ts
async function yb(t, n, r) {
	if (n.format !== "koma-rig.slices.v2") throw Error("逐层姿势预览需要 sRGB v2 切片，v1 可通过 rig verify-slices 离线复原");
	let i = n.textureScale ?? 1, a = t instanceof HTMLCanvasElement ? t : void 0, s = new Dp();
	await s.init({
		canvas: a,
		width: n.canvas.width,
		height: n.canvas.height,
		preference: "webgl",
		autoStart: !1,
		backgroundAlpha: 0,
		antialias: !1,
		resolution: i
	});
	let c = /* @__PURE__ */ new Map(), l = s.renderer.context.extensions.colorBufferFloat ? "rgba16float" : "rgba8unorm", u = n.gelGroups?.length ? l : "rgba8unorm", f = new Set((n.gelGroups ?? []).flatMap((e) => e.members.map((e) => e.layerId))), p = /* @__PURE__ */ new Set([...n.layers.filter((e) => f.has(e.layerId)).map((e) => e.texture), ...(n.gelGroups ?? []).flatMap((e) => e.members.map((e) => e.coverage))]), m = new L(), h = Ce.create({
		...n.canvas,
		resolution: i,
		format: u
	});
	s.stage.addChild(new d(h));
	let g = [], _ = /* @__PURE__ */ new Map(), v = [], y = [], b = /* @__PURE__ */ new Map();
	async function x(e) {
		let t = c.get(e);
		if (t) return t;
		let n = r.get(e);
		if (!n) throw Error("缺少 " + e);
		let i = await createImageBitmap(n, {
			premultiplyAlpha: "none",
			colorSpaceConversion: "none"
		}), a = new o({ source: new Be({
			resource: i,
			alphaMode: "no-premultiply-alpha",
			scaleMode: "nearest"
		}) }), u = new d(a), f = Ce.create({
			width: i.width,
			height: i.height,
			format: p.has(e) ? l : "rgba8unorm"
		});
		c.set(e, f);
		try {
			s.renderer.render({
				container: u,
				target: f,
				clear: !0
			});
		} finally {
			u.destroy(), a.destroy(!0), i.close();
		}
		return f;
	}
	function S() {
		for (let e of b.values()) e.mesh.mask = null, e.erase && (e.erase.mask = null), e.peek && (e.peek.mask = null), e.material && (e.mesh.shader = null, e.peek && (e.peek.shader = null), e.material.shader.destroy());
		for (let e of v) e.maskedHolder.mask = null, e.casterContainer.filters = null, e.clipRoot.destroy({ children: !0 }), e.silhouetteFilter.destroy(), e.blurFilter && e.blurFilter.destroy(), e.sprite.destroy(), e.target.destroy(!0), e.maskContainer.destroy({ children: !0 }), e.maskTarget.destroy(!0);
		v.length = 0;
		for (let e of _.values()) e.container.destroy({ children: !0 }), e.sprite.destroy(), e.target.destroy(!0);
		_.clear(), s.destroy({ removeView: !a }, { children: !0 }), m.destroy({ children: !0 }), h.destroy(!0);
		for (let e of g) e.container.destroy({ children: !0 }), e.target.destroy(!0);
		for (let e of y) e.destroy();
		for (let e of c.values()) e.destroy(!0);
	}
	try {
		let e = new Map((n.gelGroups ?? []).flatMap((e) => e.members.map((t) => [t.layerId, {
			g: e,
			m: t
		}]))), r = [.../* @__PURE__ */ new Set([...n.layers.map((e) => e.texture), ...[...e.values()].map((e) => e.m.coverage)])];
		for (let e = 0; e < r.length; e += 8) {
			let t = await Promise.allSettled(r.slice(e, e + 8).map(x));
			for (let e of t) if (e.status === "rejected") throw e.reason;
		}
		m.sortableChildren = !0;
		let o, u = m;
		for (let t of n.layers) {
			let r = e.get(t.layerId);
			if (r && r.g.members[0] === r.m) {
				let e = {
					container: new L(),
					target: Ce.create({
						...n.canvas,
						resolution: i,
						format: l
					})
				};
				g.push(e), u = e.container;
				let t = new d(e.target);
				t.alpha = r.g.opacity, o = t, m.addChild(t);
			}
			let [, , a, s] = t.rect, f = Math.max(1, Math.round(a * i)), p = Math.max(1, Math.round(s * i)), h = new pg({
				positions: new Float32Array([
					0,
					0,
					a,
					0,
					0,
					s,
					a,
					s
				]),
				uvs: new Float32Array([
					0,
					0,
					1,
					0,
					0,
					1,
					1,
					1
				]),
				indices: new Uint32Array([
					0,
					1,
					2,
					1,
					3,
					2
				])
			});
			y.push(h);
			let _;
			r && (_ = new _g({
				geometry: h,
				texture: c.get(r.m.coverage)
			}), _.blendMode = "erase", u.addChild(_));
			let v = new _g({
				geometry: h,
				texture: c.get(t.texture)
			});
			if (v.texture.width !== f || v.texture.height !== p || _ && (_.texture.width !== f || _.texture.height !== p)) throw Error(t.layerId + " 纹理与切片尺寸不符");
			v.alpha = t.opacity, r && (v.blendMode = "add"), u.addChild(v), b.set(t.layerId, {
				mesh: v,
				drawObject: r ? o : v,
				opacity: t.opacity,
				rect: t.rect,
				width: a,
				height: s,
				erase: _
			}), r && r.g.members.at(-1) === r.m && (u = m);
		}
		a || t.appendChild(s.canvas);
	} catch (e) {
		throw S(), e;
	}
	function C(e) {
		let t = _.get(e);
		if (t) return t;
		let r = b.get(e);
		if (!r) throw Error("未知裁切目标图层 " + e);
		let a = new _g({
			geometry: r.mesh.geometry,
			texture: r.mesh.texture
		}), o = new L();
		o.addChild(a);
		let s = Ce.create({
			...n.canvas,
			resolution: i,
			format: "rgba8unorm"
		}), c = new d(s);
		return c.renderable = !1, c.zIndex = -1, m.addChild(c), t = {
			container: o,
			proxy: a,
			target: s,
			sprite: c
		}, _.set(e, t), t;
	}
	function w(e, t, r) {
		for (; v.length <= e;) {
			let e = Math.min(n.canvas.width, Math.max(64, t + 64)), a = Math.min(n.canvas.height, Math.max(64, r + 64)), o = new L(), s = new L(), c = new L(), l = new ng();
			l.matrix = [
				0,
				0,
				0,
				0,
				1,
				0,
				0,
				0,
				0,
				1,
				0,
				0,
				0,
				0,
				1,
				0,
				0,
				0,
				1,
				0
			];
			let u = new L(), f = Ce.create({
				width: e,
				height: a,
				resolution: i,
				format: "rgba8unorm"
			}), p = new d(f);
			p.renderable = !1, o.addChild(p), s.addChild(c), s.setMask({
				mask: p,
				channel: "alpha"
			}), o.addChild(s);
			let h = Ce.create({
				width: e,
				height: a,
				resolution: i,
				format: "rgba8unorm"
			}), g = new d(h);
			g.visible = !1, m.addChild(g), v.push({
				clipRoot: o,
				maskedHolder: s,
				casterContainer: c,
				casterProxies: /* @__PURE__ */ new Map(),
				silhouetteFilter: l,
				clipMaskSprite: p,
				target: h,
				sprite: g,
				maskContainer: u,
				maskProxies: /* @__PURE__ */ new Map(),
				maskTarget: f,
				capW: e,
				capH: a
			});
		}
		let a = v[e];
		if (t > a.capW || r > a.capH) {
			a.capW = Math.min(n.canvas.width, Math.max(a.capW, t + 64)), a.capH = Math.min(n.canvas.height, Math.max(a.capH, r + 64));
			let e = Ce.create({
				width: a.capW,
				height: a.capH,
				resolution: i,
				format: "rgba8unorm"
			}), o = Ce.create({
				width: a.capW,
				height: a.capH,
				resolution: i,
				format: "rgba8unorm"
			});
			a.clipMaskSprite.texture = e, a.sprite.texture = o, a.maskTarget.destroy(!0), a.target.destroy(!0), a.maskTarget = e, a.target = o;
		}
		return a;
	}
	function T(e, t, n, r) {
		let [i, a, o, s, c, l] = e.matrix, u = e.geometry;
		if (u && u.vertices.length >= 2) {
			let e = u.vertices;
			for (let t = 0; t < e.length; t += 2) {
				let n = e[t], u = e[t + 1], d = i * n + o * u + c, f = a * n + s * u + l;
				d < r[0] && (r[0] = d), f < r[1] && (r[1] = f), d > r[2] && (r[2] = d), f > r[3] && (r[3] = f);
			}
			return;
		}
		let d = [
			[0, 0],
			[t, 0],
			[0, n],
			[t, n]
		];
		for (let [e, t] of d) {
			let n = i * e + o * t + c, u = a * e + s * t + l;
			n < r[0] && (r[0] = n), u < r[1] && (r[1] = u), n > r[2] && (r[2] = n), u > r[3] && (r[3] = u);
		}
	}
	function E(e) {
		e?.parentRenderGroup && (e.unload(), e.parentRenderGroup.structureDidChange = !0);
	}
	function D(e, t) {
		e.shader !== t && (e.shader = t, E(e));
	}
	function O(t) {
		let r = new Map(t.parts.map((e, t) => [e.layerId, t])), i = new Map(t.parts.map((e) => [e.layerId, e])), a = /* @__PURE__ */ new Set();
		for (let [e, n] of t.parts.entries()) {
			let i = b.get(n.layerId);
			if (!i) throw Error("未知渲染部件 " + n.layerId);
			i.drawObject.zIndex = e;
			let o = new I(...n.matrix), s = n.tint ?? 16777215;
			i.mesh.setFromMatrix(o), i.mesh.visible = n.visible, i.mesh.alpha = i.opacity * (n.opacity ?? 1), i.mesh.tint = s, n.shading ? (i.material ??= vb(i.mesh.texture, i.rect), i.material.update(n.shading), D(i.mesh, i.material.shader)) : i.material && D(i.mesh, null), i.erase && (i.erase.setFromMatrix(o), i.erase.visible = n.visible);
			let c = i.mesh.geometry, l = c.positions.length !== (n.geometry?.vertices.length ?? 8) || c.indices.length !== (n.geometry?.indices.length ?? 6);
			if (n.geometry) i.topology === n.geometry.indices ? (c.positions.set(n.geometry.vertices), c.getBuffer("aPosition").update()) : (c.positions = new Float32Array(n.geometry.vertices), c.uvs = new Float32Array(n.geometry.uv), c.indices = new Uint32Array(n.geometry.indices), i.topology = n.geometry.indices);
			else if (i.topology) {
				let e = i.width, t = i.height;
				i.mesh.geometry.positions = new Float32Array([
					0,
					0,
					e,
					0,
					0,
					t,
					e,
					t
				]), i.mesh.geometry.uvs = new Float32Array([
					0,
					0,
					1,
					0,
					0,
					1,
					1,
					1
				]), i.mesh.geometry.indices = new Uint32Array([
					0,
					1,
					2,
					1,
					3,
					2
				]), i.topology = void 0;
			}
			if (l) {
				E(i.mesh), E(i.erase), E(i.peek), E(_.get(n.layerId)?.proxy);
				for (let e of v) E(e.casterProxies.get(n.layerId)), E(e.maskProxies.get(n.layerId));
			}
			if (n.peekOpacity && n.peekOpacity > 0) {
				i.peek || (i.peek = new _g({
					geometry: i.mesh.geometry,
					texture: i.mesh.texture
				}), m.addChild(i.peek));
				let a = n.peekAfter === void 0 ? void 0 : r.get(n.peekAfter);
				i.peek.zIndex = (a === void 0 ? t.parts.length : a + .5) + e * 1e-4, i.peek.setFromMatrix(o), i.peek.visible = n.visible, i.peek.alpha = i.opacity * (n.opacity ?? 1) * n.peekOpacity, i.peek.tint = s, i.material && D(i.peek, i.mesh.shader);
			} else i.peek && (i.peek.visible = !1);
			if (n.mask) i.clipToId &&= (i.mesh.mask = null, i.erase && (i.erase.mask = null), i.peek && (i.peek.mask = null), void 0), i.clip || (i.clip = new dg(), i.mesh.parent.addChild(i.clip), i.mesh.mask = i.clip, i.erase && (i.erase.mask = i.clip)), i.clip.clear().poly(n.mask.flat()).fill(16777215), i.peek && (i.peek.mask = i.clip);
			else if (i.clip &&= (i.mesh.mask = null, i.erase && (i.erase.mask = null), i.peek && (i.peek.mask = null), i.clip.destroy(), void 0), n.clipTo) {
				a.add(n.clipTo);
				let e = C(n.clipTo);
				i.clipToId !== n.clipTo && (i.mesh.setMask({
					mask: e.sprite,
					channel: "alpha"
				}), i.erase && i.erase.setMask({
					mask: e.sprite,
					channel: "alpha"
				}), i.clipToId = n.clipTo), i.peek && i.peek.mask !== e.sprite && i.peek.setMask({
					mask: e.sprite,
					channel: "alpha"
				});
			} else i.clipToId &&= (i.mesh.mask = null, i.erase && (i.erase.mask = null), i.peek && (i.peek.mask = null), void 0);
		}
		for (let e of a) {
			let t = _.get(e), n = b.get(e), r = i.get(e);
			t.proxy.setFromMatrix(new I(...r.matrix)), t.proxy.visible = r.visible, t.proxy.alpha = Math.min(1, n.opacity * (r.opacity ?? 1)), s.renderer.render({
				container: t.container,
				target: t.target,
				clear: !0
			});
		}
		let o = t.shadows ?? [];
		for (let t = 0; t < o.length; t++) {
			let a = o[t], c = a.opacity ?? .2;
			if (c <= 1e-4) {
				v[t] && (v[t].sprite.visible = !1);
				continue;
			}
			let l = [], u = -1, d = [
				Infinity,
				Infinity,
				-Infinity,
				-Infinity
			];
			for (let e of a.receivers) {
				let t = b.get(e), n = i.get(e);
				if (!t || !n || !n.visible || t.opacity * (n.opacity ?? 1) <= 1e-4) continue;
				l.push(e), T(n, t.width, t.height, d);
				let a = r.get(e);
				a !== void 0 && a > u && (u = a);
			}
			if (!l.length || d[2] <= d[0] || d[3] <= d[1]) {
				v[t] && (v[t].sprite.visible = !1);
				continue;
			}
			let f = a.blur ?? 0, p = Math.ceil(f * 2 + 4), m = Math.max(0, Math.floor(d[0]) - p), h = Math.max(0, Math.floor(d[1]) - p), g = Math.min(n.canvas.width, Math.ceil(d[2]) + p), _ = Math.min(n.canvas.height, Math.ceil(d[3]) + p), y = g - m, x = _ - h;
			if (y <= 0 || x <= 0) {
				v[t] && (v[t].sprite.visible = !1);
				continue;
			}
			let S = w(t, y, x);
			for (let e of S.casterProxies.values()) e.visible = !1;
			let C = Infinity, E = !1;
			for (let e of a.casters) {
				let t = b.get(e), n = i.get(e);
				if (!t || !n || !n.visible) continue;
				let o = Math.min(1, t.opacity * (n.opacity ?? 1));
				if (o <= 1e-4) continue;
				let s = S.casterProxies.get(e);
				s || (s = new _g({
					geometry: t.mesh.geometry,
					texture: t.mesh.texture
				}), S.casterProxies.set(e, s), S.casterContainer.addChild(s));
				let c = new I(...n.matrix);
				c.tx += a.offset[0] - m, c.ty += a.offset[1] - h, s.setFromMatrix(c), s.visible = !0, s.alpha = o, E = !0;
				let l = r.get(e);
				l !== void 0 && l < C && (C = l);
			}
			if (!E) S.sprite.visible = !1;
			else {
				for (let e of S.maskProxies.values()) e.visible = !1;
				for (let e of l) {
					let t = b.get(e), n = i.get(e), r = S.maskProxies.get(e);
					r || (r = new _g({
						geometry: t.mesh.geometry,
						texture: t.mesh.texture
					}), S.maskProxies.set(e, r), S.maskContainer.addChild(r));
					let a = new I(...n.matrix);
					a.tx -= m, a.ty -= h, r.setFromMatrix(a), r.visible = !0, r.alpha = Math.min(1, t.opacity * (n.opacity ?? 1));
				}
				s.renderer.render({
					container: S.maskContainer,
					target: S.maskTarget,
					clear: !0
				}), S.casterContainer.filterArea = new e(0, 0, y, x), f > 0 ? (S.blurFilter ? S.blurFilter.strength = f : S.blurFilter = new $h({
					strength: f,
					quality: 2
				}), S.casterContainer.filters = [S.silhouetteFilter, S.blurFilter]) : S.casterContainer.filters = [S.silhouetteFilter], s.renderer.render({
					container: S.clipRoot,
					target: S.target,
					clear: !0
				}), S.sprite.position.set(m, h), S.sprite.zIndex = u < C ? u + .08 + t * 1e-4 : Math.max(0, C - .05) + t * 1e-4, S.sprite.tint = a.color ?? 7034992, S.sprite.alpha = c, S.sprite.blendMode = a.blendMode ?? "multiply", S.sprite.visible = !0;
			}
		}
		for (let e = o.length; e < v.length; e++) v[e].sprite.visible = !1;
		for (let e of g) s.renderer.render({
			container: e.container,
			target: e.target,
			clear: !0
		});
		s.renderer.render({
			container: m,
			target: h,
			clear: !0
		}), s.render();
	}
	function k() {
		return s.renderer.extract.pixels({
			target: s.stage,
			frame: new e(0, 0, n.canvas.width, n.canvas.height)
		}).pixels;
	}
	return {
		canvas: s.canvas,
		update: O,
		pixels: k,
		destroy: S
	};
}
// packages/rig-renderer/src/game.ts
async function bb(e, t) {
	let n = new URL(t.split("/").map(encodeURIComponent).join("/"), e), r = await fetch(n);
	if (!r.ok) throw Error(t + " · HTTP " + r.status);
	return r.blob();
}
async function xb(e, t, n) {
	let r, i, a;
	if (typeof t == "string" || t instanceof URL) {
		let e = new URL(String(t).replace(/\/?$/, "/"), document.baseURI), [n, o] = await Promise.all([bb(e, "manifest.json"), bb(e, "rig.json")]);
		r = pu.parse(JSON.parse(await n.text())), i = JSON.parse(await o.text());
		let s = new Set(r.layers.map((e) => e.texture));
		if (r.format === "koma-rig.slices.v2") for (let e of r.gelGroups ?? []) for (let t of e.members) s.add(t.coverage);
		let c = /* @__PURE__ */ new Map();
		await Promise.all([...s].map(async (t) => c.set(t, await bb(e, t)))), a = c;
	} else r = pu.parse(t.manifest), i = t.rig, a = t.files;
	let o = Pd(r, i), s = new Map(r.layers.map((e) => [e.layerId, e.rect])), c = of(r, i), l = vu(o.caps).values, u = await yb(e, r, a), d = n?.validateGeometry === !0, f;
	function p(e = {}) {
		let t = e.parameters ? {
			...l,
			...e.parameters
		} : l, n = e.slots ? {
			...o.defaultSlots,
			...e.slots
		} : o.defaultSlots, r = o.pose(t, n, {}, e.timeMs ?? 0, e.rotations ?? {}, e.bones ?? {}, e.deform, {
			...e.opacity ? { opacity: e.opacity } : {},
			...e.slotMix ? { slotMix: e.slotMix } : {},
			...e.tint ? { tint: e.tint } : {},
			...e.shading ? { shading: e.shading } : {},
			...e.clipTo ? { clipTo: e.clipTo } : {},
			...e.clipPolygons ? { clipPolygons: e.clipPolygons } : {},
			...e.shadows === void 0 ? {} : { shadows: e.shadows },
			validateGeometry: d
		});
		return u.update(r), f = r, r;
	}
	try {
		f = p();
	} catch (e) {
		throw u.destroy(), e;
	}
	return {
		canvas: u.canvas,
		spec: c,
		get pose() {
			return f;
		},
		get validateGeometry() {
			return d;
		},
		setValidateGeometry(e) {
			d = !!e;
		},
		setPose: p,
		projectRestPoint(e, [t, n]) {
			let r = s.get(e), i = f.parts.find((t) => t.layerId === e);
			if (!r || !i) throw Error("未知图层 " + e);
			return Nd(i, [r[2], r[3]], [t - r[0], n - r[1]]);
		},
		render: () => u.update(f),
		reset: () => p(),
		destroy: u.destroy
	};
}
async function Sb(e, t) {
	let n = new URL(String(t).replace(/\/?$/, "/"), document.baseURI), r = (e) => bb(n, e), i = Vd.parse(JSON.parse(await (await r("release.json")).text())), a = /* @__PURE__ */ new Map();
	await Promise.all(Object.entries(i.files).map(async ([e, t]) => {
		let n = await r(e), i = await crypto.subtle.digest("SHA-256", await n.arrayBuffer());
		if (Array.from(new Uint8Array(i), (e) => e.toString(16).padStart(2, "0")).join("") !== t) throw Error("发布文件校验不符 " + e);
		a.set(e, n);
	}));
	async function o(e) {
		let t = a.get(e);
		if (!t) throw Error("发布包缺少 " + e);
		return JSON.parse(await t.text());
	}
	let s = await o("rig.json"), c = ou(s), l = await o("rig-capabilities.json");
	if (c.rigId !== i.rigId || c.rigVersion !== i.rigVersion || !su(s, l)) throw Error("发布版本或能力清单不符");
	let u = pu.parse(await o("manifest.json")), d = zd(Pd(u, s), s, await o(i.idle), await o(i.response)), f = await yb(e, u, a);
	function p(e) {
		let t = d.advanceTo(e);
		return f.update(t), t;
	}
	try {
		p(0);
	} catch (e) {
		throw f.destroy(), e;
	}
	return {
		canvas: f.canvas,
		advanceTo: p,
		trigger: d.trigger,
		returnToIdle: d.returnToIdle,
		destroy: f.destroy
	};
}
// packages/rig-renderer/src/performance.ts
var Cb = { format: "koma-rig.performance.v1" };
function wb(e) {
	let t = !1;
	return {
		reset() {
			t = !1;
		},
		update() {
			t ||= (e.puppet.reset(), !0);
		}
	};
}
async function Tb(e, t) {
	vf(e);
	let n = t ? `${e}\n//# sourceURL=${t.replace(/[\r\n]/g, "")}\n` : e, r = URL.createObjectURL(new Blob([n], { type: "text/javascript" }));
	try {
		let e = await import(
			/* @vite-ignore */
			r
);
		if (typeof e.default != "function") throw Error("演出脚本缺少默认导出函数 export default function createPerformance(ctx)");
		return {
			meta: e.meta,
			default: e.default
		};
	} finally {
		URL.revokeObjectURL(r);
	}
}
async function Eb(e) {
	if (!e) return {
		meta: Cb,
		factory: wb
	};
	if (typeof e == "function") return {
		meta: Cb,
		factory: e
	};
	let t;
	if (typeof e == "string" || e instanceof URL) {
		let n = new URL(String(e), document.baseURI), r = await fetch(n, { cache: "no-store" });
		if (!r.ok) throw Error(`加载演出脚本失败 (${r.status}) · ${n.pathname}`);
		t = await Tb(await r.text(), n.href);
	} else if ("code" in e) t = await Tb(e.code, e.filename);
	else {
		if (typeof e.default != "function") throw Error("演出模块缺少默认导出函数 export default function createPerformance(ctx)");
		t = e;
	}
	return {
		meta: t.meta ? df.parse(t.meta) : Cb,
		factory: t.default
	};
}
function Db() {
	let e = document.createElement("canvas");
	return e.style.position = "absolute", e.style.inset = "0", e.style.width = "100%", e.style.height = "100%", e.style.display = "block", e.style.pointerEvents = "none", {
		canvas: e,
		ctx2d: e.getContext("2d"),
		pixelScale: 1
	};
}
function Ob(e) {
	e?.ctx2d && e.ctx2d.setTransform(e.pixelScale, 0, 0, e.pixelScale, 0, 0);
}
function kb(e, t, n) {
	e?.ctx2d && (e.ctx2d.setTransform(e.pixelScale, 0, 0, e.pixelScale, 0, 0), e.ctx2d.clearRect(0, 0, t, n));
}
async function Ab(e, t) {
	let n = t.rig, r = t.performance, i = t.poster, a, o;
	if (t.work !== void 0) {
		let e = new URL(String(t.work), document.baseURI), s = await fetch(e, { cache: "no-store" });
		if (!s.ok) throw Error(`加载作品清单失败 (${s.status}) · ${e.pathname}`);
		let c = uf.parse(await s.json());
		n ||= new URL(c.rig, e), !r && c.performance && (r = new URL(c.performance, e)), !i && c.poster && (i = new URL(c.poster, e)), a = c.viewport, o = c.defaultState;
	}
	if (!n) throw Error("mountPerformance 需要提供 rig 资产或 work 清单");
	let s = ff({
		...a,
		...t.viewport
	}), c = t.stepMs ?? 10;
	if (!Number.isFinite(c) || c <= 0) throw Error("stepMs 必须为正数");
	let l = t.maxDpr ?? 2, u = t.layerResolutionScale ?? 1;
	if (!Number.isFinite(u) || u <= 0 || u > 1) throw Error("layerResolutionScale 必须在 (0, 1] 范围内");
	let d = _f(t.errorPolicy ?? "pause", t.errorThrottleMs ?? 1e3), f = document.createElement("div");
	f.className = "koma-box", f.style.position = "relative", f.style.width = "100%", f.style.height = "100%", f.style.overflow = "hidden", f.style.boxSizing = "border-box", f.style.touchAction = "manipulation";
	let p = document.createElement("div");
	p.className = "koma-canvas-stack", p.style.position = "absolute", p.style.left = "0", p.style.top = "0", p.style.transformOrigin = "0 0", p.style.willChange = "transform", f.appendChild(p);
	let m, h;
	i && (h = document.createElement("img"), h.alt = "", h.draggable = !1, h.style.position = "absolute", h.style.inset = "0", h.style.width = "100%", h.style.height = "100%", h.style.display = "none", h.style.pointerEvents = "none", p.appendChild(h));
	let g = document.createElement("canvas");
	g.style.position = "absolute", g.style.inset = "0", g.style.width = "100%", g.style.height = "100%", g.style.display = "block", g.style.pointerEvents = "none";
	let _, v, y;
	try {
		let [e, i] = await Promise.all([xb(g, n, { validateGeometry: t.validateGeometry === !0 }), Eb(r)]);
		_ = e, v = i.meta, y = i.factory;
	} catch (e) {
		throw m && URL.revokeObjectURL(m), e;
	}
	let b = {
		width: _.spec.canvas.width,
		height: _.spec.canvas.height
	};
	p.style.width = `${b.width}px`, p.style.height = `${b.height}px`;
	let x = v.layers?.back === "2d" ? Db() : void 0, S = v.layers?.front === "2d" ? Db() : void 0;
	x && p.appendChild(x.canvas), p.appendChild(_.canvas), S && p.appendChild(S.canvas), e.appendChild(f);
	let C = 0, w = t.timeScale ?? 1;
	(!Number.isFinite(w) || w <= 0) && (w = 1);
	let T = !1, E = t.pointerTracking !== !1, D = !1, O, k, A, j = t.initialState ?? o ?? v.states?.[0] ?? "idle", M = {
		inside: !1,
		down: !1,
		x: b.width / 2,
		y: b.height / 2,
		nx: 0,
		ny: 0
	}, N = {
		scale: 1,
		offsetX: 0,
		offsetY: 0,
		width: b.width,
		height: b.height,
		canvasWidth: b.width,
		canvasHeight: b.height,
		pixelScale: 1
	}, P;
	try {
		P = await y({
			puppet: _,
			size: { ...b },
			physics: ef(),
			...x ? { back: x } : {},
			...S ? { front: S } : {}
		});
	} catch (e) {
		throw _.destroy(), f.remove(), m && URL.revokeObjectURL(m), e;
	}
	function ee() {
		t.onFrame?.({
			timeMs: C,
			pose: _.pose,
			pointer: { ...M },
			state: j,
			playing: T
		});
	}
	function F(e) {
		A = e;
		let n = typeof performance < "u" ? performance.now() : Date.now(), r = d.report(e, n);
		r.shouldPause && de(), r.notify && t.onError?.(e);
	}
	function te(e, t, n = !0) {
		if (D) return !1;
		Ob(x), Ob(S);
		try {
			return P.update({
				timeMs: e,
				dtMs: t,
				pointer: { ...M },
				state: j
			}), C = e, A !== void 0 && (A = void 0, d.clear()), n && ee(), !0;
		} catch (e) {
			return F(e), !1;
		}
	}
	function ne(e, t) {
		if (!e) return !1;
		let n = Math.max(1, Math.round(b.width * t)), r = Math.max(1, Math.round(b.height * t)), i = e.canvas.width !== n || e.canvas.height !== r || e.pixelScale !== t;
		return i && (e.canvas.width = n, e.canvas.height = r, e.pixelScale = t, Ob(e)), i;
	}
	function re(n = !0) {
		if (D) return;
		let r = pf(f.clientWidth || e.clientWidth || b.width, f.clientHeight || e.clientHeight || b.height, b.width, b.height, s);
		p.style.transform = `translate(${r.offsetX}px, ${r.offsetY}px) scale(${r.scale})`;
		let i = hf(typeof window < "u" && window.devicePixelRatio || 1, r.scale, b.width, b.height, l, 4096, u), a = ne(x, i), o = ne(S, i);
		N = {
			...r,
			canvasWidth: b.width,
			canvasHeight: b.height,
			pixelScale: i
		}, t.onLayout?.({ ...N }), n && !T && A === void 0 && (a || o) && te(C, 0);
	}
	function I(e, t) {
		if (!E) return;
		let n = p.getBoundingClientRect(), r = t === void 0 ? !!(e.buttons & 1) : t;
		M = mf(e.clientX, e.clientY, n.left, n.top, n.width, n.height, b.width, b.height, r);
	}
	function ie(e) {
		E = !!e, E || (M = {
			inside: !1,
			down: !1,
			x: b.width / 2,
			y: b.height / 2,
			nx: 0,
			ny: 0
		});
	}
	let ae = (e) => I(e), L = (e) => I(e, !0), oe = (e) => I(e, !1), se = () => {
		M = {
			...M,
			inside: !1,
			down: !1
		};
	}, R = (e) => {
		e.preventDefault(), de();
		if (h) {
			if (!h.hasAttribute("src")) h.src = i instanceof Blob ? (m = URL.createObjectURL(i)) : new URL(String(i), document.baseURI).href;
			h.style.display = "block";
			_.canvas.style.display = "none";
		}
		F(/* @__PURE__ */ Error("WebGL 上下文已丢失"));
	};
	f.addEventListener("pointermove", ae), f.addEventListener("pointerdown", L), f.addEventListener("pointerup", oe), f.addEventListener("pointercancel", se), f.addEventListener("pointerleave", se), _.canvas.addEventListener("webglcontextlost", R);
	let ce = typeof ResizeObserver < "u" ? new ResizeObserver(() => re(!0)) : void 0;
	ce?.observe(f);
	function le(e) {
		if (!T || D) return;
		let n = k === void 0 ? 0 : Math.min(100, Math.max(0, e - k));
		k = e;
		let r = n * w, i = te(C + r, r);
		T && !D && (i || (t.errorPolicy ?? "pause") === "throttle") && (O = requestAnimationFrame(le));
	}
	function ue() {
		D || T || (d.clear(), A = void 0, T = !0, k = void 0, O = requestAnimationFrame(le));
	}
	function de() {
		T = !1, k = void 0, O !== void 0 && (cancelAnimationFrame(O), O = void 0), ee();
	}
	function fe() {
		d.clear(), A = void 0, C = 0, k = void 0, kb(x, b.width, b.height), kb(S, b.width, b.height), P.reset?.(), _.reset(), P.setState?.(j);
	}
	function pe() {
		if (!D) try {
			fe(), te(0, 0);
		} catch (e) {
			F(e);
		}
	}
	function me(e) {
		if (D) return;
		de();
		let t;
		try {
			t = gf(e, c);
		} catch (e) {
			F(e);
			return;
		}
		let n = C;
		for (let e = 0; e < t.length; e++) {
			let r = t[e];
			if (!te(n + r.timeMs, r.dtMs, e === t.length - 1)) return;
		}
	}
	function he(e) {
		if (!D) {
			de();
			try {
				gf(e, c), fe();
			} catch (e) {
				F(e);
				return;
			}
			me(e);
		}
	}
	function ge(e) {
		if (D) return;
		let t = M.x, n = M.y, r = M.nx, i = M.ny, a = M.inside, o = e.down ?? M.down;
		e.x !== void 0 || e.y !== void 0 ? (t = e.x ?? t, n = e.y ?? n, r = (t / b.width - .5) * 2, i = (n / b.height - .5) * 2, a = e.inside ?? (t >= 0 && t <= b.width && n >= 0 && n <= b.height)) : e.nx !== void 0 || e.ny !== void 0 ? (r = e.nx ?? r, i = e.ny ?? i, t = (r / 2 + .5) * b.width, n = (i / 2 + .5) * b.height, a = e.inside ?? (Math.abs(r) <= 1 && Math.abs(i) <= 1)) : e.inside !== void 0 && (a = e.inside), M = {
			inside: a,
			down: o,
			x: t,
			y: n,
			nx: r,
			ny: i
		};
	}
	function _e(e) {
		if (!D) {
			j = e;
			try {
				P.setState?.(e), T || te(C, 0);
			} catch (e) {
				F(e);
			}
		}
	}
	function ve(e, t) {
		if (!D) try {
			P.trigger?.(e, t), T || te(C, 0);
		} catch (e) {
			F(e);
		}
	}
	function ye(e) {
		if (!Number.isFinite(e) || e <= 0) throw Error("timeScale 必须大于 0");
		w = e;
	}
	function be(e) {
		s = ff(e), re(!0);
	}
	function xe() {
		if (!D) {
			D = !0, de(), ce?.disconnect(), f.removeEventListener("pointermove", ae), f.removeEventListener("pointerdown", L), f.removeEventListener("pointerup", oe), f.removeEventListener("pointercancel", se), f.removeEventListener("pointerleave", se), _.canvas.removeEventListener("webglcontextlost", R);
			try {
				P.destroy?.();
			} finally {
				_.destroy(), f.remove(), m && URL.revokeObjectURL(m);
			}
		}
	}
	re(!1);
	try {
		P.setState?.(j);
	} catch (e) {
		F(e);
	}
	return te(0, 0), t.autoplay !== !1 && A === void 0 && ue(), {
		element: f,
		stackElement: p,
		puppet: _,
		meta: v,
		get playing() {
			return T;
		},
		get pointerTracking() {
			return E;
		},
		get timeMs() {
			return C;
		},
		get state() {
			return j;
		},
		get pointer() {
			return { ...M };
		},
		get lastError() {
			return A;
		},
		play: ue,
		pause: de,
		setPointerTracking: ie,
		setValidateGeometry(e) {
			_.setValidateGeometry(e);
		},
		setTimeScale: ye,
		advanceBy: me,
		stepTo: he,
		reset: pe,
		setPointer: ge,
		setState: _e,
		trigger: ve,
		setViewport: be,
		getLayout: () => ({ ...N }),
		destroy: xe
	};
}
export { xb as mountLiveRig, Ab as mountPerformance, Sb as mountPublished };
