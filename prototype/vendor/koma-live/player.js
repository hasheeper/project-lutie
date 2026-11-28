import { $ as e, B as t, C as n, D as r, G as i, H as a, J as o, K as s, L as c, Q as l, S as u, V as d, Y as f, Z as p, _ as m, at as h, b as g, c as _, d as v, et as y, f as b, h as x, i as S, it as C, j as w, k as ee, l as T, m as E, n as D, nt as O, o as k, ot as A, q as te, r as j, rt as M, s as N, t as P, tt as F, u as ne, v as re, w as ie, x as ae, y as oe, z as I } from "./CanvasPool-BnuWjjeG.js";
import "./init-BAPlJp0h.js";
import { C as se, D as ce, E as le, O as ue, S as de, T as fe, _ as pe, a as me, b as he, c as ge, d as _e, f as ve, g as ye, h as be, i as xe, k as Se, l as Ce, m as we, n as Te, o as Ee, p as De, r as Oe, s as ke, t as Ae, u as je, v as Me, w as Ne, x as Pe, y as Fe } from "./RenderTargetSystem-V50T0z_d.js";
import { t as Ie } from "./getTextureBatchBindGroup-BMfBNjYH.js";
import { n as Le, r as Re, t as ze } from "./canvasUtils-CFet2S3q.js";
import { a as Be, c as Ve, d as He, f as Ue, i as We, l as Ge, m as Ke, n as qe, o as Je, p as Ye, r as Xe, s as Ze, t as Qe, u as $e } from "./getTexelRangeRects-CIMfTHZv.js";
// node_modules/zod/v4/core/util.js
function et(e) {
	let t = Object.values(e).filter((e) => typeof e == "number");
	return Object.entries(e).filter(([e, n]) => t.indexOf(+e) === -1).map(([e, t]) => t);
}
function tt(e, t = "|") {
	return e.map((e) => Et(e)).join(t);
}
function nt(e, t) {
	return typeof t == "bigint" ? t.toString() : t;
}
var rt = class {
	constructor(e) {
		this._getter = e, this._value = void 0;
	}
	get value() {
		let e = this._getter;
		return e !== void 0 && (this._value = e(), this._getter = void 0), this._value;
	}
};
function it(e) {
	return new rt(e);
}
function at(e) {
	return e == null;
}
function ot(e) {
	let t = +!!e.startsWith("^"), n = e.endsWith("$") ? e.length - 1 : e.length;
	return e.slice(t, n);
}
function st(e, t) {
	let n = e / t, r = Math.round(n), i = 4 * 2 ** -52 * Math.max(Math.abs(n), 1);
	return Math.abs(n - r) < i ? 0 : n - r;
}
function ct(e, t, n) {
	Object.defineProperty(e, t, {
		value: n,
		writable: !0,
		enumerable: !0,
		configurable: !0
	});
}
function lt(e) {
	let t = Object.getOwnPropertyDescriptor(e, "shape");
	return t?.get ? t.get.raw : t?.value;
}
function ut(e) {
	return lt(e._zod.def) ?? e._zod.def.shape;
}
function dt(e, t, n) {
	Object.defineProperty(e, t, {
		get() {
			let e = n();
			return ct(this, t, e), e;
		},
		enumerable: !0,
		configurable: !0
	});
}
function ft(e, t, n) {
	t in e ? ct(e, t, n) : e[t] = n;
}
function pt(e, t, n, r) {
	let i = ut(t);
	for (let a of n) {
		let n = Object.getOwnPropertyDescriptor(i, a);
		n.enumerable && (n.get ? dt(e, a, () => {
			let e = t._zod.def.shape[a];
			return r ? r(e, a) : e;
		}) : ft(e, a, r ? r(n.value, a) : n.value));
	}
}
function mt(e, t) {
	for (let n of Reflect.ownKeys(t)) {
		let r = Object.getOwnPropertyDescriptor(t, n);
		r.enumerable && (r.get ? dt(e, n, () => t[n]) : ft(e, n, r.value));
	}
}
function ht(...e) {
	let t = {};
	for (let n of e) {
		let e = Object.getOwnPropertyDescriptors(n);
		Object.assign(t, e);
	}
	return Object.defineProperties({}, t);
}
function gt(e) {
	return JSON.stringify(e);
}
function _t(e) {
	return e.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}
var vt = "captureStackTrace" in Error ? Error.captureStackTrace : (...e) => {};
function yt(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
var bt = /* @__PURE__*/ it(() => {
	if (gn.jitless || typeof navigator < "u" && navigator?.userAgent?.includes("Cloudflare")) return !1;
	try {
		return Function(""), !0;
	} catch {
		return !1;
	}
});
function xt(e) {
	if (yt(e) === !1) return !1;
	let t = e.constructor;
	if (t === void 0 || typeof t != "function") return !0;
	let n = t.prototype;
	return yt(n) !== !1 && Object.prototype.hasOwnProperty.call(n, "isPrototypeOf") !== !1;
}
function St(e) {
	return xt(e) ? { ...e } : Array.isArray(e) ? [...e] : e instanceof Map ? new Map(e) : e instanceof Set ? new Set(e) : e;
}
var Ct = /* @__PURE__*/ new Set([
	"string",
	"number",
	"symbol"
]);
function wt(e) {
	return e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function Tt(e, t, n) {
	let r = new e._zod.constr(t ?? e._zod.def);
	return (!t || n?.parent) && (r._zod.parent = e), r;
}
function L(e) {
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
function Et(e) {
	return typeof e == "bigint" ? e.toString() + "n" : typeof e == "string" ? `"${e}"` : `${e}`;
}
function Dt(e) {
	return Object.keys(e).filter((t) => e[t]._zod.optin !== void 0 && e[t]._zod.optout === "optional");
}
var Ot = {
	safeint: [-(2 ** 53 - 1), 2 ** 53 - 1],
	int32: [-2147483648, 2147483647],
	uint32: [0, 4294967295],
	float32: [-34028234663852886e22, 34028234663852886e22],
	float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
}, kt = {
	int64: [/* @__PURE__*/ BigInt("-9223372036854775808"), /* @__PURE__*/ BigInt("9223372036854775807")],
	uint64: [/* @__PURE__*/ BigInt(0), /* @__PURE__*/ BigInt("18446744073709551615")]
};
function At(e, t) {
	let n = e._zod.def, r = n.checks;
	if (r && r.length > 0) throw Error(".pick() cannot be used on object schemas containing refinements");
	let i = {};
	return pt(i, e, jt(e, t)), Tt(e, ht(n, {
		shape: i,
		checks: []
	}));
}
function jt(e, t) {
	let n = ut(e), r = [];
	for (let e of Reflect.ownKeys(t)) {
		if (!Object.getOwnPropertyDescriptor(n, e)?.enumerable) throw Error(`Unrecognized key: "${String(e)}"`);
		t[e] && r.push(e);
	}
	return r;
}
function Mt(e, t) {
	let n = e._zod.def, r = n.checks;
	if (r && r.length > 0) throw Error(".omit() cannot be used on object schemas containing refinements");
	let i = new Set(jt(e, t)), a = {};
	return pt(a, e, Reflect.ownKeys(ut(e)).filter((e) => !i.has(e))), Tt(e, ht(n, {
		shape: a,
		checks: []
	}));
}
function Nt(e, t) {
	if (!xt(t)) throw Error("Invalid input to extend: expected a plain object");
	let n = e._zod.def.checks;
	if (n && n.length > 0) {
		let n = ut(e);
		for (let e of Reflect.ownKeys(t)) if (Object.getOwnPropertyDescriptor(n, e) !== void 0) throw Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
	}
	return Tt(e, ht(e._zod.def, { shape: Pt(e, t) }));
}
function Pt(e, t) {
	let n = {};
	return pt(n, e, Reflect.ownKeys(ut(e))), mt(n, t), n;
}
function Ft(e, t) {
	if (!xt(t)) throw Error("Invalid input to safeExtend: expected a plain object");
	return Tt(e, ht(e._zod.def, { shape: Pt(e, t) }));
}
function It(e, t) {
	if (!t?._zod?.def) throw Error("Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.");
	if (e._zod.def.checks?.length) throw Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
	let n = {};
	return pt(n, e, Reflect.ownKeys(ut(e))), pt(n, t, Reflect.ownKeys(ut(t))), Tt(e, ht(e._zod.def, {
		shape: n,
		get catchall() {
			return t._zod.def.catchall;
		},
		checks: t._zod.def.checks ?? []
	}));
}
function Lt(e, t, n, r = "partial") {
	let i = t._zod.def.checks;
	if (i && i.length > 0) throw Error(`.${r}() cannot be used on object schemas containing refinements`);
	let a = n ? new Set(jt(t, n)) : void 0, o = {};
	return pt(o, t, Reflect.ownKeys(ut(t)), e && ((t, n) => a && !a.has(n) ? t : new e({
		type: "optional",
		innerType: t
	}))), Tt(t, ht(t._zod.def, {
		shape: o,
		checks: []
	}));
}
function Rt(e, t, n) {
	let r = n ? new Set(jt(t, n)) : void 0, i = {};
	return pt(i, t, Reflect.ownKeys(ut(t)), (t, n) => r && !r.has(n) ? t : new e({
		type: "nonoptional",
		innerType: t
	})), Tt(t, ht(t._zod.def, { shape: i }));
}
function zt(e, t = 0) {
	if (e.aborted === !0) return !0;
	for (let n = t; n < e.issues.length; n++) if (e.issues[n]?.continue !== !0) return !0;
	return !1;
}
function Bt(e, t = 0) {
	if (e.aborted === !0) return !0;
	for (let n = t; n < e.issues.length; n++) if (e.issues[n]?.continue === !1) return !0;
	return !1;
}
function Vt(e, t) {
	return t.map((t) => {
		var n;
		return (n = t).path ?? (n.path = []), t.path.unshift(e), t;
	});
}
function Ht(e) {
	return typeof e == "string" ? e : e?.message;
}
function Ut(e) {
	let t = [];
	for (let n of e ?? []) {
		let e = n._zod.def;
		if (!/_(length|size)$|_equals$/.test(e.check)) break;
		let r = e.maximum ?? e.length ?? e.size;
		r >= 0 && t.push([r, n]);
	}
	return t;
}
function Wt(e, t, n) {
	var r;
	for (let i = t; i < e.length; i++) (r = e[i]).schema ?? (r.schema = n);
}
function Gt(e, t, n) {
	var r;
	let i = e.inst?._zod?.traits;
	i?.has("$ZodType") && (i.has("$ZodCheck") ? (r = e).schema ?? (r.schema = e.inst) : e.schema = e.inst);
	let a = e.schema === e.inst ? void 0 : e.schema?._zod.def?.error, o = e.message ? e.message : Ht(e.inst?._zod.def?.error?.(e)) ?? Ht(a?.(e)) ?? Ht(t?.error?.(e)) ?? Ht(n.customError?.(e)) ?? Ht(n.localeError?.(e)) ?? "Invalid input", s = {};
	for (let t of Object.keys(e)) t !== "inst" && t !== "schema" && t !== "continue" && t !== "input" && t !== "__proto__" && (s[t] = e[t]);
	return s.path ??= [], s.message = o, t?.reportInput && (s.input = e.input), s;
}
var Kt = /[\uD800-\uDBFF]/;
function qt(e) {
	let t = e.length;
	if (!Kt.test(e)) return t;
	let n = t;
	for (let r = 0; r < t - 1; r++) (e.charCodeAt(r) & 64512) == 55296 && (e.charCodeAt(r + 1) & 64512) == 56320 && (n--, r++);
	return n;
}
function Jt(e) {
	return Array.isArray(e) ? "array" : typeof e == "string" ? "string" : "unknown";
}
function Yt(e) {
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
function Xt(...e) {
	let [t, n, r] = e;
	return typeof t == "string" ? {
		message: t,
		code: "custom",
		input: n,
		inst: r
	} : { ...t };
}
function Zt(e, t) {
	for (let n in t) {
		let r = Object.getOwnPropertyDescriptor(t, n);
		r.get ? Object.defineProperty(e, n, {
			...r,
			enumerable: !1
		}) : tn(e, n, r.value);
	}
}
function Qt(e, t, n, r = !0) {
	return Object.defineProperty(e, t, {
		configurable: !0,
		writable: !0,
		enumerable: r,
		value: n
	}), n;
}
function $t(e, t, n) {
	return Qt(e, t, n, !1);
}
/* @__NO_SIDE_EFFECTS__ */
function en(e, t) {
	for (let n in e) {
		let r = e[n];
		Object.defineProperty(t, n, {
			configurable: !0,
			enumerable: !0,
			get() {
				return Qt(this, n, r(this));
			},
			set(e) {
				Qt(this, n, e);
			}
		});
	}
	return t;
}
function tn(e, t, n) {
	Object.defineProperty(e, t, {
		configurable: !0,
		get() {
			return this == null ? n : Qt(this, t, n.bind(this));
		},
		set(e) {
			Qt(this, t, e);
		}
	});
}
function nn(e, t) {
	let n = Object.getPrototypeOf(e);
	return t in n ? void 0 : n;
}
var rn, an = !1, on = {
	configurable: !0,
	get() {
		an = !0;
	}
};
function R(e, t, n) {
	let r = Object.getPrototypeOf(e._zod);
	t in r && rn !== e._zod ? rn = void 0 : (rn = e._zod, Object.defineProperty(r, t, {
		configurable: !0,
		get() {
			Object.defineProperty(this, t, on);
			let e = an;
			an = !1;
			try {
				let r = n(this);
				return an ? delete this[t] : Object.defineProperty(this, t, {
					configurable: !0,
					writable: !0,
					value: r
				}), an ||= e, r;
			} catch (n) {
				throw delete this[t], an ||= e, n;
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
function sn(e, t, n, r) {
	let i = nn(e, t);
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
var cn = "~constantCatch";
function ln(e) {
	let t = () => e;
	return t[cn] = !0, t;
}
// node_modules/zod/v4/core/core.js
var un, dn = {
	value: void 0,
	enumerable: !1
}, fn = "captureStackTrace" in Error ? Error : null;
function pn(e) {
	let t = fn;
	if (t) {
		let n = t.stackTraceLimit;
		if (typeof n == "number") {
			try {
				t.stackTraceLimit = 0;
			} catch {
				return fn = null, new e();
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
function z(e, t, n, r) {
	let i = {};
	function a(e) {
		this.def = e, this.constr = d, this.traits = /* @__PURE__ */ new Set();
	}
	a.prototype = i;
	let o = n, s = o && /* @__PURE__ */ new WeakSet();
	function c(n, r) {
		if (!n._zod) {
			dn.value = new a(r);
			try {
				Object.defineProperty(n, "_zod", dn);
			} finally {
				dn.value = void 0;
			}
		} else if (n._zod.traits.has(e)) return;
		if (n._zod.traits.add(e), t(n, r), s) {
			let e = Object.getPrototypeOf(n), t = n._zod.constr.prototype, r = e;
			for (; r && r !== t;) r = Object.getPrototypeOf(r);
			let i = r ?? e;
			s.has(i) || (s.add(i), Zt(i, o));
		}
		let i = d.prototype;
		for (let e in i) Object.prototype.hasOwnProperty.call(i, e) && (e in n || (n[e] = i[e].bind(n)));
	}
	let l = r?.Parent ?? Object;
	class u extends l {}
	Object.defineProperty(u, "name", { value: e });
	function d(e) {
		let t = r?.Parent ? pn(u) : this;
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
var mn = class extends Error {
	constructor() {
		super("Encountered Promise during synchronous parse. Use .parseAsync() instead.");
	}
}, hn = class extends Error {
	constructor(e) {
		super(`Encountered unidirectional transform during encode: ${e}`), this.name = "ZodEncodeError";
	}
};
(un = globalThis).__zod_globalConfig ?? (un.__zod_globalConfig = {});
var gn = globalThis.__zod_globalConfig;
function _n(e) {
	return e && Object.assign(gn, e), gn;
}
// node_modules/zod/v4/core/errors.js
function vn() {
	let e = this._zod;
	return e.message ??= JSON.stringify(e.def, nt, 2), e.message;
}
function yn(e) {
	this._zod.message = e;
}
var bn = {
	get: vn,
	set: yn,
	enumerable: !0,
	configurable: !0
}, xn = {
	value: void 0,
	enumerable: !1
}, Sn = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]), Cn = /* @__PURE__ */ z("$ZodError", (e, t) => {
	e.name = "$ZodError", xn.value = t, Object.defineProperty(e, "issues", xn), xn.value = void 0, Object.defineProperty(e, "message", bn);
	let n = Object.getPrototypeOf(e);
	Sn.has(n) || (Sn.add(n), Object.defineProperty(n, "toString", {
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
function wn(e, t, n) {
	return Object.prototype.hasOwnProperty.call(e, t) || (t === "__proto__" ? Object.defineProperty(e, t, {
		value: n(),
		writable: !0,
		enumerable: !0,
		configurable: !0
	}) : e[t] = n()), e[t];
}
function Tn(e, t = (e) => e.message) {
	let n = {}, r = [];
	for (let i of e.issues) i.path.length > 0 ? wn(n, i.path[0], () => []).push(t(i)) : r.push(t(i));
	return {
		formErrors: r,
		fieldErrors: n
	};
}
function En(e, t = (e) => e.message) {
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
function Dn(e, t) {
	return {
		callee: t?.callee ?? e,
		Err: t?.Err
	};
}
var On = (e) => {
	let t = (n, r, i, a) => {
		let o = i ? {
			...i,
			async: !1
		} : { async: !1 }, s = n._zod.run({
			value: r,
			issues: []
		}, o);
		if (s instanceof Promise) throw new mn();
		if (s.issues.length) {
			let n = new ((a?.Err) ?? e)(s.issues.map((e) => Gt(e, o, _n())));
			throw vt(n, a?.callee ?? t), n;
		}
		return s.value;
	};
	return t;
}, kn = (e) => {
	let t = async (n, r, i, a) => {
		let o = i ? {
			...i,
			async: !0
		} : { async: !0 }, s = n._zod.run({
			value: r,
			issues: []
		}, o);
		if (s instanceof Promise && (s = await s), s.issues.length) {
			let n = new ((a?.Err) ?? e)(s.issues.map((e) => Gt(e, o, _n())));
			throw vt(n, a?.callee ?? t), n;
		}
		return s.value;
	};
	return t;
}, An = (e) => (t, n, r) => {
	let i = r ? {
		...r,
		async: !1
	} : { async: !1 }, a = t._zod.run({
		value: n,
		issues: []
	}, i);
	if (a instanceof Promise) throw new mn();
	return a.issues.length ? jn(e, a.issues, i) : {
		success: !0,
		data: a.value
	};
};
function jn(e, t, n) {
	let r;
	return {
		success: !1,
		get error() {
			return r || (r = new e(t.map((e) => Gt(e, n, _n()))), t = void 0, n = void 0), r;
		},
		set error(e) {
			r = e, t = void 0, n = void 0;
		}
	};
}
var Mn = (e) => async (t, n, r) => {
	let i = r ? {
		...r,
		async: !0
	} : { async: !0 }, a = t._zod.run({
		value: n,
		issues: []
	}, i);
	return a instanceof Promise && (a = await a), a.issues.length ? jn(e, a.issues, i) : {
		success: !0,
		data: a.value
	};
}, Nn = /* @__PURE__ */ Symbol.for("zod.compile.invalid"), Pn = /* @__PURE__ */ Symbol.for("zod.compile.fallback"), Fn = ((e, t, n) => {
	let r = e._zod.bag.validator;
	if (r !== void 0) {
		if (r(t) !== Nn) return !0;
		if (r.definite === !0 && n === void 0) return !1;
	}
	return In(e, t, n);
});
function In(e, t, n) {
	let r = n ? {
		...n,
		async: !1,
		abortEarly: !0
	} : {
		async: !1,
		abortEarly: !0
	}, i = e._zod.bag.fallbackRun, a;
	if (i ? (r[Pn] = !0, a = i({
		value: t,
		issues: []
	}, r)) : a = e._zod.run({
		value: t,
		issues: []
	}, r), a instanceof Promise) throw new mn();
	return a.issues.length === 0;
}
var Ln = async (e, t, n) => {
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
}, Rn = (e) => {
	let t = On(e), n = (e, r, i, a) => {
		let o = i ? {
			...i,
			direction: "backward"
		} : { direction: "backward" };
		return t(e, r, o, Dn(n, a));
	};
	return n;
}, zn = (e) => {
	let t = On(e), n = (e, r, i, a) => t(e, r, i, Dn(n, a));
	return n;
}, Bn = (e) => {
	let t = kn(e), n = async (e, r, i, a) => {
		let o = i ? {
			...i,
			direction: "backward"
		} : { direction: "backward" };
		return await t(e, r, o, Dn(n, a));
	};
	return n;
}, Vn = (e) => {
	let t = kn(e), n = async (e, r, i, a) => await t(e, r, i, Dn(n, a));
	return n;
}, Hn = (e) => (t, n, r) => {
	let i = r ? {
		...r,
		direction: "backward"
	} : { direction: "backward" };
	return An(e)(t, n, i);
}, Un = (e) => (t, n, r) => An(e)(t, n, r), Wn = (e) => async (t, n, r) => {
	let i = r ? {
		...r,
		direction: "backward"
	} : { direction: "backward" };
	return Mn(e)(t, n, i);
}, Gn = (e) => async (t, n, r) => Mn(e)(t, n, r), Kn = /^[cC][0-9a-z]{6,}$/, qn = /^[0-9a-z]+$/, Jn = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/, Yn = /^[0-9a-vA-V]{20}$/, Xn = /^[A-Za-z0-9]{27}$/, Zn = /^[a-zA-Z0-9_-]{21}$/;
function Qn(e) {
	return RegExp(`^[a-zA-Z0-9_-]{${e}}$`);
}
var $n = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/, er = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/, tr = (e) => e ? RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${e}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`) : /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/, nr = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/, rr = "^(?=[\\s\\S]*[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20E3])[\\p{Extended_Pictographic}\\p{Emoji_Component}]+$";
function ir() {
	return new RegExp(rr, "u");
}
var ar = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/, or = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/, sr = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/, cr = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/, lr = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/, ur = /^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/, dr = /^https?$/, fr = /^\+[1-9]\d{6,14}$/, pr = "(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))";
function mr(e) {
	return RegExp(`^${e}$`);
}
var hr = /*@__PURE__*/ mr(pr);
function gr(e) {
	let t = "(?:[01]\\d|2[0-3]):[0-5]\\d";
	return typeof e.precision == "number" ? e.precision === -1 ? `${t}` : e.precision === 0 ? `${t}:[0-5]\\d` : `${t}:[0-5]\\d\\.\\d{${e.precision}}` : e.seconds ? `${t}:[0-5]\\d(?:\\.\\d+)?` : `${t}(?::[0-5]\\d(?:\\.\\d+)?)?`;
}
function _r(e) {
	return RegExp(`^${gr(e)}$`);
}
function vr(e) {
	let t = ["Z"];
	e.offset && t.push("([+-](?:[01]\\d|2[0-3]):[0-5]\\d)");
	let n = `${gr({
		precision: e.precision,
		seconds: !0
	})}(?:${t.join("|")})`, r = e.local ? `${n}|${gr({ precision: e.precision })}` : n;
	return RegExp(`^${pr}T(?:${r})$`);
}
var yr = /^[\s\S]{0,}$/, br = /^-?\d+$/, xr = /^-?\d+(?:\.\d+)?$/, Sr = /^(?:true|false)$/i, Cr = /^[^A-Z]*$/, wr = /^[^a-z]*$/, Tr = /*@__PURE__*/ z("$ZodCheck", (e, t) => {
	var n;
	e._zod ??= {}, e._zod.def = t, (n = e._zod).onattach ?? (n.onattach = []);
}), Er = (e) => {
	let t = e.value;
	return !at(t) && t.length !== void 0;
}, Dr = {
	number: "number",
	bigint: "bigint",
	object: "date"
}, Or = /*@__PURE__*/ z("$ZodCheckLessThan", (e, t) => {
	Tr.init(e, t);
	let n = Dr[typeof t.value];
	e._zod.check = (r) => {
		(t.inclusive ? r.value <= t.value : r.value < t.value) || r.issues.push({
			origin: Dr[typeof r.value] ?? n,
			code: "too_big",
			maximum: typeof t.value == "object" ? t.value.getTime() : t.value,
			input: r.value,
			inclusive: t.inclusive,
			inst: e,
			continue: !t.abort
		});
	};
}), kr = /*@__PURE__*/ z("$ZodCheckGreaterThan", (e, t) => {
	Tr.init(e, t);
	let n = Dr[typeof t.value];
	e._zod.check = (r) => {
		(t.inclusive ? r.value >= t.value : r.value > t.value) || r.issues.push({
			origin: Dr[typeof r.value] ?? n,
			code: "too_small",
			minimum: typeof t.value == "object" ? t.value.getTime() : t.value,
			input: r.value,
			inclusive: t.inclusive,
			inst: e,
			continue: !t.abort
		});
	};
}), Ar = /*@__PURE__*/ z("$ZodCheckMultipleOf", (e, t) => {
	Tr.init(e, t), e._zod.check = (n) => {
		if (typeof n.value != typeof t.value) throw Error("Cannot mix number and bigint in multiple_of check.");
		(typeof n.value == "bigint" ? t.value !== BigInt(0) && n.value % t.value === BigInt(0) : st(n.value, t.value) === 0) || n.issues.push({
			origin: typeof n.value,
			code: "not_multiple_of",
			divisor: t.value,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), jr = /*@__PURE__*/ z("$ZodCheckNumberFormat", (e, t) => {
	Tr.init(e, t), t.format = t.format || "float64";
	let n = t.format?.includes("int"), r = n ? "int" : "number", [i, a] = Ot[t.format];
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
}), Mr = /*@__PURE__*/ z("$ZodCheckMaxLength", (e, t) => {
	var n;
	Tr.init(e, t), (n = e._zod.def).when ?? (n.when = Er), e._zod.check = (n) => {
		let r = n.value, i = r.length;
		if ((typeof r == "string" && i > t.maximum ? qt(r) : i) <= t.maximum) return;
		let a = Jt(r);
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
}), Nr = /*@__PURE__*/ z("$ZodCheckMinLength", (e, t) => {
	var n;
	Tr.init(e, t), (n = e._zod.def).when ?? (n.when = Er), e._zod.check = (n) => {
		let r = n.value, i = r.length;
		if ((typeof r == "string" && i >= t.minimum && i < t.minimum * 2 ? qt(r) : i) >= t.minimum) return;
		let a = Jt(r);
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
}), Pr = /*@__PURE__*/ z("$ZodCheckLengthEquals", (e, t) => {
	var n;
	Tr.init(e, t), (n = e._zod.def).when ?? (n.when = Er), e._zod.check = (n) => {
		let r = n.value, i = r.length, a = typeof r == "string" && i >= t.length && i <= t.length * 2 ? qt(r) : i;
		if (a === t.length) return;
		let o = Jt(r), s = a > t.length;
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
}), Fr = /*@__PURE__*/ z("$ZodCheckStringFormat", (e, t) => {
	var n, r;
	Tr.init(e, t), t.pattern ? (n = e._zod).check ?? (n.check = (n) => {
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
}), Ir = /*@__PURE__*/ z("$ZodCheckRegex", (e, t) => {
	Fr.init(e, t), e._zod.check = (n) => {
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
}), Lr = /*@__PURE__*/ z("$ZodCheckLowerCase", (e, t) => {
	t.pattern ??= Cr, Fr.init(e, t);
}), Rr = /*@__PURE__*/ z("$ZodCheckUpperCase", (e, t) => {
	t.pattern ??= wr, Fr.init(e, t);
}), zr = /*@__PURE__*/ z("$ZodCheckIncludes", (e, t) => {
	Tr.init(e, t);
	let n = wt(t.includes);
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
}), Br = /*@__PURE__*/ z("$ZodCheckStartsWith", (e, t) => {
	Tr.init(e, t);
	let n = RegExp(`^${wt(t.prefix)}.*`);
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
}), Vr = /*@__PURE__*/ z("$ZodCheckEndsWith", (e, t) => {
	Tr.init(e, t);
	let n = RegExp(`.*${wt(t.suffix)}$`);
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
}), Hr = /*@__PURE__*/ z("$ZodCheckOverwrite", (e, t) => {
	Tr.init(e, t), e._zod.check = (e) => {
		e.value = t.tx(e.value);
	};
}), Ur = class {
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
}, Wr = {
	major: 4,
	minor: 6,
	patch: 7
}, B = /*@__PURE__*/ z("$ZodType", (e, t) => {
	var n;
	e ??= {}, e._zod.def = t, e._zod.bag = e._zod.bag || {}, e._zod.version = Wr;
	let r = e._zod.def.checks, i = e._zod.traits.has("$ZodCheck") ? [e, ...r ?? []] : r?.length ? [...r] : [];
	for (let t of i) for (let n of t._zod.onattach) n(e);
	if (i.length === 0) (n = e._zod).deferred ?? (n.deferred = []), e._zod.deferred?.push(() => {
		e._zod.run = e._zod.parse;
	});
	else {
		let t = (t, n, r) => {
			if (t.memo) return t;
			let i = zt(t), a;
			for (let o of n) {
				if (o._zod.def.when) {
					if (Bt(t) || !o._zod.def.when(t)) continue;
				} else if (i) continue;
				let n = t.issues.length, s = o._zod.check(t);
				if (s instanceof Promise && r?.async === !1) throw new mn();
				if (a || s instanceof Promise) a = (a ?? Promise.resolve()).then(async () => {
					await s, t.issues.length !== n && (Wt(t.issues, n, e), i ||= zt(t, n));
				});
				else {
					if (t.issues.length === n) continue;
					Wt(t.issues, n, e), i ||= zt(t, n);
				}
			}
			return a ? a.then(() => t) : t;
		}, n = (n, r, a) => {
			if (zt(n)) return n.aborted = !0, n;
			let o = t(r, i, a);
			if (o instanceof Promise) {
				if (a.async === !1) throw new mn();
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
				if (a.async === !1) throw new mn();
				return o.then((e) => t(e, i, a));
			}
			return t(o, i, a);
		};
	}
}, {
	get "~standard"() {
		return $t(this, "~standard", qr(this));
	},
	set "~standard"(e) {
		Qt(this, "~standard", e);
	}
}), Gr = (e, t) => e.issues.length ? { issues: e.issues.map((e) => Gt(e, t, _n())) } : { value: e.value };
async function Kr(e, t) {
	let n = { async: !0 };
	return Gr(await e._zod.run({
		value: t,
		issues: []
	}, n), n);
}
function qr(e) {
	return {
		validate: (t) => {
			let n = { async: !1 };
			try {
				let r = e._zod.run({
					value: t,
					issues: []
				}, n);
				if (!(r instanceof Promise)) return Gr(r, n);
			} catch {}
			return Kr(e, t);
		},
		vendor: "zod",
		version: 1
	};
}
var Jr = /*@__PURE__*/ z("$ZodString", (e, t) => {
	B.init(e, t), e._zod.pattern = t.pattern ?? yr, e._zod.parse = (n, r) => {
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
}), V = /*@__PURE__*/ z("$ZodStringFormat", (e, t) => {
	Fr.init(e, t), Jr.init(e, t);
}), Yr = /*@__PURE__*/ z("$ZodGUID", (e, t) => {
	t.pattern ??= er, V.init(e, t);
}), Xr = /*@__PURE__*/ z("$ZodUUID", (e, t) => {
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
		t.pattern ??= tr(e);
	} else t.pattern ??= tr();
	V.init(e, t);
}), Zr = /*@__PURE__*/ z("$ZodEmail", (e, t) => {
	t.pattern ??= nr, V.init(e, t);
});
function Qr(e) {
	try {
		return typeof URL < "u" && typeof URL.canParse == "function" ? URL.canParse(e) : (new URL(e), !0);
	} catch {
		return !1;
	}
}
function $r(e, t) {
	return !("normalize" in t) && !("hostname" in t) && !("protocol" in t) ? Qr(e) || 2 : ei(e, t);
}
function ei(e, t) {
	if (!t.normalize && t.protocol?.source === dr.source && !/^https?:\/\//i.test(e)) return 1;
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
var ti = /[\t\n\r]/g;
function ni(e) {
	return e.replace(ti, "");
}
function ri(e, t) {
	return t.lastIndex = 0, t.test(e.hostname);
}
function ii(e, t) {
	return t.lastIndex = 0, t.test(e.protocol.endsWith(":") ? e.protocol.slice(0, -1) : e.protocol);
}
var ai = /*@__PURE__*/ z("$ZodURL", (e, t) => {
	V.init(e, t), e._zod.check = (n) => {
		try {
			let r = n.value.trim(), i = $r(r, t);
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
				n.value = ni(r);
				return;
			}
			t.hostname && !ri(i, t.hostname) && n.issues.push({
				code: "invalid_format",
				format: "url",
				note: "Invalid hostname",
				pattern: t.hostname.source,
				input: n.value,
				inst: e,
				continue: !t.abort
			}), t.protocol && !ii(i, t.protocol) && n.issues.push({
				code: "invalid_format",
				format: "url",
				note: "Invalid protocol",
				pattern: t.protocol.source,
				input: n.value,
				inst: e,
				continue: !t.abort
			}), n.value = t.normalize ? i.href : ni(r);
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
}), oi = /*@__PURE__*/ z("$ZodEmoji", (e, t) => {
	t.pattern ??= ir(), V.init(e, t);
}), si = /*@__PURE__*/ z("$ZodNanoID", (e, t) => {
	if (t.length !== void 0 && (!Number.isInteger(t.length) || t.length < 1)) throw Error(`Invalid nanoid length: ${t.length}`);
	t.pattern ??= t.length === void 0 ? Zn : Qn(t.length), V.init(e, t);
}), ci = /*@__PURE__*/ z("$ZodCUID", (e, t) => {
	t.pattern ??= Kn, V.init(e, t);
}), li = /*@__PURE__*/ z("$ZodCUID2", (e, t) => {
	t.pattern ??= qn, V.init(e, t);
}), ui = /*@__PURE__*/ z("$ZodULID", (e, t) => {
	t.pattern ??= Jn, V.init(e, t);
}), di = /*@__PURE__*/ z("$ZodXID", (e, t) => {
	t.pattern ??= Yn, V.init(e, t);
}), fi = /*@__PURE__*/ z("$ZodKSUID", (e, t) => {
	t.pattern ??= Xn, V.init(e, t);
}), pi = /*@__PURE__*/ z("$ZodISODateTime", (e, t) => {
	t.pattern ??= vr(t), V.init(e, t);
}), mi = /*@__PURE__*/ z("$ZodISODate", (e, t) => {
	t.pattern ??= hr, V.init(e, t);
}), hi = /*@__PURE__*/ z("$ZodISOTime", (e, t) => {
	t.pattern ??= _r(t), V.init(e, t);
}), gi = /*@__PURE__*/ z("$ZodISODuration", (e, t) => {
	t.pattern ??= $n, V.init(e, t);
}), _i = /*@__PURE__*/ z("$ZodIPv4", (e, t) => {
	t.pattern ??= ar, V.init(e, t);
}), vi = /^[0-9a-fA-F:.]+$/;
function yi(e) {
	return vi.test(e) ? Qr(`http://[${e}]`) : !1;
}
var bi = /*@__PURE__*/ z("$ZodIPv6", (e, t) => {
	t.pattern ??= or, V.init(e, t), e._zod.check = (n) => {
		yi(n.value) || n.issues.push({
			code: "invalid_format",
			format: "ipv6",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), xi = /*@__PURE__*/ z("$ZodCIDRv4", (e, t) => {
	t.pattern ??= sr, V.init(e, t);
});
function Si(e) {
	let t = e.split("/");
	if (t.length !== 2) return !1;
	let [n, r] = t;
	if (!r) return !1;
	let i = Number(r);
	return `${i}` !== r || i < 0 || i > 128 ? !1 : yi(n);
}
var Ci = /*@__PURE__*/ z("$ZodCIDRv6", (e, t) => {
	t.pattern ??= cr, V.init(e, t), e._zod.check = (n) => {
		Si(n.value) || n.issues.push({
			code: "invalid_format",
			format: "cidrv6",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
});
function wi(e) {
	if (e === "") return !0;
	if (/\s/.test(e) || e.length % 4 != 0) return !1;
	try {
		return atob(e), !0;
	} catch {
		return !1;
	}
}
var Ti = /^[0-9a-zA-Z+/]*={0,2}$/, Ei = /*@__PURE__*/ z("$ZodBase64", (e, t) => {
	t.pattern ??= Ti, V.init(e, t), e._zod.check = (n) => {
		wi(n.value) || n.issues.push({
			code: "invalid_format",
			format: "base64",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Di = /^[A-Za-z0-9_-]*$/;
function Oi(e) {
	if (!Di.test(e)) return !1;
	let t = e.replace(/[-_]/g, (e) => e === "-" ? "+" : "/");
	return wi(t.padEnd(Math.ceil(t.length / 4) * 4, "="));
}
var ki = /*@__PURE__*/ z("$ZodBase64URL", (e, t) => {
	t.pattern ??= Di, V.init(e, t), e._zod.check = (n) => {
		Oi(n.value) || n.issues.push({
			code: "invalid_format",
			format: "base64url",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Ai = /*@__PURE__*/ z("$ZodE164", (e, t) => {
	t.pattern ??= fr, V.init(e, t);
});
function ji(e, t = null) {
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
var Mi = /*@__PURE__*/ z("$ZodJWT", (e, t) => {
	V.init(e, t), e._zod.check = (n) => {
		ji(n.value, t.alg) || n.issues.push({
			code: "invalid_format",
			format: "jwt",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Ni = /*@__PURE__*/ z("$ZodNumber", (e, t) => {
	B.init(e, t), e._zod.pattern = xr, e._zod.parse = (n, r) => {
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
}), Pi = /*@__PURE__*/ z("$ZodNumberFormat", (e, t) => {
	jr.init(e, t), Ni.init(e, t);
}), Fi = /*@__PURE__*/ z("$ZodBoolean", (e, t) => {
	B.init(e, t), e._zod.pattern = Sr, e._zod.parse = (n, r) => {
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
}), Ii = /*@__PURE__*/ z("$ZodUnknown", (e, t) => {
	B.init(e, t), e._zod.parse = (e) => e;
}), Li = /*@__PURE__*/ z("$ZodNever", (e, t) => {
	B.init(e, t), e._zod.parse = (t, n) => (t.issues.push({
		expected: "never",
		code: "invalid_type",
		input: t.value,
		inst: e
	}), t);
});
function Ri(e, t) {
	let n = Ut(e._zod.def.checks);
	if (!n.length) return;
	let r = Math.min(...n.map((e) => e[0])), i = e._zod.parse;
	e._zod.parse = (n, a) => {
		let o = t(n.value);
		if (o > r && !a?.skipChecks && a?.direction !== "backward") {
			for (let [t, r] of Ut(e._zod.def.checks)) if (o > t && r._zod.def.when(n)) {
				let t = n.issues.length;
				return r._zod.check(n), n.issues[t].continue = !1, Wt(n.issues, t, e), n;
			}
		}
		return i(n, a);
	};
}
var zi = (e) => Array.isArray(e) ? e.length : -1;
function Bi(e, t, n) {
	e.issues.length && t.issues.push(...Vt(n, e.issues)), t.value[n] = e.value;
}
var Vi = /*@__PURE__*/ z("$ZodArray", (e, t) => {
	B.init(e, t);
	let n = gn.memoizer;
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
			if (c instanceof Promise) o.push(c.then((t) => Bi(t, r, e)));
			else if (Bi(c, r, e), s && c.issues.length !== 0 && zt(c)) break;
		}
		return o.length ? Promise.all(o).then(() => r) : r;
	}, Ri(e, zi);
});
function Hi(e, t, n, r, i, a) {
	let o = n in r, s = a === "optional";
	if (o || !s || i !== "optional") {
		if (e.issues.length) {
			if (i !== void 0 && s && !o) return;
			t.issues.push(...Vt(n, e.issues));
		}
		!o && i === void 0 ? e.issues.length || t.issues.push({
			code: "invalid_type",
			expected: "nonoptional",
			input: void 0,
			path: [n]
		}) : e.value === void 0 ? (o || i === "defaulted" && !s) && (t.value[n] = void 0) : t.value[n] = e.value;
	}
}
var Ui = [];
function Wi(e) {
	let t = Object.keys(e.shape), n = Object.getOwnPropertySymbols(e.shape), r = n.length ? n : Ui, i = r.length ? [...t, ...r] : t;
	for (let t of i) if (!e.shape?.[t]?._zod?.traits?.has("$ZodType")) throw Error(`Invalid element at key "${String(t)}": expected a Zod schema`);
	let a = Dt(e.shape);
	return {
		...e,
		allKeys: i,
		symbolKeys: r,
		keySet: new Set(t),
		numKeys: t.length,
		optionalKeys: new Set(a)
	};
}
function Gi(e, t, n, r, i, a, o) {
	let s = [], c = i.keySet, l = i.catchall._zod, u = l.def.type, d = l.optin, f = l.optout, p = 0;
	for (let i in t) {
		if (o && n.issues.length !== p) {
			if (zt(n, p)) break;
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
		a instanceof Promise ? e.push(a.then((e) => Hi(e, n, i, t, d, f))) : Hi(a, n, i, t, d, f);
	}
	return s.length && n.issues.push({
		code: "unrecognized_keys",
		keys: s,
		input: t,
		inst: a,
		continue: !0
	}), e.length ? Promise.all(e).then(() => n) : n;
}
var Ki = /*@__PURE__*/ z("$ZodObject", (e, t) => {
	B.init(e, t);
	let n = Object.getOwnPropertyDescriptor(t, "shape"), r = n?.get ? n.get.raw : t.shape ?? {};
	if (r) {
		let e = () => {
			let n = { ...r };
			return Object.defineProperty(t, "shape", { value: n }), e.raw = n, n;
		};
		e.raw = r, Object.defineProperty(t, "shape", { get: e });
	}
	let i = it(() => Wi(t));
	R(e, "propValues", (e) => {
		let t = e.def.shape, n = {};
		for (let e in t) {
			let r = t[e]._zod;
			if (r.values) {
				Object.prototype.hasOwnProperty.call(n, e) || ct(n, e, /* @__PURE__ */ new Set());
				for (let t of r.values) n[e].add(t);
				r.optin !== void 0 && n[e].add(void 0);
			}
		}
		return n;
	});
	let a = yt, o = t.catchall, s, c = gn.memoizer;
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
				if (zt(t, f)) break;
				f = t.issues.length;
			}
			if (e === "__proto__") continue;
			let i = u[e], a = i._zod.optin, o = i._zod.optout, s = i._zod.run({
				value: r[e],
				issues: []
			}, n);
			s instanceof Promise ? l.push(s.then((n) => Hi(n, t, e, r, a, o))) : Hi(s, t, e, r, a, o);
		}
		return o ? Gi(l, r, t, n, i.value, e, d === !0) : l.length ? Promise.all(l).then(() => t) : t;
	};
}), qi = /*@__PURE__*/ z("$ZodObjectJIT", (e, t) => {
	Ki.init(e, t);
	let n = e._zod.parse, r = it(() => Wi(t)), i = gn.memoizer, a = (t) => {
		let n = r.value, a = n.symbolKeys, o = new Ur(["payload", "ctx"], {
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
			let n = l[e], r = typeof e == "symbol" ? `syms[${a.indexOf(e)}]` : gt(e), i = `${r} in input`, u = t[e], d = u?._zod?.optin, f = d !== void 0, p = u?._zod?.optout === "optional";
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
	}, o, s = yt, c = !gn.jitless, l = c && bt.value, u = t.catchall, d;
	e._zod.parse = (i, f) => {
		d ??= r.value;
		let p = i.value;
		return s(p) ? c && l && f?.async === !1 && f.jitless !== !0 ? (o ||= a(t.shape), i = o(i, f), u ? Gi([], p, i, f, d, e, f?.abortEarly === !0) : i) : n(i, f) : (i.issues.push({
			expected: "object",
			code: "invalid_type",
			input: p,
			inst: e
		}), i);
	};
});
function Ji(e, t, n, r) {
	for (let n of e) if (n.issues.length === 0) return t.value = n.value, t;
	let i = e.filter((e) => !zt(e));
	return i.length === 1 ? (t.value = i[0].value, i[0]) : (t.issues.push({
		code: "invalid_union",
		input: t.value,
		inst: n,
		errors: e.map((e) => e.issues.map((e) => Gt(e, r, _n())))
	}), t);
}
var Yi = /*@__PURE__*/ z("$ZodUnion", (e, t) => {
	B.init(e, t), R(e, "optin", (e) => e.def.options.some((e) => e._zod.optin === "defaulted") ? "defaulted" : e.def.options.some((e) => e._zod.optin !== void 0) ? "optional" : void 0), R(e, "optout", (e) => e.def.options.some((e) => e._zod.optout === "optional") ? "optional" : void 0), R(e, "values", (e) => {
		if (e.def.options.every((e) => e._zod.values)) return new Set(e.def.options.flatMap((e) => Array.from(e._zod.values)));
	}), R(e, "pattern", (e) => {
		if (e.def.options.every((e) => e._zod.pattern)) {
			let t = e.def.options.map((e) => e._zod.pattern);
			return RegExp(`^(${t.map((e) => ot(e.source)).join("|")})$`);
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
		return a ? Promise.all(o).then((t) => Ji(t, r, e, i)) : Ji(o, r, e, i);
	};
});
function Xi(e) {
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
var Zi = /*@__PURE__*/ z("$ZodDiscriminatedUnion", (e, t) => {
	t.inclusive = !1, Yi.init(e, t);
	let n = e._zod.parse;
	R(e, "propValues", (e) => {
		let t = {}, n = 0;
		for (let r of e.def.options) {
			let i = r._zod.propValues;
			if (!i || Object.keys(i).length === 0) throw Error(`Invalid discriminated union option at index "${e.def.options.indexOf(r)}"`);
			i[e.def.discriminator]?.has(void 0) && n++;
			for (let [e, n] of Object.entries(i)) {
				Object.prototype.hasOwnProperty.call(t, e) || ct(t, e, /* @__PURE__ */ new Set());
				for (let r of n) t[e].add(r);
			}
		}
		return !e.def.unionFallback && n > 1 && t[e.def.discriminator]?.delete(void 0), t;
	}), t.options.forEach((e, n) => {
		let r = lt(e._zod.def);
		if (r && !Object.prototype.hasOwnProperty.call(r, t.discriminator)) throw Error(`Invalid discriminated union option at index "${n}"`);
	});
	let r = it(() => Xi(t));
	e._zod.parse = (i, a) => {
		let o = i.value;
		if (!yt(o)) return i.issues.push({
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
}), Qi = /*@__PURE__*/ z("$ZodIntersection", (e, t) => {
	B.init(e, t), e._zod.parse = (e, n) => {
		let r = e.value, i = t.left._zod.run({
			value: r,
			issues: []
		}, n), a = t.right._zod.run({
			value: r,
			issues: []
		}, n);
		return i instanceof Promise || a instanceof Promise ? Promise.all([i, a]).then(([t, n]) => ea(e, t, n)) : ea(e, i, a);
	};
});
function $i(e, t) {
	if (e === t || e instanceof Date && t instanceof Date && +e == +t) return {
		valid: !0,
		data: e
	};
	if (xt(e) && xt(t)) {
		let n = Object.keys(t), r = Object.keys(e).filter((e) => n.indexOf(e) !== -1), i = {
			...e,
			...t
		};
		Object.prototype.hasOwnProperty.call(i, "__proto__") && delete i.__proto__;
		for (let n of r) {
			if (n === "__proto__") continue;
			let r = $i(e[n], t[n]);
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
			let i = e[r], a = t[r], o = $i(i, a);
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
function ea(e, t, n) {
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
	let c = $i(t.value, n.value);
	if (!c.valid) {
		if (zt(e)) return e;
		throw Error(`Unmergable intersection. Error path: ${JSON.stringify(c.mergeErrorPath)}`);
	}
	return e.value = c.data, e;
}
var ta = /*@__PURE__*/ z("$ZodTuple", (e, t) => {
	B.init(e, t);
	let n = t.items, r = gn.memoizer;
	r?.attach(e), e._zod.parse = (i, a) => {
		let o = i.value;
		if (!Array.isArray(o)) return i.issues.push({
			input: o,
			inst: e,
			expected: "tuple",
			code: "invalid_type"
		}), i;
		i.value = r ? r.alloc(e, i, [], a) : [];
		let s = [], c = na(n, "optin"), l = na(n, "optout");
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
			})) : (u[e] = t, d && !f && t.issues.length && (f = zt(t)));
		}
		if (t.rest && !f) {
			let e = n.length - 1, r = o.slice(n.length), c = i.issues.length;
			for (let n of r) {
				if (d && i.issues.length !== c) {
					if (zt(i, c)) break;
					c = i.issues.length;
				}
				e++;
				let r = t.rest._zod.run({
					value: n,
					issues: []
				}, a);
				r instanceof Promise ? s.push(r.then((t) => ra(t, i, e))) : ra(r, i, e);
			}
		}
		return s.length ? Promise.all(s).then(() => ia(u, i, n, o, l)) : ia(u, i, n, o, l);
	};
});
function na(e, t) {
	for (let n = e.length - 1; n >= 0; n--) if (!(t === "optin" ? e[n]._zod.optin !== void 0 : e[n]._zod.optout === "optional")) return n + 1;
	return 0;
}
function ra(e, t, n) {
	e.issues.length && t.issues.push(...Vt(n, e.issues)), t.value[n] = e.value;
}
function ia(e, t, n, r, i) {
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
			t.issues.push(...Vt(a, o.issues));
		}
		t.value[a] = o.value;
	}
	for (let e = t.value.length - 1; e >= r.length && n[e]._zod.optout === "optional" && t.value[e] === void 0; e--) t.value.length = e;
	return t;
}
var aa = /*@__PURE__*/ z("$ZodRecord", (e, t) => {
	B.init(e, t);
	let n = gn.memoizer;
	n?.attach(e), e._zod.parse = (r, i) => {
		let a = r.value;
		if (!xt(a)) return r.issues.push({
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
						issues: s.issues.map((e) => Gt(e, i, _n())),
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
					e.issues.length && r.issues.push(...Vt(n, e.issues)), r.value[l] = e.value;
				})) : (u.issues.length && r.issues.push(...Vt(n, u.issues)), r.value[l] = u.value);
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
				if (typeof n == "string" && xr.test(n) && l.issues.length) {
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
						issues: l.issues.map((e) => Gt(e, i, _n())),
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
					e.issues.length && r.issues.push(...Vt(n, e.issues)), r.value[u] = e.value;
				})) : (d.issues.length && r.issues.push(...Vt(n, d.issues)), r.value[u] = d.value);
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
}), oa = /*@__PURE__*/ z("$ZodEnum", (e, t) => {
	B.init(e, t);
	let n = et(t.entries), r = new Set(n);
	e._zod.values = r, R(e, "pattern", (e) => {
		let t = et(e.def.entries).filter((e) => Ct.has(typeof e));
		return RegExp(t.length ? `^(${t.map((e) => wt(e.toString())).join("|")})$` : "^[^\\s\\S]$");
	}), e._zod.parse = (t, i) => {
		let a = t.value;
		return r.has(a) || t.issues.push({
			code: "invalid_value",
			values: n,
			input: a,
			inst: e
		}), t;
	};
}), sa = /*@__PURE__*/ z("$ZodLiteral", (e, t) => {
	B.init(e, t);
	let n = new Set(t.values);
	e._zod.values = n, R(e, "pattern", (e) => {
		let t = e.def.values;
		return RegExp(t.length ? `^(${t.map((e) => typeof e == "string" ? wt(e) : e ? wt(e.toString()) : String(e)).join("|")})$` : "^[^\\s\\S]$");
	}), e._zod.parse = (r, i) => {
		let a = r.value;
		return n.has(a) || r.issues.push({
			code: "invalid_value",
			values: t.values,
			input: a,
			inst: e
		}), r;
	};
}), ca = /*@__PURE__*/ z("$ZodTransform", (e, t) => {
	B.init(e, t), e._zod.optin = "optional", gn.memoizer?.guard(e), e._zod.parse = (n, r) => {
		if (r.direction === "backward") throw new hn(e.constructor.name);
		let i = t.transform(n.value, n);
		if (r.async) return (i instanceof Promise ? i : Promise.resolve(i)).then((e) => (n.value = e, n));
		if (i instanceof Promise) throw new mn();
		return n.value = i, n;
	};
});
function la(e, t) {
	return e.value = t.issues.length ? void 0 : t.value, e;
}
var ua = /*@__PURE__*/ z("$ZodOptional", (e, t) => {
	B.init(e, t), R(e, "optin", (e) => e.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional"), e._zod.optout = "optional", R(e, "values", (e) => {
		let t = e.def.innerType._zod.values;
		return t ? /* @__PURE__ */ new Set([...t, void 0]) : void 0;
	}), R(e, "pattern", (e) => {
		let t = e.def.innerType._zod.pattern;
		return t ? RegExp(`^(${ot(t.source)})?$`) : void 0;
	}), e._zod.parse = (e, n) => {
		if (e.value === void 0) {
			if (t.innerType._zod.optin !== "defaulted") return e;
			let r = t.innerType._zod.run({
				value: e.value,
				issues: []
			}, n);
			return r instanceof Promise ? r.then((t) => la(e, t)) : la(e, r);
		}
		return t.innerType._zod.run(e, n);
	};
}), da = /*@__PURE__*/ z("$ZodExactOptional", (e, t) => {
	ua.init(e, t), R(e, "values", (e) => e.def.innerType._zod.values), R(e, "pattern", (e) => e.def.innerType._zod.pattern), e._zod.parse = (e, n) => t.innerType._zod.run(e, n);
}), fa = /*@__PURE__*/ z("$ZodNullable", (e, t) => {
	B.init(e, t), R(e, "optin", (e) => e.def.innerType._zod.optin), R(e, "optout", (e) => e.def.innerType._zod.optout), R(e, "pattern", (e) => {
		let t = e.def.innerType._zod.pattern;
		return t ? RegExp(`^(${ot(t.source)}|null)$`) : void 0;
	}), R(e, "values", (e) => e.def.innerType._zod.values ? /* @__PURE__ */ new Set([...e.def.innerType._zod.values, null]) : void 0), e._zod.parse = (e, n) => e.value === null ? e : t.innerType._zod.run(e, n);
}), pa = /*@__PURE__*/ z("$ZodDefault", (e, t) => {
	B.init(e, t), e._zod.optin = "defaulted", R(e, "values", (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => {
		if (n.direction === "backward") return t.innerType._zod.run(e, n);
		if (e.value === void 0) return e.value = t.defaultValue, e;
		let r = t.innerType._zod.run(e, n);
		return r instanceof Promise ? r.then((e) => ma(e, t)) : ma(r, t);
	};
});
function ma(e, t) {
	return e.value === void 0 && (e.value = t.defaultValue), e;
}
var ha = /*@__PURE__*/ z("$ZodPrefault", (e, t) => {
	B.init(e, t), e._zod.optin = "defaulted", R(e, "values", (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => (n.direction === "backward" || e.value === void 0 && (e.value = t.defaultValue), t.innerType._zod.run(e, n));
}), ga = /*@__PURE__*/ z("$ZodNonOptional", (e, t) => {
	B.init(e, t), R(e, "values", (e) => {
		let t = e.def.innerType._zod.values;
		return t ? new Set([...t].filter((e) => e !== void 0)) : void 0;
	}), e._zod.parse = (n, r) => {
		let i = t.innerType._zod.run(n, r);
		return i instanceof Promise ? i.then((t) => _a(t, e)) : _a(i, e);
	};
});
function _a(e, t) {
	return !e.issues.length && e.value === void 0 && e.issues.push({
		code: "invalid_type",
		expected: "nonoptional",
		input: e.value,
		inst: t
	}), e;
}
function va(e, t, n, r) {
	return t.issues.length ? (e.value = n.catchValue({
		...t,
		value: e.value,
		error: { issues: t.issues.map((e) => Gt(e, r, _n())) },
		input: e.value
	}), e) : (e.value = t.value, t.memo && (e.memo = !0), e);
}
var ya = /*@__PURE__*/ z("$ZodCatch", (e, t) => {
	B.init(e, t), R(e, "optin", (e) => e.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional"), R(e, "optout", (e) => e.def.innerType._zod.optout), R(e, "values", (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => {
		if (n.direction === "backward") return t.innerType._zod.run(e, n);
		let r = t.innerType._zod.run({
			value: e.value,
			issues: []
		}, n);
		return r instanceof Promise ? r.then((r) => va(e, r, t, n)) : va(e, r, t, n);
	};
}), ba = /*@__PURE__*/ z("$ZodPipe", (e, t) => {
	B.init(e, t), R(e, "values", (e) => e.def.in._zod.values), R(e, "optin", (e) => e.def.in._zod.optin), R(e, "optout", (e) => e.def.out._zod.optout), R(e, "propValues", (e) => e.def.in._zod.propValues), e._zod.parse = (e, n) => {
		if (n.direction === "backward") {
			let r = t.out._zod.run(e, n);
			return r instanceof Promise ? r.then((e) => xa(e, t.in, n)) : xa(r, t.in, n);
		}
		let r = t.in._zod.run(e, n);
		return r instanceof Promise ? r.then((e) => xa(e, t.out, n)) : xa(r, t.out, n);
	};
});
function xa(e, t, n) {
	return e.issues.some((e) => e.code !== "unrecognized_keys") ? (e.aborted = !0, e) : t._zod.run({
		value: e.value,
		issues: e.issues
	}, n);
}
var Sa = /*@__PURE__*/ z("$ZodReadonly", (e, t) => {
	B.init(e, t), R(e, "propValues", (e) => e.def.innerType._zod.propValues), R(e, "values", (e) => e.def.innerType._zod.values), R(e, "optin", (e) => e.def.innerType?._zod?.optin), R(e, "optout", (e) => e.def.innerType?._zod?.optout), e._zod.parse = (e, n) => {
		if (n.direction === "backward") return t.innerType._zod.run(e, n);
		let r = t.innerType._zod.run(e, n);
		return r instanceof Promise ? r.then(Ca) : Ca(r);
	};
});
function Ca(e) {
	return e.memo || (e.value = Object.freeze(e.value)), e;
}
var wa = /*@__PURE__*/ z("$ZodCustom", (e, t) => {
	Tr.init(e, t), B.init(e, t), e._zod.parse = (e, t) => e, e._zod.check = (n) => {
		let r = n.value, i = t.fn(r);
		if (i instanceof Promise) return i.then((t) => Ta(t, n, r, e));
		Ta(i, n, r, e);
	};
});
function Ta(e, t, n, r) {
	if (!e) {
		let e = {
			code: "custom",
			input: n,
			inst: r,
			path: [...r._zod.def.path ?? []],
			continue: !r._zod.def.abort
		};
		r._zod.def.params && (e.params = r._zod.def.params), t.issues.push(Xt(e));
	}
}
// node_modules/zod/v4/core/memoizer.js
var Ea = class extends Error {
	constructor() {
		super("Cannot parse a reference cycle that closes through a transform"), this.name = "ZodCyclicError";
	}
}, Da = "~memo", Oa = [];
function ka(e) {
	return typeof e == "object" && !!e;
}
function Aa(e) {
	return e.map((e) => e.path ? {
		...e,
		path: e.path.slice()
	} : { ...e });
}
var ja = /*@__PURE__*/ new WeakMap(), Ma = 0, Na = 1, Pa = 2;
function Fa(e, t, n) {
	let r = ja.get(e);
	if (r !== void 0) return r ? Pa : Ma;
	if (t.has(e)) return Pa;
	t.add(e);
	let i = Ma, a = (e) => {
		if (i !== Pa && e?._zod) {
			let r = Fa(e, t, n);
			r > i && (i = r);
		}
	}, o = (e, r) => {
		let i = Ma;
		for (let a of Reflect.ownKeys(e)) {
			let o = Object.getOwnPropertyDescriptor(e, a);
			if (r && !o.enumerable) continue;
			let s = o.get ? Na : o.value?._zod ? Fa(o.value, t, n) : Ma;
			s > i && (i = s);
		}
		return i;
	}, s = (e) => {
		e > i && (i = e);
	}, c = e._zod.def;
	switch (c.type) {
		case "object": {
			let e = lt(c);
			s(e ? o(e, !0) : Na), a(c.catchall);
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
			s(r ? Fa(r, t, !1) : Na);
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
	return t.delete(e), Ia(e, i);
}
function Ia(e, t) {
	return t !== Na && ja.set(e, t === Pa), t;
}
function La(e, t) {
	let n = e.buckets.get(t);
	return n || (n = /* @__PURE__ */ new WeakMap(), e.buckets.set(t, n)), n;
}
var Ra, za = [], Ba = {
	alloc(e, t, n) {
		let r = Ra;
		if (!r) return n;
		Ra = void 0;
		let i = {
			value: n,
			issues: null
		};
		return r.set(t.value, i), za.push(i), n;
	},
	guard(e) {
		var t;
		(t = e._zod).deferred ?? (t.deferred = []), e._zod.deferred.push(() => {
			let t = e._zod.parse, n = (e, n) => {
				if (n.direction !== "backward" && Ha(n, e.value)) throw new Ea();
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
					let i = Fa(e, /* @__PURE__ */ new Set(), !1);
					if (i === Ma) return e._zod.parse = t, e._zod.run === o && (e._zod.run = t), t(s, c);
					i === Pa || r ? n = !0 : r = !0;
				}
				let l = s.value;
				if (!ka(l)) return t(s, c);
				let u = c[Da];
				u || (u = {
					buckets: /* @__PURE__ */ new WeakMap(),
					backEdges: void 0
				}, c[Da] = u);
				let d;
				i === c ? d = a : (d = La(u, e), i = c, a = d);
				let f = d.get(l);
				if (f) return s.value = f.value, f.issues ? f.issues.length && s.issues.push(...Aa(f.issues)) : (s.memo = !0, u.backEdges ?? (u.backEdges = /* @__PURE__ */ new WeakSet()), u.backEdges.add(f.value)), s;
				Ra = d;
				let p = za.length, m = t(s, c);
				Ra = void 0;
				let h = za.length > p ? za.pop() : void 0;
				return m instanceof Promise ? m.then((e) => (h && (h.issues = e.issues.length ? Aa(e.issues) : Oa), e)) : (h && (h.issues = m.issues.length ? Aa(m.issues) : Oa), m);
			};
			e._zod.parse = o, e._zod.run === t && (e._zod.run = o);
		});
	}
};
function Va() {
	return Ba;
}
function Ha(e, t) {
	let n = e[Da]?.backEdges;
	return n !== void 0 && ka(t) && n.has(t);
}
// node_modules/zod/v4/locales/en.js
var Ua = () => {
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
			case "invalid_type": return `Invalid input: expected ${i(e.expected)}, received ${i(Yt(e.input), e.input)}`;
			case "invalid_value": return e.values.length === 1 ? `Invalid input: expected ${Et(e.values[0])}` : `Invalid option: expected one of ${tt(e.values, "|")}`;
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
			case "unrecognized_keys": return `Unrecognized key${e.keys.length > 1 ? "s" : ""}: ${tt(e.keys, ", ")}`;
			case "invalid_key": return `Invalid key in ${e.origin}`;
			case "invalid_union": return e.options && Array.isArray(e.options) && e.options.length > 0 ? `Invalid discriminator value. Expected ${e.options.map((e) => `'${e}'`).join(" | ")}` : e.inclusive === !1 ? "Invalid input: more than one option matched" : "Invalid input";
			case "invalid_element": return `Invalid value in ${e.origin}`;
			default: return "Invalid input";
		}
	};
};
function Wa() {
	return { localeError: Ua() };
}
// node_modules/zod/v4/core/registries.js
var Ga, Ka = class {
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
function qa() {
	return new Ka();
}
(Ga = globalThis).__zod_globalRegistry ?? (Ga.__zod_globalRegistry = qa());
var Ja = globalThis.__zod_globalRegistry;
// node_modules/zod/v4/core/api.js
function Ya(e) {
	return e.checks &&= [...e.checks], e;
}
// @__NO_SIDE_EFFECTS__
function Xa(e, t) {
	return new e(Ya({
		type: "string",
		...L(t)
	}));
}
// @__NO_SIDE_EFFECTS__
function Za(e, t) {
	return new e({
		type: "string",
		format: "email",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Qa(e, t) {
	return new e({
		type: "string",
		format: "guid",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function $a(e, t) {
	return new e({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function eo(e, t) {
	return new e({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: !1,
		version: "v4",
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function to(e, t) {
	return new e({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: !1,
		version: "v6",
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function no(e, t) {
	return new e({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: !1,
		version: "v7",
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function ro(e, t) {
	return new e({
		type: "string",
		format: "url",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function io(e, t) {
	return new e({
		type: "string",
		format: "emoji",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function ao(e, t) {
	return new e({
		type: "string",
		format: "nanoid",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function oo(e, t) {
	return new e({
		type: "string",
		format: "cuid",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function so(e, t) {
	return new e({
		type: "string",
		format: "cuid2",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function co(e, t) {
	return new e({
		type: "string",
		format: "ulid",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function lo(e, t) {
	return new e({
		type: "string",
		format: "xid",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function uo(e, t) {
	return new e({
		type: "string",
		format: "ksuid",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function fo(e, t) {
	return new e({
		type: "string",
		format: "ipv4",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function po(e, t) {
	return new e({
		type: "string",
		format: "ipv6",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function mo(e, t) {
	return new e({
		type: "string",
		format: "cidrv4",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function ho(e, t) {
	return new e({
		type: "string",
		format: "cidrv6",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function go(e, t) {
	return new e({
		type: "string",
		format: "base64",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function _o(e, t) {
	return new e({
		type: "string",
		format: "base64url",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function vo(e, t) {
	return new e({
		type: "string",
		format: "e164",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function yo(e, t) {
	return new e({
		type: "string",
		format: "jwt",
		check: "string_format",
		abort: !1,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function bo(e, t) {
	return new e({
		type: "string",
		format: "datetime",
		check: "string_format",
		offset: !1,
		local: !1,
		precision: null,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function xo(e, t) {
	return new e({
		type: "string",
		format: "date",
		check: "string_format",
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function So(e, t) {
	return new e({
		type: "string",
		format: "time",
		check: "string_format",
		precision: null,
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Co(e, t) {
	return new e({
		type: "string",
		format: "duration",
		check: "string_format",
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function wo(e, t) {
	return new e(Ya({
		type: "number",
		checks: [],
		...L(t)
	}));
}
// @__NO_SIDE_EFFECTS__
function To(e, t) {
	return new e({
		type: "number",
		check: "number_format",
		abort: !1,
		format: "safeint",
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Eo(e, t) {
	return new e({
		type: "boolean",
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Do(e) {
	return new e({ type: "unknown" });
}
// @__NO_SIDE_EFFECTS__
function Oo(e, t) {
	return new e({
		type: "never",
		...L(t)
	});
}
// @__NO_SIDE_EFFECTS__
function ko(e, t) {
	return new Or({
		check: "less_than",
		...L(t),
		value: e,
		inclusive: !1
	});
}
// @__NO_SIDE_EFFECTS__
function Ao(e, t) {
	return new Or({
		check: "less_than",
		...L(t),
		value: e,
		inclusive: !0
	});
}
// @__NO_SIDE_EFFECTS__
function jo(e, t) {
	return new kr({
		check: "greater_than",
		...L(t),
		value: e,
		inclusive: !1
	});
}
// @__NO_SIDE_EFFECTS__
function Mo(e, t) {
	return new kr({
		check: "greater_than",
		...L(t),
		value: e,
		inclusive: !0
	});
}
// @__NO_SIDE_EFFECTS__
function No(e, t) {
	return new Ar({
		check: "multiple_of",
		...L(t),
		value: e
	});
}
// @__NO_SIDE_EFFECTS__
function Po(e, t) {
	return new Mr({
		check: "max_length",
		...L(t),
		maximum: e
	});
}
// @__NO_SIDE_EFFECTS__
function Fo(e, t) {
	return new Nr({
		check: "min_length",
		...L(t),
		minimum: e
	});
}
// @__NO_SIDE_EFFECTS__
function Io(e, t) {
	return new Pr({
		check: "length_equals",
		...L(t),
		length: e
	});
}
// @__NO_SIDE_EFFECTS__
function Lo(e, t) {
	return new Ir({
		check: "string_format",
		format: "regex",
		...L(t),
		pattern: e
	});
}
// @__NO_SIDE_EFFECTS__
function Ro(e) {
	return new Lr({
		check: "string_format",
		format: "lowercase",
		...L(e)
	});
}
// @__NO_SIDE_EFFECTS__
function zo(e) {
	return new Rr({
		check: "string_format",
		format: "uppercase",
		...L(e)
	});
}
// @__NO_SIDE_EFFECTS__
function Bo(e, t) {
	return new zr({
		check: "string_format",
		format: "includes",
		...L(t),
		includes: e
	});
}
// @__NO_SIDE_EFFECTS__
function Vo(e, t) {
	return new Br({
		check: "string_format",
		format: "starts_with",
		...L(t),
		prefix: e
	});
}
// @__NO_SIDE_EFFECTS__
function Ho(e, t) {
	return new Vr({
		check: "string_format",
		format: "ends_with",
		...L(t),
		suffix: e
	});
}
// @__NO_SIDE_EFFECTS__
function Uo(e) {
	return new Hr({
		check: "overwrite",
		tx: e
	});
}
// @__NO_SIDE_EFFECTS__
function Wo(e) {
	return /* @__PURE__ */ Uo((t) => t.normalize(e));
}
// @__NO_SIDE_EFFECTS__
function Go() {
	return /* @__PURE__ */ Uo((e) => e.trim());
}
// @__NO_SIDE_EFFECTS__
function Ko() {
	return /* @__PURE__ */ Uo((e) => e.toLowerCase());
}
// @__NO_SIDE_EFFECTS__
function qo() {
	return /* @__PURE__ */ Uo((e) => e.toUpperCase());
}
// @__NO_SIDE_EFFECTS__
function Jo() {
	return /* @__PURE__ */ Uo((e) => _t(e));
}
// @__NO_SIDE_EFFECTS__
function Yo(e, t, n) {
	return new e({
		type: "array",
		element: t,
		...L(n)
	});
}
// @__NO_SIDE_EFFECTS__
function Xo(e, t, n) {
	return new e({
		type: "custom",
		check: "custom",
		fn: t,
		...L(n)
	});
}
// @__NO_SIDE_EFFECTS__
function Zo(e, t) {
	let n = /* @__PURE__ */ Qo((t) => (t.addIssue = (e) => {
		if (typeof e == "string") t.issues.push(Xt(e, t.value, n._zod.def));
		else {
			let r = e;
			r.fatal && (r.continue = !1), r.code ??= "custom", "input" in r || (r.input = t.value), r.inst ??= n, r.continue ??= !n._zod.def.abort, t.issues.push(Xt(r));
		}
	}, e(t.value, t)), t);
	return n;
}
// @__NO_SIDE_EFFECTS__
function Qo(e, t) {
	let n = new Tr({
		check: "custom",
		...L(t)
	});
	return n._zod.check = e, n;
}
// node_modules/zod/v4/core/to-json-schema.js
function $o(e, ...t) {
	for (let n of t) for (let t of Reflect.ownKeys(n)) Object.prototype.propertyIsEnumerable.call(n, t) && ct(e, t, n[t]);
	return e;
}
function es(e) {
	let t = e?.target ?? "draft-2020-12";
	return t === "draft-4" && (t = "draft-04"), t === "draft-7" && (t = "draft-07"), {
		processors: e.processors ?? {},
		metadataRegistry: e?.metadata ?? Ja,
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
function ts(e, t, n, r, i) {
	let a = typeof t.unrepresentable == "function" ? t.unrepresentable({
		zodSchema: e,
		path: r.path,
		message: i
	}) : t.unrepresentable;
	if (a === "any") return !1;
	if (a === void 0 || a === "throw") throw Error(i);
	return Object.assign(n, a), !0;
}
function H(e, t, n = {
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
		a && (o.ref ||= a, H(a, t, r), t.seen.get(a).isParent = !0);
	}
	let c = t.metadataRegistry.get(e);
	return c && $o(o.schema, c), t.io === "input" && ds(e) && (delete o.schema.examples, delete o.schema.default), t.io === "input" && "_prefault" in o.schema && ((r = o.schema).default ?? (r.default = o.schema._prefault)), delete o.schema._prefault, t.seen.get(e).schema;
}
function ns(e) {
	return e.replace(/~/g, "~0").replace(/\//g, "~1");
}
function rs(e, t) {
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
				ref: `${i("__shared")}#/${r}/${ns(a)}`
			};
		}
		let i = `#/${r}/`;
		if (t[1] === n && !t[1].schema.id) return { ref: "#" };
		let a = t[1].schema.id ?? `__schema${e.counter++}`;
		return {
			defId: a,
			ref: i + ns(a)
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
function is(e) {
	let t = e.anyOf;
	if (!Array.isArray(t) || t.length === 0 || e.type !== void 0) return;
	let n = [];
	for (let e of t) {
		if (!e || typeof e != "object") return;
		is(e);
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
var as = /* @__PURE__ */ new Set([
	"type",
	"properties",
	"required",
	"additionalProperties"
]), os = ["oneOf", "anyOf"];
function ss(e) {
	let t = e.additionalProperties;
	return t === void 0 || t === !1 || typeof t != "object" || !t ? null : Object.keys(t).length ? t : null;
}
function cs(e) {
	let t = [];
	for (let n of e) {
		if (typeof n != "object" || n.type !== "object") return null;
		for (let e in n) if (!as.has(e)) return null;
		t.push(n);
	}
	let n = {}, r = /* @__PURE__ */ new Set();
	for (let e of t) {
		for (let r in e.properties) {
			if (Object.prototype.hasOwnProperty.call(n, r)) continue;
			let e = [];
			for (let n of t) {
				let t = n.properties?.[r] ?? ss(n);
				t != null && (e.some((e) => JSON.stringify(e) === JSON.stringify(t)) || e.push(t));
			}
			ct(n, r, e.length === 1 ? e[0] : cs(e) ?? { allOf: e });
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
			let t = ss(n);
			t && !e.some((e) => JSON.stringify(e) === JSON.stringify(t)) && e.push(t);
		}
		e.length === 1 ? i.additionalProperties = e[0] : e.length > 1 && (i.additionalProperties = { allOf: e });
	}
	return i;
}
function ls(e) {
	let t = e.allOf;
	if (!Array.isArray(t) || t.length < 2) return;
	for (let t of as) if (t in e) return;
	let n = t.filter((e) => os.some((t) => Array.isArray(e[t]))), r = null;
	if (!n.length) r = cs(t);
	else {
		let e = n[0], i = os.find((t) => Array.isArray(e[t]));
		if (Object.keys(e).length !== 1) return;
		let a = t.filter((t) => t !== e), o = e[i].map((e) => cs([...a, e]));
		if (o.some((e) => !e)) return;
		r = { [i]: o };
	}
	r && (delete e.allOf, $o(e, r));
}
function us(e, t) {
	let n = e.seen.get(t);
	if (!n) throw Error("Unprocessed schema. This is a bug in Zod.");
	let r = (t) => {
		let n = e.seen.get(t);
		if (n.ref === null) return;
		let i = n.def ?? n.schema, a = { ...i }, o = n.ref;
		if (n.ref = null, o) {
			r(o);
			let n = e.seen.get(o), s = n.schema;
			if (s.$ref && (e.target === "draft-07" || e.target === "draft-04" || e.target === "openapi-3.0") ? (i.allOf = i.allOf ?? [], i.allOf.push(s)) : $o(i, s), $o(i, a), t._zod.parent === o) for (let e in i) e !== "$ref" && e !== "allOf" && (e in a || delete i[e]);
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
		if (e.target !== "openapi-3.0") for (let t of e.seen.entries()) is(t[1].def ?? t[1].schema);
		for (let t of e.deferred) t();
		if (e.intersections.length) {
			let t = /* @__PURE__ */ new Map();
			for (let n of e.seen.values()) for (let e of [n.schema, n.def]) {
				let n = e?.allOf;
				if (!Array.isArray(n)) continue;
				let r = t.get(n);
				r ? r.push(e) : t.set(n, [e]);
			}
			for (let n of e.intersections) for (let e of t.get(n) ?? []) ls(e);
		}
	}
	let i = {};
	if (e.target === "draft-2020-12" ? i.$schema = "https://json-schema.org/draft/2020-12/schema" : e.target === "draft-07" ? i.$schema = "http://json-schema.org/draft-07/schema#" : e.target === "draft-04" ? i.$schema = "http://json-schema.org/draft-04/schema#" : e.target, e.external?.uri) {
		let n = e.external.registry.get(t)?.id;
		if (!n) throw Error("Schema is missing an `id` property");
		i.$id = e.external.uri(n);
	}
	$o(i, n.defId ? n.schema : n.def ?? n.schema);
	let a = e.metadataRegistry.get(t)?.id;
	a !== void 0 && i.id === a && delete i.id;
	let o = e.external?.defs ?? {};
	if (!e.external || e.sharedEmitDoneFor !== e.external) for (let t of e.seen.entries()) {
		let e = t[1];
		e.def && e.defId && (e.def.id === e.defId && delete e.def.id, ct(o, e.defId, e.def));
	}
	e.external && (e.sharedEmitDoneFor = e.external), e.external || Object.keys(o).length > 0 && (e.target === "draft-2020-12" ? i.$defs = o : i.definitions = o);
	try {
		let n = JSON.parse(JSON.stringify(i));
		return Object.defineProperty(n, "~standard", {
			value: {
				...t["~standard"],
				jsonSchema: {
					input: ps(t, "input", e.processors),
					output: ps(t, "output", e.processors)
				}
			},
			enumerable: !1,
			writable: !1
		}), n;
	} catch {
		throw Error("Error converting schema to JSON.");
	}
}
function ds(e, t) {
	let n = t ?? { seen: /* @__PURE__ */ new Set() };
	if (n.seen.has(e)) return !1;
	n.seen.add(e);
	let r = e._zod.def;
	if (r.type === "transform") return !0;
	if (r.type === "array") return ds(r.element, n);
	if (r.type === "set") return ds(r.valueType, n);
	if (r.type === "lazy") return ds(r.getter(), n);
	if (r.type === "promise" || r.type === "optional" || r.type === "nonoptional" || r.type === "nullable" || r.type === "readonly" || r.type === "default" || r.type === "prefault" || r.type === "catch") return ds(r.innerType, n);
	if (r.type === "intersection") return ds(r.left, n) || ds(r.right, n);
	if (r.type === "record" || r.type === "map") return ds(r.keyType, n) || ds(r.valueType, n);
	if (r.type === "pipe") return e._zod.traits.has("$ZodCodec") ? !0 : ds(r.in, n) || ds(r.out, n);
	if (r.type === "object") {
		for (let e in r.shape) if (ds(r.shape[e], n)) return !0;
		return !1;
	}
	if (r.type === "union") {
		for (let e of r.options) if (ds(e, n)) return !0;
		return !1;
	}
	if (r.type === "tuple") {
		for (let e of r.items) if (ds(e, n)) return !0;
		return !!(r.rest && ds(r.rest, n));
	}
	return !1;
}
var fs = (e, t = {}) => (n) => {
	let r = es({
		...n,
		processors: t
	});
	return H(e, r), rs(r, e), us(r, e);
}, ps = (e, t, n = {}) => (r) => {
	let { libraryOptions: i, target: a } = r ?? {}, o = es({
		...i ?? {},
		target: a,
		io: t,
		processors: n
	});
	return H(e, o), rs(o, e), us(o, e);
}, ms = (e, t, n) => {
	(e[t] === void 0 || n > e[t]) && (e[t] = n);
}, hs = (e, t, n) => {
	(e[t] === void 0 || n < e[t]) && (e[t] = n);
}, gs = (e, t) => {
	ms(e, "minimum", t), hs(e, "maximum", t);
}, _s = (e, t) => {
	e.multipleOf ??= [], e.multipleOf.includes(t) || e.multipleOf.push(t);
}, vs = (e, t) => {
	e.patterns ??= /* @__PURE__ */ new Set(), e.patterns.add(t);
}, ys = (e, t) => {
	e.mime = e.mime ? e.mime.filter((e) => t.includes(e)) : [...t];
}, bs = (e, t) => {
	e.format = t, t.includes("int") && (e.isInt = !0);
}, xs = (e, t) => ms(e, "minimum", t.minimum), Ss = (e, t) => hs(e, "maximum", t.maximum), Cs = (e) => (t, n) => {
	bs(t, n.format);
	let [r, i] = e[n.format];
	ms(t, "minimum", r), hs(t, "maximum", i);
}, ws = {
	greater_than: (e, t) => ms(e, t.inclusive ? "minimum" : "exclusiveMinimum", t.value),
	less_than: (e, t) => hs(e, t.inclusive ? "maximum" : "exclusiveMaximum", t.value),
	multiple_of: (e, t) => _s(e, t.value),
	number_format: Cs(Ot),
	bigint_format: Cs(kt),
	min_length: xs,
	max_length: Ss,
	length_equals: (e, t) => gs(e, t.length),
	min_size: xs,
	max_size: Ss,
	size_equals: (e, t) => gs(e, t.size),
	string_format: (e, t) => {
		bs(e, t.format), t.pattern && vs(e, t.pattern), (t.format === "base64" || t.format === "base64url") && (e.contentEncoding = t.format), (t.local || t.precision === -1) && (e.laxFormat = !0);
	},
	mime_type: (e, t) => ys(e, t.mime)
};
function Ts(e) {
	let t = {}, n = e._zod.def, r = e._zod.traits.has("$ZodCheck") ? [e, ...n.checks ?? []] : n.checks ?? [];
	for (let e of r) ws[e._zod.def.check]?.(t, e._zod.def);
	let i = e._zod.bag;
	i.minimum !== void 0 && ms(t, "minimum", i.minimum), i.exclusiveMinimum !== void 0 && ms(t, "exclusiveMinimum", i.exclusiveMinimum), i.maximum !== void 0 && hs(t, "maximum", i.maximum), i.exclusiveMaximum !== void 0 && hs(t, "exclusiveMaximum", i.exclusiveMaximum), i.multipleOf !== void 0 && _s(t, i.multipleOf), i.format !== void 0 && (t.format ??= i.format, i.format.includes("int") && (t.isInt = !0)), i.mime && ys(t, i.mime);
	for (let e of i.patterns ?? []) vs(t, e);
	return t;
}
var Es = {
	guid: "uuid",
	url: "uri",
	datetime: "date-time",
	json_string: "json-string",
	regex: ""
}, Ds = /* @__PURE__ */ new Map([[Ti, lr], [Di, ur]]), Os = (e) => Ds.get(e) ?? e, ks = (e, t, n, r) => {
	let i = n;
	i.type = "string";
	let { minimum: a, maximum: o, format: s, patterns: c, contentEncoding: l, laxFormat: u } = Ts(e);
	if (typeof a == "number" && (i.minLength = a), typeof o == "number" && (i.maxLength = o), s && (i.format = Es[s] ?? s, i.format === "" && delete i.format, (s === "time" || u) && delete i.format), l && (i.contentEncoding = l), c && c.size > 0) {
		let e = [...c].map(Os);
		e.length === 1 ? i.pattern = e[0].source : e.length > 1 && (i.allOf = [...e.map((e) => ({
			...t.target === "draft-07" || t.target === "draft-04" || t.target === "openapi-3.0" ? { type: "string" } : {},
			pattern: e.source
		}))]);
	}
}, As = (e, t, n, r) => {
	let i = n, { minimum: a, maximum: o, multipleOf: s, exclusiveMaximum: c, exclusiveMinimum: l, isInt: u } = Ts(e);
	i.type = u ? "integer" : "number";
	let d = typeof l == "number" && l >= (a ?? -Infinity), f = typeof c == "number" && c <= (o ?? Infinity), p = t.target === "draft-04" || t.target === "openapi-3.0";
	if (d ? p ? (i.minimum = l, i.exclusiveMinimum = !0) : i.exclusiveMinimum = l : typeof a == "number" && (i.minimum = a), f ? p ? (i.maximum = c, i.exclusiveMaximum = !0) : i.exclusiveMaximum = c : typeof o == "number" && (i.maximum = o), s) {
		let n = /* @__PURE__ */ new Set();
		for (let a of s) Number.isFinite(a) && a !== 0 ? n.add(Math.abs(a)) : ts(e, t, i, r, `A multipleOf divisor of ${a} cannot be represented in JSON Schema`);
		let [a, ...o] = n;
		a !== void 0 && (i.multipleOf = a), o.length && (i.allOf = [...i.allOf ?? [], ...o.map((e) => ({ multipleOf: e }))]);
	}
}, js = (e, t, n, r) => {
	n.type = "boolean";
}, Ms = (e, t, n, r) => {
	n.not = {};
}, Ns = (e, t, n, r) => {
	let i = e._zod.def, a = et(i.entries);
	a.length === 0 ? n.not = {} : (a.every((e) => typeof e == "number") && (n.type = "number"), a.every((e) => typeof e == "string") && (n.type = "string"), n.enum = a);
}, Ps = (e, t, n, r) => {
	let i = e._zod.def;
	if (i.values.length === 0) {
		n.not = {};
		return;
	}
	let a = [];
	for (let o of i.values) if (o === void 0) {
		if (ts(e, t, n, r, "Literal `undefined` cannot be represented in JSON Schema")) return;
	} else if (typeof o == "bigint") {
		if (ts(e, t, n, r, "BigInt literals cannot be represented in JSON Schema")) return;
		a.push(Number(o));
	} else a.push(o);
	if (a.length !== 0) {
		if (a.length === 1) {
			let e = a[0];
			n.type = e === null ? "null" : typeof e, t.target === "draft-04" || t.target === "openapi-3.0" ? n.enum = [e] : n.const = e;
		} else a.every((e) => typeof e == "number") && (n.type = "number"), a.every((e) => typeof e == "string") && (n.type = "string"), a.every((e) => typeof e == "boolean") && (n.type = "boolean"), a.every((e) => e === null) && (n.type = "null"), n.enum = a;
	}
}, Fs = (e, t, n, r) => {
	ts(e, t, n, r, "Custom types cannot be represented in JSON Schema");
}, Is = (e, t, n, r) => {
	ts(e, t, n, r, "Transforms cannot be represented in JSON Schema");
}, Ls = (e, t, n, r) => {
	let i = n, a = e._zod.def, { minimum: o, maximum: s } = Ts(e);
	typeof o == "number" && (i.minItems = o), typeof s == "number" && (i.maxItems = s), i.type = "array", i.items = H(a.element, t, {
		...r,
		path: [...r.path, "items"]
	});
};
function Rs(e) {
	let t = e._zod.def;
	return t.type === "pipe" && t.in._zod.traits.has("$ZodTransform") ? Rs(t.out) : t.type === "catch" ? Rs(t.innerType) : e._zod.optin;
}
var zs = (e, t, n, r) => {
	let i = n, a = e._zod.def, o = a.shape;
	if (Object.getOwnPropertySymbols(o).length && ts(e, t, i, r, "Symbol keys cannot be represented in JSON Schema")) return;
	i.type = "object", i.properties = {};
	for (let e in o) ct(i.properties, e, H(o[e], t, {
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
		(t.io === "input" ? Rs(n) === void 0 : n._zod.optout === void 0) && s.push(e);
	}
	s.length > 0 && (i.required = s), a.catchall?._zod.def.type === "never" ? i.additionalProperties = !1 : a.catchall ? a.catchall && (i.additionalProperties = H(a.catchall, t, {
		...r,
		path: [...r.path, "additionalProperties"]
	})) : t.io === "output" && (i.additionalProperties = !1);
}, Bs = (e, t, n, r) => {
	let i = e._zod.def, a = i.inclusive === !1, o = i.options.map((e, n) => H(e, t, {
		...r,
		path: [
			...r.path,
			a ? "oneOf" : "anyOf",
			n
		]
	}));
	a ? n.oneOf = o : n.anyOf = o;
}, Vs = (e, t, n, r) => {
	let i = e._zod.def, a = H(i.left, t, {
		...r,
		path: [
			...r.path,
			"allOf",
			0
		]
	}), o = H(i.right, t, {
		...r,
		path: [
			...r.path,
			"allOf",
			1
		]
	}), s = (e) => "allOf" in e && Object.keys(e).length === 1, c = [...s(a) ? a.allOf : [a], ...s(o) ? o.allOf : [o]];
	n.allOf = c, t.intersections.push(c);
}, Hs = (e, t, n, r) => {
	let i = n, a = e._zod.def;
	i.type = "array";
	let o = t.target === "draft-2020-12" ? "prefixItems" : "items", s = t.target === "draft-2020-12" || t.target === "openapi-3.0" ? "items" : "additionalItems", c = a.items.map((e, n) => H(e, t, {
		...r,
		path: [
			...r.path,
			o,
			n
		]
	})), l = a.rest ? H(a.rest, t, {
		...r,
		path: [
			...r.path,
			s,
			...t.target === "openapi-3.0" ? [a.items.length] : []
		]
	}) : null, u = a.items.length;
	for (; u > 0;) {
		let e = a.items[u - 1];
		if (!(t.io === "input" ? Rs(e) !== void 0 : e._zod.optout === "optional")) break;
		u--;
	}
	let d = a.items.length, f = !a.rest;
	t.target === "draft-2020-12" ? (i.prefixItems = c, f ? i.items = !1 : l && (i.items = l), u > 0 && (i.minItems = u), f && (i.maxItems = d)) : t.target === "openapi-3.0" ? (i.items = { anyOf: c }, l && i.items.anyOf.push(l), u > 0 && (i.minItems = u), f && (i.maxItems = d)) : (i.items = c, f ? i.additionalItems = !1 : l && (i.additionalItems = l), u > 0 && (i.minItems = u), f && (i.maxItems = d));
	let { minimum: p, maximum: m } = Ts(e);
	typeof p == "number" && (i.minItems = p), typeof m == "number" && (i.maxItems = m);
};
function Us(e, t, n) {
	if (t.$ref) {
		if (n.has(t)) return t;
		n.add(t);
		let r = e.get(t)?.def;
		if (!r) return t;
		let i = Us(e, r, n);
		return i === r ? t : i;
	}
	for (let r of ["anyOf", "oneOf"]) {
		let i = t[r];
		if (!Array.isArray(i)) continue;
		let a = i.map((t) => Us(e, t, n));
		a.some((e, t) => e !== i[t]) && (t = {
			...t,
			[r]: a
		});
	}
	let r = Array.isArray(t.type) ? t.type : [t.type], i = !r.includes("string") && r.some((e) => e === "number" || e === "integer"), a = t.enum ?? (t.const === void 0 ? void 0 : [t.const]);
	if (!i && !a?.some((e) => typeof e == "number")) return t;
	let { minimum: o, maximum: s, exclusiveMinimum: c, exclusiveMaximum: l, multipleOf: u, format: d, id: f, ...p } = t;
	return p.enum ? p.enum = p.enum.map((e) => typeof e == "number" ? String(e) : e) : typeof p.const == "number" && (p.const = String(p.const)), i && (p.type = "string", a || (p.pattern = (r.includes("number") ? xr : br).source)), p;
}
var Ws = /* @__PURE__ */ new WeakMap();
function Gs(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e.seen.values()) n.def && !t.has(n.schema) && t.set(n.schema, n);
	let n = /* @__PURE__ */ new Map();
	for (let r of Ws.get(e) ?? []) {
		let i = e.seen.get(r), a = (i?.def ?? i?.schema)?.propertyNames;
		if (!a || a === !0 || n.has(a)) continue;
		let o = Us(t, a, /* @__PURE__ */ new Set());
		o !== a && n.set(a, o);
	}
	if (n.size) for (let t of e.seen.values()) for (let e of [t.schema, t.def]) {
		let t = e && n.get(e.propertyNames);
		t && (e.propertyNames = t);
	}
}
var Ks = (e, t, n, r) => {
	let i = n, a = e._zod.def;
	i.type = "object";
	let o = a.keyType, s = Ts(o).patterns;
	if (a.mode === "loose" && s && s.size > 0) {
		let e = H(a.valueType, t, {
			...r,
			path: [
				...r.path,
				"patternProperties",
				"*"
			]
		});
		i.patternProperties = {};
		for (let t of s) ct(i.patternProperties, Os(t).source, e);
	} else {
		if (t.target === "draft-07" || t.target === "draft-2020-12") {
			i.propertyNames = H(a.keyType, t, {
				...r,
				path: [...r.path, "propertyNames"]
			});
			let n = Ws.get(t);
			n || (n = [], Ws.set(t, n), t.deferred.push(() => Gs(t))), n.push(e);
		}
		i.additionalProperties = H(a.valueType, t, {
			...r,
			path: [...r.path, "additionalProperties"]
		});
	}
	let c = o._zod.values, l = t.io === "input" && Rs(a.valueType) !== void 0;
	if (c && !a.partial && !l) {
		let e = [...c].filter((e) => typeof e == "string" || typeof e == "number");
		e.length > 0 && (i.required = e.map(String));
	}
}, qs = (e, t, n, r) => {
	let i = e._zod.def, a = H(i.innerType, t, r), o = t.seen.get(e);
	t.target === "openapi-3.0" ? (o.ref = i.innerType, n.nullable = !0) : n.anyOf = [a, { type: "null" }];
}, Js = (e, t, n, r) => {
	let i = e._zod.def;
	H(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
}, Ys = Symbol();
function Xs(e, t, n, r, i) {
	let a = !1, o = JSON.stringify(e, (e, t) => typeof t == "bigint" ? (a = !0, null) : t);
	return a ? (ts(t, n, r, i, "BigInt defaults cannot be represented in JSON Schema"), Ys) : JSON.parse(o);
}
var Zs = (e, t, n, r) => {
	let i = e._zod.def;
	H(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
	let o = Xs(i.defaultValue, e, t, n, r);
	o !== Ys && (n.default = o);
}, Qs = (e, t, n, r) => {
	let i = e._zod.def;
	H(i.innerType, t, r);
	let a = t.seen.get(e);
	if (a.ref = i.innerType, t.io !== "input") return;
	let o = Xs(i.defaultValue, e, t, n, r);
	o !== Ys && (n._prefault = o);
}, $s = (e, t, n, r) => {
	let i = e._zod.def;
	H(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
	let o;
	try {
		o = i.catchValue(void 0);
	} catch {
		ts(e, t, n, r, "Dynamic catch values are not supported in JSON Schema");
		return;
	}
	n.default = o;
}, ec = (e, t, n, r) => {
	let i = e._zod.def, a = i.in._zod.traits.has("$ZodTransform"), o = t.io === "input" ? a ? i.out : i.in : i.out;
	H(o, t, r);
	let s = t.seen.get(e);
	s.ref = o;
}, tc = (e, t, n, r) => {
	let i = e._zod.def;
	H(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType, n.readOnly = !0;
}, nc = (e, t, n, r) => {
	let i = e._zod.def;
	H(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
}, rc = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
function ic(e, t, n) {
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
var ac = /*@__PURE__*/ z("ZodError", (e, t) => {
	Cn.init(e, t), e.name = "ZodError";
	let n = Object.getPrototypeOf(e);
	rc.has(n) || (rc.add(n), ic(n, "format", (e) => (t) => En(e, t)), ic(n, "flatten", (e) => (t) => Tn(e, t)), ic(n, "addIssue", (e) => (t) => {
		e.issues.push(t), e.message = JSON.stringify(e.issues, nt, 2);
	}), ic(n, "addIssues", (e) => (t) => {
		e.issues.push(...t), e.message = JSON.stringify(e.issues, nt, 2);
	}), Object.defineProperty(n, "isEmpty", {
		configurable: !0,
		enumerable: !1,
		get() {
			return this.issues.length === 0;
		}
	}));
}, void 0, { Parent: Error }), oc = /* @__PURE__ */ On(ac), sc = /* @__PURE__ */ kn(ac), cc = /* @__PURE__ */ An(ac), lc = /* @__PURE__ */ Mn(ac), uc = /* @__PURE__ */ Rn(ac), dc = /* @__PURE__ */ zn(ac), fc = /* @__PURE__ */ Bn(ac), pc = /* @__PURE__ */ Vn(ac), mc = /* @__PURE__ */ Hn(ac), hc = /* @__PURE__ */ Un(ac), gc = /* @__PURE__ */ Wn(ac), _c = /* @__PURE__ */ Gn(ac);
// node_modules/zod/v4/classic/schemas.js
function vc() {
	gn.localeError || _n(Wa());
}
function yc() {
	gn.memoizer || _n({ memoizer: Va() });
}
var U = /*@__PURE__*/ z("ZodType", (e, t) => (vc(), B.init(e, t), e.def = t, e.type = t.type, e), {
	check(...e) {
		let t = this.def;
		return this.clone(ht(t, { checks: [...t.checks ?? [], ...e.map((e) => typeof e == "function" ? { _zod: {
			check: e,
			def: { check: "custom" },
			onattach: []
		} } : e)] }), { parent: !0 });
	},
	with(...e) {
		return this.check(...e);
	},
	clone(e, t) {
		return Tt(this, e, t);
	},
	brand() {
		return this;
	},
	register(e, t) {
		return e.add(this, t), this;
	},
	refine(e, t) {
		return this.check(Rl(e, t));
	},
	superRefine(e, t) {
		return this.check(zl(e, t));
	},
	overwrite(e) {
		return this.check(/* @__PURE__ */ Uo(e));
	},
	optional() {
		return bl(this);
	},
	exactOptional() {
		return Sl(this);
	},
	nullable() {
		return wl(this);
	},
	nullish() {
		return bl(wl(this));
	},
	nonoptional(e) {
		return Al(this, e);
	},
	array() {
		return q(this);
	},
	or(e) {
		return al([this, e]);
	},
	and(e) {
		return ll(this, e);
	},
	transform(e) {
		return Pl(this, vl(e));
	},
	default(e) {
		return El(this, e);
	},
	prefault(e) {
		return Ol(this, e);
	},
	catch(e) {
		return Ml(this, e);
	},
	pipe(e) {
		return Pl(this, e);
	},
	readonly() {
		return Il(this);
	},
	describe(e) {
		let t = this.clone();
		return Ja.add(t, { description: e }), t;
	},
	meta(...e) {
		if (e.length === 0) return Ja.get(this);
		let t = this.clone();
		return Ja.add(t, e[0]), t;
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
		return $t(this, "~standard", {
			...qr(this),
			jsonSchema: {
				input: ps(this, "input"),
				output: ps(this, "output")
			}
		});
	},
	set "~standard"(e) {
		Qt(this, "~standard", e);
	},
	parse: function e(t, n) {
		return oc(this, t, n, { callee: e });
	},
	parseAsync: async function e(t, n) {
		return await sc(this, t, n, { callee: e });
	},
	safeParse(e, t) {
		return cc(this, e, t);
	},
	async safeParseAsync(e, t) {
		return lc(this, e, t);
	},
	get spa() {
		return this?.safeParseAsync;
	},
	set spa(e) {
		Qt(this, "spa", e);
	},
	validate(e, t) {
		return Fn(this, e, t);
	},
	validateAsync(e, t) {
		return Ln(this, e, t);
	},
	encode: function e(t, n) {
		return uc(this, t, n, { callee: e });
	},
	decode: function e(t, n) {
		return dc(this, t, n, { callee: e });
	},
	encodeAsync: async function e(t, n) {
		return await fc(this, t, n, { callee: e });
	},
	decodeAsync: async function e(t, n) {
		return await pc(this, t, n, { callee: e });
	},
	safeEncode(e, t) {
		return mc(this, e, t);
	},
	safeDecode(e, t) {
		return hc(this, e, t);
	},
	async safeEncodeAsync(e, t) {
		return gc(this, e, t);
	},
	async safeDecodeAsync(e, t) {
		return _c(this, e, t);
	},
	toJSONSchema(e) {
		return fs(this, {})(e);
	},
	get description() {
		return Ja.get(this)?.description;
	},
	get _def() {
		return this._zod.def;
	}
}), bc = /*@__PURE__*/ z("_ZodString", (e, t) => {
	Jr.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => ks(e, t, n, r);
}, /*@__PURE__*/ en({
	format: (e) => Ts(e).format ?? null,
	minLength: (e) => Ts(e).minimum ?? null,
	maxLength: (e) => Ts(e).maximum ?? null
}, {
	regex(...e) {
		return this.check(/* @__PURE__ */ Lo(...e));
	},
	includes(...e) {
		return this.check(/* @__PURE__ */ Bo(...e));
	},
	startsWith(...e) {
		return this.check(/* @__PURE__ */ Vo(...e));
	},
	endsWith(...e) {
		return this.check(/* @__PURE__ */ Ho(...e));
	},
	min(...e) {
		return this.check(/* @__PURE__ */ Fo(...e));
	},
	max(...e) {
		return this.check(/* @__PURE__ */ Po(...e));
	},
	length(...e) {
		return this.check(/* @__PURE__ */ Io(...e));
	},
	nonempty(...e) {
		return this.check(/* @__PURE__ */ Fo(1, ...e));
	},
	lowercase(e) {
		return this.check(/* @__PURE__ */ Ro(e));
	},
	uppercase(e) {
		return this.check(/* @__PURE__ */ zo(e));
	},
	trim() {
		return this.check(/* @__PURE__ */ Go());
	},
	normalize(...e) {
		return this.check(/* @__PURE__ */ Wo(...e));
	},
	toLowerCase() {
		return this.check(/* @__PURE__ */ Ko());
	},
	toUpperCase() {
		return this.check(/* @__PURE__ */ qo());
	},
	slugify() {
		return this.check(/* @__PURE__ */ Jo());
	}
})), xc = /*@__PURE__*/ z("ZodString", (e, t) => {
	Jr.init(e, t), bc.init(e, t);
}, {
	email(e) {
		return this.check(/* @__PURE__ */ Za(Ec, e));
	},
	url(e) {
		return this.check(/* @__PURE__ */ ro(kc, e));
	},
	jwt(e) {
		return this.check(/* @__PURE__ */ yo(Wc, e));
	},
	emoji(e) {
		return this.check(/* @__PURE__ */ io(Ac, e));
	},
	guid(e) {
		return this.check(/* @__PURE__ */ Qa(Dc, e));
	},
	uuid(e) {
		return this.check(/* @__PURE__ */ $a(Oc, e));
	},
	uuidv4(e) {
		return this.check(/* @__PURE__ */ eo(Oc, e));
	},
	uuidv6(e) {
		return this.check(/* @__PURE__ */ to(Oc, e));
	},
	uuidv7(e) {
		return this.check(/* @__PURE__ */ no(Oc, e));
	},
	nanoid(e) {
		return this.check(/* @__PURE__ */ ao(jc, e));
	},
	cuid(e) {
		return this.check(/* @__PURE__ */ oo(Mc, e));
	},
	cuid2(e) {
		return this.check(/* @__PURE__ */ so(Nc, e));
	},
	ulid(e) {
		return this.check(/* @__PURE__ */ co(Pc, e));
	},
	base64(e) {
		return this.check(/* @__PURE__ */ go(Vc, e));
	},
	base64url(e) {
		return this.check(/* @__PURE__ */ _o(Hc, e));
	},
	xid(e) {
		return this.check(/* @__PURE__ */ lo(Fc, e));
	},
	ksuid(e) {
		return this.check(/* @__PURE__ */ uo(Ic, e));
	},
	ipv4(e) {
		return this.check(/* @__PURE__ */ fo(Lc, e));
	},
	ipv6(e) {
		return this.check(/* @__PURE__ */ po(Rc, e));
	},
	cidrv4(e) {
		return this.check(/* @__PURE__ */ mo(zc, e));
	},
	cidrv6(e) {
		return this.check(/* @__PURE__ */ ho(Bc, e));
	},
	e164(e) {
		return this.check(/* @__PURE__ */ vo(Uc, e));
	},
	datetime(e) {
		return this.check(/* @__PURE__ */ bo(Sc, e));
	},
	date(e) {
		return this.check(/* @__PURE__ */ xo(Cc, e));
	},
	time(e) {
		return this.check(/* @__PURE__ */ So(wc, e));
	},
	duration(e) {
		return this.check(/* @__PURE__ */ Co(Tc, e));
	}
});
function W(e) {
	return /* @__PURE__ */ Xa(xc, e);
}
var G = /*@__PURE__*/ z("ZodStringFormat", (e, t) => {
	V.init(e, t), bc.init(e, t);
}), Sc = /*@__PURE__*/ z("ZodISODateTime", (e, t) => {
	pi.init(e, t), G.init(e, t);
}), Cc = /*@__PURE__*/ z("ZodISODate", (e, t) => {
	mi.init(e, t), G.init(e, t);
}), wc = /*@__PURE__*/ z("ZodISOTime", (e, t) => {
	hi.init(e, t), G.init(e, t);
}), Tc = /*@__PURE__*/ z("ZodISODuration", (e, t) => {
	gi.init(e, t), G.init(e, t);
}), Ec = /*@__PURE__*/ z("ZodEmail", (e, t) => {
	Zr.init(e, t), G.init(e, t);
}), Dc = /*@__PURE__*/ z("ZodGUID", (e, t) => {
	Yr.init(e, t), G.init(e, t);
}), Oc = /*@__PURE__*/ z("ZodUUID", (e, t) => {
	Xr.init(e, t), G.init(e, t);
}), kc = /*@__PURE__*/ z("ZodURL", (e, t) => {
	ai.init(e, t), G.init(e, t);
}), Ac = /*@__PURE__*/ z("ZodEmoji", (e, t) => {
	oi.init(e, t), G.init(e, t);
}), jc = /*@__PURE__*/ z("ZodNanoID", (e, t) => {
	si.init(e, t), G.init(e, t);
}), Mc = /*@__PURE__*/ z("ZodCUID", (e, t) => {
	ci.init(e, t), G.init(e, t);
}), Nc = /*@__PURE__*/ z("ZodCUID2", (e, t) => {
	li.init(e, t), G.init(e, t);
}), Pc = /*@__PURE__*/ z("ZodULID", (e, t) => {
	ui.init(e, t), G.init(e, t);
}), Fc = /*@__PURE__*/ z("ZodXID", (e, t) => {
	di.init(e, t), G.init(e, t);
}), Ic = /*@__PURE__*/ z("ZodKSUID", (e, t) => {
	fi.init(e, t), G.init(e, t);
}), Lc = /*@__PURE__*/ z("ZodIPv4", (e, t) => {
	_i.init(e, t), G.init(e, t);
}), Rc = /*@__PURE__*/ z("ZodIPv6", (e, t) => {
	bi.init(e, t), G.init(e, t);
}), zc = /*@__PURE__*/ z("ZodCIDRv4", (e, t) => {
	xi.init(e, t), G.init(e, t);
}), Bc = /*@__PURE__*/ z("ZodCIDRv6", (e, t) => {
	Ci.init(e, t), G.init(e, t);
}), Vc = /*@__PURE__*/ z("ZodBase64", (e, t) => {
	Ei.init(e, t), G.init(e, t);
}), Hc = /*@__PURE__*/ z("ZodBase64URL", (e, t) => {
	ki.init(e, t), G.init(e, t);
}), Uc = /*@__PURE__*/ z("ZodE164", (e, t) => {
	Ai.init(e, t), G.init(e, t);
}), Wc = /*@__PURE__*/ z("ZodJWT", (e, t) => {
	Mi.init(e, t), G.init(e, t);
}), Gc = /*@__PURE__*/ z("ZodNumber", (e, t) => {
	Ni.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => As(e, t, n, r), e.isFinite = !0;
}, /*@__PURE__*/ en({
	minValue: (e) => {
		let { minimum: t, exclusiveMinimum: n } = Ts(e);
		return Math.max(t ?? -Infinity, n ?? -Infinity);
	},
	maxValue: (e) => {
		let { maximum: t, exclusiveMaximum: n } = Ts(e);
		return Math.min(t ?? Infinity, n ?? Infinity);
	},
	isInt: (e) => {
		let { isInt: t, multipleOf: n } = Ts(e);
		return !!t || !!n?.some(Number.isSafeInteger);
	},
	format: (e) => Ts(e).format ?? null
}, {
	gt(e, t) {
		return this.check(/* @__PURE__ */ jo(e, t));
	},
	gte(e, t) {
		return this.check(/* @__PURE__ */ Mo(e, t));
	},
	min(e, t) {
		return this.check(/* @__PURE__ */ Mo(e, t));
	},
	lt(e, t) {
		return this.check(/* @__PURE__ */ ko(e, t));
	},
	lte(e, t) {
		return this.check(/* @__PURE__ */ Ao(e, t));
	},
	max(e, t) {
		return this.check(/* @__PURE__ */ Ao(e, t));
	},
	int(e) {
		return this.check(qc(e));
	},
	safe(e) {
		return this.check(qc(e));
	},
	positive(e) {
		return this.check(/* @__PURE__ */ jo(0, e));
	},
	nonnegative(e) {
		return this.check(/* @__PURE__ */ Mo(0, e));
	},
	negative(e) {
		return this.check(/* @__PURE__ */ ko(0, e));
	},
	nonpositive(e) {
		return this.check(/* @__PURE__ */ Ao(0, e));
	},
	multipleOf(e, t) {
		return this.check(/* @__PURE__ */ No(e, t));
	},
	step(e, t) {
		return this.check(/* @__PURE__ */ No(e, t));
	},
	finite() {
		return this;
	}
}));
function K(e) {
	return /* @__PURE__ */ wo(Gc, e);
}
var Kc = /*@__PURE__*/ z("ZodNumberFormat", (e, t) => {
	Pi.init(e, t), Gc.init(e, t);
});
function qc(e) {
	return /* @__PURE__ */ To(Kc, e);
}
var Jc = /*@__PURE__*/ z("ZodBoolean", (e, t) => {
	Fi.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => js(e, t, n, r);
});
function Yc(e) {
	return /* @__PURE__ */ Eo(Jc, e);
}
var Xc = /*@__PURE__*/ z("ZodUnknown", (e, t) => {
	Ii.init(e, t), U.init(e, t), e._zod.processJSONSchema = (e, t, n) => void 0;
});
function Zc() {
	return /* @__PURE__ */ Do(Xc);
}
var Qc = /*@__PURE__*/ z("ZodNever", (e, t) => {
	Li.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ms(e, t, n, r);
});
function $c(e) {
	return /* @__PURE__ */ Oo(Qc, e);
}
var el = /*@__PURE__*/ z("ZodArray", (e, t) => {
	yc(), Vi.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ls(e, t, n, r), e.element = t.element;
}, {
	min(e, t) {
		return this.check(/* @__PURE__ */ Fo(e, t));
	},
	nonempty(e) {
		return this.check(/* @__PURE__ */ Fo(1, e));
	},
	max(e, t) {
		return this.check(/* @__PURE__ */ Po(e, t));
	},
	length(e, t) {
		return this.check(/* @__PURE__ */ Io(e, t));
	},
	unwrap() {
		return this.element;
	}
});
function q(e, t) {
	return /* @__PURE__ */ Yo(el, e, t);
}
var tl = /*@__PURE__*/ z("ZodObject", (e, t) => {
	yc(), qi.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => zs(e, t, n, r), sn(e, "shape", (e) => e._zod.def.shape, !1);
}, {
	keyof() {
		return hl(Object.keys(this._zod.def.shape));
	},
	catchall(e) {
		return this.clone(ht(this._zod.def, { catchall: e }));
	},
	passthrough() {
		return this.clone(ht(this._zod.def, { catchall: Zc() }));
	},
	loose() {
		return this.clone(ht(this._zod.def, { catchall: Zc() }));
	},
	strict() {
		return this.clone(ht(this._zod.def, { catchall: $c() }));
	},
	strip() {
		return this.clone(ht(this._zod.def, { catchall: void 0 }));
	},
	extend(e) {
		return Nt(this, e);
	},
	safeExtend(e) {
		return Ft(this, e);
	},
	merge(e) {
		return It(this, e);
	},
	pick(e) {
		return At(this, e);
	},
	omit(e) {
		return Mt(this, e);
	},
	partial(...e) {
		return Lt(yl, this, e[0]);
	},
	exactPartial(...e) {
		return Lt(xl, this, e[0], "exactPartial");
	},
	required(...e) {
		return Rt(kl, this, e[0]);
	}
});
function nl(e, t) {
	return new tl({
		type: "object",
		shape: e ?? {},
		...L(t)
	});
}
function J(e, t) {
	return new tl({
		type: "object",
		shape: e,
		catchall: $c(),
		...L(t)
	});
}
function rl(e, t) {
	return new tl({
		type: "object",
		shape: e,
		catchall: Zc(),
		...L(t)
	});
}
var il = /*@__PURE__*/ z("ZodUnion", (e, t) => {
	Yi.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => Bs(e, t, n, r), e.options = t.options;
});
function al(e, t) {
	return new il({
		type: "union",
		options: e,
		...L(t)
	});
}
var ol = /*@__PURE__*/ z("ZodDiscriminatedUnion", (e, t) => {
	il.init(e, t), Zi.init(e, t);
});
function sl(e, t, n) {
	return new ol({
		type: "union",
		options: t,
		discriminator: e,
		...L(n)
	});
}
var cl = /*@__PURE__*/ z("ZodIntersection", (e, t) => {
	Qi.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => Vs(e, t, n, r);
});
function ll(e, t) {
	return new cl({
		type: "intersection",
		left: e,
		right: t
	});
}
var ul = /*@__PURE__*/ z("ZodTuple", (e, t) => {
	yc(), ta.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => Hs(e, t, n, r);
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
			items: e.items.map((e) => new yl({
				type: "optional",
				innerType: e
			}))
		});
	}
});
function dl(e, t, n) {
	let r = t instanceof B;
	return new ul({
		type: "tuple",
		items: e,
		rest: r ? t : null,
		...L(r ? n : t)
	});
}
var fl = /*@__PURE__*/ z("ZodRecord", (e, t) => {
	yc(), aa.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ks(e, t, n, r), e.keyType = t.keyType, e.valueType = t.valueType;
});
function pl(e, t, n) {
	return !t || !t._zod ? new fl({
		type: "record",
		keyType: W(),
		valueType: e,
		...L(t)
	}) : new fl({
		type: "record",
		keyType: e,
		valueType: t,
		...L(n)
	});
}
var ml = /*@__PURE__*/ z("ZodEnum", (e, t) => {
	oa.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ns(e, t, n, r), e.enum = t.entries, e.options = [...e._zod.values];
	let n = new Set(Object.keys(t.entries));
	e.extract = (e, r) => {
		let i = {};
		for (let r of e) if (n.has(r)) i[r] = t.entries[r];
		else throw Error(`Key ${r} not found in enum`);
		return new ml({
			...t,
			checks: [],
			...L(r),
			entries: i
		});
	}, e.exclude = (e, r) => {
		let i = { ...t.entries };
		for (let t of e) if (n.has(t)) delete i[t];
		else throw Error(`Key ${t} not found in enum`);
		return new ml({
			...t,
			checks: [],
			...L(r),
			entries: i
		});
	};
});
function hl(e, t) {
	return new ml({
		type: "enum",
		entries: Array.isArray(e) ? Object.fromEntries(e.map((e) => [e, e])) : e,
		...L(t)
	});
}
var gl = /*@__PURE__*/ z("ZodLiteral", (e, t) => {
	sa.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ps(e, t, n, r), e.values = new Set(t.values), Object.defineProperty(e, "value", { get() {
		if (t.values.length > 1) throw Error("This schema contains multiple valid literal values. Use `.values` instead.");
		return t.values[0];
	} });
});
function Y(e, t) {
	return new gl({
		type: "literal",
		values: Array.isArray(e) ? e : [e],
		...L(t)
	});
}
var _l = /*@__PURE__*/ z("ZodTransform", (e, t) => {
	yc(), ca.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => Is(e, t, n, r), e._zod.parse = (n, r) => {
		if (r.direction === "backward") throw new hn(e.constructor.name);
		n.addIssue = (r) => {
			if (typeof r == "string") n.issues.push(Xt(r, n.value, t));
			else {
				let t = r;
				t.fatal && (t.continue = !1), t.code ??= "custom", "input" in t || (t.input = n.value), t.inst ??= e, n.issues.push(Xt(t));
			}
		};
		let i = t.transform(n.value, n);
		return i instanceof Promise ? i.then((e) => (n.value = e, n)) : (n.value = i, n);
	};
});
function vl(e) {
	return new _l({
		type: "transform",
		transform: e
	});
}
var yl = /*@__PURE__*/ z("ZodOptional", (e, t) => {
	ua.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => nc(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function bl(e) {
	return new yl({
		type: "optional",
		innerType: e
	});
}
var xl = /*@__PURE__*/ z("ZodExactOptional", (e, t) => {
	da.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => nc(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function Sl(e) {
	return new xl({
		type: "optional",
		innerType: e
	});
}
var Cl = /*@__PURE__*/ z("ZodNullable", (e, t) => {
	fa.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => qs(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function wl(e) {
	return new Cl({
		type: "nullable",
		innerType: e
	});
}
var Tl = /*@__PURE__*/ z("ZodDefault", (e, t) => {
	pa.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => Zs(e, t, n, r), e.unwrap = () => e._zod.def.innerType, e.removeDefault = e.unwrap;
});
function El(e, t) {
	return new Tl({
		type: "default",
		innerType: e,
		get defaultValue() {
			return typeof t == "function" ? t() : St(t);
		}
	});
}
var Dl = /*@__PURE__*/ z("ZodPrefault", (e, t) => {
	ha.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => Qs(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function Ol(e, t) {
	return new Dl({
		type: "prefault",
		innerType: e,
		get defaultValue() {
			return typeof t == "function" ? t() : St(t);
		}
	});
}
var kl = /*@__PURE__*/ z("ZodNonOptional", (e, t) => {
	ga.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => Js(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function Al(e, t) {
	return new kl({
		type: "nonoptional",
		innerType: e,
		...L(t)
	});
}
var jl = /*@__PURE__*/ z("ZodCatch", (e, t) => {
	ya.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => $s(e, t, n, r), e.unwrap = () => e._zod.def.innerType, e.removeCatch = e.unwrap;
});
function Ml(e, t) {
	return new jl({
		type: "catch",
		innerType: e,
		catchValue: typeof t == "function" ? t : ln(t)
	});
}
var Nl = /*@__PURE__*/ z("ZodPipe", (e, t) => {
	ba.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => ec(e, t, n, r), e.in = t.in, e.out = t.out;
});
function Pl(e, t) {
	return new Nl({
		type: "pipe",
		in: e,
		out: t
	});
}
var Fl = /*@__PURE__*/ z("ZodReadonly", (e, t) => {
	Sa.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => tc(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function Il(e) {
	return new Fl({
		type: "readonly",
		innerType: e
	});
}
var Ll = /*@__PURE__*/ z("ZodCustom", (e, t) => {
	wa.init(e, t), U.init(e, t), e._zod.processJSONSchema = (t, n, r) => Fs(e, t, n, r);
});
function Rl(e, t = {}) {
	return /* @__PURE__ */ Xo(Ll, e, t);
}
function zl(e, t) {
	return /* @__PURE__ */ Zo(e, t);
}
// packages/rig-core/dist/agent.js
var Bl = W().min(1), Vl = qc().nonnegative(), Hl = J({
	id: Bl,
	meaning: W().min(1),
	unit: W(),
	min: K(),
	max: K(),
	default: K()
}), Ul = J({
	x: Bl,
	y: Bl,
	a: K().positive(),
	b: K().positive()
}), Wl = J({
	from: Bl,
	to: Bl,
	minHoldMs: Vl,
	exitWindowMs: dl([Vl, Vl])
}), Gl = J({
	id: Bl,
	default: Bl,
	states: q(Bl).min(1),
	transitions: q(Wl)
}), Kl = J({
	parameters: q(Hl),
	ellipses: q(Ul),
	slots: q(Gl)
}), ql = {
	rigId: Bl,
	rigVersion: qc().positive()
}, Jl = J({
	recommendedDurationMs: dl([Vl.positive(), Vl.positive()]),
	conditions: q(J({
		slot: Bl,
		from: Bl,
		to: Bl,
		meaning: W().min(1),
		ranges: q(J({
			parameter: Bl,
			min: K(),
			max: K()
		})).optional()
	}))
}), Yl = nl({
	...ql,
	semantics: Kl.extend({ ellipses: q(Ul).default([]) }),
	guidance: Jl.optional()
}), Xl = J({
	format: Y("koma-rig.capabilities.v1"),
	...ql,
	...Kl.shape
}), Zl = Xl.extend({
	format: Y("koma-rig.capabilities.v2"),
	guidance: Jl
}), Ql = Hl.omit({
	min: !0,
	max: !0
}).extend({ referenceRange: dl([K(), K()]).describe("Recommended expressive range; finite motion values may exceed it.") }), $l = J({
	format: Y("koma-rig.capabilities.v3"),
	...ql,
	parameters: q(Ql),
	slots: Kl.shape.slots,
	guidance: Jl.optional()
}), eu = sl("format", [
	Xl,
	Zl,
	$l
]);
function tu(e, t) {
	if (new Set(e).size !== e.length) throw Error(`${t} 含有重复 ID`);
}
function nu(e) {
	let { rigId: t, rigVersion: n, semantics: r, guidance: i } = Yl.parse(e), { parameters: a, slots: o, ellipses: s } = r;
	tu(a.map((e) => e.id), "参数"), tu(o.map((e) => e.id), "差分槽");
	for (let e of a) if (e.min > e.max) throw Error(`${e.id} 参考区间顺序错误`);
	let c = new Map(a.map((e) => [e.id, e]));
	for (let e of s) {
		let t = c.get(e.x), n = c.get(e.y);
		if (!t || !n || t === n) throw Error(`椭圆轴或默认姿势无效：${e.x} / ${e.y}`);
	}
	for (let e of o) {
		if (tu(e.states, e.id), tu(e.transitions.map((e) => JSON.stringify([e.from, e.to])), e.id), !e.states.includes(e.default)) throw Error(`${e.id} 默认态缺失`);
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
function ru(e, t) {
	let n = eu.parse(t), { rigId: r, rigVersion: i, semantics: a, guidance: o } = Yl.parse(e), s = n.format === "koma-rig.capabilities.v3" ? nu(e) : {
		format: o ? "koma-rig.capabilities.v2" : "koma-rig.capabilities.v1",
		rigId: r,
		rigVersion: i,
		...a,
		...o ? { guidance: o } : {}
	};
	return JSON.stringify(n) === JSON.stringify(eu.parse(s));
}
var iu = J({
	timeMs: Vl,
	value: K()
}), au = J({
	format: Y("koma-rig.motion.v1"),
	...ql,
	durationMs: Vl.positive(),
	tracks: q(J({
		parameter: Bl,
		keys: q(iu).min(1)
	})),
	requests: q(J({
		timeMs: Vl,
		slot: Bl,
		to: Bl
	}))
});
function ou(e, t) {
	let n = nu(e), r = au.parse(t);
	if (r.rigId !== n.rigId || r.rigVersion !== n.rigVersion) throw Error("动作的 Rig 版本不匹配");
	tu(r.tracks.map((e) => e.parameter), "轨道");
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
var su = W().regex(/^textures\/[A-Za-z0-9_-]+\.png$/), cu = J({
	format: Y("koma-rig.slices.v1"),
	sourceId: W().min(1),
	canvas: J({
		width: qc().positive(),
		height: qc().positive()
	}),
	reference: Y("reference.png"),
	groupTree: q(J({
		groupId: W().min(1),
		parentGroupId: W().min(1).nullable(),
		name: W(),
		index: qc().nonnegative(),
		visible: Yc(),
		idSource: hl([
			"native",
			"mapped",
			"index"
		])
	})).optional(),
	layers: q(J({
		layerId: W().min(1),
		name: W(),
		groups: q(W()),
		groupId: W().min(1).optional(),
		sourceIndex: qc().nonnegative().optional(),
		texture: su,
		rect: dl([
			qc(),
			qc(),
			qc().positive(),
			qc().positive()
		]),
		visible: Yc(),
		opacity: K().min(0).max(1)
	}))
}), lu = sl("format", [cu, cu.extend({
	format: Y("koma-rig.slices.v2"),
	blendSpace: Y("srgb"),
	gelGroups: q(J({
		opacity: K().min(0).max(1),
		members: q(J({
			layerId: W(),
			coverage: su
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
function uu(e, t, n, r) {
	if (n * r <= 0) return 0;
	let i = 2 * t + e, a = t + 2 * e;
	return (i + a) / (i / n + a / r);
}
function du(e, t, n, r) {
	let i = ((2 * e + t) * n - e * r) / (e + t);
	return Math.sign(i) === Math.sign(n) ? Math.sign(n) !== Math.sign(r) && Math.abs(i) > 3 * Math.abs(n) ? 3 * n : i : 0;
}
function fu(e, t, n) {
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
		if (!n && t === 0) return du(a[0], a[1], o[0], o[1]);
		if (!n && t === i - 1) return du(a[t - 1], a[t - 2], o[t - 1], o[t - 2]);
		let r = (t + i - 1) % i;
		return uu(a[r], a[t], o[r], o[t]);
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
function pu(e, t) {
	let n = new Set(e.parameters.map((e) => e.id));
	for (let e of [t.values, t.velocities]) {
		for (let t of Object.keys(e)) if (!n.has(t)) throw Error("未知参数 " + t);
		for (let t of n) if (!Number.isFinite(e[t])) throw Error("非有限参数或速度 " + t);
	}
	return t;
}
function mu(e) {
	return {
		values: Object.fromEntries(e.parameters.map((e) => [e.id, e.default])),
		velocities: Object.fromEntries(e.parameters.map((e) => [e.id, 0]))
	};
}
function hu(e, t) {
	let n = nu(e), r = ou(e, t);
	function i(e) {
		return r.tracks.map((t) => {
			try {
				return {
					parameter: t.parameter,
					at: fu(t.keys, r.durationMs, e)
				};
			} catch (e) {
				throw Error(t.parameter + " · " + String(e));
			}
		});
	}
	let a = i(!1), o;
	function s(e, t = !1) {
		if (!Number.isFinite(e)) throw Error("采样时间须为有限数值");
		let s = t ? (e % r.durationMs + r.durationMs) % r.durationMs : e, c = mu(n);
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
			return pu(n, s(e, t));
		}
	};
}
// packages/rig-core/dist/geometry.js
var X = dl([K(), K()]), gu = {
	parameter: W(),
	minArea: K().positive(),
	minRatio: K().positive()
}, _u = sl("kind", [J({
	...gu,
	kind: Y("ffd"),
	size: al([Y(3), Y(4)]),
	offsets: q(X),
	locked: q(qc().nonnegative()).optional(),
	maxDisplacementPx: K().nonnegative().optional()
}), J({
	...gu,
	kind: Y("ribbon"),
	line: q(dl([
		K(),
		K(),
		K().positive()
	])).min(2),
	bend: K(),
	maxBend: K().nonnegative().optional()
})]), vu = J({
	points: q(X).min(3),
	indices: q(qc().nonnegative()).min(3)
});
function yu(e, t, n) {
	let { points: r, indices: i } = e;
	if (i.length % 3 || i.some((e) => e >= r.length) || new Set(i).size !== r.length) throw Error("网格存在缺失顶点或无效的三角索引");
	if (r.some(([e, r]) => e < 0 || r < 0 || e > t || r > n)) throw Error("网格顶点超出切片范围");
	let a = /* @__PURE__ */ new Set();
	for (let e = 0; e < i.length; e += 3) {
		let t = i[e], n = i[e + 1], o = i[e + 2];
		if (xu(r[t], r[n], r[o]) <= 2e-8) throw Error("网格三角形翻面或退化 " + e / 3);
		let s = [
			t,
			n,
			o
		].sort((e, t) => e - t).join(",");
		if (a.has(s)) throw Error("网格三角形重复 " + e / 3);
		a.add(s);
	}
	let o = r.flat();
	return Eu(o, o, i, 1e-8, 0), {
		vertices: o,
		indices: i,
		uv: r.flatMap(([e, r]) => [e / t, r / n])
	};
}
var bu = class extends Error {
	polygons;
	constructor(e, t) {
		super(e), this.polygons = t;
	}
};
function xu(e, t, n) {
	return (t[0] - e[0]) * (n[1] - e[1]) - (t[1] - e[1]) * (n[0] - e[0]);
}
function Su(e, t, n, r, i, a) {
	return (n - e) * (a - t) - (r - t) * (i - e);
}
function Cu(e, t, n, r, i, a) {
	return Su(e, t, n, r, i, a) === 0 && i >= (e < n ? e : n) && i <= (e > n ? e : n) && a >= (t < r ? t : r) && a <= (t > r ? t : r);
}
function wu(e, t, n, r, i, a, o, s) {
	let c = Su(n, r, i, a, e, t), l = Su(i, a, o, s, e, t), u = Su(o, s, n, r, e, t);
	return c > 0 && l > 0 && u > 0 || c < 0 && l < 0 && u < 0;
}
function Tu(e) {
	return [
		[e.xs[0], e.ys[0]],
		[e.xs[1], e.ys[1]],
		[e.xs[2], e.ys[2]]
	];
}
function Eu(e, t, n, r, i) {
	let a = n.length / 3, o = Array(a);
	for (let s = 0; s < a; s++) {
		let a = s * 3, c = n[a], l = n[a + 1], u = n[a + 2], d = Su(e[2 * c], e[2 * c + 1], e[2 * l], e[2 * l + 1], e[2 * u], e[2 * u + 1]) * .5, f = t[2 * c], p = t[2 * c + 1], m = t[2 * l], h = t[2 * l + 1], g = t[2 * u], _ = t[2 * u + 1], v = Su(f, p, m, h, g, _) * .5;
		if (!(Math.abs(d) > r && v * Math.sign(d) > r && v / d > i)) throw new bu("三角形 " + s + " 翻面或退化", [[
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
			let a = e.xs, d = e.ys, f = e.ids, p = wu(s[0], c[0], a[0], d[0], a[1], d[1], a[2], d[2]) || wu(s[1], c[1], a[0], d[0], a[1], d[1], a[2], d[2]) || wu(s[2], c[2], a[0], d[0], a[1], d[1], a[2], d[2]) || wu(a[0], d[0], s[0], c[0], s[1], c[1], s[2], c[2]) || wu(a[1], d[1], s[0], c[0], s[1], c[1], s[2], c[2]) || wu(a[2], d[2], s[0], c[0], s[1], c[1], s[2], c[2]);
			for (let e = 0; e < 3 && !p; e++) {
				let t = e === 2 ? 0 : e + 1, n = s[e], r = c[e], i = s[t], o = c[t], u = l[e], m = l[t], h = n < i ? n : i, g = n > i ? n : i, _ = r < o ? r : o, v = r > o ? r : o;
				for (let e = 0; e < 3 && !p; e++) {
					let t = e === 2 ? 0 : e + 1, s = a[e], c = d[e], l = a[t], y = d[t], b = f[e], x = f[t];
					g < (s < l ? s : l) || (s > l ? s : l) < h || v < (c < y ? c : y) || (c > y ? c : y) < _ || (p = Su(n, r, i, o, s, c) * Su(n, r, i, o, l, y) < 0 && Su(s, c, l, y, n, r) * Su(s, c, l, y, i, o) < 0, !p && u !== b && u !== x && (p = Cu(s, c, l, y, n, r)), !p && b !== u && b !== m && (p = Cu(n, r, i, o, s, c)));
				}
			}
			if (p) {
				let n = t.tri < e.tri ? t : e, r = t.tri < e.tri ? e : t;
				throw new bu("三角形 " + n.tri + " / " + r.tri + " 自交", [Tu(n), Tu(r)]);
			}
		}
	}
}
function Du(e, t) {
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
function Ou(e, t) {
	let n = [];
	for (let r = 0; r < t - 1; r++) for (let t = 0; t < e - 1; t++) {
		let i = r * e + t;
		n.push(i, i + 1, i + e, i + 1, i + e + 1, i + e);
	}
	return n;
}
function ku(e, t, n, r, i) {
	return .5 * (2 * t + (-e + n) * i + (2 * e - 5 * t + 4 * n - r) * i * i + (-e + 3 * t - 3 * n + r) * i * i * i);
}
function Au(e, t, n, r, i = !0) {
	let a = [], o = [], s = [], c;
	if (e.kind === "ffd") {
		if (e.offsets.length !== e.size ** 2) throw Error("晶格控制点数量不符");
		for (let t of e.locked ?? []) if (!e.offsets[t] || e.offsets[t].some((e) => e !== 0)) throw Error("锁定晶格点必须属于网格并保持原位 " + t);
		let i = 2 * e.size - 1, l = r?.uv ?? Array.from({ length: i * i }, (e, t) => [t % i / (i - 1), Math.floor(t / i) / (i - 1)]).flat();
		for (let r = 0; r < l.length; r += 2) {
			let i = l[r], c = l[r + 1], u = Du(e.size, i), d = Du(e.size, c), f = 0, p = 0;
			e.offsets.forEach(([t, n], r) => {
				let i = u[r % e.size] * d[Math.floor(r / e.size)];
				f += i * t, p += i * n;
			}), a.push(i * t, c * n), o.push(f, p), s.push(i, c);
		}
		c = r?.indices ?? Ou(i, i);
	} else {
		let i = e.line, l = 4 * (i.length - 1) + 1, u = Array.from({ length: l }, (e, t) => {
			let n = Math.min(Math.floor(t / 4), i.length - 2), r = t / 4 - n, a = i[Math.max(0, n - 1)], o = i[n], s = i[n + 1], c = i[Math.min(i.length - 1, n + 2)];
			return [
				ku(a[0], o[0], s[0], c[0], r),
				ku(a[1], o[1], s[1], c[1], r),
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
		}), c = Ou(2, l), r) {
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
		return i && Eu(a, r, c, e.minArea, e.minRatio), {
			vertices: r,
			indices: c,
			uv: s
		};
	};
}
// packages/rig-core/dist/skeleton.js
var ju = K(), Mu = dl([
	ju,
	ju,
	ju,
	ju,
	ju,
	ju
]), Nu = [
	1,
	0,
	0,
	1,
	0,
	0
];
function Pu(e, t, n) {
	return [e[0] * t + e[2] * n + e[4], e[1] * t + e[3] * n + e[5]];
}
function Fu(e, t) {
	return [
		e[0] * t[0] + e[2] * t[1],
		e[1] * t[0] + e[3] * t[1],
		e[0] * t[2] + e[2] * t[3],
		e[1] * t[2] + e[3] * t[3],
		...Pu(e, t[4], t[5])
	];
}
var Iu = (e, t) => [
	1,
	0,
	0,
	1,
	e,
	t
];
function Lu(e) {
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
var Ru = W().min(1), zu = J({
	boneId: Ru,
	name: Ru.optional(),
	parentBoneId: Ru.nullable().optional(),
	x: ju,
	y: ju,
	rotation: ju,
	length: ju.nonnegative(),
	drives: q(J({
		parameter: Ru,
		degrees: ju
	})).optional()
});
J({
	x: ju.optional(),
	y: ju.optional(),
	rotation: ju.optional(),
	scaleX: ju.positive().optional(),
	scaleY: ju.positive().optional()
});
function Bu(e, t) {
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
			let r = n.parentBoneId ? o.get(n.parentBoneId).matrix : Nu, s = Object.hasOwn(a, n.boneId) ? a[n.boneId] : void 0, c = (Object.hasOwn(i, n.boneId) ? i[n.boneId] : 0) + (s?.rotation ?? 0);
			for (let r of n.drives ?? []) c += (e[r.parameter] - t[r.parameter]) * r.degrees;
			let l = s?.x ?? 0, u = s?.y ?? 0, d = s?.scaleX ?? 1, f = s?.scaleY ?? 1, p = (n.rotation % 360 + c % 360) * Math.PI / 180, m = Math.cos(p), h = Math.sin(p), g = Fu(r, [
				m * d,
				h * d,
				-h * f,
				m * f,
				n.x + l,
				n.y + u
			]), _ = Pu(g, n.length, 0);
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
function Vu(e, t) {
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
function Hu(e, t, n) {
	let r = e.vertices.slice(), i = e.uv.slice(), a = [];
	for (let t = 0; t < e.indices.length; t += 3) a.push(e.indices.slice(t, t + 3));
	for (let { origin: e, axis: o } of n) {
		let n = [], s = /* @__PURE__ */ new Map();
		for (let i = 0; i < r.length; i += 2) {
			let [a, s] = Pu(t, r[i], r[i + 1]), c = (a - e[0]) * o[0] + (s - e[1]) * o[1];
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
function Uu(e, t, n, r, i, a) {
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
	}), d = Hu(a, i, l);
	function f(e, t) {
		let n = Pu(i, e, t), r = Infinity, a = 0, s = 0;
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
	let m = e.map((e) => Fu(Lu(r.get(e).matrix), i));
	function h(t) {
		let n = e.map((e, n) => Fu(t.get(e).matrix, m[n])), r = Lu(n[0]), i = n.map((e) => Fu(r, e));
		function a(e, t, { left: n, right: r, weight: a }) {
			let o = Pu(i[n], e, t), s = Pu(i[r], e, t);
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
	function g(t) {
		let n = [];
		for (let e = 0; e < t.vertices.length; e += 2) n.push(f(t.vertices[e], t.vertices[e + 1]));
		return (t, r) => {
			let i = e.map((e, n) => Fu(t.get(e).matrix, m[n])), a = Lu(i[0]), o = i.map((e) => Fu(a, e)), s = Array(r.vertices.length);
			for (let e = 0; e < n.length; e++) {
				let { left: t, right: i, weight: a } = n[e], c = r.vertices[2 * e], l = r.vertices[2 * e + 1], u = Pu(o[t], c, l), d = Pu(o[i], c, l);
				s[2 * e] = u[0] + a * (d[0] - u[0]), s[2 * e + 1] = u[1] + a * (d[1] - u[1]);
			}
			return {
				vertices: s,
				uv: r.uv,
				indices: r.indices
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
var Wu = [6, 6];
function Gu(e, t) {
	let n = typeof e == "function" ? { field: e } : e;
	if (!n || typeof n.field != "function") throw Error(`Mesh Field 缺少有效位移函数 · ${t}`);
	let [r, i] = n.grid ?? Wu;
	if (!Number.isInteger(r) || !Number.isInteger(i) || r < 1 || i < 1 || r > 16 || i > 16) throw Error(`Mesh Field 细分密度 grid 须为 1..16 的整数 · ${t}`);
	if (n.minRatio !== void 0 && (!Number.isFinite(n.minRatio) || n.minRatio <= 0)) throw Error(`Mesh Field minRatio 须为正有限数 · ${t}`);
	return {
		field: n.field,
		cols: r,
		rows: i,
		minRatio: n.minRatio
	};
}
function Ku(e, t, n, r) {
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
function qu(e, t, n, r) {
	let i = e[2 * t], a = e[2 * t + 1], o = e[2 * n], s = e[2 * n + 1], c = e[2 * r], l = e[2 * r + 1];
	return (o - i) * (l - a) - (s - a) * (c - i);
}
function Ju(e, t) {
	e.length && e[e.length - 1] === t || e.push(t);
}
function Yu(e) {
	return e.length > 1 && e[0] === e[e.length - 1] && e.pop(), e;
}
function Xu(e, t) {
	let n = 0;
	for (let r = 0; r < t.length; r++) {
		let i = t[r], a = t[(r + 1) % t.length];
		n += e[2 * i] * e[2 * a + 1] - e[2 * a] * e[2 * i + 1];
	}
	return n * .5;
}
function Zu(e, t, n, r, i) {
	let a = e.vertices.slice(), o = e.uv.slice(), s = [];
	for (let t = 0; t < e.indices.length; t += 3) s.push([
		e.indices[t],
		e.indices[t + 1],
		e.indices[t + 2]
	]);
	let c = [];
	for (let e = 1; e < r; e++) c.push({
		axis: 0,
		coord: t * e / r
	});
	for (let e = 1; e < i; e++) c.push({
		axis: 1,
		coord: n * e / i
	});
	let l = Math.min(.4, t / r * .05, n / i * .05);
	for (let { axis: e, coord: t } of c) {
		let n = a.length / 2, r = Array(n);
		for (let i = 0; i < n; i++) {
			let n = a[2 * i + e] - t;
			r[i] = Math.abs(n) <= l ? 0 : n;
		}
		let i = /* @__PURE__ */ new Map(), c = [];
		for (let e of s) {
			let t = !1, n = !1;
			for (let i of e) {
				let e = r[i];
				e < 0 ? t = !0 : e > 0 && (n = !0);
			}
			if (!t || !n) {
				c.push(e);
				continue;
			}
			let s = [], l = [];
			for (let t = 0; t < e.length; t++) {
				let n = e[t], c = e[(t + 1) % e.length], u = r[n], d = r[c];
				if (u <= 0 && Ju(s, n), u >= 0 && Ju(l, n), u * d >= 0) continue;
				let f = n < c ? `${n},${c}` : `${c},${n}`, p = i.get(f);
				if (p === void 0) {
					p = a.length / 2, i.set(f, p);
					let e = u / (u - d);
					a.push(a[2 * n] + e * (a[2 * c] - a[2 * n]), a[2 * n + 1] + e * (a[2 * c + 1] - a[2 * n + 1])), o.push(o[2 * n] + e * (o[2 * c] - o[2 * n]), o[2 * n + 1] + e * (o[2 * c + 1] - o[2 * n + 1]));
				}
				Ju(s, p), Ju(l, p);
			}
			Yu(s), Yu(l), s.length >= 3 && c.push(s), l.length >= 3 && c.push(l);
		}
		s = c;
	}
	let u = [], d = 1e-4;
	for (let e of s) {
		if (e.length < 3) continue;
		let t = Xu(a, e);
		if (Math.abs(t) <= d) continue;
		let n = 0, r = -1;
		for (let t = 0; t < e.length; t++) {
			let i = e[(t + e.length - 1) % e.length], o = e[t], s = e[(t + 1) % e.length], c = Math.abs(qu(a, i, o, s));
			c > r && (r = c, n = t);
		}
		let i = e[n];
		for (let t = 1; t + 1 < e.length; t++) {
			let r = e[(n + t) % e.length], o = e[(n + t + 1) % e.length], s = qu(a, i, r, o) * .5;
			Math.abs(s) <= d || (s > 0 ? u.push(i, r, o) : u.push(i, o, r));
		}
	}
	return {
		vertices: a,
		uv: o,
		indices: u
	};
}
function Qu(e, t, n, r, i) {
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
// packages/rig-core/dist/pose.js
var Z = W().min(1), $u = J({
	parameter: Z,
	degrees: K().optional(),
	x: K().optional(),
	y: K().optional(),
	opacity: K().optional()
}), ed = J({
	parameter: Z,
	stiffness: K().positive(),
	damping: K().positive(),
	amplitude: K(),
	hz: K().nonnegative(),
	phase: K(),
	limit: K().positive().optional()
}), td = J({
	layerId: Z,
	pivot: X,
	parentId: Z.nullable().optional(),
	boneId: Z.optional(),
	boneChain: q(Z).min(2).optional(),
	jointSoftnessPx: K().positive().optional(),
	restOffset: Mu.optional(),
	bindOrigin: X.optional(),
	restDegrees: K().optional(),
	drives: q($u).optional(),
	deformer: _u.optional(),
	mesh: vu.optional(),
	spring: ed.optional(),
	variant: J({
		slot: Z,
		state: Z,
		contact: q(Z).optional()
	}).optional()
}), nd = J({
	iris: Z,
	white: Z,
	closed: Z,
	head: Z,
	center: X,
	radius: X,
	travel: X,
	units: dl([K().positive(), K().positive()]).optional(),
	inner: X.optional(),
	outer: X.optional(),
	pupil: X.optional(),
	x: Z,
	y: Z,
	blink: Z,
	threshold: K().positive().max(1),
	corners: dl([
		X,
		X,
		X,
		X
	])
}), rd = J({
	parameter: Z,
	min: K(),
	max: K()
}), id = J({
	layerId: Z,
	local: X
}), ad = J({
	slot: Z,
	from: Z,
	to: Z,
	ranges: q(rd).optional(),
	anchors: q(J({
		from: id,
		to: id,
		tolerancePx: K().nonnegative()
	})).optional()
}), od = J({
	layerId: Z,
	locked: Yc().optional(),
	visible: Yc().optional(),
	peekOpacity: K().min(0).max(1).optional(),
	peekAfter: Z.optional()
}), sd = nl({
	layerSettings: q(od).default([]),
	bindings: q(td).default([]),
	bones: q(zu).default([]),
	drawOrder: q(Z).optional(),
	eyes: q(nd).default([]),
	gates: q(ad).default([]),
	semantics: nl({ ellipses: q(nl({
		x: Z,
		y: Z,
		a: K().positive(),
		b: K().positive()
	})).default([]) })
});
function cd(e, t, n) {
	let r = e.geometry;
	if (r) for (let i = 0; i < r.indices.length; i += 3) {
		let [a, o, s] = [
			r.indices[i] * 2,
			r.indices[i + 1] * 2,
			r.indices[i + 2] * 2
		], c = n[0] / t[0] - r.uv[a], l = n[1] / t[1] - r.uv[a + 1], u = r.uv[o] - r.uv[a], d = r.uv[o + 1] - r.uv[a + 1], f = r.uv[s] - r.uv[a], p = r.uv[s + 1] - r.uv[a + 1], m = u * p - d * f, h = (c * p - l * f) / m, g = (u * l - d * c) / m;
		if (!(h >= -1e-9 && g >= -1e-9 && h + g <= 1 + 1e-9)) continue;
		let _ = r.vertices;
		return Pu(e.matrix, (1 - h - g) * _[a] + h * _[o] + g * _[s], (1 - h - g) * _[a + 1] + h * _[o + 1] + g * _[s + 1]);
	}
	return Pu(e.matrix, ...n);
}
function ld(e, t) {
	let n = nu(t), { bones: r, bindings: i, drawOrder: a, layerSettings: o, eyes: s, gates: c, semantics: l } = sd.parse(t);
	if (n.guidance) for (let e of n.guidance.conditions) e.ranges?.length && c.push({
		slot: e.slot,
		from: e.from,
		to: e.to,
		ranges: e.ranges
	});
	let u = new Map(i.map((e) => [e.layerId, e]));
	if (u.size !== i.length) throw Error("重复图层绑定");
	let d = new Map(e.layers.map((e) => [e.layerId, e])), f = new Map(o.map((e) => [e.layerId, e]));
	for (let e of o) {
		if (!d.has(e.layerId) || f.get(e.layerId) !== e) throw Error("未知或重复的图层设置 " + e.layerId);
		if (e.peekAfter && !d.has(e.peekAfter)) throw Error("未知透发锚点图层 " + e.peekAfter);
	}
	let p = e.layers;
	if (a) {
		if (a.length !== d.size || new Set(a).size !== d.size || a.some((e) => !d.has(e))) throw Error("绘制顺序必须恰好包含每个图层");
		p = a.map((e) => d.get(e)), lu.parse({
			...e,
			layers: p
		});
	}
	let m = mu(n).values, h = Bu(r, m), g = new Map(n.parameters.map((e) => [e.id, e])), _ = /* @__PURE__ */ new Map(), v = [], y = /* @__PURE__ */ new Set(), b = /* @__PURE__ */ new Set();
	function x(e) {
		if (!y.has(e.layerId)) {
			if (b.has(e.layerId)) throw Error("循环挂载 " + e.layerId);
			if (b.add(e.layerId), e.parentId) {
				let t = u.get(e.parentId);
				if (!t) throw Error(e.layerId + " 缺少父绑定 " + e.parentId);
				x(t);
			}
			b.delete(e.layerId), y.add(e.layerId), v.push(e);
		}
	}
	for (let e of i) {
		if (!d.get(e.layerId)) throw Error("绑定缺少图层 " + e.layerId);
		if ([
			e.parentId,
			e.boneId,
			e.boneChain
		].filter(Boolean).length > 1 || e.jointSoftnessPx !== void 0 && !e.boneChain || e.boneId && !h.byId.has(e.boneId) || e.parentId && e.restOffset || !!e.restOffset != !!e.bindOrigin || e.boneId && !e.restOffset) throw Error(e.layerId + " 骨骼绑定或静止偏移无效 " + (e.boneId ?? ""));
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
		for (let n of t) if (n !== void 0 && !g.has(n)) throw Error(e.layerId + " 未知参数 " + n);
		if (e.spring && !e.deformer) throw Error(e.layerId + " 次级运动缺少变形器");
		if (e.variant && !n.slots.find((t) => t.id === e.variant.slot)?.states.includes(e.variant.state)) throw Error("未知差分 " + e.layerId);
		x(e);
	}
	let S = Object.fromEntries(n.slots.map((e) => [e.id, e.default])), C = /* @__PURE__ */ new Set();
	for (let e of s) {
		for (let t of [
			e.iris,
			e.white,
			e.closed
		]) {
			if (C.has(t) || t === e.head) throw Error("重复眼部绑定 " + t);
			C.add(t);
		}
		if (!!e.inner != !!e.outer || e.inner && e.outer && e.inner[0] === e.outer[0] && e.inner[1] === e.outer[1]) throw Error("眼角锚点无效 " + e.iris);
		for (let t of [
			e.iris,
			e.white,
			e.closed,
			e.head
		]) if (!d.has(t)) throw Error("眼部图层缺失 " + t);
		let [t, n, r, i] = d.get(e.iris).rect;
		if (e.pupil && (e.pupil[0] < t || e.pupil[1] < n || e.pupil[0] > t + r || e.pupil[1] > n + i)) throw Error("瞳孔中心超出虹膜切片 " + e.iris);
		for (let t of [
			e.x,
			e.y,
			e.blink
		]) if (!g.has(t)) throw Error("眼部参数缺失 " + t);
		if (!u.has(e.head) || [
			e.iris,
			e.white,
			e.closed
		].some((t) => u.get(t)?.parentId !== e.head) || Math.min(...e.radius) <= 0 || Math.min(...e.travel) < 0) throw Error("遮罩挂载或半径无效 " + e.iris);
	}
	for (let e of c) {
		if (!n.slots.find((t) => t.id === e.slot)?.transitions.some((t) => t.from === e.from && t.to === e.to)) throw Error("未知转换条件 " + e.slot);
		for (let t of e.anchors ?? []) for (let e of [t.from, t.to]) if (!d.has(e.layerId)) throw Error("缺少接触部件 " + e.layerId);
	}
	for (let e of c.flatMap((e) => e.ranges ?? [])) if (!g.has(e.parameter) || e.min > e.max) throw Error("无效的条件范围 " + e.parameter);
	function w(e, t, n) {
		let r = e.boneId ?? e.boneChain?.[0];
		if (r && !t.has(r)) throw Error("未知目标骨骼 " + r);
		if (!e.restOffset) return r ? Fu(t.get(r).matrix, Lu(h.rest.get(r).matrix)) : e.parentId ? n.get(e.parentId) : Nu;
		let i = r ? t.get(r).matrix : Nu, [a, o] = e.bindOrigin;
		return Fu(Fu(i, e.restOffset), Iu(-a, -o));
	}
	let ee = /* @__PURE__ */ new Map();
	for (let e of v) ee.set(e.layerId, w(e, h.rest, ee));
	function T(e) {
		let t = d.get(e);
		if (!t) throw Error("未知图层 " + e);
		return [t.rect[2], t.rect[3]];
	}
	function E(e) {
		let t = d.get(e);
		if (!t) throw Error("未知图层 " + e);
		return Fu(ee.get(e) ?? Nu, Iu(t.rect[0], t.rect[1]));
	}
	function D(e, t) {
		let n = [];
		for (let r = 0; r < e.length; r += 2) n.push(...Pu(t, e[r], e[r + 1]));
		return n;
	}
	for (let e of i) {
		if (!e.mesh && !e.deformer && !e.boneChain) continue;
		let [t, n] = T(e.layerId), r = E(e.layerId), i = e.mesh ? yu(e.mesh, t, n) : e.deformer ? Au(e.deformer, t, n)(0) : Vu(t, n), a;
		if (e.boneChain) {
			try {
				a = Uu(e.boneChain, e.jointSoftnessPx, h.byId, h.rest, r, i);
			} catch (t) {
				throw Error(e.layerId + " · " + String(t));
			}
			i = a.geometry;
		}
		let o = e.deformer ? Au(e.deformer, t, n, e.mesh || a ? i : void 0, !1) : () => i;
		_.set(e.layerId, {
			at: o,
			chain: a,
			restWorld: D(i.vertices, r)
		});
	}
	let O = /* @__PURE__ */ new Map();
	function k(e, t, n) {
		let r = `${t}x${n}`, i = O.get(e);
		if (i && i.key === r) return i;
		let [a, o] = T(e), s = E(e), c = _.get(e), l = u.get(e), d, f;
		c?.chain ? (d = Zu(c.chain.geometry, a, o, t, n), f = c.chain.skinFor(d)) : d = c && (l?.mesh || l?.deformer) ? Zu(c.at(0), a, o, t, n) : Ku(a, o, t, n);
		let p = {
			key: r,
			restGeometry: d,
			restWorld: D(d.vertices, s),
			skin: f
		};
		return O.set(e, p), p;
	}
	function A(e = m, t = S, i = {}, a = 0, c = {}, y = {}, b) {
		for (let t of Object.keys(e)) if (!g.has(t)) throw Error("未知参数 " + t);
		for (let t of n.parameters) if (!Number.isFinite(e[t.id])) throw Error(t.id + " @ " + a + " ms · 非有限或缺失参数");
		if (b) {
			for (let e of Object.keys(b)) if (!d.has(e)) throw Error("未知变形图层 " + e);
		}
		let x = /* @__PURE__ */ new Map(), C = h.evaluate(e, c, y), ee = /* @__PURE__ */ new Map(), T = /* @__PURE__ */ new Map();
		for (let t of v) {
			let [n, r] = t.pivot, i = 0, a = 0, o = 0, s = 1;
			for (let n of t.drives ?? []) {
				let t = e[n.parameter] - m[n.parameter];
				i += t * (n.x ?? 0), a += t * (n.y ?? 0), o += t * (n.degrees ?? 0), s += t * (n.opacity ?? 0);
			}
			if (s !== 1 && T.set(t.layerId, Math.max(0, Math.min(1, s))), t.restDegrees) {
				let e = t.restDegrees * Math.PI / 180, n = i;
				i = n * Math.cos(e) - a * Math.sin(e), a = n * Math.sin(e) + a * Math.cos(e);
			}
			let c = w(t, C, ee), l = o % 360 * Math.PI / 180, u = Math.cos(l), d = Math.sin(l);
			ee.set(t.layerId, Fu(c, [
				u,
				d,
				-d,
				u,
				n + i - u * n + d * r,
				r + a - d * n - u * r
			]));
		}
		let E = p.map((n) => {
			let r = ee.get(n.layerId) ?? Nu, o = u.get(n.layerId), s = _.get(n.layerId), [c, l, d, p] = n.rect, h = o?.pivot ?? [c + d / 2, l + p / 2], g = f.get(n.layerId), v = {
				layerId: n.layerId,
				pivot: Pu(r, ...h),
				matrix: Fu(r, [
					1,
					0,
					0,
					1,
					c,
					l
				]),
				visible: o?.variant ? t[o.variant.slot] === o.variant.state : g?.visible ?? n.visible
			};
			if (T.has(n.layerId) && (v.opacity = T.get(n.layerId)), g?.peekOpacity && g.peekOpacity > 0 && (v.peekOpacity = g.peekOpacity, g.peekAfter && (v.peekAfter = g.peekAfter)), !v.matrix.every(Number.isFinite) || !v.pivot.every(Number.isFinite)) throw Error(n.layerId + " @ " + a + " ms · 非有限世界变换");
			let y = b?.[n.layerId];
			if (y !== void 0) {
				let { field: e, cols: t, rows: r, minRatio: i } = Gu(y, n.layerId), o = k(n.layerId, t, r), s = Qu(o.restGeometry, n.rect, e, n.layerId, a);
				v.geometry = o.skin ? o.skin(C, s) : s, x.set(n.layerId, {
					restWorld: o.restWorld,
					minRatio: i
				});
			} else if (s) {
				let t = o?.deformer ? e[o.deformer.parameter] - m[o.deformer.parameter] + (i[n.layerId] ?? 0) : 0, r = s.at(t);
				v.geometry = s.chain ? s.chain.posed(C).geometry(r) : r;
			}
			return v;
		}), O = new Map(E.map((e) => [e.layerId, e]));
		for (let t of s) {
			let n = ee.get(t.head), r = O.get(t.iris), i = O.get(t.white), a = O.get(t.closed), o = l.ellipses.find((e) => e.x === t.x && e.y === t.y), s = e[t.x] / (t.units?.[0] ?? o?.a ?? 1), c = e[t.y] / (t.units?.[1] ?? o?.b ?? 1), u = Math.min(1, Math.max(0, e[t.blink])), d = t.corners[(s < 0 ? 0 : 1) + (c < 0 ? 0 : 2)], f = Math.abs(s * c), p = t.inner && t.outer ? [(t.inner[0] + t.outer[0]) / 2, (t.inner[1] + t.outer[1]) / 2] : t.center, m = t.inner && t.outer ? [t.outer[0] - t.inner[0], t.outer[1] - t.inner[1]] : [1, 0], h = Math.hypot(...m), g = m[0] / h * (m[0] < 0 ? -1 : 1), _ = m[1] / h * (m[0] < 0 ? -1 : 1), v = t.inner ? h / 2 : t.radius[0], y = s * t.travel[0] + d[0] * f, b = (c * t.travel[1] + d[1] * f) * (1 - u), x = y * g - b * _, S = y * _ + b * g, C = n[0] * x + n[2] * S, w = n[1] * x + n[3] * S;
			r.matrix[4] += C, r.matrix[5] += w, r.pivot = [r.pivot[0] + C, r.pivot[1] + w], a.visible = u >= t.threshold, r.visible &&= !a.visible, i.visible &&= !a.visible;
			let T = Array.from({ length: 48 }, (e, r) => {
				let i = r * Math.PI / 24, a = v * Math.cos(i), o = t.radius[1] * (1 - u) * Math.sin(i);
				return Pu(n, p[0] + g * a - _ * o, p[1] + _ * a + g * o);
			});
			r.mask = T, i.mask = T;
		}
		for (let e of o) e.visible === !1 && (O.get(e.layerId).visible = !1);
		for (let e of E) {
			let t = e.geometry;
			if (!t || !e.visible || e.opacity === 0 || d.get(e.layerId).opacity === 0) continue;
			let n = x.get(e.layerId), r = _.get(e.layerId), i = n?.restWorld ?? r?.restWorld;
			if (!i) continue;
			let o = u.get(e.layerId)?.deformer;
			try {
				Eu(i, D(t.vertices, e.matrix), t.indices, o?.minArea ?? 1e-8, n?.minRatio ?? o?.minRatio ?? .01);
			} catch (t) {
				throw t instanceof bu ? new bu(e.layerId + " @ " + a + " ms · " + t.message, t.polygons) : t;
			}
		}
		return {
			...r.length ? { bones: [...C.values()] } : {},
			parts: E,
			parameters: e,
			slots: { ...t }
		};
	}
	return {
		caps: n,
		skeleton: h,
		settings: f,
		layerSize: T,
		controlMapper(e, t) {
			let n = t.parts.find((t) => t.layerId === e), r = _.get(e)?.chain?.posed(new Map(t.bones?.map((e) => [e.boneId, e])));
			return (e, t) => Pu(n.matrix, ...r?.point(e, t) ?? t);
		},
		restLayerMatrix: E,
		bindings: i,
		eyes: s,
		gates: c,
		defaultSlots: S,
		pose: A
	};
}
var ud = (e) => e * e * (3 - 2 * e);
function dd(e, t, n) {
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
function fd(e, t) {
	return e.clip.intent(t - e.start, e.loop);
}
function pd(e, t, n, r = !1) {
	let i = {
		clip: hu(t, n),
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
		let n = fd(i, t);
		if (!a || t >= a.start + a.duration) return n;
		let r = a.source(t), o = Math.max(0, (t - a.start) / a.duration), s = ud(o), c = 6 * o * (1 - o) / a.duration;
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
			let i = l.get(r.id), a = i.returning ? dd(i.state, r.default, r.transitions) : i.queue[0];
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
							let t = cd(c.get(n.from.layerId), e.layerSize(n.from.layerId), n.from.local), r = cd(c.get(n.to.layerId), e.layerSize(n.to.layerId), n.to.local);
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
			let i = dd(e.state, r.default, r.transitions), a = r.transitions.find((t) => t.from === e.state && t.to === i), o = Math.ceil(Math.max(e.requested, e.entered + a.minHoldMs) / 10) * 10, [s, c] = a.exitWindowMs, u = c > s ? Math.max(0, Math.min(1, (t - o - s) / (c - s))) : 0;
			for (let [t, r] of Object.entries(e.contact)) {
				if (u === 0) {
					n.values[t] = r, n.velocities[t] = 0;
					continue;
				}
				let e = n.values[t];
				n.values[t] = r + (e - r) * ud(u), n.velocities[t] = n.velocities[t] * ud(u) + (c > s ? (e - r) * 6 * u * (1 - u) / (c - s) : 0);
			}
		}
		return pu(e.caps, n);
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
			let u = hu(t, n), d = r.loop ?? !1;
			u.intent(l, d);
			let m = i, h = f(s), g = s, _ = a && s < a.start + a.duration ? (t) => ({
				values: Object.fromEntries(e.caps.parameters.map((e) => [e.id, h.values[e.id] + (t - g) * h.velocities[e.id]])),
				velocities: h.velocities
			}) : (e) => fd(m, e);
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
function md(e, t, n, r) {
	let i = pd(e, t, n, !0), a = hu(t, r).motion.durationMs, o;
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
var hd = W().regex(/^motions\/[^/\\:]+\.json$/), gd = J({
	format: Y("koma-rig.release.v1"),
	rigId: W().min(1),
	rigVersion: qc().positive(),
	idle: hd,
	response: hd,
	files: pl(W().regex(/^(?:(?:rig|manifest|acceptance|rig-capabilities(?:\.schema)?)\.json|reference\.png|textures\/[A-Za-z0-9_-]+\.png|motions\/[^/\\:]+\.json)$/), W().regex(/^[a-f0-9]{64}$/))
}), _d = W().min(1), vd = { layerId: _d };
rl({
	semantics: rl({ parameters: q(Hl) }),
	bones: q(zu).default([]),
	bindings: q(td).default([]),
	drawOrder: q(_d).optional(),
	layerSettings: q(od).optional()
}), sl("op", [
	J({
		op: Y("set-parameter"),
		parameter: Hl
	}),
	J({
		op: Y("remove-parameter"),
		parameterId: _d
	}),
	J({
		op: Y("add-bone"),
		boneId: _d,
		name: _d.optional(),
		parentBoneId: _d.optional(),
		start: X.optional(),
		end: X,
		snap: Yc().optional()
	}),
	J({
		op: Y("edit-bone"),
		boneId: _d,
		changes: zu.omit({
			boneId: !0,
			parentBoneId: !0
		}).partial()
	}),
	J({
		op: Y("place-bone"),
		boneId: _d,
		start: X,
		end: X
	}),
	J({
		op: Y("reparent"),
		boneId: _d,
		parentBoneId: _d.nullable()
	}),
	J({
		op: Y("remove-bone"),
		boneId: _d
	}),
	J({
		op: Y("bind"),
		...vd,
		boneId: _d
	}),
	J({
		op: Y("bind-chain"),
		...vd,
		boneChain: q(_d).min(2),
		jointSoftnessPx: K().positive().optional()
	}),
	J({
		op: Y("unbind"),
		...vd
	}),
	od.extend({ op: Y("set-layer") }),
	J({
		op: Y("draw-order"),
		layers: q(_d)
	}),
	J({
		op: Y("create-ffd"),
		...vd,
		parameter: _d,
		size: al([Y(3), Y(4)]),
		locked: q(qc().nonnegative()).optional(),
		maxDisplacementPx: K().nonnegative().optional(),
		minArea: K().positive(),
		minRatio: K().positive()
	}),
	J({
		op: Y("ffd-point"),
		...vd,
		index: qc().nonnegative(),
		offset: X
	}),
	J({
		op: Y("set-mesh"),
		...vd,
		mesh: vu.nullable()
	}),
	J({
		op: Y("set-deformer"),
		...vd,
		deformer: _u.nullable()
	})
]);
// packages/rig-core/dist/spec.js
var yd = W().min(1), bd = (e) => Number(e.toFixed(3)), xd = (e) => [bd(e[0]), bd(e[1])], Sd = J({
	format: Y("koma-rig.spec.v1"),
	rigId: yd,
	rigVersion: qc().positive(),
	canvas: J({
		width: qc().positive(),
		height: qc().positive()
	}),
	coordinates: J({
		origin: Y("top-left"),
		yAxis: Y("down"),
		rotation: Y("clockwise-degrees"),
		translateSpace: Y("parent-local"),
		scaleDefault: Y(1)
	}),
	bones: q(J({
		boneId: yd,
		name: yd,
		parentBoneId: yd.nullable(),
		length: K().nonnegative(),
		restRotation: K(),
		restStart: X,
		restEnd: X
	})),
	layers: q(J({
		layerId: yd,
		name: W(),
		visible: Yc(),
		boundTo: J({
			boneId: yd.optional(),
			boneChain: q(yd).min(2).optional()
		}).optional(),
		deformerKind: hl(["ffd", "ribbon"]).optional(),
		hasMesh: Yc()
	})),
	slots: $l.shape.slots,
	parameters: q(J({
		id: yd,
		meaning: W().min(1),
		unit: W(),
		default: K(),
		referenceRange: dl([K(), K()])
	})).optional()
});
function Cd(e, t) {
	let n = lu.parse(e), r = ld(n, t), i = r.pose(), a = new Map(n.layers.map((e) => [e.layerId, e.name])), o = new Map(r.bindings.map((e) => [e.layerId, e])), s = [];
	for (let [e, t] of r.skeleton.rest) {
		let n = r.skeleton.byId.get(e);
		s.push({
			boneId: e,
			name: n.name ?? n.boneId,
			parentBoneId: n.parentBoneId ?? null,
			length: bd(n.length),
			restRotation: bd(n.rotation),
			restStart: xd(t.start),
			restEnd: xd(t.end)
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
	return Sd.parse({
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
		...l ? { parameters: l } : {}
	});
}
// packages/rig-core/dist/work.js
var wd = W().min(1), Td = J({
	fit: hl(["contain", "cover"]).default("contain"),
	anchor: dl([K().min(0).max(1), K().min(0).max(1)]).default([.5, .5]),
	paddingPx: K().nonnegative().default(0)
}), Ed = Td.partial(), Dd = J({
	format: Y("koma-rig.work.v1"),
	id: wd,
	title: W().min(1).optional(),
	rig: W().min(1),
	performance: W().min(1).optional(),
	poster: W().min(1).optional(),
	viewport: Ed.optional(),
	defaultState: wd.optional()
}), Od = J({
	format: Y("koma-rig.performance.v1"),
	title: W().min(1).optional(),
	author: W().min(1).optional(),
	states: q(wd).optional(),
	triggers: q(wd).optional(),
	layers: J({
		back: al([Y("2d"), Y(!1)]).optional(),
		front: al([Y("2d"), Y(!1)]).optional()
	}).optional()
});
function kd(e) {
	return Td.parse(e ?? {});
}
function Ad(e, t, n, r, i) {
	if (!(n > 0 && r > 0)) throw Error("画布尺寸必须大于 0");
	let { fit: a, anchor: o, paddingPx: s } = kd(i), c = Math.max(0, e - s * 2), l = Math.max(0, t - s * 2);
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
function jd(e, t, n, r, i, a, o, s, c) {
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
function Md(e, t, n, r, i = 2, a = 4096) {
	let o = Number.isFinite(e) && e > 0 ? e : 1, s = Number.isFinite(t) && t > 0 ? t : 1, c = Number.isFinite(i) && i >= 1 ? i : 1, l = Math.max(n, r), u = l > 0 && a > 0 ? Math.max(1, a / l) : c, d = Math.max(1, o * s);
	return Math.min(d, c, u);
}
function Nd(e, t = 10) {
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
function Pd(e = "pause", t = 1e3) {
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
function Fd(e) {
	let t = e.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, (e) => e.startsWith("/") ? " " : "\"\"");
	if (/(^|[;\n])\s*import\s+(?:[\s\S]*?\s+from\s+)?""/m.test(t) || /(^|[;\n])\s*export\s+(?:\*|\{[^}]*\})\s+from\s+""/m.test(t) || /\bimport\s*\(/.test(t)) throw Error("演出脚本必须为单文件自包含 ES Module，不支持外部 import / export-from / 动态 import()，请内联依赖或打包为单文件");
}
// node_modules/pixi.js/lib/environment-browser/browserExt.mjs
var Id = {
	extension: {
		type: C.Environment,
		name: "browser",
		priority: -1
	},
	test: () => !0,
	load: async () => {
		await import("./browserAll-COujiebT.js");
	}
}, Ld = {
	extension: {
		type: C.Environment,
		name: "webworker",
		priority: 0
	},
	test: () => typeof self < "u" && self.WorkerGlobalScope !== void 0,
	load: async () => {
		await import("./webworkerAll-DQc83D85.js");
	}
}, Rd = /* @__PURE__ */ new Set(), zd = !1;
function Bd(e, t, n = 2) {
	let r = t && t.length, i = r ? t[0] * n : e.length;
	Rd.size && Rd.clear();
	let a = Vd(e, 0, i, n, !0), o = [];
	if (!a || a.next === a.prev) return o;
	let s = 0, c = 0, l = 0;
	if (r && (a = Yd(e, t, a, n)), e.length > 80 * n) {
		s = e[0], c = e[1];
		let t = s, r = c;
		for (let a = n; a < i; a += n) {
			let n = e[a], i = e[a + 1];
			n < s && (s = n), i < c && (c = i), n > t && (t = n), i > r && (r = i);
		}
		l = Math.max(t - s, r - c), l = l === 0 ? 0 : 32767 / l;
	}
	return Ud(a, o, s, c, l), o;
}
function Vd(e, t, n, r, i) {
	let a = null;
	if (i === Pf(e, t, n, r) > 0) for (let i = t; i < n; i += r) a = jf(i / r | 0, e[i], e[i + 1], a);
	else for (let i = n - r; i >= t; i -= r) a = jf(i / r | 0, e[i], e[i + 1], a);
	return a && wf(a, a.next) && (Mf(a), a = a.next), a;
}
function Hd(e, t = e) {
	let n = t === e, r = e, i;
	do
		i = !1, r !== r.next && (Rd.size === 0 || !Rd.has(r)) && (wf(r, r.next) || Cf(r.prev, r, r.next) === 0) ? ((n || r === t) && (t = r.prev), zd = !0, Mf(r), r = r.prev, i = !0) : (n || r !== t) && (r = r.next, i = !n);
	while (i || r !== t);
	return t;
}
function Ud(e, t, n, r, i) {
	i && gf(e, n, r, i);
	let a = e, o = !1;
	for (; e.prev !== e.next;) {
		let s = e.prev, c = e.next;
		if (Cf(s, e, c) < 0 && (i ? Gd(e, n, r, i) : Wd(e))) t.push(s.i, e.i, c.i), Mf(e), e = c, a = c;
		else if (e = c, e === a) {
			if (zd = !1, e = Hd(e), zd) {
				a = e;
				continue;
			}
			if (!o) {
				e = Kd(e, t), a = e, o = !0;
				continue;
			}
			qd(e, t, n, r, i);
			break;
		}
	}
}
function Wd(e) {
	let t = e.prev, n = e, r = e.next, i = t.x, a = n.x, o = r.x, s = t.y, c = n.y, l = r.y, u = Math.min(i, a, o), d = Math.min(s, c, l), f = Math.max(i, a, o), p = Math.max(s, c, l), m = r.next;
	for (; m !== t;) {
		if (m.x >= u && m.x <= f && m.y >= d && m.y <= p && (i !== m.x || s !== m.y) && xf(i, s, a, c, o, l, m.x, m.y) && Cf(m.prev, m, m.next) >= 0) return !1;
		m = m.next;
	}
	return !0;
}
function Gd(e, t, n, r) {
	let i = e.prev, a = e, o = e.next, s = i.x, c = a.x, l = o.x, u = i.y, d = a.y, f = o.y, p = Math.min(s, c, l), m = Math.min(u, d, f), h = Math.max(s, c, l), g = Math.max(u, d, f), _ = yf(p, m, t, n, r), v = yf(h, g, t, n, r), y = e.prevZ;
	for (; y && y.z >= _;) {
		if (y.x >= p && y.x <= h && y.y >= m && y.y <= g && y !== o && (s !== y.x || u !== y.y) && xf(s, u, c, d, l, f, y.x, y.y) && Cf(y.prev, y, y.next) >= 0) return !1;
		y = y.prevZ;
	}
	let b = e.nextZ;
	for (; b && b.z <= v;) {
		if (b.x >= p && b.x <= h && b.y >= m && b.y <= g && b !== o && (s !== b.x || u !== b.y) && xf(s, u, c, d, l, f, b.x, b.y) && Cf(b.prev, b, b.next) >= 0) return !1;
		b = b.nextZ;
	}
	return !0;
}
function Kd(e, t) {
	let n = e, r = !1;
	do {
		let i = n.prev, a = n.next.next;
		Tf(i, n, n.next, a, !1) && Of(i, a) && Of(a, i) && (t.push(i.i, n.i, a.i), Mf(n), Mf(n.next), n = e = a, r = !0), n = n.next;
	} while (n !== e);
	return r ? Hd(n) : n;
}
function qd(e, t, n, r, i) {
	let a = e;
	do {
		let e = a.next.next;
		for (; e !== a.prev;) {
			if (a.i !== e.i && Sf(a, e)) {
				let o = Af(a, e);
				a = Hd(a, a.next), o = Hd(o, o.next), Ud(a, t, n, r, i), Ud(o, t, n, r, i);
				return;
			}
			e = e.next;
		}
		a = a.next;
	} while (a !== e);
}
var Jd = !1;
function Yd(e, t, n, r) {
	let i = [];
	for (let n = 0, a = t.length; n < a; n++) {
		let o = Vd(e, t[n] * r, n < a - 1 ? t[n + 1] * r : e.length, r, !1);
		o === o.next && Rd.add(o), i.push(bf(o));
	}
	i.sort(Xd), rf(e.length / r, t.length), af(n, n), Jd = !0;
	for (let e = 0; e < i.length; e++) n = Zd(i[e], n);
	return Jd = !1, Hd(n);
}
function Xd(e, t) {
	return e.x - t.x || e.y - t.y || (e.next.y - e.y) / (e.next.x - e.x) - (t.next.y - t.y) / (t.next.x - t.x);
}
function Zd(e, t) {
	let n = lf(e, t);
	if (!n) return t;
	let r = Af(n, e), i = r.next;
	return af(n, i.next), Hd(r, r.next), Hd(n, n.next);
}
var Qd = 16, $d = /* @__PURE__ */ new Float64Array(), ef = 0, tf = [], nf = [];
function rf(e, t) {
	let n = Math.ceil((e + 2 * t) / Qd) + t + 2;
	$d.length < n * 4 && ($d = new Float64Array(n * 4)), ef = 0;
}
function af(e, t) {
	let n = e;
	do {
		let e = ef++;
		tf[e] = n;
		let r = n.x, i = n.y, a = n.x, o = n.y, s = 0;
		do {
			let t = n.next;
			n.z = e, t.x < r && (r = t.x), t.x > a && (a = t.x), t.y < i && (i = t.y), t.y > o && (o = t.y), n = t;
		} while (++s < Qd && n !== t);
		nf[e] = n;
		let c = e * 4;
		$d[c] = r, $d[c + 1] = i, $d[c + 2] = a, $d[c + 3] = o;
	} while (n !== t);
}
function of(e, t) {
	let n = e.z * 4;
	t.x < $d[n] && ($d[n] = t.x), t.y < $d[n + 1] && ($d[n + 1] = t.y), t.x > $d[n + 2] && ($d[n + 2] = t.x), t.y > $d[n + 3] && ($d[n + 3] = t.y);
}
function sf(e) {
	let t = nf[e];
	for (; t.prev.next !== t;) t = t.next;
	return nf[e] = t, t;
}
function cf(e) {
	let t = tf[e];
	for (; t.prev.next !== t;) t = t.next;
	return tf[e] = t, t;
}
function lf(e, t) {
	let n = t, r = e.x, i = e.y, a = -Infinity, o;
	if (wf(e, n)) return n;
	for (let t = 0, s = 0; t < ef; t++, s += 4) {
		if (i < $d[s + 1] || i > $d[s + 3] || $d[s] > r || $d[s + 2] <= a) continue;
		let c = sf(t);
		n = cf(t);
		do {
			if (n.prev.next === n) {
				if (wf(e, n.next)) return n.next;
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
	for (let t = 0, f = 0; t < ef; t++, f += 4) {
		if ($d[f + 2] < s || $d[f] > r || $d[f + 3] < l || $d[f + 1] > u) continue;
		let p = sf(t);
		n = cf(t);
		do {
			if (n.prev.next === n && r >= n.x && n.x >= s && r !== n.x && xf(i < c ? r : a, i, s, c, i < c ? a : r, i, n.x, n.y)) {
				let t = Math.abs(i - n.y) / (r - n.x);
				(Of(n, e) || n.y === i && n.next.y === i && n.next.x > r) && (t < d || t === d && (n.x > o.x || n.x === o.x && uf(o, n))) && (o = n, d = t);
			}
			n = n.next;
		} while (n !== p);
	}
	return o;
}
function uf(e, t) {
	return Cf(e.prev, e, t.prev) < 0 && Cf(t.next, e, e.next) < 0;
}
var df = [], ff = [], pf = /* @__PURE__ */ new Uint32Array(), mf = /* @__PURE__ */ new Uint32Array(), hf = /* @__PURE__ */ new Uint32Array(256);
function gf(e, t, n, r) {
	let i = e, a = 0;
	do
		i.z = yf(i.x, i.y, t, n, r), df[a++] = i, i = i.next;
	while (i !== e);
	_f(a);
	let o = null;
	for (let e = 0; e < a; e++) {
		let t = df[e];
		t.prevZ = o, o && (o.nextZ = t), o = t;
	}
	o.nextZ = null, df.fill(null, 0, a), ff.fill(null, 0, a);
}
function _f(e) {
	if (e <= 32) for (let t = 1; t < e; t++) {
		let e = df[t], n = e.z, r = t - 1;
		for (; r >= 0 && df[r].z > n;) df[r + 1] = df[r], r--;
		df[r + 1] = e;
	}
	else {
		pf.length < e && (pf = new Uint32Array(e), mf = new Uint32Array(e), ff = Array(e));
		for (let t = 0; t < e; t++) pf[t] = df[t].z;
		vf(e, df, pf, ff, mf, 0), vf(e, ff, mf, df, pf, 8), vf(e, df, pf, ff, mf, 16), vf(e, ff, mf, df, pf, 24);
	}
}
function vf(e, t, n, r, i, a) {
	hf.fill(0);
	for (let t = 0; t < e; t++) hf[n[t] >>> a & 255]++;
	let o = 0;
	for (let e = 0; e < 256; e++) {
		let t = hf[e];
		hf[e] = o, o += t;
	}
	for (let o = 0; o < e; o++) {
		let e = n[o], s = hf[e >>> a & 255]++;
		r[s] = t[o], i[s] = e;
	}
}
function yf(e, t, n, r, i) {
	return e = (e - n) * i | 0, t = (t - r) * i | 0, e = (e | e << 8) & 16711935, e = (e | e << 4) & 252645135, e = (e | e << 2) & 858993459, e = (e | e << 1) & 1431655765, t = (t | t << 8) & 16711935, t = (t | t << 4) & 252645135, t = (t | t << 2) & 858993459, t = (t | t << 1) & 1431655765, e | t << 1;
}
function bf(e) {
	let t = e, n = e;
	do
		(t.x < n.x || t.x === n.x && t.y < n.y) && (n = t), t = t.next;
	while (t !== e);
	return n;
}
function xf(e, t, n, r, i, a, o, s) {
	return (i - o) * (t - s) >= (e - o) * (a - s) && (e - o) * (r - s) >= (n - o) * (t - s) && (n - o) * (a - s) >= (i - o) * (r - s);
}
function Sf(e, t) {
	let n = wf(e, t) && Cf(e.prev, e, e.next) > 0 && Cf(t.prev, t, t.next) > 0;
	return e.next.i !== t.i && (n || Of(e, t) && Of(t, e) && (Cf(e.prev, e, t.prev) !== 0 || Cf(e, t.prev, t) !== 0)) && !Df(e, t) && (n || kf(e, t));
}
function Cf(e, t, n) {
	return (t.y - e.y) * (n.x - t.x) - (t.x - e.x) * (n.y - t.y);
}
function wf(e, t) {
	return e.x === t.x && e.y === t.y;
}
function Tf(e, t, n, r, i = !0) {
	let a = Cf(e, t, n), o = Cf(e, t, r), s = Cf(n, r, e), c = Cf(n, r, t);
	return (a > 0 && o < 0 || a < 0 && o > 0) && (s > 0 && c < 0 || s < 0 && c > 0) ? !0 : i ? !!(a === 0 && Ef(e, n, t) || o === 0 && Ef(e, r, t) || s === 0 && Ef(n, e, r) || c === 0 && Ef(n, t, r)) : !1;
}
function Ef(e, t, n) {
	return t.x <= Math.max(e.x, n.x) && t.x >= Math.min(e.x, n.x) && t.y <= Math.max(e.y, n.y) && t.y >= Math.min(e.y, n.y);
}
function Df(e, t) {
	let n = Math.min(e.x, t.x), r = Math.max(e.x, t.x), i = Math.min(e.y, t.y), a = Math.max(e.y, t.y), o = e;
	do {
		let s = o.next;
		if (o.x > r && s.x > r || o.x < n && s.x < n || o.y > a && s.y > a || o.y < i && s.y < i) o = s;
		else {
			if (o.i !== e.i && s.i !== e.i && o.i !== t.i && s.i !== t.i && Tf(o, s, e, t)) return !0;
			o = s;
		}
	} while (o !== e);
	return !1;
}
function Of(e, t) {
	return Cf(e.prev, e, e.next) < 0 ? Cf(e, t, e.next) >= 0 && Cf(e, e.prev, t) >= 0 : Cf(e, t, e.prev) < 0 || Cf(e, e.next, t) < 0;
}
function kf(e, t) {
	let n = e, r = !1, i = (e.x + t.x) / 2, a = (e.y + t.y) / 2;
	do {
		let e = n.next;
		n.y > a != e.y > a && i < (e.x - n.x) * (a - n.y) / (e.y - n.y) + n.x && (r = !r), n = e;
	} while (n !== e);
	return r;
}
function Af(e, t) {
	let n = Nf(e.i, e.x, e.y), r = Nf(t.i, t.x, t.y), i = e.next, a = t.prev;
	return e.next = t, t.prev = e, n.next = i, i.prev = n, r.next = n, n.prev = r, a.next = r, r.prev = a, r;
}
function jf(e, t, n, r) {
	let i = Nf(e, t, n);
	return r ? (i.next = r.next, i.prev = r, r.next.prev = i, r.next = i) : (i.prev = i, i.next = i), i;
}
function Mf(e) {
	e.next.prev = e.prev, e.prev.next = e.next, e.prevZ && (e.prevZ.nextZ = e.nextZ), e.nextZ && (e.nextZ.prevZ = e.prevZ), Jd && of(e.prev, e.next);
}
function Nf(e, t, n) {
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
function Pf(e, t, n, r) {
	let i = 0;
	for (let a = t, o = n - r; a < n; a += r) i += (e[o] - e[a]) * (e[a + 1] + e[o + 1]), o = a;
	return i;
}
// node_modules/pixi.js/lib/utils/utils.mjs
var Ff = Bd.default || Bd, If;
function Lf(e) {
	return If === void 0 && (If = (() => {
		let t = {
			stencil: !0,
			failIfMajorPerformanceCaveat: e ?? ue.defaultOptions.failIfMajorPerformanceCaveat
		};
		try {
			if (!ae.get().getWebGLRenderingContext()) return !1;
			let e = ae.get().createCanvas().getContext("webgl", t), n = !!e?.getContextAttributes()?.stencil;
			if (e) {
				let t = e.getExtension("WEBGL_lose_context");
				t && t.loseContext();
			}
			return e = null, n;
		} catch {
			return !1;
		}
	})()), If;
}
// node_modules/pixi.js/lib/utils/browser/isWebGPUSupported.mjs
var Rf;
async function zf(e = {}) {
	return Rf === void 0 && (Rf = await (async () => {
		let t = ae.get().getNavigator().gpu;
		if (!t) return !1;
		try {
			return await (await t.requestAdapter(e)).requestDevice(), !0;
		} catch {
			return !1;
		}
	})()), Rf;
}
// node_modules/pixi.js/lib/rendering/renderers/autoDetectRenderer.mjs
var Bf = [
	"webgl",
	"webgpu",
	"canvas"
];
async function Vf(e) {
	let t = [];
	e.preference ? Array.isArray(e.preference) ? t = e.preference.slice() : (t.push(e.preference), Bf.forEach((n) => {
		n !== e.preference && t.push(n);
	})) : t = Bf.slice();
	let n, r = {};
	for (let i = 0; i < t.length; i++) {
		let a = t[i];
		if (a === "webgpu" && await zf()) {
			let { WebGPURenderer: t } = await Promise.resolve().then(() => dy);
			n = t, r = {
				...e,
				...e.webgpu
			};
			break;
		}
		if (a === "webgl" && Lf(e.failIfMajorPerformanceCaveat ?? ue.defaultOptions.failIfMajorPerformanceCaveat)) {
			let { WebGLRenderer: t } = await Promise.resolve().then(() => H_);
			n = t, r = {
				...e,
				...e.webgl
			};
			break;
		}
		if (a === "canvas") {
			let { CanvasRenderer: t } = await Promise.resolve().then(() => eg);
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
var Hf = class {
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
Hf.extension = C.Application;
// node_modules/pixi.js/lib/app/TickerPlugin.mjs
var Uf = class {
	static init(e) {
		e = Object.assign({
			autoStart: !0,
			sharedTicker: !1
		}, e), Object.defineProperty(this, "ticker", {
			configurable: !0,
			set(e) {
				this._ticker && this._ticker.remove(this.render, this), this._ticker = e, e && e.add(this.render, this, oe.LOW);
			},
			get() {
				return this._ticker;
			}
		}), this.stop = () => {
			this._ticker.stop();
		}, this.start = () => {
			this._ticker.start();
		}, this._ticker = null, this.ticker = e.sharedTicker ? re.shared : new re(), e.autoStart && this.start();
	}
	static destroy() {
		if (this._ticker) {
			let e = this._ticker;
			this.ticker = null, e.destroy();
		}
	}
};
Uf.extension = C.Application, h.add(Hf), h.add(Uf);
// node_modules/pixi.js/lib/app/Application.mjs
var Wf = class e {
	constructor(...e) {
		this.stage = new ie(), e[0] !== void 0 && o(f, "Application constructor options are deprecated, please use Application.init() instead.");
	}
	async init(t) {
		t = { ...t }, this.stage ||= new ie(), this.renderer = await Vf(t), e._plugins.forEach((e) => {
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
		return o(f, "Application.view is deprecated, please use Application.canvas instead."), this.renderer.canvas;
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
Wf._plugins = [];
var Gf = Wf;
h.handleByList(C.Application, Gf._plugins), h.add(ce);
// node_modules/parse-svg-path/dist/index.mjs
var Kf = {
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
}, qf = /([astvzqmhlc])([^astvzqmhlc]*)/gi, Jf = /-?[0-9]*\.?[0-9]+(?:e[-+]?\d+)?/gi;
function Yf(e) {
	let t = [];
	return e.replace(qf, (e, n, r) => {
		let i = n.toLowerCase(), a = n, o = Xf(r);
		for (i === "m" && o.length > 2 && (t.push([a, ...o.splice(0, 2)]), i = "l", a = a === "m" ? "l" : "L");;) {
			if (o.length === Kf[i]) return t.push([a, ...o]), "";
			if (o.length < Kf[i]) throw Error("malformed path data");
			t.push([a, ...o.splice(0, Kf[i])]);
		}
	}), t;
}
function Xf(e) {
	let t = e.match(Jf);
	return t ? t.map(Number) : [];
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/parseSVGPath.mjs
function Zf(e, t) {
	let n = Yf(e), r = [], i = null, a = 0, o = 0;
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
			default: I(`Unknown SVG path command: ${c}`);
		}
		c !== "Z" && c !== "z" && i === null && (i = {
			startX: a,
			startY: o
		}, r.push(i));
	}
	return t;
}
// node_modules/pixi.js/lib/maths/shapes/Circle.mjs
var Qf = class t {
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
}, $f = class t {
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
function ep(e) {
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
function tp(e, t, n, r, i, a) {
	let o = e - n, s = t - r, c = i - n, l = a - r, u = o * c + s * l, d = c * c + l * l, f = -1;
	d !== 0 && (f = u / d);
	let p, m;
	f < 0 ? (p = n, m = r) : f > 1 ? (p = i, m = a) : (p = n + f * c, m = r + f * l);
	let h = e - p, g = t - m;
	return h * h + g * g;
}
// node_modules/pixi.js/lib/maths/shapes/Polygon.mjs
var np, rp, ip = class t {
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
		let t = this.getBounds(np), n = e.getBounds(rp);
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
		let { points: i } = this, a = n * (r === .5 ? r : (r - .5) * ep(i) + .5), o = n - a, s = a * a, c = o * o, l = i.length - (this.closePath ? 0 : 2);
		for (let n = 0; n < l; n += 2) {
			let r = i[n], a = i[n + 1], o = i[(n + 2) % i.length], l = i[(n + 3) % i.length];
			if (tp(e, t, r, a, o, l) <= (Math.sign((o - r) * (t - a) - (l - a) * (e - r)) < 0 ? s : c)) return !0;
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
		return o("8.11.0", "Polygon.lastX is deprecated, please use Polygon.lastX instead."), this.points[this.points.length - 2];
	}
	get y() {
		return o("8.11.0", "Polygon.y is deprecated, please use Polygon.lastY instead."), this.points[this.points.length - 1];
	}
	get startX() {
		return this.points[0];
	}
	get startY() {
		return this.points[1];
	}
}, ap = (e, t, n, r, i, a, o) => {
	let s = e - n, c = t - r, l = Math.sqrt(s * s + c * c);
	return l >= i - a && l <= i + o;
}, op = class t {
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
		return (e >= i - l && e <= i + u || e >= h - u && e <= h + l) && t >= f && t <= f + m || (t >= a - l && t <= a + u || t >= g - u && t <= g + l) && e >= d && e <= d + p || e < d && t < f && ap(e, t, d, f, c, u, l) || e > h - c && t < f && ap(e, t, h - c, f, c, u, l) || e > h - c && t > g - c && ap(e, t, h - c, g - c, c, u, l) || e < d && t > g - c && ap(e, t, d, g - c, c, u, l);
	}
	toString() {
		return `[pixi.js/math:RoundedRectangle x=${this.x} y=${this.y}width=${this.width} height=${this.height} radius=${this.radius}]`;
	}
}, sp = class {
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
}, cp = class {
	constructor() {
		this.batches = [];
	}
	reset() {
		this.batches && this.batches.forEach((e) => {
			c.return(e);
		}), this.graphicsData && c.return(this.graphicsData), this.isBatchable = !1, this.context = null, this.batches.length = 0, this.graphicsData = null;
	}
	destroy() {
		this.reset(), this.batches = null;
	}
}, lp = class {
	constructor(e, t) {
		this._renderer = e, this._managedContexts = new ve({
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
			n.bindGroup = Ie(n.textures.textures, n.textures.count, t);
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
function up(e, t, n, r, i, a, o, s = null) {
	let c = 0;
	n *= t, i *= a;
	let l = s.a, u = s.b, d = s.c, f = s.d, p = s.tx, m = s.ty;
	for (; c < o;) {
		let o = e[n], s = e[n + 1];
		r[i] = l * o + d * s + p, r[i + 1] = u * o + f * s + m, i += a, n += t, c++;
	}
}
function dp(e, t, n, r) {
	let i = 0;
	for (t *= n; i < r;) e[t] = 0, e[t + 1] = 0, t += n, i++;
}
// node_modules/pixi.js/lib/rendering/renderers/shared/geometry/utils/transformVertices.mjs
function fp(e, t, n, r, i) {
	let a = t.a, o = t.b, s = t.c, c = t.d, l = t.tx, u = t.ty;
	n ||= 0, r ||= 2, i ||= e.length / r - n;
	let d = n * r;
	for (let t = 0; t < i; t++) {
		let t = e[d], n = e[d + 1];
		e[d] = a * t + s * n + l, e[d + 1] = o * t + c * n + u, d += r;
	}
}
// node_modules/pixi.js/lib/scene/graphics/shared/AbstractBatchableGraphics.mjs
var pp = new F(), mp = class {
	constructor() {
		this.packAsQuad = !1, this.topology = "triangle-list", this.applyTransform = !0, this.roundPixels = 0, this._batcher = null, this._batch = null;
	}
	get blendMode() {
		return this.renderable && this.applyTransform ? this.renderable.groupBlendMode : "normal";
	}
	get color() {
		let e = this.baseColor, t = e >> 16 | e & 65280 | (e & 255) << 16, n = this.renderable;
		return n ? w(t, n.groupColor) + (this.alpha * n.groupAlpha * 255 << 24) : t + (this.alpha * 255 << 24);
	}
	get transform() {
		return this.renderable?.groupTransform || pp;
	}
	reset() {
		this.applyTransform = !0, this.renderable = null, this.topology = "triangle-list";
	}
	destroy() {
		this.renderable = null, this.texture = null, this._batcher = null, this._batch = null;
	}
}, hp = class extends mp {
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
}, gp = {
	extension: {
		type: C.ShapeBuilder,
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
}, _p = {
	...gp,
	extension: {
		...gp.extension,
		name: "ellipse"
	}
}, vp = {
	...gp,
	extension: {
		...gp.extension,
		name: "roundedRectangle"
	}
}, yp = 1e-4, bp = 1e-4;
// node_modules/pixi.js/lib/scene/graphics/shared/buildCommands/buildLine.mjs
function xp(e, t, n, r, i, a, o, s) {
	let c = e - n * i, l = t - r * i, u = e + n * a, d = t + r * a, f, p;
	o ? (f = r, p = -n) : (f = -r, p = n);
	let m = c + f, h = l + p, g = u + f, _ = d + p;
	return s.push(m, h), s.push(g, _), 2;
}
function Sp(e, t, n, r, i, a, o, s) {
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
function Cp(e, t, n, r, i, a) {
	let o = yp;
	if (e.length === 0) return;
	let s = t, c = s.alignment;
	if (t.alignment !== .5) {
		let t = ep(e);
		n && (t *= -1), c = (c - .5) * t + .5;
	}
	let l = new O(e[0], e[1]), u = new O(e[e.length - 2], e[e.length - 1]), d = r, f = Math.abs(l.x - u.x) < o && Math.abs(l.y - u.y) < o;
	if (d) {
		e = e.slice(), f && (e.pop(), e.pop(), u.set(e[e.length - 2], e[e.length - 1]));
		let t = (l.x + u.x) * .5, n = (u.y + l.y) * .5;
		e.unshift(t, n), e.push(t, n);
	}
	let p = i, m = e.length / 2, h = e.length, g = p.length / 2, _ = s.width / 2, v = _ * _, y = s.miterLimit * s.miterLimit, b = e[0], x = e[1], S = e[2], C = e[3], w = 0, ee = 0, T = -(x - C), E = b - S, D = 0, k = 0, A = Math.sqrt(T * T + E * E);
	T /= A, E /= A, T *= _, E *= _;
	let te = c, j = (1 - te) * 2, M = te * 2;
	d || (s.cap === "round" ? h += Sp(b - T * (j - M) * .5, x - E * (j - M) * .5, b - T * j, x - E * j, b + T * M, x + E * M, p, !0) + 2 : s.cap === "square" && (h += xp(b, x, T, E, j, M, !0, p))), p.push(b - T * j, x - E * j), p.push(b + T * M, x + E * M);
	for (let t = 1; t < m - 1; ++t) {
		b = e[(t - 1) * 2], x = e[(t - 1) * 2 + 1], S = e[t * 2], C = e[t * 2 + 1], w = e[(t + 1) * 2], ee = e[(t + 1) * 2 + 1], T = -(x - C), E = b - S, A = Math.sqrt(T * T + E * E), T /= A, E /= A, T *= _, E *= _, D = -(C - ee), k = S - w, A = Math.sqrt(D * D + k * k), D /= A, k /= A, D *= _, k *= _;
		let n = S - b, r = x - C, i = S - w, a = ee - C, o = n * i + r * a, c = r * i - a * n, l = c < 0;
		if (Math.abs(c) < .001 * Math.abs(o)) {
			p.push(S - T * j, C - E * j), p.push(S + T * M, C + E * M), o >= 0 && (s.join === "round" ? h += Sp(S, C, S - T * j, C - E * j, S - D * j, C - k * j, p, !1) + 4 : h += 2, p.push(S - D * M, C - k * M), p.push(S + D * j, C + k * j));
			continue;
		}
		let u = (-T + b) * (-E + C) - (-T + S) * (-E + x), d = (-D + w) * (-k + C) - (-D + S) * (-k + ee), f = (n * d - i * u) / c, m = (a * u - r * d) / c, g = (f - S) * (f - S) + (m - C) * (m - C), O = S + (f - S) * j, te = C + (m - C) * j, N = S - (f - S) * M, P = C - (m - C) * M, F = Math.min(n * n + r * r, i * i + a * a), ne = l ? j : M;
		g <= F + ne * ne * v ? s.join === "bevel" || g / v > y ? (l ? (p.push(O, te), p.push(S + T * M, C + E * M), p.push(O, te), p.push(S + D * M, C + k * M)) : (p.push(S - T * j, C - E * j), p.push(N, P), p.push(S - D * j, C - k * j), p.push(N, P)), h += 2) : s.join === "round" ? l ? (p.push(O, te), p.push(S + T * M, C + E * M), h += Sp(S, C, S + T * M, C + E * M, S + D * M, C + k * M, p, !0) + 4, p.push(O, te), p.push(S + D * M, C + k * M)) : (p.push(S - T * j, C - E * j), p.push(N, P), h += Sp(S, C, S - T * j, C - E * j, S - D * j, C - k * j, p, !1) + 4, p.push(S - D * j, C - k * j), p.push(N, P)) : (p.push(O, te), p.push(N, P)) : (p.push(S - T * j, C - E * j), p.push(S + T * M, C + E * M), s.join === "round" ? h += l ? Sp(S, C, S + T * M, C + E * M, S + D * M, C + k * M, p, !0) + 2 : Sp(S, C, S - T * j, C - E * j, S - D * j, C - k * j, p, !1) + 2 : s.join === "miter" && g / v <= y && (l ? (p.push(N, P), p.push(N, P)) : (p.push(O, te), p.push(O, te)), h += 2), p.push(S - D * j, C - k * j), p.push(S + D * M, C + k * M), h += 2);
	}
	b = e[(m - 2) * 2], x = e[(m - 2) * 2 + 1], S = e[(m - 1) * 2], C = e[(m - 1) * 2 + 1], T = -(x - C), E = b - S, A = Math.sqrt(T * T + E * E), T /= A, E /= A, T *= _, E *= _, p.push(S - T * j, C - E * j), p.push(S + T * M, C + E * M), d || (s.cap === "round" ? h += Sp(S - T * (j - M) * .5, C - E * (j - M) * .5, S - T * j, C - E * j, S + T * M, C + E * M, p, !1) + 2 : s.cap === "square" && (h += xp(S, C, T, E, j, M, !1, p)));
	let N = bp * bp;
	for (let e = g; e < h + g - 2; ++e) b = p[e * 2], x = p[e * 2 + 1], S = p[(e + 1) * 2], C = p[(e + 1) * 2 + 1], w = p[(e + 2) * 2], ee = p[(e + 2) * 2 + 1], Math.abs(b * (C - ee) + S * (ee - x) + w * (x - C)) < N || a.push(e, e + 1, e + 2);
}
// node_modules/pixi.js/lib/scene/graphics/shared/buildCommands/buildPixelLine.mjs
function wp(e, t, n, r) {
	let i = yp;
	if (e.length === 0) return;
	let a = e[0], o = e[1], s = e[e.length - 2], c = e[e.length - 1], l = t || Math.abs(a - s) < i && Math.abs(o - c) < i, u = n, d = e.length / 2, f = u.length / 2;
	for (let t = 0; t < d; t++) u.push(e[t * 2]), u.push(e[t * 2 + 1]);
	for (let e = 0; e < d - 1; e++) r.push(f + e, f + e + 1);
	l && r.push(f + d - 1, f);
}
// node_modules/pixi.js/lib/scene/graphics/shared/utils/triangulateWithHoles.mjs
function Tp(e, t, n, r, i, a, o) {
	let s = Ff(e, t, 2);
	if (!s) return;
	for (let e = 0; e < s.length; e += 3) a[o++] = s[e] + i, a[o++] = s[e + 1] + i, a[o++] = s[e + 2] + i;
	let c = i * r;
	for (let t = 0; t < e.length; t += 2) n[c] = e[t], n[c + 1] = e[t + 1], c += r;
}
// node_modules/pixi.js/lib/scene/graphics/shared/buildCommands/buildPolygon.mjs
var Ep = [], Dp = {
	extension: {
		type: C.ShapeBuilder,
		name: "polygon"
	},
	build(e, t) {
		for (let n = 0; n < e.points.length; n++) t[n] = e.points[n];
		return !0;
	},
	triangulate(e, t, n, r, i, a) {
		Tp(e, Ep, t, n, r, i, a);
	}
}, Op = {
	extension: {
		type: C.ShapeBuilder,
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
}, kp = {
	extension: {
		type: C.ShapeBuilder,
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
}, Ap = [{
	offset: 0,
	color: "white"
}, {
	offset: 1,
	color: "black"
}], jp = class e {
	constructor(...t) {
		this.uid = l("fillGradient"), this._tick = 0, this.type = "linear", this.colorStops = [];
		let n = Fp(t);
		n = {
			...n.type === "radial" ? e.defaultRadialOptions : e.defaultLinearOptions,
			...s(n)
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
		let { x: e, y: t } = this.start, { x: n, y: r } = this.end, i = n - e, o = r - t, s = i < 0 || o < 0;
		if (this._wrapMode === "clamp-to-edge") {
			if (i < 0) {
				let t = e;
				e = n, n = t, i *= -1;
			}
			if (o < 0) {
				let e = t;
				t = r, r = e, o *= -1;
			}
		}
		let c = this.colorStops.length ? this.colorStops : Ap, l = this._textureSize, { canvas: u, context: d } = Pp(l, 1), f = s ? d.createLinearGradient(this._textureSize, 0, 0, 0) : d.createLinearGradient(0, 0, this._textureSize, 0);
		Np(f, c), d.fillStyle = f, d.fillRect(0, 0, l, 1), this.texture = new a({ source: new Re({
			resource: u,
			addressMode: this._wrapMode
		}) });
		let p = Math.sqrt(i * i + o * o), m = Math.atan2(o, i), h = new F();
		h.scale(p / l, 1), h.rotate(m), h.translate(e, t), this.textureSpace === "local" && h.scale(l, l), this.transform = h;
	}
	buildGradient() {
		this.texture || this._tick++, this.type === "linear" ? this.buildLinearGradient() : this.buildRadialGradient();
	}
	buildRadialGradient() {
		if (this.texture) return;
		let e = this.colorStops.length ? this.colorStops : Ap, t = this._textureSize, { canvas: n, context: r } = Pp(t, t), { x: i, y: o } = this.center, { x: s, y: c } = this.outerCenter, l = this.innerRadius, u = this.outerRadius, d = s - u, f = c - u, p = t / (u * 2), m = (i - d) * p, h = (o - f) * p, g = r.createRadialGradient(m, h, l * p, (s - d) * p, (c - f) * p, u * p);
		Np(g, e), r.fillStyle = e[e.length - 1].color, r.fillRect(0, 0, t, t), r.fillStyle = g, r.translate(m, h), r.rotate(this.rotation), r.scale(1, this.scale), r.translate(-m, -h), r.fillRect(0, 0, t, t), this.texture = new a({ source: new Re({
			resource: n,
			addressMode: this._wrapMode
		}) });
		let _ = new F();
		this.textureSpace === "local" ? _.scale(2 * u, 2 * u) : _.scale(1 / p, 1 / p), _.translate(d, f), this.transform = _;
	}
	destroy() {
		this.texture?.destroy(!0), this.texture = null, this.transform = null, this.colorStops = [], this.start = null, this.end = null, this.center = null, this.outerCenter = null;
	}
	get styleKey() {
		return `fill-gradient-${this.uid}-${this._tick}`;
	}
};
jp.defaultLinearOptions = {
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
}, jp.defaultRadialOptions = {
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
var Mp = jp;
function Np(e, t) {
	for (let n = 0; n < t.length; n++) {
		let r = t[n];
		e.addColorStop(r.offset, r.color);
	}
}
function Pp(e, t) {
	let n = ae.get().createCanvas(e, t);
	return {
		canvas: n,
		context: n.getContext("2d")
	};
}
function Fp(e) {
	let t = e[0] ?? {};
	return (typeof t == "number" || e[1]) && (o("8.5.2", "use options object instead"), t = {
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
		textureSize: e[5] ?? Mp.defaultLinearOptions.textureSize
	}), t;
}
// node_modules/pixi.js/lib/scene/graphics/shared/utils/generateTextureFillMatrix.mjs
var Ip = new F(), Lp = new e(), Rp = new F();
function zp(e, t, n, r) {
	let i = t.matrix ? e.copyFrom(t.matrix).invert() : e.identity();
	if (t.textureSpace === "local") {
		let e = n.getBounds(Lp);
		t.width && e.pad(t.width);
		let { x: r, y: a } = e, o = 1 / e.width, s = 1 / e.height, c = -r * o, l = -a * s, u = i.a, d = i.b, f = i.c, p = i.d;
		i.a *= o, i.b *= o, i.c *= s, i.d *= s, i.tx = c * u + l * f + i.tx, i.ty = c * d + l * p + i.ty;
	} else if (t.texture.rotate) {
		let { uvs: e, orig: n } = t.texture;
		i.scale(1 / n.width, 1 / n.height), i.prepend(Rp.set(e.x1 - e.x0, e.y1 - e.y0, e.x3 - e.x0, e.y3 - e.y0, e.x0, e.y0));
	} else i.translate(t.texture.frame.x, t.texture.frame.y), i.scale(1 / t.texture.source.width, 1 / t.texture.source.height);
	let a = t.texture.source.style;
	return !(t.fill instanceof Mp) && a.addressMode === "clamp-to-edge" && (a.addressMode = "repeat", a.update()), r && i.append(Ip.copyFrom(r).invert()), i;
}
// node_modules/pixi.js/lib/scene/graphics/shared/utils/buildContextBatches.mjs
var Bp = {};
h.handleByMap(C.ShapeBuilder, Bp), h.add(Op, Dp, kp, gp, _p, vp);
var Vp = new e(), Hp = new F();
function Up(e, t) {
	let { geometryData: n, batches: r } = t;
	r.length = 0, n.indices.length = 0, n.vertices.length = 0, n.uvs.length = 0;
	for (let t = 0; t < e.instructions.length; t++) {
		let i = e.instructions[t];
		if (i.action === "texture") Wp(i.data, r, n);
		else if (i.action === "fill" || i.action === "stroke") {
			let e = i.action === "stroke", t = i.data.path.shapePath, a = i.data.style, o = i.data.hole;
			e && o && Gp(o.shapePath, a, !0, r, n), o && (t.shapePrimitives[t.shapePrimitives.length - 1].holes = o.shapePath.shapePrimitives), Gp(t, a, e, r, n);
		}
	}
}
function Wp(e, t, n) {
	let r = [], i = Bp.rectangle, a = Vp;
	a.x = e.dx, a.y = e.dy, a.width = e.dw, a.height = e.dh;
	let o = e.transform;
	if (!i.build(a, r)) return;
	let { vertices: s, uvs: l, indices: u } = n, d = u.length, f = s.length / 2;
	o && fp(r, o), i.triangulate(r, s, 2, f, u, d);
	let p = e.image, m = p.uvs;
	l.push(m.x0, m.y0, m.x1, m.y1, m.x3, m.y3, m.x2, m.y2);
	let h = c.get(hp);
	h.indexOffset = d, h.indexSize = u.length - d, h.attributeOffset = f, h.attributeSize = s.length / 2 - f, h.baseColor = e.style, h.alpha = e.alpha, h.texture = p, h.geometryData = n, t.push(h);
}
function Gp(e, t, n, r, i) {
	let { vertices: o, uvs: s, indices: l } = i;
	e.shapePrimitives.forEach(({ shape: e, transform: u, holes: d }) => {
		let f = [], p = Bp[e.type];
		if (!p.build(e, f)) return;
		let m = l.length, h = o.length / 2, g = "triangle-list";
		if (u && fp(f, u), n) {
			let n = e.closePath ?? !0, r = t;
			r.pixelLine ? (wp(f, n, o, l), g = "line-list") : Cp(f, r, !1, n, o, l);
		} else if (d) {
			let e = [], t = f.slice();
			Kp(d).forEach((n) => {
				e.push(t.length / 2), t.push(...n);
			}), Tp(t, e, o, 2, h, l, m);
		} else p.triangulate(f, o, 2, h, l, m);
		let _ = s.length / 2, v = t.texture;
		if (v !== a.WHITE) {
			let n = zp(Hp, t, e, u);
			up(o, 2, h, s, _, 2, o.length / 2 - h, n);
		} else dp(s, _, 2, o.length / 2 - h);
		let y = c.get(hp);
		y.indexOffset = m, y.indexSize = l.length - m, y.attributeOffset = h, y.attributeSize = o.length / 2 - h, y.baseColor = t.color, y.alpha = t.alpha, y.texture = v, y.geometryData = i, y.topology = g, r.push(y);
	});
}
function Kp(e) {
	let t = [];
	for (let n = 0; n < e.length; n++) {
		let r = e[n].shape, i = [];
		Bp[r.type].build(r, i) && t.push(i);
	}
	return t;
}
// node_modules/pixi.js/lib/scene/graphics/shared/GraphicsContextSystem.mjs
var qp = class extends cp {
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
}, Jp = class extends sp {
	get geometry() {
		return o(p, "GraphicsContextRenderData#geometry is deprecated, please use batcher.geometry instead."), this.batcher.geometry;
	}
	_createBatcher(e) {
		return new De({ maxTextures: e });
	}
}, Yp = class e extends lp {
	constructor(e) {
		super(e, "graphicsContext");
	}
	init(t) {
		e.defaultOptions.bezierSmoothness = t?.bezierSmoothness ?? e.defaultOptions.bezierSmoothness;
	}
	_createGpuContext() {
		return new qp();
	}
	_buildContextData(e, t) {
		Up(e, t);
	}
	_getGeometrySize(e) {
		let { vertices: t, indices: n } = e.geometryData;
		return {
			attributes: t.length,
			indices: n.length
		};
	}
	_getRenderData(e) {
		return c.get(Jp, { maxTextures: e });
	}
};
Yp.extension = {
	type: [C.WebGLSystem, C.WebGPUSystem],
	name: "graphicsContext"
}, Yp.defaultOptions = { bezierSmoothness: .5 };
var Xp = Yp, Zp = 8, Qp = 1.1920929e-7, $p = 1;
function em(e, t, n, r, i, a, o, s, c, l) {
	let u = ($p - Math.min(.99, Math.max(0, l ?? Xp.defaultOptions.bezierSmoothness))) / 1;
	return u *= u, tm(t, n, r, i, a, o, s, c, e, u), e;
}
function tm(e, t, n, r, i, a, o, s, c, l) {
	nm(e, t, n, r, i, a, o, s, c, l, 0), c.push(o, s);
}
function nm(e, t, n, r, i, a, o, s, c, l, u) {
	if (u > Zp) return;
	let d = (e + n) / 2, f = (t + r) / 2, p = (n + i) / 2, m = (r + a) / 2, h = (i + o) / 2, g = (a + s) / 2, _ = (d + p) / 2, v = (f + m) / 2, y = (p + h) / 2, b = (m + g) / 2, x = (_ + y) / 2, S = (v + b) / 2;
	if (u > 0) {
		let u = o - e, d = s - t, f = Math.abs((n - o) * d - (r - s) * u), p = Math.abs((i - o) * d - (a - s) * u);
		if (f > Qp && p > Qp) {
			if ((f + p) * (f + p) <= l * (u * u + d * d)) {
				c.push(x, S);
				return;
			}
		} else if (f > Qp) {
			if (f * f <= l * (u * u + d * d)) {
				c.push(x, S);
				return;
			}
		} else if (p > Qp) {
			if (p * p <= l * (u * u + d * d)) {
				c.push(x, S);
				return;
			}
		} else if (u = x - (e + o) / 2, d = S - (t + s) / 2, u * u + d * d <= l) {
			c.push(x, S);
			return;
		}
	}
	nm(e, t, d, f, _, v, x, S, c, l, u + 1), nm(x, S, y, b, h, g, o, s, c, l, u + 1);
}
// node_modules/pixi.js/lib/scene/graphics/shared/buildCommands/buildAdaptiveQuadratic.mjs
var rm = 8, im = 1.1920929e-7, am = 1;
function om(e, t, n, r, i, a, o, s) {
	let c = (am - Math.min(.99, Math.max(0, s ?? Xp.defaultOptions.bezierSmoothness))) / 1;
	return c *= c, sm(t, n, r, i, a, o, e, c), e;
}
function sm(e, t, n, r, i, a, o, s) {
	cm(o, e, t, n, r, i, a, s, 0), o.push(i, a);
}
function cm(e, t, n, r, i, a, o, s, c) {
	if (c > rm) return;
	let l = (t + r) / 2, u = (n + i) / 2, d = (r + a) / 2, f = (i + o) / 2, p = (l + d) / 2, m = (u + f) / 2, h = a - t, g = o - n, _ = Math.abs((r - a) * g - (i - o) * h);
	if (_ > im) {
		if (_ * _ <= s * (h * h + g * g)) {
			e.push(p, m);
			return;
		}
	} else if (h = p - (t + a) / 2, g = m - (n + o) / 2, h * h + g * g <= s) {
		e.push(p, m);
		return;
	}
	cm(e, t, n, l, u, p, m, s, c + 1), cm(e, p, m, d, f, a, o, s, c + 1);
}
// node_modules/pixi.js/lib/scene/graphics/shared/buildCommands/buildArc.mjs
function lm(e, t, n, r, i, a, o, s) {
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
function um(e, t, n, r, i, a) {
	let o = e[e.length - 2], s = e[e.length - 1] - n, c = o - t, l = i - n, u = r - t, d = Math.abs(s * u - c * l);
	if (d < 1e-8 || a === 0) {
		(e[e.length - 2] !== t || e[e.length - 1] !== n) && e.push(t, n);
		return;
	}
	let f = s * s + c * c, p = l * l + u * u, m = s * l + c * u, h = a * Math.sqrt(f) / d, g = a * Math.sqrt(p) / d, _ = h * m / f, v = g * m / p, y = h * u + g * c, b = h * l + g * s, x = c * (g + _), S = s * (g + _), C = u * (h + v), w = l * (h + v), ee = Math.atan2(S - b, x - y), T = Math.atan2(w - b, C - y);
	lm(e, y + t, b + n, a, ee, T, c * l > u * s);
}
// node_modules/pixi.js/lib/scene/graphics/shared/buildCommands/buildArcToSvg.mjs
var dm = Math.PI * 2, fm = {
	centerX: 0,
	centerY: 0,
	ang1: 0,
	ang2: 0
}, pm = ({ x: e, y: t }, n, r, i, a, o, s, c) => {
	e *= n, t *= r;
	let l = i * e - a * t, u = a * e + i * t;
	return c.x = l + o, c.y = u + s, c;
};
function mm(e, t) {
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
var hm = (e, t, n, r) => {
	let i = e * r - t * n < 0 ? -1 : 1, a = e * n + t * r;
	return a > 1 && (a = 1), a < -1 && (a = -1), i * Math.acos(a);
}, gm = (e, t, n, r, i, a, o, s, c, l, u, d, f) => {
	let p = i ** 2, m = a ** 2, h = u ** 2, g = d ** 2, _ = p * m - p * g - m * h;
	_ < 0 && (_ = 0), _ /= p * g + m * h, _ = Math.sqrt(_) * (o === s ? -1 : 1);
	let v = _ * i / a * d, y = _ * -a / i * u, b = l * v - c * y + (e + n) / 2, x = c * v + l * y + (t + r) / 2, S = (u - v) / i, C = (d - y) / a, w = (-u - v) / i, ee = (-d - y) / a, T = hm(1, 0, S, C), E = hm(S, C, w, ee);
	s === 0 && E > 0 && (E -= dm), s === 1 && E < 0 && (E += dm), f.centerX = b, f.centerY = x, f.ang1 = T, f.ang2 = E;
};
function _m(e, t, n, r, i, a, o, s = 0, c = 0, l = 0) {
	if (a === 0 || o === 0) return;
	let u = Math.sin(s * dm / 360), d = Math.cos(s * dm / 360), f = d * (t - r) / 2 + u * (n - i) / 2, p = -u * (t - r) / 2 + d * (n - i) / 2;
	if (f === 0 && p === 0) return;
	a = Math.abs(a), o = Math.abs(o);
	let m = f ** 2 / a ** 2 + p ** 2 / o ** 2;
	m > 1 && (a *= Math.sqrt(m), o *= Math.sqrt(m)), gm(t, n, r, i, a, o, c, l, u, d, f, p, fm);
	let { ang1: h, ang2: g } = fm, { centerX: _, centerY: v } = fm, y = Math.abs(g) / (dm / 4);
	Math.abs(1 - y) < 1e-7 && (y = 1);
	let b = Math.max(Math.ceil(y), 1);
	g /= b;
	let x = e[e.length - 2], S = e[e.length - 1], C = {
		x: 0,
		y: 0
	};
	for (let t = 0; t < b; t++) {
		let t = mm(h, g), { x: n, y: r } = pm(t[0], a, o, d, u, _, v, C), { x: i, y: s } = pm(t[1], a, o, d, u, _, v, C), { x: c, y: l } = pm(t[2], a, o, d, u, _, v, C);
		em(e, x, S, n, r, i, s, c, l), x = c, S = l, h += g;
	}
}
// node_modules/pixi.js/lib/scene/graphics/shared/path/roundShape.mjs
function vm(e, t, n) {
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
function ym(e, t, n, r) {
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
var bm = new e(), xm = class {
	constructor(e) {
		this.shapePrimitives = [], this._currentPoly = null, this._bounds = new d(), this._graphicsPath2D = e, this.signed = e.checkForHoles;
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
		return lm(o, e, t, n, r, i, a), this;
	}
	arcTo(e, t, n, r, i) {
		this._ensurePoly();
		let a = this._currentPoly.points;
		return um(a, e, t, n, r, i), this;
	}
	arcToSvg(e, t, n, r, i, a, o) {
		let s = this._currentPoly.points;
		return _m(s, this._currentPoly.lastX, this._currentPoly.lastY, a, o, e, t, n, r, i), this;
	}
	bezierCurveTo(e, t, n, r, i, a, o) {
		this._ensurePoly();
		let s = this._currentPoly;
		return em(this._currentPoly.points, s.lastX, s.lastY, e, t, n, r, i, a, o), this;
	}
	quadraticCurveTo(e, t, n, r, i) {
		this._ensurePoly();
		let a = this._currentPoly;
		return om(this._currentPoly.points, a.lastX, a.lastY, e, t, n, r, i), this;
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
		return this.drawShape(new Qf(e, t, n), r), this;
	}
	poly(e, t, n) {
		let r = new ip(e);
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
		return e.length < 3 ? this : (n ? ym(this, e, t, r) : vm(this, e, t), this.closePath());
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
		return this.drawShape(new $f(e, t, n, r), i), this;
	}
	roundRect(e, t, n, r, i, a) {
		return this.drawShape(new op(e, t, n, r, i), a), this;
	}
	drawShape(e, t) {
		return this.endPoly(), this.shapePrimitives.push({
			shape: e,
			transform: t
		}), this;
	}
	startPoly(e, t) {
		let n = this._currentPoly;
		return n && this.endPoly(), n = new ip(), n.points.push(e, t), this._currentPoly = n, this;
	}
	endPoly(e = !1) {
		let t = this._currentPoly;
		return t && t.points.length > 2 && (t.closePath = e, this.shapePrimitives.push({ shape: t })), this._currentPoly = null, this;
	}
	_ensurePoly(e = !0) {
		if (!this._currentPoly && (this._currentPoly = new ip(), e)) {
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
			let r = t[n], i = r.shape.getBounds(bm);
			r.transform ? e.addRect(i, r.transform) : e.addRect(i);
		}
		return e;
	}
}, Sm = class e {
	constructor(e, t = !1) {
		this.instructions = [], this.uid = l("graphicsPath"), this._dirty = !0, this.checkForHoles = t, typeof e == "string" ? Zf(e, this) : this.instructions = e?.slice() ?? [];
	}
	get shapePath() {
		return this._shapePath ||= new xm(this), this._dirty && (this._dirty = !1, this._shapePath.buildPath()), this._shapePath;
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
		let a = this.instructions[this.instructions.length - 1], o = this.getLastPoint(O.shared), s = 0, c = 0;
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
		let r = this.instructions[this.instructions.length - 1], i = this.getLastPoint(O.shared), a = 0, o = 0;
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
					_[4] = Cm(_[3], e);
					break;
				case "rect":
					_[4] = Cm(_[4], e);
					break;
				case "ellipse":
					_[8] = Cm(_[8], e);
					break;
				case "roundRect":
					_[5] = Cm(_[5], e);
					break;
				case "addPath":
					_[0].transform(e);
					break;
				case "poly":
					_[2] = Cm(_[2], e);
					break;
				case "regularPoly":
				case "chamferRect":
					_[5] = Cm(_[5], e);
					break;
				case "closePath": break;
				default: I("unknown transform action", g.action);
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
function Cm(e, t) {
	return e ? e.prepend(t) : t.clone();
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/parseSVGFloatAttribute.mjs
function wm(e, t, n) {
	let r = e.getAttribute(t);
	return r ? Number(r) : n;
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/parseSVGDefinitions.mjs
function Tm(e, t) {
	let n = e.querySelectorAll("defs");
	for (let e = 0; e < n.length; e++) {
		let r = n[e];
		for (let e = 0; e < r.children.length; e++) {
			let n = r.children[e];
			switch (n.nodeName.toLowerCase()) {
				case "lineargradient":
					t.defs[n.id] = km(n);
					break;
				case "radialgradient": t.defs[n.id] = Am(n);
			}
		}
	}
}
function Em(e, t, n) {
	let r = e.getAttribute(t);
	if (r?.trim().endsWith("%")) {
		let e = Number(r.trim().slice(0, -1));
		return Number.isNaN(e) ? n : e / 100;
	}
	return wm(e, t, n);
}
function Dm(e) {
	return (e.getAttribute("gradientUnits") || "objectBoundingBox") === "objectBoundingBox" ? "local" : "global";
}
function Om(e) {
	let n = [];
	for (let r = 0; r < e.children.length; r++) {
		let i = e.children[r], a = Em(i, "offset", 0), o = t.shared.setValue(i.getAttribute("stop-color")).toNumber();
		n.push({
			offset: a,
			color: o
		});
	}
	return n;
}
function km(e) {
	let t = Em(e, "x1", 0), n = Em(e, "y1", 0), r = Em(e, "x2", 1), i = Em(e, "y2", 0);
	return new Mp({
		type: "linear",
		start: {
			x: t,
			y: n
		},
		end: {
			x: r,
			y: i
		},
		textureSpace: Dm(e),
		colorStops: Om(e)
	});
}
function Am(e) {
	let t = Em(e, "cx", .5), n = Em(e, "cy", .5), r = Em(e, "r", .5), i = Em(e, "fx", t), a = Em(e, "fy", n), o = Em(e, "fr", 0);
	return new Mp({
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
		textureSpace: Dm(e),
		colorStops: Om(e)
	});
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/utils/extractSvgUrlId.mjs
function jm(e) {
	let t = e.match(/url\s*\(\s*['"]?\s*#([^'"\s)]+)\s*['"]?\s*\)/i);
	return t ? t[1] : "";
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/parseSVGStyle.mjs
var Mm = {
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
function Nm(e, t) {
	let n = e.getAttribute("style"), r = {}, i = {}, a = {
		strokeStyle: r,
		fillStyle: i,
		useFill: !1,
		useStroke: !1
	};
	for (let n in Mm) {
		let r = e.getAttribute(n);
		r && Pm(t, a, n, r.trim());
	}
	if (n) {
		let e = n.split(";");
		for (let n = 0; n < e.length; n++) {
			let [r, i] = e[n].trim().split(":");
			Mm[r] && Pm(t, a, r, i.trim());
		}
	}
	return {
		strokeStyle: a.useStroke ? r : null,
		fillStyle: a.useFill ? i : null,
		useFill: a.useFill,
		useStroke: a.useStroke
	};
}
function Pm(e, n, r, i) {
	switch (r) {
		case "stroke":
			if (i !== "none") {
				if (i.startsWith("url(")) {
					let t = jm(i);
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
					let t = jm(i);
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
function Fm(e) {
	if (e.length <= 2) return !0;
	let t = e.map((e) => e.area).sort((e, t) => t - e), [n, r] = t, i = t[t.length - 1], a = n / r, o = r / i;
	return !(a > 3 && o < 2);
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/utils/pathOperations.mjs
function Im(e) {
	return e.split(/(?=[Mm])/).filter((e) => e.trim().length > 0);
}
function Lm(e) {
	let t = e.match(/[-+]?[0-9]*\.?[0-9]+/g);
	if (!t || t.length < 4) return 0;
	let n = t.map(Number), r = [], i = [];
	for (let e = 0; e < n.length; e += 2) e + 1 < n.length && (r.push(n[e]), i.push(n[e + 1]));
	if (r.length === 0 || i.length === 0) return 0;
	let a = Math.min(...r), o = Math.max(...r), s = Math.min(...i), c = Math.max(...i);
	return (o - a) * (c - s);
}
function Rm(e, t) {
	let n = new Sm(e, !1);
	for (let e of n.instructions) t.instructions.push(e);
}
// node_modules/pixi.js/lib/scene/graphics/shared/svg/SVGParser.mjs
function zm(e, t) {
	if (typeof e == "string") {
		let t = document.createElement("div");
		t.innerHTML = e.trim(), e = t.querySelector("svg");
	}
	let n = {
		context: t,
		defs: {},
		path: new Sm()
	};
	Tm(e, n);
	let r = e.children, { fillStyle: i, strokeStyle: a } = Nm(e, n);
	for (let e = 0; e < r.length; e++) {
		let t = r[e];
		t.nodeName.toLowerCase() !== "defs" && Bm(t, n, i, a);
	}
	return t;
}
function Bm(e, t, n, r) {
	let i = e.children, { fillStyle: a, strokeStyle: o } = Nm(e, t);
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
			let i = e.getAttribute("fill-rule"), a = Im(x), o = i === "evenodd", s = a.length > 1;
			if (o && s) {
				let e = a.map((e) => ({
					path: e,
					area: Lm(e)
				}));
				if (e.sort((e, t) => t.area - e.area), a.length > 3 || !Fm(e)) for (let i = 0; i < e.length; i++) {
					let a = e[i], o = i === 0;
					t.context.beginPath();
					let s = new Sm(void 0, !0);
					Rm(a.path, s), t.context.path(s), o ? (n && t.context.fill(n), r && t.context.stroke(r)) : t.context.cut();
				}
				else for (let i = 0; i < e.length; i++) {
					let a = e[i], o = i % 2 == 1;
					t.context.beginPath();
					let s = new Sm(void 0, !0);
					Rm(a.path, s), t.context.path(s), o ? t.context.cut() : (n && t.context.fill(n), r && t.context.stroke(r));
				}
			} else S = new Sm(x, !i || i === "evenodd"), t.context.path(S), n && t.context.fill(n), r && t.context.stroke(r);
			break;
		}
		case "circle":
			m = wm(e, "cx", 0), h = wm(e, "cy", 0), g = wm(e, "r", 0), t.context.ellipse(m, h, g, g), n && t.context.fill(n), r && t.context.stroke(r);
			break;
		case "rect":
			c = wm(e, "x", 0), l = wm(e, "y", 0), C = wm(e, "width", 0), w = wm(e, "height", 0), _ = wm(e, "rx", 0), v = wm(e, "ry", 0), _ || v ? t.context.roundRect(c, l, C, w, _ || v) : t.context.rect(c, l, C, w), n && t.context.fill(n), r && t.context.stroke(r);
			break;
		case "ellipse":
			m = wm(e, "cx", 0), h = wm(e, "cy", 0), _ = wm(e, "rx", 0), v = wm(e, "ry", 0), t.context.beginPath(), t.context.ellipse(m, h, _, v), n && t.context.fill(n), r && t.context.stroke(r);
			break;
		case "line":
			u = wm(e, "x1", 0), d = wm(e, "y1", 0), f = wm(e, "x2", 0), p = wm(e, "y2", 0), t.context.beginPath(), t.context.moveTo(u, d), t.context.lineTo(f, p), r && t.context.stroke(r);
			break;
		case "polygon":
			b = e.getAttribute("points"), y = b.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi).map(Number), t.context.poly(y, !0), n && t.context.fill(n), r && t.context.stroke(r);
			break;
		case "polyline":
			b = e.getAttribute("points"), y = b.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi).map(Number), t.context.poly(y, !1), r && t.context.stroke(r);
			break;
		case "g":
		case "svg": break;
		default: I(`[SVG parser] <${e.nodeName}> elements unsupported`);
	}
	s && (n = null);
	for (let e = 0; e < i.length; e++) Bm(i[e], t, n, r);
}
// node_modules/pixi.js/lib/scene/graphics/shared/fill/FillPattern.mjs
function Vm(e) {
	return e.texture !== void 0;
}
var Hm = {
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
}, Um = class {
	constructor(e, t) {
		this.uid = l("fillPattern"), this._tick = 0, this.transform = new F();
		let n = Vm(e) ? e : {
			texture: e,
			repetition: t
		};
		this.texture = n.texture, this.textureSpace = n.textureSpace ?? "global";
		let r = n.repetition;
		r && (this.texture.source.style.addressModeU = Hm[r].addressModeU, this.texture.source.style.addressModeV = Hm[r].addressModeV);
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
function Wm(e) {
	return t.isColorLike(e);
}
function Gm(e) {
	return e instanceof Um;
}
function Km(e) {
	return e instanceof Mp;
}
function qm(e) {
	return e instanceof a;
}
function Jm(e, n, r) {
	let i = t.shared.setValue(n ?? 0);
	return e.color = i.toNumber(), e.alpha = i.alpha === 1 ? r.alpha : i.alpha, e.texture = a.WHITE, {
		...r,
		...e
	};
}
function Ym(e, t, n) {
	return e.texture = t, {
		...n,
		...e
	};
}
function Xm(e, t, n) {
	return e.fill = t, e.color = 16777215, e.texture = t.texture, e.matrix = t.transform, e.textureSpace = t.textureSpace, {
		...n,
		...e
	};
}
function Zm(e, t, n) {
	return t.buildGradient(), e.fill = t, e.color = 16777215, e.texture = t.texture, e.matrix = t.transform, e.textureSpace = t.textureSpace, {
		...n,
		...e
	};
}
function Qm(e, n) {
	let r = {
		...n,
		...e
	}, i = t.shared.setValue(r.color);
	return r.alpha *= i.alpha, r.color = i.toNumber(), r;
}
function $m(e, t) {
	if (e == null) return null;
	let n = {}, r = e;
	return Wm(e) ? Jm(n, e, t) : qm(e) ? Ym(n, e, t) : Gm(e) ? Xm(n, e, t) : Km(e) ? Zm(n, e, t) : r.fill && Gm(r.fill) ? Xm(r, r.fill, t) : r.fill && Km(r.fill) ? Zm(r, r.fill, t) : Qm(r, t);
}
function eh(e, t) {
	let { width: n, alignment: r, miterLimit: i, cap: a, join: o, pixelLine: s, ...c } = t, l = $m(e, c);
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
function th(e, t) {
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
var nh = new O(), rh = new F(), ih = class e extends M {
	constructor() {
		super(...arguments), this._gpuData = /* @__PURE__ */ Object.create(null), this.autoGarbageCollect = !0, this._gcLastUsed = -1, this.uid = l("graphicsContext"), this.dirty = !0, this.batchMode = "auto", this.instructions = [], this.destroyed = !1, this._activePath = new Sm(), this._transform = new F(), this._fillStyle = { ...e.defaultFillStyle }, this._strokeStyle = { ...e.defaultStrokeStyle }, this._stateStack = [], this._tick = 0, this._bounds = new d(), this._boundsDirty = !0;
	}
	clone() {
		let t = new e();
		return t.batchMode = this.batchMode, t.instructions = this.instructions.slice(), t._activePath = this._activePath.clone(), t._transform = this._transform.clone(), t._fillStyle = { ...this._fillStyle }, t._strokeStyle = { ...this._strokeStyle }, t._stateStack = this._stateStack.slice(), t._bounds = this._bounds.clone(), t._boundsDirty = !0, t;
	}
	get fillStyle() {
		return this._fillStyle;
	}
	set fillStyle(t) {
		this._fillStyle = $m(t, e.defaultFillStyle);
	}
	get strokeStyle() {
		return this._strokeStyle;
	}
	set strokeStyle(t) {
		this._strokeStyle = eh(t, e.defaultStrokeStyle);
	}
	setFillStyle(t) {
		return this._fillStyle = $m(t, e.defaultFillStyle), this;
	}
	setStrokeStyle(t) {
		return this._strokeStyle = $m(t, e.defaultStrokeStyle), this;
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
		return this._activePath = new Sm(), this;
	}
	fill(t, n) {
		let r, i = this.instructions[this.instructions.length - 1];
		return r = this._tick === 0 && i?.action === "stroke" ? i.data.path : this._activePath.clone(), r && (t != null && (n !== void 0 && typeof t == "number" && (o(f, "GraphicsContext.fill(color, alpha) is deprecated, use GraphicsContext.fill({ color, alpha }) instead"), t = {
			color: t,
			alpha: n
		}), this._fillStyle = $m(t, e.defaultFillStyle)), this.instructions.push({
			action: "fill",
			data: {
				style: this.fillStyle,
				path: r
			}
		}), this.onUpdate(), this._initNextPathLocation(), this._tick = 0), this;
	}
	_initNextPathLocation() {
		let { x: e, y: t } = this._activePath.getLastPoint(O.shared);
		this._activePath.clear(), this._activePath.moveTo(e, t);
	}
	stroke(t) {
		let n, r = this.instructions[this.instructions.length - 1];
		return n = this._tick === 0 && r?.action === "fill" ? r.data.path : this._activePath.clone(), n && (t != null && (this._strokeStyle = eh(t, e.defaultStrokeStyle)), this.instructions.push({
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
		return this._tick++, zm(e, this), this;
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
		return e instanceof F ? (this._transform.set(e.a, e.b, e.c, e.d, e.tx, e.ty), this) : (this._transform.set(e, t, n, r, i, a), this);
	}
	transform(e, t, n, r, i, a) {
		return e instanceof F ? (this._transform.append(e), this) : (rh.set(e, t, n, r, i, a), this._transform.append(rh), this);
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
				t.style.join === "miter" && (i *= th(t.path, t.style.miterLimit));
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
				let o = c[t].transform, l = o ? o.applyInverse(e, nh) : e;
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
ih.defaultFillStyle = {
	color: 16777215,
	alpha: 1,
	texture: a.WHITE,
	matrix: null,
	fill: null,
	textureSpace: "local"
}, ih.defaultStrokeStyle = {
	width: 1,
	color: 16777215,
	alpha: 1,
	alignment: .5,
	miterLimit: 10,
	cap: "butt",
	join: "miter",
	texture: a.WHITE,
	matrix: null,
	fill: null,
	textureSpace: "local",
	pixelLine: !1
};
var ah = ih;
// node_modules/pixi.js/lib/maths/point/pointInTriangle.mjs
function oh(e, t, n, r, i, a, o, s) {
	let c = o - n, l = s - r, u = i - n, d = a - r, f = e - n, p = t - r, m = c * c + l * l, h = c * u + l * d, g = c * f + l * p, _ = u * u + d * d, v = u * f + d * p, y = 1 / (m * _ - h * h), b = (_ * g - h * v) * y, x = (m * v - h * g) * y;
	return b >= 0 && x >= 0 && b + x < 1;
}
// node_modules/pixi.js/lib/scene/graphics/canvas/CanvasGraphicsContextSystem.mjs
var sh = class {
	constructor() {
		this.isBatchable = !1;
	}
	reset() {
		this.isBatchable = !1, this.context = null, this.graphicsData &&= (this.graphicsData.destroy(), null);
	}
	destroy() {
		this.reset();
	}
}, ch = class {
	constructor() {
		this.instructions = new r();
	}
	init() {
		this.instructions.reset();
	}
	destroy() {
		this.instructions.destroy(), this.instructions = null;
	}
}, lh = class e {
	constructor(e) {
		this._renderer = e, this._managedContexts = new ve({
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
		let t = new ch(), n = this.getGpuContext(e);
		return n.graphicsData = t, t.init(), t;
	}
	_initContext(e) {
		let t = new sh();
		return t.context = e, e._gpuData[this._renderer.uid] = t, this._managedContexts.add(e), t;
	}
	destroy() {
		this._managedContexts.destroy(), this._renderer = null;
	}
};
lh.extension = {
	type: [C.CanvasSystem],
	name: "graphicsContext"
}, lh.defaultOptions = { bezierSmoothness: .5 };
var uh = lh, dh = class {
	constructor(e, t) {
		this.state = N.for2d(), this.renderer = e, this._adaptor = t, this.renderer.runners.contextChange.add(this), this._managedGraphics = new ve({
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
dh.extension = {
	type: [C.CanvasPipes],
	name: "graphics"
};
// node_modules/pixi.js/lib/scene/graphics/shared/AbstractGraphicsPipe.mjs
var fh = class {
	constructor() {
		this.batches = [], this.batched = !1;
	}
	destroy() {
		this.batches.forEach((e) => {
			c.return(e);
		}), this.batches.length = 0;
	}
}, ph = class {
	constructor(e, t, n) {
		this.state = N.for2d(), this.renderer = e, this._adaptor = t, this.renderer.runners.contextChange.add(this), this._managedGraphics = new ve({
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
		i.uTransformMatrix = e.groupTransform, i.uRound = t._roundPixels | e._roundPixels, _e(e.groupColorAlpha, i.uColor, 0), this._adaptor.execute(this, e);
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
		let t = new fh();
		return e._gpuData[this.renderer.uid] = t, this._managedGraphics.add(e), t;
	}
	_updateBatchesForRenderable(e, t) {
		let n = this._contextSystem.getGpuContext(e.context), r = this.renderer._roundPixels | e._roundPixels;
		t.batches = n.batches.map((t) => {
			let n = c.get(this._batchableClass);
			return t.copyTo(n), n.renderable = e, n.roundPixels = r, n;
		});
	}
	destroy() {
		this._managedGraphics.destroy(), this.renderer = null, this._adaptor.destroy(), this._adaptor = null, this.state = null;
	}
}, mh = class extends ph {
	constructor(e, t) {
		super(e, t, "graphics"), this._batchableClass = hp;
	}
	get _contextSystem() {
		return this.renderer.graphicsContext;
	}
};
mh.extension = {
	type: [C.WebGLPipes, C.WebGPUPipes],
	name: "graphics"
}, h.add(dh), h.add(mh), h.add(uh), h.add(Xp);
// node_modules/pixi.js/lib/scene/graphics/shared/Graphics.mjs
var hh = class e extends n {
	constructor(e) {
		e instanceof ah && (e = { context: e });
		let { context: t, roundPixels: n, ...r } = e || {};
		super({
			label: "Graphics",
			...r
		}), this.renderPipeId = "graphics", t ? this.context = t : (this.context = this._ownedContext = new ah(), this.context.autoGarbageCollect = this.autoGarbageCollect), this.didViewUpdate = !0, this.allowChildren = !1, this.roundPixels = n ?? !1;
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
		o(f, "Graphics#lineStyle is no longer needed. Use Graphics#setStrokeStyle to set the stroke style.");
		let r = {};
		return e && (r.width = e), t && (r.color = t), n && (r.alpha = n), this.context.strokeStyle = r, this;
	}
	beginFill(e, t) {
		o(f, "Graphics#beginFill is no longer needed. Use Graphics#fill to fill the shape with the desired style.");
		let n = {};
		return e !== void 0 && (n.color = e), t !== void 0 && (n.alpha = t), this.context.fillStyle = n, this;
	}
	endFill() {
		o(f, "Graphics#endFill is no longer needed. Use Graphics#fill to fill the shape with the desired style."), this.context.fill();
		let e = this.context.strokeStyle;
		return (e.width !== ah.defaultStrokeStyle.width || e.color !== ah.defaultStrokeStyle.color || e.alpha !== ah.defaultStrokeStyle.alpha) && this.context.stroke(), this;
	}
	drawCircle(...e) {
		return o(f, "Graphics#drawCircle has been renamed to Graphics#circle"), this._callContextMethod("circle", e);
	}
	drawEllipse(...e) {
		return o(f, "Graphics#drawEllipse has been renamed to Graphics#ellipse"), this._callContextMethod("ellipse", e);
	}
	drawPolygon(...e) {
		return o(f, "Graphics#drawPolygon has been renamed to Graphics#poly"), this._callContextMethod("poly", e);
	}
	drawRect(...e) {
		return o(f, "Graphics#drawRect has been renamed to Graphics#rect"), this._callContextMethod("rect", e);
	}
	drawRoundedRect(...e) {
		return o(f, "Graphics#drawRoundedRect has been renamed to Graphics#roundRect"), this._callContextMethod("roundRect", e);
	}
	drawStar(...e) {
		return o(f, "Graphics#drawStar has been renamed to Graphics#star"), this._callContextMethod("star", e);
	}
}, gh = class e extends D {
	constructor(...t) {
		let n = t[0] ?? {};
		n instanceof Float32Array && (o(f, "use new MeshGeometry({ positions, uvs, indices }) instead"), n = {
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
		]), s = n.shrinkBuffersToFit, c = new j({
			data: r,
			label: "attribute-mesh-positions",
			shrinkToFit: s,
			usage: S.VERTEX | S.COPY_DST
		}), l = new j({
			data: i,
			label: "attribute-mesh-uvs",
			shrinkToFit: s,
			usage: S.VERTEX | S.COPY_DST
		}), u = new j({
			data: a,
			label: "index-mesh-buffer",
			shrinkToFit: s,
			usage: S.INDEX | S.COPY_DST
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
gh.defaultOptions = {
	topology: "triangle-list",
	shrinkBuffersToFit: !1
};
var _h = gh, vh = class {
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
}, yh = class {
	destroy() {}
}, bh = class {
	constructor(e, t) {
		this.localUniforms = new b({
			uTransformMatrix: {
				value: new F(),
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
		}), this.localUniformsBindGroup = new v({ 0: this.localUniforms }), this.renderer = e, this._adaptor = t, this._adaptor.init();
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
		e.state.blend && (e.state.blendMode = Ne(e.groupBlendMode, e.texture._source));
		let t = this.localUniforms;
		t.uniforms.uTransformMatrix = e.groupTransform, t.uniforms.uRound = this.renderer._roundPixels | e._roundPixels, t.update(), _e(e.groupColorAlpha, t.uniforms.uColor, 0), this._adaptor.execute(this, e);
	}
	_getMeshData(e) {
		var t, n;
		return (t = e._gpuData)[n = this.renderer.uid] || (t[n] = new yh()), e._gpuData[this.renderer.uid].meshData || this._initMeshData(e);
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
		return (t = e._gpuData)[n = this.renderer.uid] || (t[n] = new yh()), e._gpuData[this.renderer.uid].batchableMesh || this._initBatchableMesh(e);
	}
	_initBatchableMesh(e) {
		let t = new vh();
		return t.renderable = e, t.setTexture(e._texture), t.transform = e.groupTransform, t.roundPixels = this.renderer._roundPixels | e._roundPixels, e._gpuData[this.renderer.uid].batchableMesh = t, t;
	}
	destroy() {
		this.localUniforms = null, this.localUniformsBindGroup = null, this._adaptor.destroy(), this._adaptor = null, this.renderer = null;
	}
};
// node_modules/pixi.js/lib/scene/mesh/init.mjs
bh.extension = {
	type: [C.WebGLPipes, C.WebGPUPipes],
	name: "mesh"
}, h.add(bh);
// node_modules/pixi.js/lib/scene/mesh/shared/Mesh.mjs
var xh = class extends n {
	constructor(...e) {
		let t = e[0];
		t instanceof D && (o(f, "Mesh: use new Mesh({ geometry, shader }) instead"), t = {
			geometry: t,
			shader: e[1]
		}, e[3] && (o(f, "Mesh: drawMode argument has been removed, use geometry.topology instead"), t.geometry.topology = e[3]));
		let { geometry: n, shader: r, texture: i, roundPixels: s, state: c, ...l } = t;
		super({
			label: "Mesh",
			...l
		}), this.renderPipeId = "mesh", this._shader = null, this.allowChildren = !1, this.shader = r ?? null, this.texture = i ?? r?.texture ?? a.WHITE, this.state = c ?? N.for2d(), this._geometry = n, this._geometry.on("update", this.onViewUpdate, this), this.roundPixels = s ?? !1;
	}
	get material() {
		return o(f, "mesh.material property has been removed, use mesh.shader instead"), this._shader;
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
		e ||= a.EMPTY;
		let t = this._texture;
		t !== e && (t && t.dynamic && t.off("update", this.onViewUpdate, this), e.dynamic && e.on("update", this.onViewUpdate, this), this.shader && (this.shader.texture = e), this._texture = e, this.onViewUpdate());
	}
	get texture() {
		return this._texture;
	}
	get batched() {
		return this._shader || this.state.data & 12 ? !1 : this._geometry instanceof _h ? this._geometry.batchMode === "auto" ? this._geometry.positions.length / 2 <= 100 : this._geometry.batchMode === "batch" : !1;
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
				if (oh(t, n, r[i], r[i + 1], r[a], r[a + 1], r[s], r[s + 1])) return !0;
			}
		} else {
			let e = r.length / 2;
			for (let a = 0; a + 2 < e; a += i) {
				let e = a * 2, i = (a + 1) * 2, o = (a + 2) * 2;
				if (oh(t, n, r[e], r[e + 1], r[i], r[i + 1], r[o], r[o + 1])) return !0;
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
function Sh() {
	let { userAgent: e } = ae.get().getNavigator();
	return /^((?!chrome|android).)*safari/i.test(e);
}
// node_modules/pixi.js/lib/rendering/batcher/canvas/CanvasBatchAdaptor.mjs
var Ch = class e {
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
			let c = s, l = c.texture, u = l ? ze.getCanvasSource(l) : null;
			if (!u) continue;
			let d = l.source.style, f = a.smoothProperty, p = d.scaleMode !== "nearest";
			o[f] !== p && (o[f] = p), a.setBlendMode(n.blendMode);
			let m = i.globalUniforms.globalUniformData?.worldColor ?? 4294967295, h = c.color, g = (m >>> 24 & 255) / 255, _ = (h >>> 24 & 255) / 255, v = i.filter?.alphaMultiplier ?? 1, b = g * _ * v;
			if (b <= 0) continue;
			o.globalAlpha = b;
			let x = m & 16777215, S = h & 16777215, C = ee(w(S, x)), T = l.frame, E = d.addressModeU ?? d.addressMode, D = d.addressModeV ?? d.addressMode, O = e._getPatternRepeat(E, D), k = l.source._resolution ?? l.source.resolution ?? 1, A = c.renderable?.renderGroup?.isCachedAsTexture, te = T.x * k, j = T.y * k, M = T.width * k, N = T.height * k, P = c.bounds, F = i.renderTarget.renderTarget.isRoot, ne = P.minX, re = P.minY, ie = P.maxX - P.minX, ae = P.maxY - P.minY, oe = l.rotate, I = l.uvs, se = Math.min(I.x0, I.x1, I.x2, I.x3, I.y0, I.y1, I.y2, I.y3), ce = Math.max(I.x0, I.x1, I.x2, I.x3, I.y0, I.y1, I.y2, I.y3), le = O !== "no-repeat" && (se < 0 || ce > 1), ue = oe && (!!le || C === 16777215 && !oe);
			ue ? (e._tempPatternMatrix.copyFrom(c.transform), y.matrixAppendRotationInv(e._tempPatternMatrix, oe, ne, re, ie, ae), a.setContextTransform(e._tempPatternMatrix, c.roundPixels === 1, void 0, A && F)) : a.setContextTransform(c.transform, c.roundPixels === 1, void 0, A && F);
			let de = ie, fe = ae, pe = ue ? 0 : ne, me = ue ? 0 : re;
			if (!ue && c.roundPixels === 1 && (pe |= 0, me |= 0), le) {
				let t = u, n = C !== 16777215 && !oe, r = T.width <= l.source.width && T.height <= l.source.height;
				n && r && (t = ze.getTintedCanvas({ texture: l }, C));
				let i = o.createPattern(t, O);
				if (!i) continue;
				let a = de, s = fe;
				if (a === 0 || s === 0) continue;
				let c = 1 / a, d = 1 / s, f = (I.x1 - I.x0) * c, p = (I.y1 - I.y0) * c, m = (I.x3 - I.x0) * d, h = (I.y3 - I.y0) * d, g = I.x0 - f * pe - m * me, _ = I.y0 - p * pe - h * me, v = l.source.pixelWidth, y = l.source.pixelHeight;
				e._tempPatternMatrix.set(f * v, p * y, m * v, h * y, g * v, _ * y), ze.applyPatternTransform(i, e._tempPatternMatrix), o.fillStyle = i, o.fillRect(pe, me, de, fe);
			} else {
				let e = C !== 16777215 || oe ? ze.getTintedCanvas({ texture: l }, C) : u, t = e !== u;
				o.drawImage(e, t ? 0 : te, t ? 0 : j, t ? e.width : M, t ? e.height : N, pe, me, de, fe);
			}
		}
	}
};
Ch._tempPatternMatrix = new F(), Ch.extension = {
	type: [C.CanvasPipesAdaptor],
	name: "batch"
};
var wh = Ch, Th = class {
	constructor() {
		this._tempState = N.for2d(), this._didUploadHash = {};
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
Th.extension = {
	type: [C.WebGLPipesAdaptor],
	name: "batch"
};
// node_modules/pixi.js/lib/rendering/batcher/gpu/GpuBatchAdaptor.mjs
var Eh = N.for2d(), Dh = class {
	start(e, t, n) {
		let r = e.renderer, i = r.encoder, a = n.gpuProgram;
		this._shader = n, this._geometry = t, i.setGeometry(t, a), Eh.blendMode = "normal", r.pipeline.getPipeline(t, a, Eh, void 0, n._overrides);
		let o = r.globalUniforms.bindGroup;
		i.resetBindGroup(1), i.setBindGroup(0, o, a);
	}
	execute(e, t) {
		let n = this._shader.gpuProgram, r = e.renderer, i = r.encoder;
		if (!t.bindGroup) {
			let e = t.textures;
			t.bindGroup = Ie(e.textures, e.count, r.limits.maxBatchableTextures);
		}
		Eh.blendMode = t.blendMode;
		let a = r.bindGroup.getBindGroup(t.bindGroup, n, 1), o = r.pipeline.getPipeline(this._geometry, n, Eh, t.topology, this._shader._overrides);
		t.bindGroup._touch(r.gc.now), i.setPipeline(o), i.renderPassEncoder.setBindGroup(1, a), i.renderPassEncoder.drawIndexed(t.size, 1, t.start);
	}
};
Dh.extension = {
	type: [C.WebGPUPipesAdaptor],
	name: "batch"
};
// node_modules/pixi.js/lib/rendering/mask/color/CanvasColorMaskPipe.mjs
var Oh = class {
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
Oh.extension = {
	type: [C.CanvasPipes],
	name: "colorMask"
};
// node_modules/pixi.js/lib/rendering/mask/stencil/CanvasStencilMaskPipe.mjs
function kh(e, t, n, r, i, a) {
	a = Math.max(0, Math.min(a, Math.min(r, i) / 2)), e.moveTo(t + a, n), e.lineTo(t + r - a, n), e.quadraticCurveTo(t + r, n, t + r, n + a), e.lineTo(t + r, n + i - a), e.quadraticCurveTo(t + r, n + i, t + r - a, n + i), e.lineTo(t + a, n + i), e.quadraticCurveTo(t, n + i, t, n + i - a), e.lineTo(t, n + a), e.quadraticCurveTo(t, n, t + a, n);
}
function Ah(e, t) {
	switch (t.type) {
		case "rectangle": {
			let n = t;
			e.rect(n.x, n.y, n.width, n.height);
			break;
		}
		case "roundedRectangle": {
			let n = t;
			kh(e, n.x, n.y, n.width, n.height, n.radius);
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
function jh(e, t, n) {
	let r = [], i = [], a = [];
	if (!Bp[t.type]?.build(t, r)) return !1;
	Cp(r, n, !1, t.closePath ?? !0, i, a);
	for (let t = 0; t < a.length; t += 3) {
		let n = a[t] * 2, r = a[t + 1] * 2, o = a[t + 2] * 2;
		e.moveTo(i[n], i[n + 1]), e.lineTo(i[r], i[r + 1]), e.lineTo(i[o], i[o + 1]), e.closePath();
	}
	return !0;
}
function Mh(e, t) {
	if (!t?.length) return !1;
	for (let n = 0; n < t.length; n++) {
		let r = t[n];
		if (!r?.shape) continue;
		let i = r.transform, a = i && !i.isIdentity();
		a && (e.save(), e.transform(i.a, i.b, i.c, i.d, i.tx, i.ty)), Ah(e, r.shape), a && e.restore();
	}
	return !0;
}
var Nh = class {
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
		if (!(i instanceof hh)) {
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
				a && (r.save(), r.transform(n.a, n.b, n.c, n.d, n.tx, n.ty)), l && i.style ? s = jh(r, t.shape, i.style) || s : (Ah(r, t.shape), c = Mh(r, t.holes) || c, s = !0), a && r.restore();
			}
		}
		s ? (c ? r.clip("evenodd") : r.clip(), this._canvasMaskStack.push(!0)) : (r.restore(), this._canvasMaskStack.push(!1));
	}
	destroy() {
		this._renderer = null, this._warnedMaskTypes = null, this._canvasMaskStack = null;
	}
	_warnOnce(e, t) {
		this._warnedMaskTypes.has(e) || (this._warnedMaskTypes.add(e), I(t));
	}
};
Nh.extension = {
	type: [C.CanvasPipes],
	name: "stencilMask"
};
// node_modules/pixi.js/lib/rendering/renderers/canvas/utils/mapCanvasBlendModesToPixi.mjs
var Q = "source-over";
function Ph() {
	let e = Le(), t = /* @__PURE__ */ Object.create(null);
	return t.inherit = Q, t.none = Q, t.normal = "source-over", t.add = "lighter", t.multiply = e ? "multiply" : Q, t.screen = e ? "screen" : Q, t.overlay = e ? "overlay" : Q, t.darken = e ? "darken" : Q, t.lighten = e ? "lighten" : Q, t["color-dodge"] = e ? "color-dodge" : Q, t["color-burn"] = e ? "color-burn" : Q, t["hard-light"] = e ? "hard-light" : Q, t["soft-light"] = e ? "soft-light" : Q, t.difference = e ? "difference" : Q, t.exclusion = e ? "exclusion" : Q, t.saturation = e ? "saturation" : Q, t.color = e ? "color" : Q, t.luminosity = e ? "luminosity" : Q, t["linear-burn"] = e ? "color-burn" : Q, t["linear-dodge"] = e ? "color-dodge" : Q, t["linear-light"] = e ? "hard-light" : Q, t["pin-light"] = e ? "hard-light" : Q, t["vivid-light"] = e ? "hard-light" : Q, t["hard-mix"] = Q, t.negation = e ? "difference" : Q, t["normal-npm"] = t.normal, t["add-npm"] = t.add, t["screen-npm"] = t.screen, t.erase = "destination-out", t.subtract = Q, t.divide = Q, t.min = Q, t.max = Q, t;
}
// node_modules/pixi.js/lib/rendering/renderers/canvas/CanvasContextSystem.mjs
var Fh = new F(), Ih = class {
	constructor(e) {
		this.activeResolution = 1, this.smoothProperty = "imageSmoothingEnabled", this.blendModes = Ph(), this._activeBlendMode = "normal", this._projTransform = null, this._outerBlend = !1, this._warnedBlendModes = /* @__PURE__ */ new Set(), this._renderer = e;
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
		let i = r ? F.IDENTITY : this._renderer.globalUniforms.globalUniformData?.worldTransformMatrix || F.IDENTITY, a = Fh;
		a.copyFrom(i), a.append(e);
		let o = this._projTransform, s = this.activeResolution;
		if (n ||= s, o) {
			let e = F.shared;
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
Ih.extension = {
	type: [C.CanvasSystem],
	name: "canvasContext"
};
// node_modules/pixi.js/lib/rendering/renderers/canvas/CanvasLimitsSystem.mjs
var Lh = class {
	constructor() {
		this.maxTextures = 16, this.maxBatchableTextures = 16, this.maxUniformBindings = 0, this.minUniformBufferOffsetAlignment = 0;
	}
	init() {}
};
Lh.extension = {
	type: [C.CanvasSystem],
	name: "limits"
};
// node_modules/pixi.js/lib/scene/graphics/canvas/CanvasGraphicsAdaptor.mjs
var Rh = "#808080", zh = new F(), Bh = new F(), Vh = new F(), Hh = new F(), Uh = new F();
function Wh(e, t, n) {
	e.beginPath();
	for (let r = 0; r < n.length; r += 3) {
		let i = n[r] * 2, a = n[r + 1] * 2, o = n[r + 2] * 2;
		e.moveTo(t[i], t[i + 1]), e.lineTo(t[a], t[a + 1]), e.lineTo(t[o], t[o + 1]), e.closePath();
	}
	e.fill();
}
function Gh(e) {
	return `#${(e & 16777215).toString(16).padStart(6, "0")}`;
}
function Kh(e, t, n, r, i, a) {
	a = Math.max(0, Math.min(a, Math.min(r, i) / 2)), e.moveTo(t + a, n), e.lineTo(t + r - a, n), e.quadraticCurveTo(t + r, n, t + r, n + a), e.lineTo(t + r, n + i - a), e.quadraticCurveTo(t + r, n + i, t + r - a, n + i), e.lineTo(t + a, n + i), e.quadraticCurveTo(t, n + i, t, n + i - a), e.lineTo(t, n + a), e.quadraticCurveTo(t, n, t + a, n);
}
function qh(e, t) {
	switch (t.type) {
		case "rectangle": {
			let n = t;
			e.rect(n.x, n.y, n.width, n.height);
			break;
		}
		case "roundedRectangle": {
			let n = t;
			Kh(e, n.x, n.y, n.width, n.height, n.radius);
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
function Jh(e, t) {
	if (!t?.length) return !1;
	for (let n = 0; n < t.length; n++) {
		let r = t[n];
		if (!r?.shape) continue;
		let i = r.transform, a = i && !i.isIdentity();
		a && (e.save(), e.transform(i.a, i.b, i.c, i.d, i.tx, i.ty)), qh(e, r.shape), a && e.restore();
	}
	return !0;
}
function Yh(e, t, n, r) {
	let i = e.fill;
	if (i instanceof Mp) {
		i.buildGradient();
		let a = i.texture;
		if (a) {
			let o = ze.getTintedPattern(a, t), s = n ? Hh.copyFrom(n).scale(a.source.pixelWidth, a.source.pixelHeight) : Hh.copyFrom(i.transform);
			return r && !e.textureSpace && s.append(r), ze.applyPatternTransform(o, s), o;
		}
	}
	if (i instanceof Um) {
		let e = ze.getTintedPattern(i.texture, t);
		return ze.applyPatternTransform(e, i.transform, !1), e;
	}
	let o = e.texture;
	if (o && o !== a.WHITE) {
		if (!o.source.resource) return Rh;
		let r = ze.getTintedPattern(o, t), i = e.matrix;
		if (n) {
			let { resolution: e } = o.source;
			if (i = Hh.copyFrom(n), o.rotate) {
				let { uvs: t, orig: n } = o;
				i.prepend(Uh.set(t.x1 - t.x0, t.y1 - t.y0, t.x3 - t.x0, t.y3 - t.y0, t.x0, t.y0).invert()).scale(n.width * e, n.height * e);
			} else i.scale(o.source.pixelWidth, o.source.pixelHeight).translate(-o.frame.x * e, -o.frame.y * e);
		}
		return ze.applyPatternTransform(r, i), r;
	}
	return Gh(t);
}
var Xh = class {
	constructor() {
		this.shader = null;
	}
	contextChange(e) {}
	execute(e, t) {
		let n = e.renderer, r = n.canvasContext, i = r.activeContext, o = t.groupTransform, s = n.globalUniforms.globalUniformData?.worldColor ?? 4294967295, c = t.groupColorAlpha, l = (s >>> 24 & 255) / 255, u = (c >>> 24 & 255) / 255, d = n.filter?.alphaMultiplier ?? 1, f = l * u * d;
		if (f <= 0) return;
		let p = s & 16777215, m = c & 16777215, h = ee(w(m, p)), g = n._roundPixels | t._roundPixels;
		i.save(), r.setContextTransform(o, g === 1), r.setBlendMode(t.groupBlendMode);
		let _ = t.context.instructions;
		for (let e = 0; e < _.length; e++) {
			let t = _[e];
			if (t.action === "texture") {
				let e = t.data, n = e.image, a = n ? ze.getCanvasSource(n) : null;
				if (!a) continue;
				let s = e.alpha * f;
				if (s <= 0) continue;
				let c = w(e.style, h);
				i.globalAlpha = s;
				let l = a;
				c !== 16777215 && (l = ze.getTintedCanvas({ texture: n }, c));
				let u = n.frame, d = n.source._resolution ?? n.source.resolution ?? 1, p = u.x * d, m = u.y * d, _ = u.width * d, v = u.height * d;
				l !== a && (p = 0, m = 0);
				let b = e.transform, x = b && !b.isIdentity(), S = n.rotate;
				x || S ? (zh.copyFrom(o), x && zh.append(b), S && y.matrixAppendRotationInv(zh, S, e.dx, e.dy, e.dw, e.dh), r.setContextTransform(zh, g === 1)) : r.setContextTransform(o, g === 1), i.drawImage(l, p, m, l === a ? _ : l.width, l === a ? v : l.height, S ? 0 : e.dx, S ? 0 : e.dy, e.dw, e.dh), (x || S) && r.setContextTransform(o, g === 1);
				continue;
			}
			let n = t.data, s = n?.path?.shapePath;
			if (!s?.shapePrimitives?.length) continue;
			let c = n.style, l = w(c.color, h), u = c.alpha * f;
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
				let n = t.transform, r = n && !n.isIdentity(), s = c.texture && c.texture !== a.WHITE, u = c.textureSpace === "global" ? n : null, f = Yh(c, l, s ? zp(Bh, c, t.shape, u) : null, r ? Vh.copyFrom(o).append(n) : o);
				if (r && (i.save(), i.transform(n.a, n.b, n.c, n.d, n.tx, n.ty)), d) {
					let e = c;
					if (e.alignment !== .5 && !e.pixelLine) {
						let n = [], r = [], a = [];
						Bp[t.shape.type]?.build(t.shape, n) ? (Cp(n, e, !1, t.shape.closePath ?? !0, r, a), i.fillStyle = f, Wh(i, r, a)) : (i.strokeStyle = f, i.beginPath(), qh(i, t.shape), i.stroke());
					} else i.strokeStyle = f, i.beginPath(), qh(i, t.shape), i.stroke();
				} else i.fillStyle = f, i.beginPath(), qh(i, t.shape), Jh(i, t.holes) ? i.fill("evenodd") : i.fill();
				r && i.restore();
			}
		}
		i.restore();
	}
	destroy() {
		this.shader = null;
	}
};
Xh.extension = {
	type: [C.CanvasPipesAdaptor],
	name: "graphics"
};
// node_modules/pixi.js/lib/rendering/renderers/canvas/renderTarget/CanvasRenderTargetAdaptor.mjs
var Zh = class {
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
		I("[CanvasRenderTargetAdaptor] copyDepthTexture is not supported in the canvas renderer");
	}
	destroyGpuRenderTarget(e) {}
	_ensureCanvas(e) {
		let t = e.resource;
		t && g.test(t) || (t = ae.get().createCanvas(e.pixelWidth, e.pixelHeight), e.resource = t), (t.width !== e.pixelWidth || t.height !== e.pixelHeight) && (t.width = e.pixelWidth, t.height = e.pixelHeight);
		let n = t.getContext("2d");
		return {
			canvas: t,
			context: n
		};
	}
}, Qh = class extends Ae {
	constructor(e) {
		super(e), this.adaptor = new Zh(), this.adaptor.init(e, this);
	}
};
Qh.extension = {
	type: [C.CanvasSystem],
	name: "renderTarget"
};
// node_modules/pixi.js/lib/rendering/renderers/canvas/texture/CanvasTextureSystem.mjs
var $h = class {
	constructor(e) {}
	init() {}
	initSource(e) {}
	generateCanvas(e) {
		let t = ae.get().createCanvas(), n = t.getContext("2d"), r = ze.getCanvasSource(e);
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
$h.extension = {
	type: [C.CanvasSystem],
	name: "texture"
};
// node_modules/pixi.js/lib/rendering/renderers/canvas/CanvasRenderer.mjs
var eg = /* @__PURE__ */ A({ CanvasRenderer: () => cg }), tg = [
	...Oe,
	Ih,
	Lh,
	$h,
	Qh
], ng = [
	me,
	je,
	Ee,
	ke,
	Ce,
	Nh,
	Oh,
	ge
], rg = [wh, Xh], ig = [], ag = [], og = [], sg = [];
h.handleByNamedList(C.CanvasSystem, ig), h.handleByNamedList(C.CanvasPipes, ag), h.handleByNamedList(C.CanvasPipesAdaptor, og), h.handleByNamedList(C.CanvasLoader, sg), h.add(...tg, ...ng, ...rg);
var cg = class extends ue {
	constructor() {
		let e = {
			name: "canvas",
			type: ne.CANVAS,
			systems: ig,
			renderPipes: ag,
			renderPipeAdaptors: og,
			loaders: sg
		};
		super(e);
	}
}, lg = /* @__PURE__ */ ((e) => (e[e.ELEMENT_ARRAY_BUFFER = 34963] = "ELEMENT_ARRAY_BUFFER", e[e.ARRAY_BUFFER = 34962] = "ARRAY_BUFFER", e[e.UNIFORM_BUFFER = 35345] = "UNIFORM_BUFFER", e))(lg || {}), ug = class {
	constructor(e, t) {
		this.buffer = e || null, this.updateID = -1, this.byteLength = -1, this.type = t;
	}
	destroy() {
		this.buffer = null, this.updateID = -1, this.byteLength = -1, this.type = -1;
	}
}, dg = class {
	constructor(e) {
		this._boundBuffers = [], this._boundOffsets = [], this._boundSizes = [], this._renderer = e, this._managedBuffers = new ve({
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
		let i = e.data, a = e.descriptor.usage & S.STATIC ? r.STATIC_DRAW : r.DYNAMIC_DRAW;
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
		let { _gl: t } = this, n = lg.ARRAY_BUFFER;
		e.descriptor.usage & S.INDEX ? n = lg.ELEMENT_ARRAY_BUFFER : e.descriptor.usage & S.UNIFORM && (n = lg.UNIFORM_BUFFER);
		let r = new ug(t.createBuffer(), n);
		return e._gpuData[this._renderer.uid] = r, this._managedBuffers.add(e) && (n === lg.ELEMENT_ARRAY_BUFFER ? e.on("update", this._updateIndexBuffer, this) : e.on("update", this.updateBuffer, this)), r;
	}
	_updateIndexBuffer(e) {
		let t = this.getGlBuffer(e);
		t.byteLength < 0 || (this._renderer.context.webGLVersion === 2 ? this._upload(e, t, this._gl.COPY_WRITE_BUFFER) : (this._renderer.geometry._activeVao && this._renderer.geometry.resetState(), this._upload(e, t, t.type)));
	}
	resetState() {
		this._boundBuffers.length = 0;
	}
};
dg.extension = {
	type: [C.WebGLSystem],
	name: "buffer"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/context/GlContextSystem.mjs
var fg = class e {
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
		if (t.context && n && (I("Renderer created with both a context and multiview enabled. Disabling multiView as both cannot work together."), n = !1), this.canvas = n ? ae.get().createCanvas(this._renderer.canvas.width, this._renderer.canvas.height) : this._renderer.view.canvas, t.context) this.initFromContext(t.context);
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
			e !== this.canvas && I("multiView is disabled, but targetCanvas is not the main canvas");
			return;
		}
		let { canvas: t } = this;
		(t.width < e.width || t.height < e.height) && (t.width = Math.max(e.width, e.width), t.height = Math.max(e.height, e.height));
	}
	initFromContext(e) {
		this.gl = e, this.webGLVersion = e instanceof ae.get().getWebGLRenderingContext() ? 1 : 2, this.getExtensions(), this.validateContext(e), this._renderer.runners.contextChange.emit(e);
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
		t && !t.stencil && I("Provided WebGL context does not have a stencil buffer, masks may not render correctly");
		let n = this.supports, r = this.webGLVersion === 2, i = this.extensions;
		n.uint32Indices = r || !!i.uint32ElementIndex, n.uniformBufferObject = r, n.vertexArrayObject = r || !!i.vertexArrayObject, n.srgbTextures = r || !!i.srgb, n.nonPowOf2wrapping = r, n.nonPowOf2mipmaps = r, n.msaa = r, n.uint32Indices || I("Provided WebGL context does not support 32 index buffer, large scenes may not render correctly");
	}
};
fg.extension = {
	type: [C.WebGLSystem],
	name: "context"
}, fg.defaultOptions = {
	context: null,
	premultipliedAlpha: !0,
	preserveDrawingBuffer: !1,
	powerPreference: void 0,
	preferWebGLVersion: 2,
	multiView: !1
};
var pg = fg, mg = /* @__PURE__ */ ((e) => (e[e.RGBA = 6408] = "RGBA", e[e.RGB = 6407] = "RGB", e[e.RG = 33319] = "RG", e[e.RED = 6403] = "RED", e[e.RGBA_INTEGER = 36249] = "RGBA_INTEGER", e[e.RGB_INTEGER = 36248] = "RGB_INTEGER", e[e.RG_INTEGER = 33320] = "RG_INTEGER", e[e.RED_INTEGER = 36244] = "RED_INTEGER", e[e.ALPHA = 6406] = "ALPHA", e[e.LUMINANCE = 6409] = "LUMINANCE", e[e.LUMINANCE_ALPHA = 6410] = "LUMINANCE_ALPHA", e[e.DEPTH_COMPONENT = 6402] = "DEPTH_COMPONENT", e[e.DEPTH_STENCIL = 34041] = "DEPTH_STENCIL", e))(mg || {}), hg = /* @__PURE__ */ ((e) => (e[e.TEXTURE_2D = 3553] = "TEXTURE_2D", e[e.TEXTURE_CUBE_MAP = 34067] = "TEXTURE_CUBE_MAP", e[e.TEXTURE_2D_ARRAY = 35866] = "TEXTURE_2D_ARRAY", e[e.TEXTURE_3D = 32879] = "TEXTURE_3D", e[e.TEXTURE_CUBE_MAP_POSITIVE_X = 34069] = "TEXTURE_CUBE_MAP_POSITIVE_X", e[e.TEXTURE_CUBE_MAP_NEGATIVE_X = 34070] = "TEXTURE_CUBE_MAP_NEGATIVE_X", e[e.TEXTURE_CUBE_MAP_POSITIVE_Y = 34071] = "TEXTURE_CUBE_MAP_POSITIVE_Y", e[e.TEXTURE_CUBE_MAP_NEGATIVE_Y = 34072] = "TEXTURE_CUBE_MAP_NEGATIVE_Y", e[e.TEXTURE_CUBE_MAP_POSITIVE_Z = 34073] = "TEXTURE_CUBE_MAP_POSITIVE_Z", e[e.TEXTURE_CUBE_MAP_NEGATIVE_Z = 34074] = "TEXTURE_CUBE_MAP_NEGATIVE_Z", e))(hg || {}), $ = /* @__PURE__ */ ((e) => (e[e.UNSIGNED_BYTE = 5121] = "UNSIGNED_BYTE", e[e.UNSIGNED_SHORT = 5123] = "UNSIGNED_SHORT", e[e.UNSIGNED_SHORT_5_6_5 = 33635] = "UNSIGNED_SHORT_5_6_5", e[e.UNSIGNED_SHORT_4_4_4_4 = 32819] = "UNSIGNED_SHORT_4_4_4_4", e[e.UNSIGNED_SHORT_5_5_5_1 = 32820] = "UNSIGNED_SHORT_5_5_5_1", e[e.UNSIGNED_INT = 5125] = "UNSIGNED_INT", e[e.UNSIGNED_INT_10F_11F_11F_REV = 35899] = "UNSIGNED_INT_10F_11F_11F_REV", e[e.UNSIGNED_INT_2_10_10_10_REV = 33640] = "UNSIGNED_INT_2_10_10_10_REV", e[e.UNSIGNED_INT_24_8 = 34042] = "UNSIGNED_INT_24_8", e[e.UNSIGNED_INT_5_9_9_9_REV = 35902] = "UNSIGNED_INT_5_9_9_9_REV", e[e.BYTE = 5120] = "BYTE", e[e.SHORT = 5122] = "SHORT", e[e.INT = 5124] = "INT", e[e.FLOAT = 5126] = "FLOAT", e[e.FLOAT_32_UNSIGNED_INT_24_8_REV = 36269] = "FLOAT_32_UNSIGNED_INT_24_8_REV", e[e.HALF_FLOAT = 36193] = "HALF_FLOAT", e))($ || {}), gg = {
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
function _g(e) {
	return gg[e] ?? gg.float32;
}
// node_modules/pixi.js/lib/rendering/renderers/gl/geometry/GlGeometrySystem.mjs
var vg = {
	"point-list": 0,
	"line-list": 1,
	"line-strip": 3,
	"triangle-list": 4,
	"triangle-strip": 5
}, yg = class {
	constructor() {
		this.vaoCache = /* @__PURE__ */ Object.create(null);
	}
	destroy() {
		this.vaoCache = /* @__PURE__ */ Object.create(null);
	}
}, bg = class {
	constructor(e) {
		this._renderer = e, this._activeGeometry = null, this._activeVao = null, this.hasVao = !0, this.hasInstance = !0, this._managedGeometries = new ve({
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
		o || (o = new yg(), e._gpuData[this._renderer.uid] = o, this._managedGeometries.add(e));
		let s = o.vaoCache, c = s[a];
		if (c) return s[t._key] = c, c;
		Ge(e, t._attributeData);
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
				let t = E(o.format), i = _g(o.format);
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
		let { gl: i } = this._renderer, a = this._activeGeometry, o = vg[e || a.topology];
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
bg.extension = {
	type: [C.WebGLSystem],
	name: "geometry"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/GlBackBufferSystem.mjs
var xg = new D({ attributes: { aPosition: [
	-1,
	-1,
	3,
	-1,
	-1,
	3
] } }), Sg = class e {
	constructor(e) {
		this.useBackBuffer = !1, this._useBackBufferThisRender = !1, this._renderer = e;
	}
	init(t = {}) {
		let { useBackBuffer: n, antialias: r } = {
			...e.defaultOptions,
			...t
		};
		this.useBackBuffer = n, this._antialias = r, this._renderer.context.supports.msaa || (I("antialiasing, is not supported on when using the back buffer"), this._antialias = !1), this._state = N.for2d();
		let i = new x({
			vertex: "\n                attribute vec2 aPosition;\n                out vec2 vUv;\n\n                void main() {\n                    gl_Position = vec4(aPosition, 0.0, 1.0);\n\n                    vUv = (aPosition + 1.0) / 2.0;\n\n                    // flip dem UVs\n                    vUv.y = 1.0 - vUv.y;\n                }",
			fragment: "\n                in vec2 vUv;\n                out vec4 finalColor;\n\n                uniform sampler2D uTexture;\n\n                void main() {\n                    finalColor = texture(uTexture, vUv);\n                }",
			name: "big-triangle"
		});
		this._bigTriangleShader = new _({
			glProgram: i,
			resources: { uTexture: a.WHITE.source }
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
			geometry: xg,
			shader: this._bigTriangleShader,
			state: this._state
		}));
	}
	_getBackBufferTexture(e) {
		return this._backBufferTexture = this._backBufferTexture || new a({ source: new i({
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
Sg.extension = {
	type: [C.WebGLSystem],
	name: "backBuffer",
	priority: 1
}, Sg.defaultOptions = { useBackBuffer: !1 };
var Cg = Sg, wg = class {
	constructor(e) {
		this._colorMaskCache = 15, this._renderer = e;
	}
	setMask(e) {
		this._colorMaskCache !== e && (this._colorMaskCache = e, this._renderer.gl.colorMask(!!(e & 8), !!(e & 4), !!(e & 2), !!(e & 1)));
	}
};
wg.extension = {
	type: [C.WebGLSystem],
	name: "colorMask"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/GlEncoderSystem.mjs
var Tg = class {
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
Tg.extension = {
	type: [C.WebGLSystem],
	name: "encoder"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/GlLimitsSystem.mjs
var Eg = class {
	constructor(e) {
		this._renderer = e;
	}
	contextChange() {
		let e = this._renderer.gl;
		this.maxTextures = e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS), this.maxBatchableTextures = se(this.maxTextures, e);
		let t = this._renderer.context.webGLVersion === 2;
		this.maxUniformBindings = t ? e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS) : 0, this.minUniformBufferOffsetAlignment = t ? e.getParameter(e.UNIFORM_BUFFER_OFFSET_ALIGNMENT) : 0;
	}
	destroy() {}
};
Eg.extension = {
	type: [C.WebGLSystem],
	name: "limits"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/GlRenderTarget.mjs
var Dg = class {
	constructor() {
		this.width = -1, this.height = -1, this.msaa = !1, this._attachedMipLevel = 0, this._attachedLayer = 0, this._drawBuffersMask = -1, this._attachedDepthStencilRenderBuffer = null, this.stencilMode = fe.DISABLED, this.stencilReference = 0, this.maskStackIndex = 0;
	}
}, Og = class {
	constructor(e) {
		this._stencilCache = {
			enabled: !1,
			stencilReference: 0,
			stencilMode: fe.NONE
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
		this._stencilCache.enabled = !1, this._stencilCache.stencilMode = fe.NONE, this._stencilCache.stencilReference = 0;
	}
	setStencilMode(e, t) {
		let n = this._activeGpuRenderTarget ??= this._renderer.renderTarget.getGpuRenderTarget(this._activeRenderTarget), r = this._gl, i = Ve[e], a = this._stencilCache;
		n.stencilMode = e, n.stencilReference = t, e === fe.DISABLED ? this._stencilCache.enabled && (this._stencilCache.enabled = !1, r.disable(r.STENCIL_TEST)) : (this._stencilCache.enabled || (this._stencilCache.enabled = !0, r.enable(r.STENCIL_TEST)), (e !== a.stencilMode || a.stencilReference !== t) && (a.stencilMode = e, a.stencilReference = t, r.stencilFunc(this._comparisonFuncMapping[i.stencilBack.compare], t, 255), r.stencilOp(r.KEEP, r.KEEP, this._stencilOpsMapping[i.stencilBack.passOp])));
	}
	destroy() {
		this._renderer.renderTarget.onRenderTargetChange.remove(this), this._renderer = null, this._gl = null, this._activeRenderTarget = null, this._activeGpuRenderTarget = null;
	}
};
Og.extension = {
	type: [C.WebGLSystem],
	name: "stencil"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/utils/createUboElementsSTD40.mjs
var kg = {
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
function Ag(e) {
	let t = e.map((e) => ({
		data: e,
		offset: 0,
		size: 0
	})), n = 0, r = 0;
	for (let e = 0; e < t.length; e++) {
		let i = t[e];
		if (n = kg[i.data.type], !n) throw Error(`Unknown type ${i.data.type}`);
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
function jg(e, t) {
	let n = Math.max(kg[e.data.type] / 16, 1), r = e.data.value.length / e.data.size, i = (4 - r % 4) % 4, a = e.data.type.indexOf("i32") >= 0 ? "dataInt32" : "data";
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
function Mg(e) {
	return Be(e, Xe, jg);
}
// node_modules/pixi.js/lib/rendering/renderers/gl/GlUboSystem.mjs
var Ng = class extends Ze {
	constructor() {
		super({
			createUboElements: Ag,
			generateUboSync: Mg
		});
	}
};
Ng.extension = {
	type: [C.WebGLSystem],
	name: "ubo"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/renderTarget/GlRenderTargetAdaptor.mjs
var Pg = class {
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
			e ? e.drawBuffersWEBGL(r) : I("[RenderTexture] This WebGL1 context does not support rendering to multiple targets");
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
		let t = this._renderer.gl, n = new Dg();
		n._attachedMipLevel = 0, n._attachedLayer = 0;
		let r = e.colorTexture;
		return r instanceof g ? (this._renderer.context.ensureCanvasSize(r.resource), n.framebuffer = null, n) : (n.width = e.pixelWidth, n.height = e.pixelHeight, e.colorAttachments.length === 0 ? this._initDepth(e, n) : this._initColor(e, n), e.depthStencilAttachment && !n.msaa && this._attachDepthStencilTexture(e, 0, 0), t.bindFramebuffer(t.FRAMEBUFFER, null), this._boundFramebuffer = null, n);
	}
	destroyGpuRenderTarget(e) {
		let t = this._renderer.gl;
		e.framebuffer &&= (t.deleteFramebuffer(e.framebuffer), null), e.resolveTargetFramebuffer &&= (t.deleteFramebuffer(e.resolveTargetFramebuffer), null), e.depthStencilRenderBuffer &&= (t.deleteRenderbuffer(e.depthStencilRenderBuffer), null);
	}
	clear(e, t, n, r, i = 0, a = 0) {
		if (a !== 0) throw Error("[RenderTargetSystem] Clearing array layers is not supported in WebGL renderer.");
		typeof t == "boolean" && (t = t ? Se.ALL : Se.NONE);
		let o = e.colorAttachments, s = 0;
		if (t & Se.COLOR) for (let e = 0; e < o.length; e++) o[e].loadOp !== "load" && (s |= 1 << e);
		if (s || (t &= ~Se.COLOR), !t) return;
		let c = this._renderer.gl, l = !!(t & Se.DEPTH) && !this._renderer.state.depthMaskEnabled;
		if (l && c.depthMask(!0), t & Se.COLOR) {
			let r = this._renderTargetSystem.getGpuRenderTarget(e);
			if (this._renderer.context.webGLVersion === 2 && (o.length > 1 || te(o[0].texture.format)) && r.framebuffer === this._boundFramebuffer) {
				let i = r._drawBuffersMask;
				this._setDrawBuffers(e, (1 << o.length) - 1), this._clearEachAttachment(e, s, n), i !== -1 && this._setDrawBuffers(e, i), t &= ~Se.COLOR;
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
			a.antialias && (n.context.supports.msaa ? t.msaa = !0 : I("[RenderTexture] Antialiasing on textures is not supported in WebGL1")), n.texture.bindSource(a, 0);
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
		this._renderer.context.multiView && g.test(t) && this._renderer.context.ensureCanvasSize(t);
	}
	postrender(e) {
		if (!this._renderer.context.multiView || e.colorAttachments.length === 0) return;
		let t = e.colorAttachments[0].texture;
		if (g.test(t.resource)) {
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
}, Fg = class extends Ae {
	constructor(e) {
		super(e), this.adaptor = new Pg(), this.adaptor.init(e, this);
	}
	resetState() {
		this.adaptor.resetState();
	}
};
Fg.extension = {
	type: [C.WebGLSystem],
	name: "renderTarget"
};
// node_modules/pixi.js/lib/rendering/renderers/shared/texture/TextureView.mjs
var Ig = class extends M {
	constructor(e, t) {
		super(), this._resourceType = "textureView", this._resourceId = l("resource"), this.source = e, this.viewDescriptor = t, this._onChange = this._onChange.bind(this), this._onDestroy = this._onDestroy.bind(this), this.source.on("change", this._onChange), this.source.on("destroy", this._onDestroy);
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
function Lg(e) {
	let t = {};
	for (let n in e) t[e[n]] = n;
	return t;
}
function Rg(e, t) {
	let n = [], r = ["\n        var g = s.groups;\n        var sS = r.shader;\n        var p = s.glProgram;\n        var ugS = r.uniformGroup;\n        var resources;\n    "], a = !1, o = 0, s = t._getProgramData(e.glProgram);
	for (let c in e.groups) {
		let l = e.groups[c], u = l.layout ? Lg(l.layout) : e._uniformBindMap[c];
		n.push(`
            resources = g[${c}].resources;
        `);
		for (let c in l.resources) {
			let d = l.resources[c];
			if (d instanceof b && !d.ubo) n.push(`
                    ugS.updateUniformGroup(resources[${c}], p, sD);
                `);
			else if (d instanceof b || d instanceof qe) {
				let t = u[Number(c)];
				e.glProgram._uniformBlockData[t] && n.push(`
                        sS.bindUniformBlock(
                            resources[${c}],
                            '${t}'
                        );
                    `);
			} else if (d instanceof i || d instanceof Ig) {
				let e = u[Number(c)], i = s.uniformData[e];
				i && (a || (a = !0, r.push("\n                        var tS = r.texture;\n                        ")), t._gl.uniform1i(i.location, o), n.push(`
                        tS.bind(resources[${c}], ${o});
                    `), o++);
			}
		}
	}
	let c = [...r, ...n].join("\n");
	return Function("r", "s", "sD", c);
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/GlProgramData.mjs
var zg = class {
	constructor(e, t) {
		this.program = e, this.uniformData = t, this.uniformGroups = {}, this.uniformDirtyGroups = {};
	}
	destroy() {
		this.uniformData = null, this.uniformGroups = null, this.uniformDirtyGroups = null, this.program = null;
	}
};
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/program/compileShader.mjs
function Bg(e, t, n) {
	let r = e.createShader(t);
	return e.shaderSource(r, n), e.compileShader(r), r;
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/program/defaultValue.mjs
function Vg(e) {
	let t = Array(e);
	for (let e = 0; e < t.length; e++) t[e] = !1;
	return t;
}
function Hg(e, t) {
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
		case "bvec2": return Vg(2 * t);
		case "bvec3": return Vg(3 * t);
		case "bvec4": return Vg(4 * t);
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
var Ug = null, Wg = {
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
}, Gg = {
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
function Kg(e, t) {
	if (!Ug) {
		let t = Object.keys(Wg);
		Ug = {};
		for (let n = 0; n < t.length; ++n) {
			let r = t[n];
			Ug[e[r]] = Wg[r];
		}
	}
	return Ug[t];
}
function qg(e, t) {
	return Gg[Kg(e, t)] || "float32";
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/program/extractAttributesFromGlProgram.mjs
function Jg(e, t, n = !1) {
	let r = {}, i = t.getProgramParameter(e, t.ACTIVE_ATTRIBUTES);
	for (let n = 0; n < i; n++) {
		let i = t.getActiveAttrib(e, n);
		if (i.name.startsWith("gl_")) continue;
		let a = qg(t, i.type);
		r[i.name] = {
			location: 0,
			format: a,
			stride: E(a).stride,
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
function Yg(e, t, n = 0) {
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
function Xg(e, t) {
	let n = {}, r = t.getProgramParameter(e, t.ACTIVE_UNIFORMS);
	for (let i = 0; i < r; i++) {
		let r = t.getActiveUniform(e, i), a = r.name.replace(/\[.*?\]$/, ""), o = !!r.name.match(/\[.*?\]$/), s = Kg(t, r.type);
		n[a] = {
			name: a,
			index: i,
			type: s,
			size: r.size,
			isArray: o,
			value: Hg(s, r.size)
		};
	}
	return n;
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/program/logProgramError.mjs
function Zg(e, t) {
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
function Qg(e, t, n, r) {
	e.getProgramParameter(t, e.LINK_STATUS) || (e.getShaderParameter(n, e.COMPILE_STATUS) || Zg(e, n), e.getShaderParameter(r, e.COMPILE_STATUS) || Zg(e, r), console.error("PixiJS Error: Could not initialize shader."), e.getProgramInfoLog(t) !== "" && console.warn("PixiJS Warning: gl.getProgramInfoLog()", e.getProgramInfoLog(t)));
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/program/generateProgram.mjs
function $g(e, t) {
	let n = Bg(e, e.VERTEX_SHADER, t.vertex), r = Bg(e, e.FRAGMENT_SHADER, t.fragment), i = e.createProgram();
	e.attachShader(i, n), e.attachShader(i, r);
	let a = t.transformFeedbackVaryings;
	a && (typeof e.transformFeedbackVaryings == "function" ? e.transformFeedbackVaryings(i, a.names, a.bufferMode === "separate" ? e.SEPARATE_ATTRIBS : e.INTERLEAVED_ATTRIBS) : I("TransformFeedback is not supported but TransformFeedbackVaryings are given.")), e.linkProgram(i), e.getProgramParameter(i, e.LINK_STATUS) || Qg(e, i, n, r), t._attributeData = Jg(i, e, !/^[ \t]*#[ \t]*version[ \t]+300[ \t]+es[ \t]*$/m.test(t.vertex)), t._uniformData = Xg(i, e), t._uniformBlockData = Yg(i, e, +!!a);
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
			value: Hg(r.type, r.size)
		};
	}
	return new zg(i, o);
}
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/GlShaderSystem.mjs
var e_ = { textureCount: 0 }, t_ = class {
	constructor(e) {
		this._activeProgram = null, this._programDataHash = /* @__PURE__ */ Object.create(null), this._shaderSyncFunctions = /* @__PURE__ */ Object.create(null), this._renderer = e;
	}
	contextChange(e) {
		this._gl = e, this._programDataHash = /* @__PURE__ */ Object.create(null), this._shaderSyncFunctions = /* @__PURE__ */ Object.create(null), this._activeProgram = null;
	}
	bind(e, t) {
		if (this._setProgram(e.glProgram), t) return;
		e_.textureCount = 0;
		let n = this._shaderSyncFunctions[e.glProgram._key];
		n ||= this._shaderSyncFunctions[e.glProgram._key] = this._generateShaderSync(e, this), n(this._renderer, e, e_);
	}
	updateUniformGroup(e) {
		this._renderer.uniformGroup.updateUniformGroup(e, this._activeProgram, e_);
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
		o % c !== 0 && I(`[GlShaderSystem] uniform block "${t}" has a BufferResource offset of ${o}, which is not a multiple of renderer.limits.minUniformBufferOffsetAlignment (${c}). WebGL will not bind it.`), n.bindBufferRange(a, r, o, s);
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
		return this._programDataHash[t] = $g(this._gl, e), this._programDataHash[t];
	}
	destroy() {
		for (let e of Object.keys(this._programDataHash)) this._programDataHash[e].destroy();
		this._programDataHash = null, this._shaderSyncFunctions = null, this._activeProgram = null, this._renderer = null, this._gl = null;
	}
	_generateShaderSync(e, t) {
		return Rg(e, t);
	}
	resetState() {
		this._activeProgram = null;
	}
};
t_.extension = {
	type: [C.WebGLSystem],
	name: "shader"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/shader/utils/generateUniformsSyncTypes.mjs
var n_ = {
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
}, r_ = {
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
function i_(e, t) {
	let n = ["\n        var v = null;\n        var cv = null;\n        var cu = null;\n        var t = 0;\n        var gl = renderer.gl;\n        var name = null;\n    "];
	for (let r in e.uniforms) {
		if (!t[r]) {
			e.uniforms[r] instanceof b ? e.uniforms[r].ubo ? n.push(`
                        renderer.shader.bindUniformBlock(uv.${r}, "${r}");
                    `) : n.push(`
                        renderer.shader.updateUniformGroup(uv.${r});
                    `) : e.uniforms[r] instanceof qe && n.push(`
                        renderer.shader.bindBufferResource(uv.${r}, "${r}");
                    `);
			continue;
		}
		let i = e.uniformStructures[r], a = !1;
		for (let e = 0; e < Je.length; e++) {
			let t = Je[e];
			if (i.type === t.type && t.test(i)) {
				n.push(`name = "${r}";`, Je[e].uniform), a = !0;
				break;
			}
		}
		if (!a) {
			let e = (i.size === 1 ? n_ : r_)[i.type].replace("location", `ud["${r}"].location`);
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
var a_ = class {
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
		return i_(e, t);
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
a_.extension = {
	type: [C.WebGLSystem],
	name: "uniformGroup"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/state/mapWebGLBlendModesToPixi.mjs
function o_(e) {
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
	], t.erase = [e.ZERO, e.ONE_MINUS_SRC_ALPHA], !(e instanceof ae.get().getWebGLRenderingContext())) t.min = [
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
var { BLEND: s_, OFFSET: c_, CULLING: l_, DEPTH_TEST: u_, WINDING: d_, DEPTH_MASK: f_ } = k, p_ = class e {
	constructor(e) {
		this._invertFrontFace = !1, this._renderer = e, this.gl = null, this.stateId = 0, this.polygonOffset = 0, this.blendMode = "none", this._blendEq = !1, this.map = [], this.map[s_] = this.setBlend, this.map[c_] = this.setOffset, this.map[l_] = this.setCullFace, this.map[u_] = this.setDepthTest, this.map[d_] = this.setFrontFace, this.map[f_] = this.setDepthMask, this.checks = [], this.defaultState = N.for2d(), e.renderTarget.onRenderTargetChange.add(this);
	}
	onRenderTargetChange(e) {
		this._invertFrontFace = this._renderer.renderTarget.isFrontFaceInverted(e, e.flipY), this._cullFace ? this.setFrontFace(this._frontFace) : this._frontFaceDirty = !0;
	}
	contextChange(e) {
		this.gl = e, this.blendModesMap = o_(e), this.resetState();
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
		return !!(this.stateId & 1 << f_);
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
p_.extension = {
	type: [C.WebGLSystem],
	name: "state"
};
var m_ = p_, h_ = class {
	constructor(e) {
		this.target = hg.TEXTURE_2D, this._layerInitMask = 0, this.msaaRenderBuffer = null, this.msaaWidth = -1, this.msaaHeight = -1, this.texture = e, this.width = -1, this.height = -1, this.type = $.UNSIGNED_BYTE, this.internalFormat = mg.RGBA, this.format = mg.RGBA, this.samplerType = 0;
	}
	destroy() {}
}, g_ = [
	new e(),
	new e(),
	new e()
], __ = {
	id: "buffer",
	upload(e, t, n, r, i, a = !1) {
		let o = i || t.target, s = e.resource;
		if (o === hg.TEXTURE_3D || o === hg.TEXTURE_2D_ARRAY) {
			a || t.width !== e.width || t.height !== e.height ? n.texImage3D(o, 0, t.internalFormat, e.width, e.height, e.depthOrArrayLayers, 0, t.format, t.type, s) : n.texSubImage3D(o, 0, 0, 0, 0, e.width, e.height, e.depthOrArrayLayers, t.format, t.type, s), t.width = e.width, t.height = e.height;
			return;
		}
		let c = e.width * e.height, l = a || t.width !== e.width || t.height !== e.height, u = e._updateStart > 0 || e._updateEnd < c;
		if (l) n.texImage2D(o, 0, t.internalFormat, e.width, e.height, 0, t.format, t.type, s);
		else if (u) {
			let r = s.length / c, i = Qe(e._updateStart, e._updateEnd, e.width, e.height, g_);
			for (let a = 0; a < i; a++) {
				let i = g_[a], c = (i.y * e.width + i.x) * r;
				n.texSubImage2D(o, 0, i.x, i.y, i.width, i.height, t.format, t.type, s.subarray(c, c + i.width * i.height * r));
			}
		} else n.texSubImage2D(o, 0, 0, 0, e.width, e.height, t.format, t.type, s);
		t.width = e.width, t.height = e.height;
	}
}, v_ = {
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
}, y_ = {
	id: "compressed",
	upload(e, t, n, r, i, a) {
		let o = i ?? t.target;
		n.pixelStorei(n.UNPACK_ALIGNMENT, 4);
		let s = e.pixelWidth, c = e.pixelHeight, l = !!v_[e.format];
		for (let r = 0; r < e.resource.length; r++) {
			let i = e.resource[r];
			l ? n.compressedTexImage2D(o, r, t.internalFormat, s, c, 0, i) : n.texImage2D(o, r, t.internalFormat, s, c, 0, t.format, t.type, i), s = Math.max(s >> 1, 1), c = Math.max(c >> 1, 1);
		}
	}
}, b_ = [
	"right",
	"left",
	"top",
	"bottom",
	"front",
	"back"
];
function x_(e) {
	return {
		id: "cube",
		upload(t, n, r, i) {
			let a = t.faces;
			for (let t = 0; t < b_.length; t++) {
				let o = a[b_[t]];
				o.resource && ((e[o.uploadMethodId] || e.image).upload(o, n, r, i, hg.TEXTURE_CUBE_MAP_POSITIVE_X + t, !(n._layerInitMask & 1 << t)), n._layerInitMask |= 1 << t);
			}
			n.width = t.pixelWidth, n.height = t.pixelHeight;
		}
	};
}
// node_modules/pixi.js/lib/rendering/renderers/gl/texture/uploaders/glUploadImageResource.mjs
var S_ = {
	id: "image",
	upload(e, t, n, r, i, a = !1) {
		let o = i || t.target, s = e.pixelWidth, c = e.pixelHeight, l = e.resourceWidth, u = e.resourceHeight, d = r === 2, f = a || t.width !== s || t.height !== c, p = l >= s && u >= c, m = e.resource;
		(d ? C_ : w_)(n, o, t, s, c, l, u, m, f, p), t.width = s, t.height = c;
	}
};
function C_(e, t, n, r, i, a, o, s, c, l) {
	l ? c ? e.texImage2D(t, 0, n.internalFormat, r, i, 0, n.format, n.type, s) : e.texSubImage2D(t, 0, 0, 0, n.format, n.type, s) : (c && e.texImage2D(t, 0, n.internalFormat, r, i, 0, n.format, n.type, null), e.texSubImage2D(t, 0, 0, 0, a, o, n.format, n.type, s));
}
function w_(e, t, n, r, i, a, o, s, c, l) {
	l ? c ? e.texImage2D(t, 0, n.internalFormat, n.format, n.type, s) : e.texSubImage2D(t, 0, 0, 0, n.format, n.type, s) : (c && e.texImage2D(t, 0, n.internalFormat, r, i, 0, n.format, n.type, null), e.texSubImage2D(t, 0, 0, 0, n.format, n.type, s));
}
// node_modules/pixi.js/lib/rendering/renderers/gl/texture/uploaders/glUploadVideoResource.mjs
var T_ = Sh(), E_ = {
	id: "video",
	upload(e, t, n, r, i, a = T_) {
		if (e.isValid) S_.upload(e, t, n, r, i, a);
		else {
			let e = i ?? t.target;
			n.texImage2D(e, 0, t.internalFormat, 1, 1, 0, t.format, t.type, null);
		}
	}
}, D_ = {
	linear: 9729,
	nearest: 9728
}, O_ = {
	linear: {
		linear: 9987,
		nearest: 9985
	},
	nearest: {
		linear: 9986,
		nearest: 9984
	}
}, k_ = {
	"clamp-to-edge": 33071,
	repeat: 10497,
	"mirror-repeat": 33648
}, A_ = {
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
function j_(e, t, n, r, i, a, o, s) {
	let c = a;
	if (!s || e.addressModeU !== "repeat" || e.addressModeV !== "repeat" || e.addressModeW !== "repeat") {
		let n = k_[o ? "clamp-to-edge" : e.addressModeU], r = k_[o ? "clamp-to-edge" : e.addressModeV], a = k_[o ? "clamp-to-edge" : e.addressModeW];
		t[i](c, t.TEXTURE_WRAP_S, n), t[i](c, t.TEXTURE_WRAP_T, r), t.TEXTURE_WRAP_R && t[i](c, t.TEXTURE_WRAP_R, a);
	}
	if (s && e.magFilter === "linear" || t[i](c, t.TEXTURE_MAG_FILTER, D_[e.magFilter]), n) {
		if (!s || e.mipmapFilter !== "linear") {
			let n = O_[e.minFilter][e.mipmapFilter];
			t[i](c, t.TEXTURE_MIN_FILTER, n);
		}
	} else t[i](c, t.TEXTURE_MIN_FILTER, D_[e.minFilter]);
	if (r && e.maxAnisotropy > 1) {
		let n = Math.min(e.maxAnisotropy, t.getParameter(r.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
		t[i](c, r.TEXTURE_MAX_ANISOTROPY_EXT, n);
	}
	e.compare ? (t[i](c, t.TEXTURE_COMPARE_FUNC, A_[e.compare]), t[i](c, t.TEXTURE_COMPARE_MODE, t.COMPARE_REF_TO_TEXTURE)) : !s && t.TEXTURE_COMPARE_MODE && t[i](c, t.TEXTURE_COMPARE_MODE, t.NONE);
}
// node_modules/pixi.js/lib/rendering/renderers/gl/texture/utils/mapFormatToGlFormat.mjs
function M_(e) {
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
function N_(e, t) {
	let n = {}, r = e.RGBA;
	return e instanceof ae.get().getWebGLRenderingContext() ? t.srgb && (n = {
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
function P_(e) {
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
function F_(e) {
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
var I_ = 4, L_ = class e {
	constructor(t) {
		this._glSamplers = /* @__PURE__ */ Object.create(null), this._boundTextures = [], this._integerUnits = 0, this._activeTextureLocation = -1, this._boundSamplers = /* @__PURE__ */ Object.create(null), this._premultiplyAlpha = !1, this._useSeparateSamplers = !1, this._renderer = t, this._managedTextures = new ve({
			renderer: t,
			type: "resource",
			onUnload: this.onSourceUnload.bind(this),
			name: "glTexture"
		});
		let n = {
			image: S_,
			buffer: __,
			video: E_,
			compressed: y_,
			...e.uploadExtensions
		};
		this._uploads = {
			...n,
			cube: x_(n)
		};
	}
	get managedTextures() {
		return Object.values(this._managedTextures.items);
	}
	contextChange(e) {
		this._gl = e, this._mapFormatToInternalFormat || (this._mapFormatToInternalFormat = N_(e, this._renderer.context.extensions), this._mapFormatToType = P_(e), this._mapFormatToFormat = M_(e), this._mapViewDimensionToGlTarget = F_(e)), this._managedTextures.removeAll(!0), this._glSamplers = /* @__PURE__ */ Object.create(null), this._boundSamplers = /* @__PURE__ */ Object.create(null), this._premultiplyAlpha = !1;
		for (let e = 0; e < 16; e++) this.bind(a.EMPTY, e);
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
			this._setBoundTexture(t, e), this._activateLocation(t), e ||= a.EMPTY.source;
			let r = this.getGlSource(e);
			n.bindTexture(r.target, r.texture);
		}
	}
	unbindIntegerTextures(e) {
		if (e >= 32) return;
		let t = this._integerUnits >>> e << e;
		for (; t;) {
			let e = 31 - Math.clz32(t);
			t &= ~(1 << e), this.bind(a.EMPTY, e);
		}
	}
	_setBoundTexture(e, t) {
		this._boundTextures[e] = t, e < 0 || e > 31 || t && t.viewDimension === "2d" && (te(t.format) ? this._integerUnits |= 1 << e : this._integerUnits &= ~(1 << e));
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
		let t = this._gl, n = new h_(t.createTexture());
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
		n.bindTexture(r.target, r.texture), this._setBoundTexture(this._activeTextureLocation, e), j_(e.style, n, e.mipLevelCount > 1, this._renderer.context.extensions.anisotropicFiltering, "texParameteri", r.target, !this._renderer.context.supports.nonPowOf2wrapping && !e.isPowerOfTwo, t);
	}
	onSourceUnload(e, t = !1) {
		let n = e._gpuData[this._renderer.uid];
		n && (t || (this.unbind(e), this._gl.deleteTexture(n.texture), n.msaaRenderBuffer && this._gl.deleteRenderbuffer(n.msaaRenderBuffer)), e.off("update", this.onSourceUpdate, this), e.off("resize", this.onSourceUpdate, this), e.off("styleChange", this.onStyleChange, this), e.off("updateMipmaps", this.onUpdateMipmaps, this));
	}
	onSourceUpdate(e) {
		let t = this._gl, n = this.getGlSource(e);
		t.bindTexture(n.target, n.texture), this._setBoundTexture(this._activeTextureLocation, e);
		let r = e.alphaMode === "premultiply-alpha-on-upload" && !te(e.format) && n.target !== t.TEXTURE_3D && n.target !== t.TEXTURE_2D_ARRAY;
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
		return this._glSamplers[e._resourceId] = n, j_(e, t, this._boundTextures[this._activeTextureLocation].mipLevelCount > 1, this._renderer.context.extensions.anisotropicFiltering, "samplerParameteri", n, !1, !0), this._glSamplers[e._resourceId];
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
		let { pixels: t, width: n, height: r } = this.getPixels(e), i = ae.get().createCanvas();
		i.width = n, i.height = r;
		let a = i.getContext("2d");
		if (a) {
			let e = a.createImageData(n, r);
			e.data.set(t), a.putImageData(e, 0, 0);
		}
		return i;
	}
	getPixels(e) {
		let t = e.source.resolution, n = e.frame, r = Math.max(Math.round(n.width * t), 1), i = Math.max(Math.round(n.height * t), 1), a = new Uint8Array(I_ * r * i), o = this._renderer, s = o.renderTarget.getRenderTarget(e), c = o.renderTarget.getGpuRenderTarget(s), l = o.gl;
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
L_.extension = {
	type: [C.WebGLSystem],
	name: "texture"
}, L_.uploadExtensions = /* @__PURE__ */ Object.create(null);
var R_ = L_;
h.handleByMap(C.TextureUploaderWebGL, R_.uploadExtensions);
// node_modules/pixi.js/lib/scene/graphics/gl/AbstractGlGraphicsAdaptor.mjs
var z_ = class {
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
}, B_ = class extends z_ {
	contextChange(e) {
		let t = new b({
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
				value: new F(),
				type: "mat3x3<f32>"
			},
			uRound: {
				value: 0,
				type: "f32"
			}
		}), n = e.limits.maxBatchableTextures, r = Pe({
			name: "graphics",
			bits: [
				he,
				Me(n),
				Ye,
				ye
			]
		});
		this.shader = new _({
			glProgram: r,
			resources: {
				localUniforms: t,
				batchSamplers: we(n)
			}
		});
	}
	_getRenderData(e, t) {
		return e.graphicsContext.getContextRenderData(t);
	}
};
B_.extension = {
	type: [C.WebGLPipesAdaptor],
	name: "graphics"
};
// node_modules/pixi.js/lib/scene/mesh/gl/GlMeshAdaptor.mjs
var V_ = class {
	init() {
		let e = Pe({
			name: "mesh",
			bits: [
				Ye,
				He,
				ye
			]
		});
		this._shader = new _({
			glProgram: e,
			resources: {
				uTexture: a.EMPTY.source,
				textureUniforms: { uTextureMatrix: {
					type: "mat3x3<f32>",
					value: new F()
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
			I("Mesh shader has no glProgram", t.shader);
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
V_.extension = {
	type: [C.WebGLPipesAdaptor],
	name: "mesh"
};
// node_modules/pixi.js/lib/rendering/renderers/gl/WebGLRenderer.mjs
var H_ = /* @__PURE__ */ A({ WebGLRenderer: () => X_ }), U_ = [
	...Oe,
	Ng,
	Cg,
	pg,
	Eg,
	dg,
	R_,
	Fg,
	bg,
	a_,
	t_,
	Tg,
	m_,
	Og,
	wg
], W_ = [...Te], G_ = [
	Th,
	V_,
	B_
], K_ = [], q_ = [], J_ = [], Y_ = [];
h.handleByNamedList(C.WebGLSystem, K_), h.handleByNamedList(C.WebGLPipes, q_), h.handleByNamedList(C.WebGLPipesAdaptor, J_), h.handleByNamedList(C.WebGLLoader, Y_), h.add(...U_, ...W_, ...G_);
var X_ = class extends ue {
	constructor() {
		let e = {
			name: "webgl",
			type: ne.WEBGL,
			systems: K_,
			renderPipes: q_,
			renderPipeAdaptors: J_,
			loaders: Y_
		};
		super(e);
	}
}, Z_ = 0, Q_ = class {
	constructor(e, t, n, r, i, a) {
		this.autoGarbageCollect = !0, this._gpuData = null, this.gpuBindGroup = e, this._gcLastUsed = t, this.keyLow = n, this.keyHigh = r, this.layoutKey = i, this.cacheId = a;
	}
	unload() {
		this.gpuBindGroup = null;
	}
}, $_ = class {
	constructor(e) {
		this._hash = /* @__PURE__ */ Object.create(null), this._cacheId = 0, this._renderer = e, e.gc.addResourceHash(this, "_hash", "resource"), e.gc.addCollection(this, "_hash", "hash");
	}
	contextChange(e) {
		this._gpu = e, this._cacheId = ++Z_, this._hash = /* @__PURE__ */ Object.create(null);
	}
	getBindGroup(e, t, n) {
		let r = t._layoutKey << 4 | n, i = e._gpuEntry;
		if (i !== null && e._gpuEntryLayoutKey === r && i.gpuBindGroup !== null && i.cacheId === this._cacheId) return i._gcLastUsed = this._renderer.gc.now, i.gpuBindGroup;
		let a = e._keyLow, o = e._keyHigh, s = (a ^ Math.imul(r + 1, 2654435761)) & 1073741823;
		return i = this._hash[s], i && i.keyLow === a && i.keyHigh === o && i.layoutKey === r ? i._gcLastUsed = this._renderer.gc.now : (i = new Q_(this._createBindGroup(e, t, n), this._renderer.gc.now, a, o, r, this._cacheId), this._hash[s] = i), e._gpuEntry = i, e._gpuEntryLayoutKey = r, i.gpuBindGroup;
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
$_.extension = {
	type: [C.WebGPUSystem],
	name: "bindGroup"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/buffer/GpuBufferSystem.mjs
var ev = class {
	constructor(e) {
		this.gpuBuffer = e;
	}
	destroy() {
		this.gpuBuffer.destroy(), this.gpuBuffer = null;
	}
}, tv = class {
	constructor(e) {
		this._renderer = e, this._managedBuffers = new ve({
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
		return e._updateID = 0, e.data && (le(e.data.buffer, t.getMappedRange(), e.data.byteOffset, e.data.byteLength), t.unmap()), e._gpuData[this._renderer.uid] = new ev(t), this._managedBuffers.add(e) && (e.on("update", this.updateBuffer, this), e.on("change", this.onBufferChange, this)), t;
	}
	onBufferChange(e) {
		this._managedBuffers.remove(e), e._updateID = 0, this.createGPUBuffer(e);
	}
	destroy() {
		this._managedBuffers.destroy(), this._renderer = null, this._gpu = null;
	}
};
tv.extension = {
	type: [C.WebGPUSystem],
	name: "buffer"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/buffer/UboBatch.mjs
var nv = class {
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
}, rv = class {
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
rv.extension = {
	type: [C.WebGPUSystem],
	name: "colorMask"
};
// node_modules/pixi.js/lib/utils/browser/isWebKit.mjs
function iv(e) {
	let { userAgent: t } = ae.get().getNavigator();
	if (!/AppleWebKit\//.test(t) || /Chrome\/|Chromium\//.test(t)) return !1;
	if (!e) return !0;
	let n = /Version\/([\d.]+)/.exec(t)?.[1];
	return !n || !(e.from && av(n, e.from) < 0 || e.before && av(n, e.before) >= 0);
}
function av(e, t) {
	let n = e.split("."), r = t.split(".");
	for (let e = 0; e < Math.max(n.length, r.length); e++) {
		let t = (parseInt(n[e], 10) || 0) - (parseInt(r[e], 10) || 0);
		if (t) return t;
	}
	return 0;
}
// node_modules/pixi.js/lib/rendering/renderers/gpu/GpuDeviceSystem.mjs
var ov = /* @__PURE__ */ new Set([
	"apple",
	"arm",
	"qualcomm",
	"img-tec"
]), sv = class {
	constructor(e) {
		this._renderer = e;
	}
	async init(e) {
		return this._initPromise ||= (this._options = e, (e.gpu ? Promise.resolve(e.gpu) : this._createDeviceAndAdaptor(e)).then((e) => this._setGpu(e))), this._initPromise;
	}
	_setGpu(e) {
		this.gpu = e, this.extensions = {
			transientAttachment: typeof GPUTextureUsage.TRANSIENT_ATTACHMENT == "number" && !iv({
				from: "27.1",
				before: "28"
			}),
			tileBased: ov.has(e.adapter?.info?.vendor)
		}, this._options.gpu || e.device.lost.then(() => this._restoreDevice()).catch((e) => I("WebGPU device was lost and could not be restored", e)), this._renderer.runners.contextChange.emit(this.gpu);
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
		let t = await ae.get().getNavigator().gpu.requestAdapter({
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
sv.extension = {
	type: [C.WebGPUSystem],
	name: "device"
}, sv.defaultOptions = {
	powerPreference: void 0,
	forceFallbackAdapter: !1
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/RenderBundle.mjs
var cv = class {
	constructor(e, t, n, r) {
		this.gpuBundle = e, this.stateKey = t, this.device = n, this.label = r;
	}
}, lv = class {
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
		return this.renderPassEncoder = this._passEncoder, this._clearCache(), new cv(t, this._bundleStateKey, this._gpu.device, this._bundleLabel);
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
		return this.isBundleValid(e) || I(`Render bundle ${e?.label ?? "(unlabeled)"} was recorded against a different render target state or on a lost device. Re-record it \u2014 replaying it will either be rejected by WebGPU or draw with the wrong winding. Check encoder.isBundleValid(bundle) before executing.`), e.gpuBundle;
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
lv.extension = {
	type: [C.WebGPUSystem],
	name: "encoder",
	priority: 1
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/GpuLimitsSystem.mjs
var uv = class {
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
uv.extension = {
	type: [C.WebGPUSystem],
	name: "limits"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/GpuStencilSystem.mjs
var dv = class {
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
dv.extension = {
	type: [C.WebGPUSystem],
	name: "stencil"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/shader/utils/createUboElementsWGSL.mjs
var fv = {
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
function pv(e) {
	let t = e.map((e) => ({
		data: e,
		offset: 0,
		size: 0
	})), n = 0;
	for (let e = 0; e < t.length; e++) {
		let r = t[e], i = fv[r.data.type].size, a = fv[r.data.type].align;
		if (!fv[r.data.type]) throw Error(`[Pixi.js] WebGPU UniformBuffer: Unknown type ${r.data.type}`);
		r.data.size > 1 && (i = Math.max(i, a) * r.data.size), n = Math.ceil(n / a) * a, r.size = i, r.offset = n, n += i;
	}
	return n = Math.ceil(n / 16) * 16, {
		uboElements: t,
		size: n
	};
}
// node_modules/pixi.js/lib/rendering/renderers/gpu/shader/utils/generateArraySyncWGSL.mjs
function mv(e, t) {
	let { size: n, align: r } = fv[e.data.type], i = (Math.max(n, r) - n) / 4, a = e.data.type.indexOf("i32") >= 0 ? "dataInt32" : "data";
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
function hv(e) {
	return Be(e, We, mv);
}
// node_modules/pixi.js/lib/rendering/renderers/gpu/GpuUboSystem.mjs
var gv = class extends Ze {
	constructor() {
		super({
			createUboElements: pv,
			generateUboSync: hv
		});
	}
};
gv.extension = {
	type: [C.WebGPUSystem],
	name: "ubo"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/GpuUniformBatchPipe.mjs
var _v = 128, vv = class {
	constructor(e) {
		this._bindGroupHash = /* @__PURE__ */ Object.create(null), this._buffers = [], this._bindGroups = [], this._bufferResources = [], this._renderer = e, this._batchBuffer = new nv({ minUniformOffsetAlignment: _v });
		let t = 256 / _v;
		for (let e = 0; e < t; e++) this._buffers.push(new j({
			data: this._batchBuffer.data,
			usage: S.UNIFORM | S.COPY_DST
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
		return this._renderer.ubo.syncUniformGroup(e, this._batchBuffer.data, r / 4), this._bindGroupHash[e.uid] = this._getBindGroup(r / _v), this._bindGroupHash[e.uid];
	}
	getUboResource(e) {
		this._renderer.ubo.updateUniformGroup(e);
		let t = e.buffer.data, n = this._batchBuffer.addGroup(t);
		return this._getBufferResource(n / _v);
	}
	getArrayBindGroup(e) {
		let t = this._batchBuffer.addGroup(e);
		return this._getBindGroup(t / _v);
	}
	getArrayBufferResource(e) {
		let t = this._batchBuffer.addGroup(e) / _v;
		return this._getBufferResource(t);
	}
	_getBufferResource(e) {
		if (!this._bufferResources[e]) {
			let t = this._buffers[e % 2];
			this._bufferResources[e] = new qe({
				buffer: t,
				offset: (e / 2 | 0) * 256,
				size: _v
			});
		}
		return this._bufferResources[e];
	}
	_getBindGroup(e) {
		if (!this._bindGroups[e]) {
			let t = new v({ 0: this._getBufferResource(e) });
			this._bindGroups[e] = t;
		}
		return this._bindGroups[e];
	}
	_uploadBindGroups() {
		let e = this._renderer.buffer, t = this._buffers[0];
		t.update(this._batchBuffer.byteIndex), e.updateBuffer(t);
		let n = this._batchBuffer.data, r = this._batchBuffer.byteIndex - _v;
		if (!(r <= 0)) for (let t = 1; t < this._buffers.length; t++) this._renderer.gpu.device.queue.writeBuffer(e.getGPUBuffer(this._buffers[t]), 0, n.buffer, n.byteOffset + _v, r);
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
vv.extension = {
	type: [C.WebGPUPipes],
	name: "uniformBatch"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/pipeline/PipelineSystem.mjs
var yv = {
	"point-list": 0,
	"line-list": 1,
	"line-strip": 2,
	"triangle-list": 3,
	"triangle-strip": 4
}, bv = new T({}), xv = {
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
}, Sv = {
	depth: !1,
	stencil: !1,
	index: 0
};
function Cv(e, t) {
	for (let [n, r] of Object.entries(t)) {
		let t = RegExp(`override\\s+${n}\\s*:\\s*(\\w+)\\s*(?:=[^;]*)?;`);
		e = e.replace(t, (e, t) => {
			let i;
			return i = t === "u32" ? `${Math.trunc(r)}u` : t === "i32" ? `${Math.trunc(r)}` : Number.isInteger(r) ? `${r}.0` : `${r}`, `const ${n}: ${t} = ${i};`;
		});
	}
	return e;
}
function wv(e, t, n, r, i, a) {
	return e * 35184372088832 + t * 536870912 + a * 16384 + (n << 8) + (r << 3) + i;
}
var Tv = /* @__PURE__ */ Object.create(null), Ev = 0;
function Dv(e) {
	let t = Tv[e];
	return t === void 0 && (t = Tv[e] = Ev++), t;
}
function Ov(e, t, n, r, i, a, o) {
	return i << 13 | o << 12 | r << 9 | n << 5 | e << 2 | a << 1 | t;
}
function kv(e, t, n, r, i, a) {
	return a << 7 | i << 6 | r << 5 | n << 4 | t << 1 | e;
}
var Av = class {
	constructor(e) {
		this._moduleCache = /* @__PURE__ */ Object.create(null), this._bufferLayoutsCache = /* @__PURE__ */ Object.create(null), this._bindingNamesCache = /* @__PURE__ */ Object.create(null), this._pipeCache = /* @__PURE__ */ new Map(), this._pipeStateCaches = /* @__PURE__ */ Object.create(null), this._colorMask = 15, this._multisampleCount = 1, this._colorFormats = ["bgra8unorm"], this._colorFormatId = Dv("bgra8unorm"), this._depthStencilFormat = "depth24plus-stencil8", this._depthStencilFormatData = Sv, this._depthReadOnly = !1, this._stencilReadOnly = !1, this._invertFrontFace = !1, this._renderer = e;
	}
	contextChange(e) {
		this._gpu = e, this._moduleCache = /* @__PURE__ */ Object.create(null), this._pipeStateCaches = /* @__PURE__ */ Object.create(null), this.setStencilMode(fe.DISABLED), this._updatePipeHash();
	}
	setMultisampleCount(e) {
		this._multisampleCount !== e && (this._multisampleCount = e, this._updatePipeHash());
	}
	setRenderTarget(e) {
		let t = e.colorAttachments[0]?.texture;
		this._multisampleCount = t?.source.antialias ? 4 : 1, this._setColorFormats(e), this._depthStencilFormat = e.depthStencilAttachment?.texture.format, this._depthStencilFormatData = xv[this._depthStencilFormat] || Sv, this._depthReadOnly = e.depthStencilAttachment?.depthReadOnly ?? !1, this._stencilReadOnly = e.depthStencilAttachment?.stencilReadOnly ?? this._depthReadOnly, this._invertFrontFace = this._renderer.renderTarget.isFrontFaceInverted(e, e.flipY), this._updatePipeHash();
	}
	setColorMask(e) {
		this._colorMask !== e && (this._colorMask = e, this._updatePipeHash());
	}
	setStencilMode(e) {
		this._stencilMode !== e && (this._stencilMode = e, this._stencilState = Ve[e], this._updatePipeHash());
	}
	get bundleStateKey() {
		let e = this._depthStencilFormatData;
		return kv(this._multisampleCount === 1 ? 0 : 1, e.index, e.depth && this._depthReadOnly ? 1 : 0, e.stencil && this._stencilReadOnly ? 1 : 0, +!!this._invertFrontFace, this._colorFormatId);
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
		return e._layoutKey || (Ge(e, t.attributeData), this._generateBufferKey(e)), wv(e._layoutKey, t._layoutKey, n.data, n._blendModeId, yv[r], i.id);
	}
	getPipeline(e, t, n, r, i) {
		e._layoutKey || (Ge(e, t.attributeData), this._generateBufferKey(e)), r ||= e.topology, i ||= bv;
		let a = wv(e._layoutKey, t._layoutKey, n.data, n._blendModeId, yv[r], i.id), o = this._pipeCache.get(a);
		return o || (o = this._createPipeline(e, t, n, r, i), this._pipeCache.set(a, o)), o;
	}
	_createPipeline(e, t, n, r, i) {
		let a = this._gpu.device, o = this._createVertexBufferLayouts(e, t), s = this._renderer.state.getColorTargets(n, this._colorFormats), c = this._stencilMode === fe.RENDERING_MASK_ADD ? 0 : this._colorMask;
		this._applyFragmentOutputs(s, t, c);
		let l = this._renderer.shader.getProgramData(t).pipeline, u = Object.keys(i.data).length > 0, d = t.vertex.source, f = t.fragment.source, p;
		u && (this._renderer.limits.supportsOverrideConstants ? p = i.data : (d = Cv(d, i.data), f = Cv(f, i.data)));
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
		return e._layoutKey = m(i, "geometry"), e._layoutKey;
	}
	_generateAttributeLocationsKey(e) {
		let t = [], n = 0, r = Object.keys(e.attributeData).sort();
		for (let i = 0; i < r.length; i++) {
			let a = e.attributeData[r[i]];
			t[n++] = a.location;
		}
		let i = t.join("|");
		return e._attributeLocationsKey = m(i, "programAttributes"), e._attributeLocationsKey;
	}
	getBufferNamesToBind(e, t) {
		e._layoutKey || (Ge(e, t.attributeData), this._generateBufferKey(e)), t._attributeLocationsKey || this._generateAttributeLocationsKey(t);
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
				(o.divisor ?? 1) !== 1 && I(`Attribute ${r} has an invalid divisor value of '${o.divisor}'. WebGPU only supports a divisor value of 1`), o.buffer === n && (i.arrayStride = o.stride, i.stepMode = o.instance ? "instance" : "vertex", a.push({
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
		this._colorFormatId = Dv(n.join("|"));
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
		let t = Ov(this._stencilMode, this._multisampleCount === 1 ? 0 : 1, this._colorMask, this._depthStencilFormatData.index, this._colorFormatId, +!!this._depthReadOnly, +!!this._invertFrontFace);
		this._pipeCache = (e = this._pipeStateCaches)[t] ?? (e[t] = /* @__PURE__ */ new Map());
	}
	destroy() {
		this._bufferLayoutsCache = null, this._pipeCache = null, this._gpu = null, this._renderer = null, this._bindingNamesCache = null, this._pipeStateCaches = null, this._moduleCache = null;
	}
};
Av.extension = {
	type: [C.WebGPUSystem],
	name: "pipeline"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/renderTarget/GpuDepthCopy.mjs
var jv = class {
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
}, Mv = class {
	constructor(e) {
		this._pipelines = /* @__PURE__ */ Object.create(null), this._modules = /* @__PURE__ */ Object.create(null), this._bindGroups = /* @__PURE__ */ new WeakMap(), this._renderer = e, this._device = e.gpu.device, this._layout = this._device.createBindGroupLayout({ entries: [{
			binding: 0,
			visibility: GPUShaderStage.FRAGMENT,
			texture: { sampleType: "unfilterable-float" }
		}] }), this._pipelineLayout = this._device.createPipelineLayout({ bindGroupLayouts: [this._layout] });
	}
	copy(e, t, n, r) {
		var a;
		let o = this._renderer.renderTarget.getGpuRenderTarget(t), s = t.colorAttachments[n].texture;
		(a = o.msaaBackTextures)[n] ?? (a[n] = new i({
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
}, Nv = class {
	constructor() {
		this.contexts = [], this.canvasTextures = [], this.canvasMsaaTextures = [], this.transient = !1, this.msaaSamples = 1, this.msaaBackTextures = [], this.stencilMode = fe.DISABLED, this.stencilReference = 0, this.maskStackIndex = 0;
	}
}, Pv = class {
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
}, Fv = {
	bgra8unorm: !0,
	rgba8unorm: !0,
	rgba16float: !0
};
function Iv(e) {
	if (Fv[e]) return e;
	let t = navigator.gpu.getPreferredCanvasFormat();
	return I(`[WebGPU] CanvasSource format '${e}' is not a valid GPUCanvasContext format. Falling back to '${t}'. Allowed formats are: bgra8unorm, rgba8unorm, rgba16float.`), t;
}
var Lv = class {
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
				I("[RenderTargetSystem] copyDepthTexture: the source target is transient, so its multisampled depth is discarded at the end of each pass and there is nothing to copy");
				return;
			}
			if (!o.format.includes("depth") || !s.format.includes("depth")) {
				I(`[RenderTargetSystem] copyDepthTexture: copying from an antialiased target or a region copies depth only, so both textures need a depth aspect (got '${o.format}' to '${s.format}')`);
				return;
			}
		}
		let d = a.encoder.commandEncoder === null, f = d ? a.gpu.device.createCommandEncoder() : a.encoder.commandEncoder;
		u ? (this._depthCopy ??= new jv(a), this._depthCopy.copy(f, o, s, n, r, i)) : f.copyTextureToTexture({ texture: c }, { texture: l }, r), d && a.gpu.device.queue.submit([f.finish()]);
	}
	startRenderPass(e, t = !0, n, r, i = 0, a = 0) {
		let o = this._renderTargetSystem.getGpuRenderTarget(e);
		if (a !== 0 && o.msaa) throw Error("[RenderTargetSystem] Rendering to array layers is not supported with MSAA render targets.");
		if (i > 0 && o.msaa) throw Error("[RenderTargetSystem] Rendering to mip levels is not supported with MSAA render targets.");
		let s = t;
		typeof t == "boolean" && (s = t ? Se.ALL : Se.NONE), (e.stencil || e.depth) && !e.depthStencilAttachment && e.ensureDepthStencilTexture();
		let c = !!e.depthStencilAttachment, l = this._activePass, u = l !== null && l.renderTarget === e && l.mipLevel === i && l.layer === a && l.depthStencil === c && this._renderer.encoder.renderPassEncoder !== null && s === Se.NONE;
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
		let i = this._msaaRestore ??= new Mv(this._renderer);
		for (let r of t) i.copy(n, e, r, this._getGpuColorTexture(e, r));
		let a = r();
		for (let n of t) i.draw(a, e, n);
		return a;
	}
	_getGpuColorTexture(e, t = 0) {
		if (e.colorAttachments.length === 0) throw Error("[GpuRenderTargetAdaptor] cannot get gpu color texture from a depth-only render target");
		let n = e.colorAttachments[t].texture;
		return n instanceof g && n._gpuContext ? n._gpuContext.getCurrentTexture() : this._renderer.texture.getGpuSource(n);
	}
	getDescriptor(e, t, n, r = 0, i = 0) {
		return this._buildDescriptor(e, t, n, r, i).descriptor;
	}
	_buildDescriptor(e, t, n, r = 0, i = 0) {
		let a = null;
		typeof t == "boolean" && (t = t ? Se.ALL : Se.NONE);
		let o = this._renderTargetSystem, s = o.getGpuRenderTarget(e), c = e.colorAttachments.map((e, c) => {
			var l;
			let u = e.texture, d = u instanceof g ? u._gpuContext : null, f, p, m = !1;
			if (d) {
				if (i !== 0) throw Error("[RenderTargetSystem] Rendering to array layers is not supported for canvas targets.");
				let t = d.getCurrentTexture();
				m = s.canvasTextures[c] !== t, s.canvasTextures[c] = t, f = t.createView(e.viewDescriptor);
			} else f = this._renderer.texture.getTextureRenderTargetView(e.texture, r, i, e.viewDescriptor);
			let h = null;
			u.antialias && (h = d ? (l = s.canvasMsaaTextures)[c] ?? (l[c] = new Pv(this._renderer, u)) : this._renderer.texture.getMsaaTexture(u), p = f, f = h.view);
			let _ = (t & Se.COLOR) !== 0 && e.loadOp !== "load" ? "clear" : "load", v = !!h?.transient, y = v && _ !== "clear", b = y && !m;
			y && (_ = "clear", b && (a ??= []).push(c));
			let x = {
				view: f,
				resolveTarget: p,
				storeOp: v ? "discard" : e.storeOp ?? "store",
				loadOp: _
			};
			u.dimension === "3d" && (x.depthSlice = i), y ? x.clearValue = [
				0,
				0,
				0,
				0
			] : _ === "clear" && (x.clearValue = e.clearValue ?? n ?? o.defaultClearColor);
			for (let t in e) t !== "texture" && t !== "viewDescriptor" && t !== "clearValue" && t !== "loadOp" && t !== "storeOp" && (x[t] = e[t]);
			return x;
		}), l;
		if (e.depthStencilAttachment) {
			this._prepareDepthStencil(e, s);
			let n = e.depthStencilAttachment, a = n.texture.format.includes("stencil"), o = n.texture.format.includes("depth"), c = s.transient ? "discard" : "store", u = s.transient ? "clear" : "load";
			l = { view: this._renderer.texture.getTextureRenderTargetView(n.texture, r, i, n.viewDescriptor) };
			let d = n.depthReadOnly ?? !1, f = n.stencilReadOnly ?? d;
			a && !f ? (l.stencilLoadOp = t & Se.STENCIL ? "clear" : n.stencilLoadOp ?? u, l.stencilStoreOp = n.stencilStoreOp ?? c, l.stencilLoadOp === "clear" && (l.stencilClearValue = n.stencilClearValue ?? 0)) : a && f && (l.stencilReadOnly = !0), o && !d ? (l.depthLoadOp = t & Se.DEPTH ? "clear" : n.depthLoadOp ?? u, l.depthStoreOp = n.depthStoreOp ?? c, l.depthLoadOp === "clear" && (l.depthClearValue = n.depthClearValue ?? 1)) : o && d && (l.depthReadOnly = !0);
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
		let t = new Nv();
		return t.transient = !!e.colorTexture?.antialias && !!e.colorTexture.transient, e.colorAttachments.forEach((e, n) => {
			let r = e.texture;
			if (r instanceof g) {
				let e = r._gpuContext ??= r.resource.getContext("webgpu"), i = r.transparent ? "premultiplied" : "opaque", a = Iv(r.format);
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
			r instanceof g && r.antialias && (t.canvasMsaaTextures[n]?.destroy(), t.canvasMsaaTextures[n] = null), t.msaaBackTextures[n]?.resize(r.width, r.height, r._resolution);
		});
	}
}, Rv = class extends Ae {
	constructor(e) {
		super(e), this.adaptor = new Lv(), this.adaptor.init(e, this);
	}
};
Rv.extension = {
	type: [C.WebGPUSystem],
	name: "renderTarget"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/shader/GpuShaderSystem.mjs
var zv = class {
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
zv.extension = {
	type: [C.WebGPUSystem],
	name: "shader"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/state/GpuBlendModesToPixi.mjs
var Bv = {};
Bv.normal = {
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
}, Bv.add = {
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
}, Bv.multiply = {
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
}, Bv.screen = {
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
}, Bv.overlay = {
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
}, Bv.none = {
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
}, Bv["normal-npm"] = {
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
}, Bv["add-npm"] = {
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
}, Bv["screen-npm"] = {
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
}, Bv.erase = {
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
}, Bv.min = {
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
}, Bv.max = {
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
var Vv = class {
	constructor() {
		this.defaultState = new N(), this.defaultState.blend = !0;
	}
	contextChange(e) {
		this.gpu = e;
	}
	getColorTargets(e, t) {
		let n = e.blend ? Bv[e.blendMode] || Bv.normal : void 0, r = [];
		for (let e = 0; e < t.length; e++) {
			let i = t[e];
			r[e] = {
				format: i,
				writeMask: 0,
				blend: te(i) ? void 0 : n
			};
		}
		return r;
	}
	destroy() {
		this.gpu = null;
	}
};
Vv.extension = {
	type: [C.WebGPUSystem],
	name: "state"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/texture/uploaders/gpuUploadBufferImageResource.mjs
var Hv = [
	new e(),
	new e(),
	new e()
], Uv = {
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
		let l = Qe(e._updateStart, e._updateEnd, a, o, Hv);
		for (let e = 0; e < l; e++) {
			let o = Hv[e];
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
}, Wv = {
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
}, Gv = {
	blockBytes: 4,
	blockWidth: 1,
	blockHeight: 1
}, Kv = {
	type: "compressed",
	upload(e, t, n, r = 0) {
		let i = e.pixelWidth, a = e.pixelHeight, o = Wv[e.format] || Gv;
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
}, qv = [
	"right",
	"left",
	"top",
	"bottom",
	"front",
	"back"
];
function Jv(e) {
	return {
		type: "cube",
		upload(t, n, r) {
			let i = t.faces;
			for (let t = 0; t < qv.length; t++) {
				let a = i[qv[t]];
				(e[a.uploadMethodId] || e.image).upload(a, n, r, t);
			}
		}
	};
}
// node_modules/pixi.js/lib/rendering/renderers/gpu/texture/uploaders/gpuUploadImageSource.mjs
var Yv = {
	type: "image",
	upload(e, t, n, r = 0) {
		let i = e.resource;
		if (!i) return;
		if (globalThis.HTMLImageElement && i instanceof HTMLImageElement) {
			let t = ae.get().createCanvas(i.width, i.height);
			t.getContext("2d").drawImage(i, 0, 0, i.width, i.height), e.resource = t, I("ImageSource: Image element passed, converting to canvas and replacing resource.");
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
}, Xv = {
	type: "video",
	upload(e, t, n, r) {
		Yv.upload(e, t, n, r);
	}
}, Zv = ["rgba8unorm", "rgba16float"], Qv = 4;
function $v(e, t) {
	if (!t) throw Error("[Gpu3dMipmapGenerator] generating mipmaps for a 3D texture needs storage: true.");
	if (!Zv.includes(e)) throw Error(`[Gpu3dMipmapGenerator] format '${e}' can't be downsampled. Use ${Zv.join(", ")}.`);
}
var ey = class {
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

                        @compute @workgroup_size(${Qv}, ${Qv}, ${Qv})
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
		$v(e.format, (e.usage & GPUTextureUsage.STORAGE_BINDING) !== 0);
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
			})), i.dispatchWorkgroups(Math.ceil(a / Qv), Math.ceil(o / Qv), Math.ceil(s / Qv)), c = r;
		}
		i.end(), this._device.queue.submit([r.finish()]);
	}
}, ty = class {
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
}, ny = class {
	constructor(e) {
		this.textureView = null, this.textureViews = /* @__PURE__ */ Object.create(null), this.msaa = null, this.gpuTexture = e;
	}
	destroy() {
		this.gpuTexture.destroy(), this.msaa?.destroy(), this.textureView = null, this.textureViews = null, this.gpuTexture = null, this.msaa = null;
	}
}, ry = /^(rgba8|bgra8|bc[1237]-rgba-|etc2-rgb8|etc2-rgb8a1|etc2-rgba8|astc-\d+x\d+-)unorm$/;
function iy(e) {
	return ry.test(e) ? [`${e}-srgb`] : void 0;
}
function ay(e) {
	return `${e.format || ""}.${e.dimension || ""}.${e.aspect || ""}.${e.baseMipLevel || 0}.${e.mipLevelCount || ""}.${e.baseArrayLayer || 0}.${e.arrayLayerCount || ""}`;
}
var oy = class e {
	constructor(t) {
		this._gpuSamplers = /* @__PURE__ */ Object.create(null), this._bindGroupHash = /* @__PURE__ */ Object.create(null), this._renderer = t, t.gc.addCollection(this, "_bindGroupHash", "hash"), this._managedTextures = new ve({
			renderer: t,
			type: "resource",
			onUnload: this.onSourceUnload.bind(this),
			name: "gpuTextureSource"
		});
		let n = {
			image: Yv,
			buffer: Uv,
			video: Xv,
			compressed: Kv,
			...e.uploadExtensions
		};
		this._uploads = {
			...n,
			cube: Jv(n)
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
			e.dimension === "3d" && $v(e.format, e.storage);
			let t = Math.max(e.pixelWidth, e.pixelHeight, e.depth);
			e.mipLevelCount = Math.floor(Math.log2(t)) + 1;
		}
		let t, n;
		e.sampleCount > 1 ? (t = GPUTextureUsage.RENDER_ATTACHMENT, e.transient ? this._renderer.device.extensions.transientAttachment && (t |= GPUTextureUsage.TRANSIENT_ATTACHMENT) : e.format.includes("depth") && (t |= GPUTextureUsage.TEXTURE_BINDING)) : (t = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST, e.uploadMethodId !== "compressed" && (t |= GPUTextureUsage.RENDER_ATTACHMENT, t |= GPUTextureUsage.COPY_SRC), e.storage && (t |= GPUTextureUsage.STORAGE_BINDING), n = iy(e.format));
		let r = Wv[e.format] || {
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
		return e._gpuData[this._renderer.uid] = new ny(s), this._managedTextures.add(e) && (e.on("update", this.onSourceUpdate, this), e.on("resize", this.onSourceResize, this), e.on("updateMipmaps", this.onUpdateMipmaps, this)), this.onSourceUpdate(e), s;
	}
	onSourceUpdate(e) {
		let t = this.getGpuSource(e);
		t && (this._uploads[e.uploadMethodId] && this._uploads[e.uploadMethodId].upload(e, t, this._gpu), e.autoGenerateMipmaps && e.mipLevelCount > 1 && this.onUpdateMipmaps(e));
	}
	onUpdateMipmaps(e) {
		let t = this.getGpuSource(e);
		e.dimension === "3d" ? (this._mipmap3dGenerator ??= new ey(this._gpu.device), this._mipmap3dGenerator.generateMipmap(t)) : (this._mipmapGenerator ??= new ty(this._gpu.device), this._mipmapGenerator.generateMipmap(t));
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
		return t.msaa ??= new Pv(this._renderer, e), t.msaa;
	}
	getTextureBindGroup(e) {
		return this._bindGroupHash[e.uid] || this._createTextureBindGroup(e);
	}
	_createTextureBindGroup(e) {
		let t = e.source;
		return this._bindGroupHash[e.uid] = new v({
			0: t,
			1: t.style,
			2: new b({ uTextureMatrix: {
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
		let a = t ? ay(t) : 0;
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
		return r && (c = `${c}.${ay(r)}`), (i = o.textureViews)[c] || (i[c] = o.gpuTexture.createView({
			dimension: s ? "3d" : "2d",
			baseMipLevel: t,
			mipLevelCount: 1,
			baseArrayLayer: n,
			arrayLayerCount: 1,
			...r
		})), o.textureViews[c];
	}
	generateCanvas(e) {
		let t = this._renderer, n = t.gpu.device.createCommandEncoder(), r = ae.get().createCanvas();
		r.width = e.source.pixelWidth, r.height = e.source.pixelHeight;
		let i = r.getContext("webgpu"), a = e.source.format.replace("-srgb", ""), o = Fv[a] ? a : ae.get().getNavigator().gpu.getPreferredCanvasFormat();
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
		let t = this.generateCanvas(e), n = P.getOptimalCanvasAndContext(t.width, t.height), r = n.context;
		r.drawImage(t, 0, 0);
		let { width: i, height: a } = t, o = r.getImageData(0, 0, i, a), s = new Uint8ClampedArray(o.data.buffer);
		return P.returnCanvasAndContext(n), {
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
oy.extension = {
	type: [C.WebGPUSystem],
	name: "texture"
}, oy.uploadExtensions = /* @__PURE__ */ Object.create(null);
var sy = oy;
h.handleByMap(C.TextureUploaderWebGPU, sy.uploadExtensions);
// node_modules/pixi.js/lib/scene/graphics/gpu/AbstractGpuGraphicsAdaptor.mjs
var cy = class {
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
				n.bindGroup = Ie(e.textures, e.count, this._maxTextures), n.gpuBindGroup = r.bindGroup.getBindGroup(n.bindGroup, s.gpuProgram, 1);
			}
			c.setBindGroup(1, n.bindGroup, s.gpuProgram), c.renderPassEncoder.drawIndexed(n.size, 1, n.start);
		}
	}
	destroy() {
		this.shader.destroy(), this.shader = null;
	}
}, ly = class extends cy {
	contextChange(e) {
		let t = new b({
			uTransformMatrix: {
				value: new F(),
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
		let n = de({
			name: "graphics",
			bits: [
				Fe,
				pe(this._maxTextures),
				Ke,
				be
			]
		});
		this.shader = new _({
			gpuProgram: n,
			resources: { localUniforms: t }
		});
	}
	_getRenderData(e, t) {
		return e.graphicsContext.getContextRenderData(t);
	}
};
ly.extension = {
	type: [C.WebGPUPipesAdaptor],
	name: "graphics"
};
// node_modules/pixi.js/lib/scene/mesh/gpu/GpuMeshAdapter.mjs
var uy = class {
	init() {
		let e = de({
			name: "mesh",
			bits: [
				Ue,
				$e,
				be
			]
		});
		this._shader = new _({
			gpuProgram: e,
			resources: {
				uTexture: a.EMPTY._source,
				uSampler: a.EMPTY._source.style,
				textureUniforms: { uTextureMatrix: {
					type: "mat3x3<f32>",
					value: new F()
				} }
			}
		});
	}
	execute(e, t) {
		let n = e.renderer, r = t._shader;
		if (!r) r = this._shader, r.groups[2] = n.texture.getTextureBindGroup(t.texture);
		else if (!r.gpuProgram) {
			I("Mesh shader has no gpuProgram", t.shader);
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
uy.extension = {
	type: [C.WebGPUPipesAdaptor],
	name: "mesh"
};
// node_modules/pixi.js/lib/rendering/renderers/gpu/WebGPURenderer.mjs
var dy = /* @__PURE__ */ A({ WebGPURenderer: () => yy }), fy = [
	...Oe,
	gv,
	lv,
	sv,
	uv,
	tv,
	sy,
	Rv,
	zv,
	Vv,
	Av,
	rv,
	dv,
	$_
], py = [...Te, vv], my = [
	Dh,
	uy,
	ly
], hy = [], gy = [], _y = [], vy = [];
h.handleByNamedList(C.WebGPUSystem, hy), h.handleByNamedList(C.WebGPUPipes, gy), h.handleByNamedList(C.WebGPUPipesAdaptor, _y), h.handleByNamedList(C.WebGPULoader, vy), h.add(...fy, ...py, ...my);
var yy = class extends ue {
	constructor() {
		let e = {
			name: "webgpu",
			type: ne.WEBGPU,
			systems: hy,
			renderPipes: gy,
			renderPipeAdaptors: _y,
			loaders: vy
		};
		super(e);
	}
};
// node_modules/pixi.js/lib/index.mjs
h.add(Id, Ld);
// packages/rig-renderer/src/character.ts
async function by(t, n, r) {
	if (n.format !== "koma-rig.slices.v2") throw Error("逐层姿势预览需要 sRGB v2 切片，v1 可通过 rig verify-slices 离线复原");
	let i = t instanceof HTMLCanvasElement ? t : void 0, o = new Gf();
	await o.init({
		canvas: i,
		width: n.canvas.width,
		height: n.canvas.height,
		preference: "webgl",
		autoStart: !1,
		backgroundAlpha: 0,
		antialias: !1,
		resolution: 1
	});
	let s = /* @__PURE__ */ new Map(), c = o.renderer.context.extensions.colorBufferFloat ? "rgba16float" : "rgba8unorm", l = new ie(), d = xe.create({
		...n.canvas,
		format: c
	});
	o.stage.addChild(new u(d));
	let f = [], p = [], m = /* @__PURE__ */ new Map();
	async function h(e) {
		let t = s.get(e);
		if (t) return t;
		let n = r.get(e);
		if (!n) throw Error("缺少 " + e);
		let i = await createImageBitmap(n, {
			premultiplyAlpha: "none",
			colorSpaceConversion: "none"
		}), l = new a({ source: new Re({
			resource: i,
			alphaMode: "no-premultiply-alpha",
			scaleMode: "nearest"
		}) }), d = new u(l), f = xe.create({
			width: i.width,
			height: i.height,
			format: c
		});
		s.set(e, f);
		try {
			o.renderer.render({
				container: d,
				target: f,
				clear: !0
			});
		} finally {
			d.destroy(), l.destroy(!0), i.close();
		}
		return f;
	}
	function g() {
		o.destroy({ removeView: !i }, { children: !0 }), l.destroy({ children: !0 }), d.destroy(!0);
		for (let e of f) e.container.destroy({ children: !0 }), e.target.destroy(!0);
		for (let e of p) e.destroy();
		for (let e of s.values()) e.destroy(!0);
	}
	try {
		let e = new Map((n.gelGroups ?? []).flatMap((e) => e.members.map((t) => [t.layerId, {
			g: e,
			m: t
		}]))), r = [.../* @__PURE__ */ new Set([...n.layers.map((e) => e.texture), ...[...e.values()].map((e) => e.m.coverage)])];
		for (let e = 0; e < r.length; e += 8) {
			let t = await Promise.allSettled(r.slice(e, e + 8).map(h));
			for (let e of t) if (e.status === "rejected") throw e.reason;
		}
		l.sortableChildren = !0;
		let a, d = l;
		for (let t of n.layers) {
			let r = e.get(t.layerId);
			if (r && r.g.members[0] === r.m) {
				let e = {
					container: new ie(),
					target: xe.create({
						...n.canvas,
						format: c
					})
				};
				f.push(e), d = e.container;
				let t = new u(e.target);
				t.alpha = r.g.opacity, a = t, l.addChild(t);
			}
			let [, , i, o] = t.rect, h = new _h({
				positions: new Float32Array([
					0,
					0,
					i,
					0,
					0,
					o,
					i,
					o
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
			p.push(h);
			let g;
			r && (g = new xh({
				geometry: h,
				texture: s.get(r.m.coverage)
			}), g.blendMode = "erase", d.addChild(g));
			let _ = new xh({
				geometry: h,
				texture: s.get(t.texture)
			});
			if (_.texture.width !== i || _.texture.height !== o || g && (g.texture.width !== i || g.texture.height !== o)) throw Error(t.layerId + " 纹理与切片尺寸不符");
			_.alpha = t.opacity, r && (_.blendMode = "add"), d.addChild(_), m.set(t.layerId, {
				mesh: _,
				drawObject: r ? a : _,
				opacity: t.opacity,
				erase: g
			}), r && r.g.members.at(-1) === r.m && (d = l);
		}
		i || t.appendChild(o.canvas);
	} catch (e) {
		throw g(), e;
	}
	function _(e) {
		let t = new Map(e.parts.map((e, t) => [e.layerId, t]));
		for (let [n, r] of e.parts.entries()) {
			let i = m.get(r.layerId);
			if (!i) throw Error("未知渲染部件 " + r.layerId);
			i.drawObject.zIndex = n;
			let a = new F(...r.matrix);
			if (i.mesh.setFromMatrix(a), i.mesh.visible = r.visible, i.mesh.alpha = i.opacity * (r.opacity ?? 1), i.erase && (i.erase.setFromMatrix(a), i.erase.visible = r.visible), r.geometry) {
				let e = i.mesh.geometry;
				i.topology === r.geometry.indices ? (e.positions.set(r.geometry.vertices), e.getBuffer("aPosition").update()) : (e.positions = new Float32Array(r.geometry.vertices), e.uvs = new Float32Array(r.geometry.uv), e.indices = new Uint32Array(r.geometry.indices), i.topology = r.geometry.indices);
			} else if (i.topology) {
				let { width: e, height: t } = i.mesh.texture;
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
			if (r.mask ? (i.clip || (i.clip = new hh(), i.mesh.parent.addChild(i.clip), i.mesh.mask = i.clip, i.erase && (i.erase.mask = i.clip)), i.clip.clear().poly(r.mask.flat()).fill(16777215)) : i.clip &&= (i.mesh.mask = null, i.erase && (i.erase.mask = null), i.peek && (i.peek.mask = null), i.clip.destroy(), void 0), r.peekOpacity && r.peekOpacity > 0) {
				i.peek || (i.peek = new xh({
					geometry: i.mesh.geometry,
					texture: i.mesh.texture
				}), l.addChild(i.peek));
				let o = r.peekAfter === void 0 ? void 0 : t.get(r.peekAfter);
				i.peek.zIndex = (o === void 0 ? e.parts.length : o + .5) + n * 1e-4, i.peek.setFromMatrix(a), i.peek.visible = r.visible, i.peek.alpha = i.opacity * (r.opacity ?? 1) * r.peekOpacity, i.clip && (i.peek.mask = i.clip);
			} else i.peek && (i.peek.visible = !1);
		}
		for (let e of f) o.renderer.render({
			container: e.container,
			target: e.target,
			clear: !0
		});
		o.renderer.render({
			container: l,
			target: d,
			clear: !0
		}), o.render();
	}
	function v() {
		return o.renderer.extract.pixels({
			target: o.stage,
			frame: new e(0, 0, n.canvas.width, n.canvas.height)
		}).pixels;
	}
	return {
		canvas: o.canvas,
		update: _,
		pixels: v,
		destroy: g
	};
}
// packages/rig-renderer/src/game.ts
async function xy(e, t) {
	let n = new URL(t.split("/").map(encodeURIComponent).join("/"), e), r = await fetch(n);
	if (!r.ok) throw Error(t + " · HTTP " + r.status);
	return r.blob();
}
async function Sy(e, t) {
	let n, r, i;
	if (typeof t == "string" || t instanceof URL) {
		let e = new URL(String(t).replace(/\/?$/, "/"), document.baseURI), [a, o] = await Promise.all([xy(e, "manifest.json"), xy(e, "rig.json")]);
		n = lu.parse(JSON.parse(await a.text())), r = JSON.parse(await o.text());
		let s = new Set(n.layers.map((e) => e.texture));
		if (n.format === "koma-rig.slices.v2") for (let e of n.gelGroups ?? []) for (let t of e.members) s.add(t.coverage);
		let c = /* @__PURE__ */ new Map();
		await Promise.all([...s].map(async (t) => c.set(t, await xy(e, t)))), i = c;
	} else n = lu.parse(t.manifest), r = t.rig, i = t.files;
	let a = ld(n, r), o = Cd(n, r), s = mu(a.caps).values, c = await by(e, n, i), l;
	function u(e = {}) {
		let t = e.parameters ? {
			...s,
			...e.parameters
		} : s, n = e.slots ? {
			...a.defaultSlots,
			...e.slots
		} : a.defaultSlots, r = a.pose(t, n, {}, e.timeMs ?? 0, e.rotations ?? {}, e.bones ?? {}, e.deform);
		return c.update(r), l = r, r;
	}
	try {
		l = u();
	} catch (e) {
		throw c.destroy(), e;
	}
	return {
		canvas: c.canvas,
		spec: o,
		get pose() {
			return l;
		},
		setPose: u,
		render: () => c.update(l),
		reset: () => u(),
		destroy: c.destroy
	};
}
async function Cy(e, t) {
	let n = new URL(String(t).replace(/\/?$/, "/"), document.baseURI), r = (e) => xy(n, e), i = gd.parse(JSON.parse(await (await r("release.json")).text())), a = /* @__PURE__ */ new Map();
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
	let s = await o("rig.json"), c = nu(s), l = await o("rig-capabilities.json");
	if (c.rigId !== i.rigId || c.rigVersion !== i.rigVersion || !ru(s, l)) throw Error("发布版本或能力清单不符");
	let u = lu.parse(await o("manifest.json")), d = md(ld(u, s), s, await o(i.idle), await o(i.response)), f = await by(e, u, a);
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
var wy = { format: "koma-rig.performance.v1" };
function Ty(e) {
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
async function Ey(e, t) {
	Fd(e);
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
async function Dy(e) {
	if (!e) return {
		meta: wy,
		factory: Ty
	};
	if (typeof e == "function") return {
		meta: wy,
		factory: e
	};
	let t;
	if (typeof e == "string" || e instanceof URL) {
		let n = new URL(String(e), document.baseURI), r = await fetch(n, { cache: "no-store" });
		if (!r.ok) throw Error(`加载演出脚本失败 (${r.status}) · ${n.pathname}`);
		t = await Ey(await r.text(), n.href);
	} else if ("code" in e) t = await Ey(e.code, e.filename);
	else {
		if (typeof e.default != "function") throw Error("演出模块缺少默认导出函数 export default function createPerformance(ctx)");
		t = e;
	}
	return {
		meta: t.meta ? Od.parse(t.meta) : wy,
		factory: t.default
	};
}
function Oy() {
	let e = document.createElement("canvas");
	return e.style.position = "absolute", e.style.inset = "0", e.style.width = "100%", e.style.height = "100%", e.style.display = "block", e.style.pointerEvents = "none", {
		canvas: e,
		ctx2d: e.getContext("2d"),
		pixelScale: 1
	};
}
function ky(e) {
	e?.ctx2d && e.ctx2d.setTransform(e.pixelScale, 0, 0, e.pixelScale, 0, 0);
}
function Ay(e, t, n) {
	e?.ctx2d && (e.ctx2d.setTransform(e.pixelScale, 0, 0, e.pixelScale, 0, 0), e.ctx2d.clearRect(0, 0, t, n));
}
async function jy(e, t) {
	let n = t.rig, r = t.performance, i = t.poster, a, o;
	if (t.work !== void 0) {
		let e = new URL(String(t.work), document.baseURI), s = await fetch(e, { cache: "no-store" });
		if (!s.ok) throw Error(`加载作品清单失败 (${s.status}) · ${e.pathname}`);
		let c = Dd.parse(await s.json());
		n ||= new URL(c.rig, e), !r && c.performance && (r = new URL(c.performance, e)), !i && c.poster && (i = new URL(c.poster, e)), a = c.viewport, o = c.defaultState;
	}
	if (!n) throw Error("mountPerformance 需要提供 rig 资产或 work 清单");
	let s = kd({
		...a,
		...t.viewport
	}), c = t.stepMs ?? 10;
	if (!Number.isFinite(c) || c <= 0) throw Error("stepMs 必须为正数");
	let l = t.maxDpr ?? 2, u = Pd(t.errorPolicy ?? "pause", t.errorThrottleMs ?? 1e3), d = document.createElement("div");
	d.className = "koma-box", d.style.position = "relative", d.style.width = "100%", d.style.height = "100%", d.style.overflow = "hidden", d.style.boxSizing = "border-box", d.style.touchAction = "manipulation";
	let f = document.createElement("div");
	f.className = "koma-canvas-stack", f.style.position = "absolute", f.style.left = "0", f.style.top = "0", f.style.transformOrigin = "0 0", f.style.willChange = "transform", d.appendChild(f);
	let p, m;
	i && (m = document.createElement("img"), m.alt = "", m.draggable = !1, m.style.position = "absolute", m.style.inset = "0", m.style.width = "100%", m.style.height = "100%", m.style.display = "none", m.style.pointerEvents = "none", i instanceof Blob ? (p = URL.createObjectURL(i), m.src = p) : m.src = new URL(String(i), document.baseURI).href, f.appendChild(m));
	let h = document.createElement("canvas");
	h.style.position = "absolute", h.style.inset = "0", h.style.width = "100%", h.style.height = "100%", h.style.display = "block", h.style.pointerEvents = "none";
	let g, _, v;
	try {
		let [e, t] = await Promise.all([Sy(h, n), Dy(r)]);
		g = e, _ = t.meta, v = t.factory;
	} catch (e) {
		throw p && URL.revokeObjectURL(p), e;
	}
	let y = {
		width: g.spec.canvas.width,
		height: g.spec.canvas.height
	};
	f.style.width = `${y.width}px`, f.style.height = `${y.height}px`;
	let b = _.layers?.back === "2d" ? Oy() : void 0, x = _.layers?.front === "2d" ? Oy() : void 0;
	b && f.appendChild(b.canvas), f.appendChild(g.canvas), x && f.appendChild(x.canvas), e.appendChild(d);
	let S = 0, C = t.timeScale ?? 1;
	(!Number.isFinite(C) || C <= 0) && (C = 1);
	let w = !1, ee = t.pointerTracking !== !1, T = !1, E, D, O, k = t.initialState ?? o ?? _.states?.[0] ?? "idle", A = {
		inside: !1,
		down: !1,
		x: y.width / 2,
		y: y.height / 2,
		nx: 0,
		ny: 0
	}, te = {
		scale: 1,
		offsetX: 0,
		offsetY: 0,
		width: y.width,
		height: y.height,
		canvasWidth: y.width,
		canvasHeight: y.height,
		pixelScale: 1
	}, j;
	try {
		j = await v({
			puppet: g,
			size: { ...y },
			...b ? { back: b } : {},
			...x ? { front: x } : {}
		});
	} catch (e) {
		throw g.destroy(), d.remove(), p && URL.revokeObjectURL(p), e;
	}
	function M() {
		t.onFrame?.({
			timeMs: S,
			pose: g.pose,
			pointer: { ...A },
			state: k,
			playing: w
		});
	}
	function N(e) {
		O = e;
		let n = typeof performance < "u" ? performance.now() : Date.now(), r = u.report(e, n);
		r.shouldPause && fe(), r.notify && t.onError?.(e);
	}
	function P(e, t, n = !0) {
		if (T) return !1;
		ky(b), ky(x);
		try {
			return j.update({
				timeMs: e,
				dtMs: t,
				pointer: { ...A },
				state: k
			}), S = e, O !== void 0 && (O = void 0, u.clear()), n && M(), !0;
		} catch (e) {
			return N(e), !1;
		}
	}
	function F(e, t) {
		if (!e) return !1;
		let n = Math.max(1, Math.round(y.width * t)), r = Math.max(1, Math.round(y.height * t)), i = e.canvas.width !== n || e.canvas.height !== r || e.pixelScale !== t;
		return i && (e.canvas.width = n, e.canvas.height = r, e.pixelScale = t, ky(e)), i;
	}
	function ne(n = !0) {
		if (T) return;
		let r = Ad(d.clientWidth || e.clientWidth || y.width, d.clientHeight || e.clientHeight || y.height, y.width, y.height, s);
		f.style.transform = `translate(${r.offsetX}px, ${r.offsetY}px) scale(${r.scale})`;
		let i = Md(typeof window < "u" && window.devicePixelRatio || 1, r.scale, y.width, y.height, l), a = F(b, i), o = F(x, i);
		te = {
			...r,
			canvasWidth: y.width,
			canvasHeight: y.height,
			pixelScale: i
		}, t.onLayout?.({ ...te }), n && !w && O === void 0 && (a || o) && P(S, 0);
	}
	function re(e, t) {
		if (!ee) return;
		let n = f.getBoundingClientRect(), r = t === void 0 ? !!(e.buttons & 1) : t;
		A = jd(e.clientX, e.clientY, n.left, n.top, n.width, n.height, y.width, y.height, r);
	}
	function ie(e) {
		ee = !!e, ee || (A = {
			inside: !1,
			down: !1,
			x: y.width / 2,
			y: y.height / 2,
			nx: 0,
			ny: 0
		});
	}
	let ae = (e) => re(e), oe = (e) => re(e, !0), I = (e) => re(e, !1), se = () => {
		A = {
			...A,
			inside: !1,
			down: !1
		};
	}, ce = (e) => {
		e.preventDefault(), fe(), m && (m.style.display = "block", g.canvas.style.display = "none"), N(/* @__PURE__ */ Error("WebGL 上下文已丢失"));
	};
	d.addEventListener("pointermove", ae), d.addEventListener("pointerdown", oe), d.addEventListener("pointerup", I), d.addEventListener("pointercancel", se), d.addEventListener("pointerleave", se), g.canvas.addEventListener("webglcontextlost", ce);
	let le = typeof ResizeObserver < "u" ? new ResizeObserver(() => ne(!0)) : void 0;
	le?.observe(d);
	function ue(e) {
		if (!w || T) return;
		let n = D === void 0 ? 0 : Math.min(100, Math.max(0, e - D));
		D = e;
		let r = n * C, i = P(S + r, r);
		w && !T && (i || (t.errorPolicy ?? "pause") === "throttle") && (E = requestAnimationFrame(ue));
	}
	function de() {
		T || w || (u.clear(), O = void 0, w = !0, D = void 0, E = requestAnimationFrame(ue));
	}
	function fe() {
		w = !1, D = void 0, E !== void 0 && (cancelAnimationFrame(E), E = void 0), M();
	}
	function pe() {
		u.clear(), O = void 0, S = 0, D = void 0, Ay(b, y.width, y.height), Ay(x, y.width, y.height), j.reset?.(), g.reset(), j.setState?.(k);
	}
	function me() {
		if (!T) try {
			pe(), P(0, 0);
		} catch (e) {
			N(e);
		}
	}
	function he(e) {
		if (T) return;
		fe();
		let t;
		try {
			t = Nd(e, c);
		} catch (e) {
			N(e);
			return;
		}
		let n = S;
		for (let e = 0; e < t.length; e++) {
			let r = t[e];
			if (!P(n + r.timeMs, r.dtMs, e === t.length - 1)) return;
		}
	}
	function ge(e) {
		if (!T) {
			fe();
			try {
				Nd(e, c), pe();
			} catch (e) {
				N(e);
				return;
			}
			he(e);
		}
	}
	function _e(e) {
		if (T) return;
		let t = A.x, n = A.y, r = A.nx, i = A.ny, a = A.inside, o = e.down ?? A.down;
		e.x !== void 0 || e.y !== void 0 ? (t = e.x ?? t, n = e.y ?? n, r = (t / y.width - .5) * 2, i = (n / y.height - .5) * 2, a = e.inside ?? (t >= 0 && t <= y.width && n >= 0 && n <= y.height)) : e.nx !== void 0 || e.ny !== void 0 ? (r = e.nx ?? r, i = e.ny ?? i, t = (r / 2 + .5) * y.width, n = (i / 2 + .5) * y.height, a = e.inside ?? (Math.abs(r) <= 1 && Math.abs(i) <= 1)) : e.inside !== void 0 && (a = e.inside), A = {
			inside: a,
			down: o,
			x: t,
			y: n,
			nx: r,
			ny: i
		};
	}
	function ve(e) {
		if (!T) {
			k = e;
			try {
				j.setState?.(e), w || P(S, 0);
			} catch (e) {
				N(e);
			}
		}
	}
	function ye(e, t) {
		if (!T) try {
			j.trigger?.(e, t), w || P(S, 0);
		} catch (e) {
			N(e);
		}
	}
	function be(e) {
		if (!Number.isFinite(e) || e <= 0) throw Error("timeScale 必须大于 0");
		C = e;
	}
	function xe(e) {
		s = kd(e), ne(!0);
	}
	function Se() {
		if (!T) {
			T = !0, fe(), le?.disconnect(), d.removeEventListener("pointermove", ae), d.removeEventListener("pointerdown", oe), d.removeEventListener("pointerup", I), d.removeEventListener("pointercancel", se), d.removeEventListener("pointerleave", se), g.canvas.removeEventListener("webglcontextlost", ce);
			try {
				j.destroy?.();
			} finally {
				g.destroy(), d.remove(), p && URL.revokeObjectURL(p);
			}
		}
	}
	ne(!1);
	try {
		j.setState?.(k);
	} catch (e) {
		N(e);
	}
	return P(0, 0), t.autoplay !== !1 && O === void 0 && de(), {
		element: d,
		stackElement: f,
		puppet: g,
		meta: _,
		get playing() {
			return w;
		},
		get pointerTracking() {
			return ee;
		},
		get timeMs() {
			return S;
		},
		get state() {
			return k;
		},
		get pointer() {
			return { ...A };
		},
		get lastError() {
			return O;
		},
		play: de,
		pause: fe,
		setPointerTracking: ie,
		setTimeScale: be,
		advanceBy: he,
		stepTo: ge,
		reset: me,
		setPointer: _e,
		setState: ve,
		trigger: ye,
		setViewport: xe,
		getLayout: () => ({ ...te }),
		destroy: Se
	};
}
export { Sy as mountLiveRig, jy as mountPerformance, Cy as mountPublished };
