import { n as __exportAll } from "./rolldown-runtime-SbdDWaPq.js";
import { t as __vitePreload } from "./vite-preload-helper-Cy92oQL8.js";
// \0virtual:mf:__mfe_internal__app4__mf_owner__180866508359891__mf_v__loadShareHelpers__mf_v__.js
var __mfReadSharedCache = (cache, descriptor) => {
	const value = cache[descriptor.canonical];
	if (value !== void 0) return value;
	const aliases = descriptor.aliases || [];
	for (const alias of aliases) {
		if (!Object.prototype.hasOwnProperty.call(cache, alias)) continue;
		const aliasValue = cache[alias];
		if (aliasValue !== void 0) {
			cache[descriptor.canonical] = aliasValue;
			return aliasValue;
		}
	}
};
var __mfSharedCacheListenersKey = Symbol.for("module-federation.shared-cache-listeners");
var __mfGetSharedCacheListeners = (cache) => {
	let listeners = cache[__mfSharedCacheListenersKey];
	if (listeners === void 0) {
		listeners = Object.create(null);
		Object.defineProperty(cache, __mfSharedCacheListenersKey, {
			value: listeners,
			enumerable: false,
			configurable: false,
			writable: false
		});
	}
	return listeners;
};
var __mfSubscribeSharedCache = (cache, descriptor, listener) => {
	const listeners = __mfGetSharedCacheListeners(cache);
	(listeners[descriptor.canonical] ||= /* @__PURE__ */ new Set()).add(listener);
};
var __mfSharedCacheOwnersKey = Symbol.for("module-federation.shared-cache-owners");
var __mfGetSharedCacheOwners = (cache) => {
	let owners = cache[__mfSharedCacheOwnersKey];
	if (owners === void 0) {
		owners = Object.create(null);
		Object.defineProperty(cache, __mfSharedCacheOwnersKey, {
			value: owners,
			enumerable: false,
			configurable: false,
			writable: false
		});
	}
	return owners;
};
var __mfGetSharedModuleIdentity = (value) => {
	const candidates = [value, value?.default];
	for (const candidate of candidates) {
		if (!candidate || typeof candidate !== "object") continue;
		for (const key of [
			"__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE",
			"__TEST_INTERNALS",
			"__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED"
		]) {
			const internals = candidate[key];
			if (internals && typeof internals === "object") return { internals };
		}
		if (typeof candidate.useState === "function") return { hook: candidate.useState };
	}
};
var __mfIsSameSharedModule = (current, next) => {
	if (current === next) return true;
	const currentIdentity = __mfGetSharedModuleIdentity(current);
	const nextIdentity = __mfGetSharedModuleIdentity(next);
	if (!currentIdentity || !nextIdentity) return false;
	const currentInternals = currentIdentity.internals;
	const nextInternals = nextIdentity.internals;
	if (currentInternals !== void 0 || nextInternals !== void 0) return currentInternals !== void 0 && currentInternals === nextInternals;
	return typeof currentIdentity.hook === "function" && currentIdentity.hook === nextIdentity.hook;
};
var __mfWriteSharedCache = (cache, descriptor, value, owner) => {
	const current = __mfReadSharedCache(cache, descriptor);
	if (current !== void 0 && __mfIsSameSharedModule(current, value)) return value;
	cache[descriptor.canonical] = value;
	const aliases = descriptor.aliases || [];
	for (const alias of aliases) Object.defineProperty(cache, alias, {
		value,
		enumerable: true,
		configurable: true,
		writable: true
	});
	const owners = cache[__mfSharedCacheOwnersKey];
	if (owner === void 0) {
		if (owners) delete owners[descriptor.canonical];
	} else __mfGetSharedCacheOwners(cache)[descriptor.canonical] = owner;
	const listeners = cache[__mfSharedCacheListenersKey]?.[descriptor.canonical];
	if (listeners) for (const listener of listeners) listener(value);
	return value;
};
// \0virtual:mf:__mfe_internal__app4__mf_owner__180866508359891__loadShare__react__loadShare__.js
var _virtual_mf___mfe_internal__app4__mf_owner__180866508359891__loadShare__react__loadShare___exports = /* @__PURE__ */ __exportAll({
	Activity: () => __mf_0$4,
	Children: () => __mf_1$4,
	Component: () => __mf_2$4,
	Fragment: () => __mf_3$2,
	Profiler: () => __mf_4$2,
	PureComponent: () => __mf_5$2,
	StrictMode: () => __mf_6$2,
	Suspense: () => __mf_7$2,
	ViewTransition: () => __mf_8$2,
	__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE: () => __mf_9$2,
	__COMPILER_RUNTIME: () => __mf_10$2,
	__moduleExports: () => exportModule$4,
	addTransitionType: () => __mf_11$2,
	cache: () => __mf_12$2,
	cacheSignal: () => __mf_13$2,
	cloneElement: () => __mf_14$2,
	createContext: () => __mf_15$1,
	createElement: () => __mf_16$1,
	createRef: () => __mf_17$1,
	default: () => __mf_default$4,
	forwardRef: () => __mf_18$1,
	isValidElement: () => __mf_19$1,
	lazy: () => __mf_20$1,
	memo: () => __mf_21$1,
	startTransition: () => __mf_22$1,
	unstable_useCacheRefresh: () => __mf_23$1,
	use: () => __mf_24$1,
	useActionState: () => __mf_25$1,
	useCallback: () => __mf_26$1,
	useContext: () => __mf_27$1,
	useDebugValue: () => __mf_28$1,
	useDeferredValue: () => __mf_29$1,
	useEffect: () => __mf_30$1,
	useEffectEvent: () => __mf_31$1,
	useId: () => __mf_32$1,
	useImperativeHandle: () => __mf_33$1,
	useInsertionEffect: () => __mf_34$1,
	useLayoutEffect: () => __mf_35$1,
	useMemo: () => __mf_36$1,
	useOptimistic: () => __mf_37$1,
	useReducer: () => __mf_38$1,
	useRef: () => __mf_39$1,
	useState: () => __mf_40$1,
	useSyncExternalStore: () => __mf_41$1,
	useTransition: () => __mf_42$1,
	version: () => __mf_43$1
});
var __mfPromiseGlobalKey$4 = "__mf_init__virtual:mf:__mfe_internal__app4__mf_owner__180866508359891__mf_v__runtimeInit__mf_v__.js__";
var __mfPromiseState$4 = globalThis[__mfPromiseGlobalKey$4];
if (!__mfPromiseState$4) {
	let initResolve, initReject;
	const initPromise = new Promise((re, rj) => {
		initResolve = re;
		initReject = rj;
	});
	__mfPromiseState$4 = globalThis[__mfPromiseGlobalKey$4] = {
		initPromise,
		initResolve,
		initReject
	};
}
var initPromise$4 = __mfPromiseState$4.initPromise;
var __mfCacheGlobalKey$4 = "__mf_module_cache__";
globalThis[__mfCacheGlobalKey$4] ||= {
	share: {},
	remote: {}
};
globalThis[__mfCacheGlobalKey$4].share ||= {};
globalThis[__mfCacheGlobalKey$4].remote ||= {};
var __mfModuleCache$4 = globalThis[__mfCacheGlobalKey$4];
var __mfTrackPendingShareLoad$4 = (promise) => {
	const pendingShareLoads = __mfModuleCache$4.pendingShareLoads ||= [];
	pendingShareLoads.push(promise);
	const cleanup = () => {
		const index = pendingShareLoads.indexOf(promise);
		if (index !== -1) pendingShareLoads.splice(index, 1);
	};
	promise.then(cleanup, cleanup);
	return promise;
};
for (const __mfShareKey of Object.keys(__mfModuleCache$4.share)) if (__mfShareKey.startsWith("default:")) {
	const __mfLegacyShareKey = __mfShareKey.slice(8);
	if (__mfModuleCache$4.share[__mfLegacyShareKey] === void 0) __mfModuleCache$4.share[__mfLegacyShareKey] = __mfModuleCache$4.share[__mfShareKey];
} else if (!__mfShareKey.includes(":")) {
	const __mfDefaultShareKey = "default:" + __mfShareKey;
	if (__mfModuleCache$4.share[__mfDefaultShareKey] === void 0) __mfModuleCache$4.share[__mfDefaultShareKey] = __mfModuleCache$4.share[__mfShareKey];
}
var __mfNormalizeShareModule$4 = (mod) => {
	const normalized = (() => {
		let current = mod;
		for (let i = 0; i < 5; i++) {
			const defaultExport = current?.default;
			if (!defaultExport || typeof defaultExport !== "object") break;
			const namedValues = Object.keys(current).filter((key) => key !== "default").map((key) => current[key]);
			if (namedValues.length > 0 && namedValues.some((value) => value !== void 0)) break;
			current = defaultExport;
		}
		return current;
	})();
	return normalized && Object.getPrototypeOf(normalized) === null ? Object.assign({}, normalized) : normalized;
};
var __mf_default$4;
var __mf_0$4;
var __mf_1$4;
var __mf_2$4;
var __mf_3$2;
var __mf_4$2;
var __mf_5$2;
var __mf_6$2;
var __mf_7$2;
var __mf_8$2;
var __mf_9$2;
var __mf_10$2;
var __mf_11$2;
var __mf_12$2;
var __mf_13$2;
var __mf_14$2;
var __mf_15$1;
var __mf_16$1;
var __mf_17$1;
var __mf_18$1;
var __mf_19$1;
var __mf_20$1;
var __mf_21$1;
var __mf_22$1;
var __mf_23$1;
var __mf_24$1;
var __mf_25$1;
var __mf_26$1;
var __mf_27$1;
var __mf_28$1;
var __mf_29$1;
var __mf_30$1;
var __mf_31$1;
var __mf_32$1;
var __mf_33$1;
var __mf_34$1;
var __mf_35$1;
var __mf_36$1;
var __mf_37$1;
var __mf_38$1;
var __mf_39$1;
var __mf_40$1;
var __mf_41$1;
var __mf_42$1;
var __mf_43$1;
var __mfApplyLazyShareExports$4 = (mod) => {
	exportModule$4 = mod;
	__mf_0$4 = mod["Activity"];
	__mf_1$4 = mod["Children"];
	__mf_2$4 = mod["Component"];
	__mf_3$2 = mod["Fragment"];
	__mf_4$2 = mod["Profiler"];
	__mf_5$2 = mod["PureComponent"];
	__mf_6$2 = mod["StrictMode"];
	__mf_7$2 = mod["Suspense"];
	__mf_8$2 = mod["ViewTransition"];
	__mf_9$2 = mod["__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE"];
	__mf_10$2 = mod["__COMPILER_RUNTIME"];
	__mf_11$2 = mod["addTransitionType"];
	__mf_12$2 = mod["cache"];
	__mf_13$2 = mod["cacheSignal"];
	__mf_14$2 = mod["cloneElement"];
	__mf_15$1 = mod["createContext"];
	__mf_16$1 = mod["createElement"];
	__mf_17$1 = mod["createRef"];
	__mf_18$1 = mod["forwardRef"];
	__mf_19$1 = mod["isValidElement"];
	__mf_20$1 = mod["lazy"];
	__mf_21$1 = mod["memo"];
	__mf_22$1 = mod["startTransition"];
	__mf_23$1 = mod["unstable_useCacheRefresh"];
	__mf_24$1 = mod["use"];
	__mf_25$1 = mod["useActionState"];
	__mf_26$1 = mod["useCallback"];
	__mf_27$1 = mod["useContext"];
	__mf_28$1 = mod["useDebugValue"];
	__mf_29$1 = mod["useDeferredValue"];
	__mf_30$1 = mod["useEffect"];
	__mf_31$1 = mod["useEffectEvent"];
	__mf_32$1 = mod["useId"];
	__mf_33$1 = mod["useImperativeHandle"];
	__mf_34$1 = mod["useInsertionEffect"];
	__mf_35$1 = mod["useLayoutEffect"];
	__mf_36$1 = mod["useMemo"];
	__mf_37$1 = mod["useOptimistic"];
	__mf_38$1 = mod["useReducer"];
	__mf_39$1 = mod["useRef"];
	__mf_40$1 = mod["useState"];
	__mf_41$1 = mod["useSyncExternalStore"];
	__mf_42$1 = mod["useTransition"];
	__mf_43$1 = mod["version"];
	__mf_default$4 = mod.default ?? mod;
};
__mfSubscribeSharedCache(__mfModuleCache$4.share, {
	"canonical": "default:react",
	"aliases": ["react"]
}, __mfApplyLazyShareExports$4);
var exportModule$4 = __mfReadSharedCache(__mfModuleCache$4.share, {
	"canonical": "default:react",
	"aliases": ["react"]
});
if (exportModule$4 === void 0) __mfTrackPendingShareLoad$4(initPromise$4.then(() => {
	exportModule$4 = __mfReadSharedCache(__mfModuleCache$4.share, {
		"canonical": "default:react",
		"aliases": ["react"]
	});
	if (exportModule$4 !== void 0) {
		__mfApplyLazyShareExports$4(exportModule$4);
		return;
	}
	return __vitePreload(() => import("./_virtual_mf___mfe_internal__app4__mf_owner__180866508359891__prebuild__react__prebuild__-CgwZlTtH.js").then((mod) => {
		exportModule$4 = __mfNormalizeShareModule$4(mod);
		__mfWriteSharedCache(__mfModuleCache$4.share, {
			"canonical": "default:react",
			"aliases": ["react"]
		}, exportModule$4, "app4");
	}), []);
}));
else __mfApplyLazyShareExports$4(exportModule$4);
// \0virtual:mf:__mfe_internal__app4__mf_owner__180866508359891__loadShare__react_mf_2_dom_mf_1_client__loadShare__.js
var __mfPromiseGlobalKey$3 = "__mf_init__virtual:mf:__mfe_internal__app4__mf_owner__180866508359891__mf_v__runtimeInit__mf_v__.js__";
var __mfPromiseState$3 = globalThis[__mfPromiseGlobalKey$3];
if (!__mfPromiseState$3) {
	let initResolve, initReject;
	const initPromise = new Promise((re, rj) => {
		initResolve = re;
		initReject = rj;
	});
	__mfPromiseState$3 = globalThis[__mfPromiseGlobalKey$3] = {
		initPromise,
		initResolve,
		initReject
	};
}
var initPromise$3 = __mfPromiseState$3.initPromise;
var __mfCacheGlobalKey$3 = "__mf_module_cache__";
globalThis[__mfCacheGlobalKey$3] ||= {
	share: {},
	remote: {}
};
globalThis[__mfCacheGlobalKey$3].share ||= {};
globalThis[__mfCacheGlobalKey$3].remote ||= {};
var __mfModuleCache$3 = globalThis[__mfCacheGlobalKey$3];
var __mfTrackPendingShareLoad$3 = (promise) => {
	const pendingShareLoads = __mfModuleCache$3.pendingShareLoads ||= [];
	pendingShareLoads.push(promise);
	const cleanup = () => {
		const index = pendingShareLoads.indexOf(promise);
		if (index !== -1) pendingShareLoads.splice(index, 1);
	};
	promise.then(cleanup, cleanup);
	return promise;
};
for (const __mfShareKey of Object.keys(__mfModuleCache$3.share)) if (__mfShareKey.startsWith("default:")) {
	const __mfLegacyShareKey = __mfShareKey.slice(8);
	if (__mfModuleCache$3.share[__mfLegacyShareKey] === void 0) __mfModuleCache$3.share[__mfLegacyShareKey] = __mfModuleCache$3.share[__mfShareKey];
} else if (!__mfShareKey.includes(":")) {
	const __mfDefaultShareKey = "default:" + __mfShareKey;
	if (__mfModuleCache$3.share[__mfDefaultShareKey] === void 0) __mfModuleCache$3.share[__mfDefaultShareKey] = __mfModuleCache$3.share[__mfShareKey];
}
var __mfNormalizeShareModule$3 = (mod) => {
	const normalized = (() => {
		let current = mod;
		for (let i = 0; i < 5; i++) {
			const defaultExport = current?.default;
			if (!defaultExport || typeof defaultExport !== "object") break;
			const namedValues = Object.keys(current).filter((key) => key !== "default").map((key) => current[key]);
			if (namedValues.length > 0 && namedValues.some((value) => value !== void 0)) break;
			current = defaultExport;
		}
		return current;
	})();
	return normalized && Object.getPrototypeOf(normalized) === null ? Object.assign({}, normalized) : normalized;
};
var __mf_0$3;
var __mfApplyLazyShareExports$3 = (mod) => {
	exportModule$3 = mod;
	__mf_0$3 = mod["createRoot"];
	mod["hydrateRoot"];
	mod["version"];
	mod.default;
};
__mfSubscribeSharedCache(__mfModuleCache$3.share, {
	"canonical": "default:react-dom/client",
	"aliases": ["react-dom/client"]
}, __mfApplyLazyShareExports$3);
var exportModule$3 = __mfReadSharedCache(__mfModuleCache$3.share, {
	"canonical": "default:react-dom/client",
	"aliases": ["react-dom/client"]
});
if (exportModule$3 === void 0) __mfTrackPendingShareLoad$3(initPromise$3.then(() => {
	exportModule$3 = __mfReadSharedCache(__mfModuleCache$3.share, {
		"canonical": "default:react-dom/client",
		"aliases": ["react-dom/client"]
	});
	if (exportModule$3 !== void 0) {
		__mfApplyLazyShareExports$3(exportModule$3);
		return;
	}
	return __vitePreload(() => import("./_virtual_mf___mfe_internal__app4__mf_owner__180866508359891__prebuild__react_mf_2_dom_mf_1_client__prebuild__-DmPsDLQx.js").then((mod) => {
		exportModule$3 = __mfNormalizeShareModule$3(mod);
		__mfWriteSharedCache(__mfModuleCache$3.share, {
			"canonical": "default:react-dom/client",
			"aliases": ["react-dom/client"]
		}, exportModule$3, "app4");
	}), []);
}));
else __mfApplyLazyShareExports$3(exportModule$3);
// \0virtual:mf:__mfe_internal__app4__mf_owner__180866508359891__loadShare__react_mf_2_router_mf_2_dom__loadShare__.js
var _virtual_mf___mfe_internal__app4__mf_owner__180866508359891__loadShare__react_mf_2_router_mf_2_dom__loadShare___exports = /* @__PURE__ */ __exportAll({
	Await: () => __mf_2$2,
	BrowserRouter: () => __mf_3$1,
	Form: () => __mf_4$1,
	HashRouter: () => __mf_5$1,
	HydratedRouter: () => __mf_0$2,
	IDLE_BLOCKER: () => __mf_6$1,
	IDLE_FETCHER: () => __mf_7$1,
	IDLE_NAVIGATION: () => __mf_8$1,
	Link: () => __mf_9$1,
	Links: () => __mf_10$1,
	MemoryRouter: () => __mf_11$1,
	Meta: () => __mf_12$1,
	NavLink: () => __mf_13$1,
	Navigate: () => __mf_14$1,
	NavigationType: () => __mf_15,
	Outlet: () => __mf_16,
	PrefetchPageLinks: () => __mf_17,
	Route: () => __mf_18,
	Router: () => __mf_19,
	RouterContextProvider: () => __mf_20,
	RouterProvider: () => __mf_1$2,
	Routes: () => __mf_21,
	Scripts: () => __mf_22,
	ScrollRestoration: () => __mf_23,
	ServerRouter: () => __mf_24,
	StaticRouter: () => __mf_25,
	StaticRouterProvider: () => __mf_26,
	UNSAFE_AwaitContextProvider: () => __mf_27,
	UNSAFE_DataRouterContext: () => __mf_28,
	UNSAFE_DataRouterStateContext: () => __mf_29,
	UNSAFE_ErrorResponseImpl: () => __mf_30,
	UNSAFE_FetchersContext: () => __mf_31,
	UNSAFE_FrameworkContext: () => __mf_32,
	UNSAFE_LocationContext: () => __mf_33,
	UNSAFE_NavigationContext: () => __mf_34,
	UNSAFE_RSCDefaultRootErrorBoundary: () => __mf_35,
	UNSAFE_RemixErrorBoundary: () => __mf_36,
	UNSAFE_RouteContext: () => __mf_37,
	UNSAFE_ServerMode: () => __mf_38,
	UNSAFE_SingleFetchRedirectSymbol: () => __mf_39,
	UNSAFE_ViewTransitionContext: () => __mf_40,
	UNSAFE_WithComponentProps: () => __mf_41,
	UNSAFE_WithErrorBoundaryProps: () => __mf_42,
	UNSAFE_WithHydrateFallbackProps: () => __mf_43,
	UNSAFE_createBrowserHistory: () => __mf_44,
	UNSAFE_createClientRoutes: () => __mf_45,
	UNSAFE_createClientRoutesWithHMRRevalidationOptOut: () => __mf_46,
	UNSAFE_createHashHistory: () => __mf_47,
	UNSAFE_createMemoryHistory: () => __mf_48,
	UNSAFE_createRouter: () => __mf_49,
	UNSAFE_decodeViaTurboStream: () => __mf_50,
	UNSAFE_getHydrationData: () => __mf_51,
	UNSAFE_getPatchRoutesOnNavigationFunction: () => __mf_52,
	UNSAFE_getTurboStreamSingleFetchDataStrategy: () => __mf_53,
	UNSAFE_hydrationRouteProperties: () => __mf_54,
	UNSAFE_invariant: () => __mf_55,
	UNSAFE_mapRouteProperties: () => __mf_56,
	UNSAFE_shouldHydrateRouteLoader: () => __mf_57,
	UNSAFE_useFogOFWarDiscovery: () => __mf_58,
	UNSAFE_useScrollRestoration: () => __mf_59,
	UNSAFE_withComponentProps: () => __mf_60,
	UNSAFE_withErrorBoundaryProps: () => __mf_61,
	UNSAFE_withHydrateFallbackProps: () => __mf_62,
	__moduleExports: () => exportModule$2,
	createBrowserRouter: () => __mf_63,
	createContext: () => __mf_64,
	createCookie: () => __mf_65,
	createCookieSessionStorage: () => __mf_66,
	createHashRouter: () => __mf_67,
	createMemoryRouter: () => __mf_68,
	createMemorySessionStorage: () => __mf_69,
	createPath: () => __mf_70,
	createRequestHandler: () => __mf_71,
	createRoutesFromChildren: () => __mf_72,
	createRoutesFromElements: () => __mf_73,
	createRoutesStub: () => __mf_74,
	createSearchParams: () => __mf_75,
	createSession: () => __mf_76,
	createSessionStorage: () => __mf_77,
	createStaticHandler: () => __mf_78,
	createStaticRouter: () => __mf_79,
	data: () => __mf_80,
	default: () => __mf_default$2,
	generatePath: () => __mf_81,
	href: () => __mf_82,
	isCookie: () => __mf_83,
	isRouteErrorResponse: () => __mf_84,
	isSession: () => __mf_85,
	matchPath: () => __mf_86,
	matchRoutes: () => __mf_87,
	parsePath: () => __mf_88,
	redirect: () => __mf_89,
	redirectDocument: () => __mf_90,
	renderMatches: () => __mf_91,
	replace: () => __mf_92,
	resolvePath: () => __mf_93,
	unstable_HistoryRouter: () => __mf_94,
	unstable_RSCStaticRouter: () => __mf_95,
	unstable_routeRSCServerRequest: () => __mf_96,
	unstable_setDevServerHooks: () => __mf_97,
	unstable_usePrompt: () => __mf_98,
	unstable_useRoute: () => __mf_99,
	unstable_useRouterState: () => __mf_100,
	useActionData: () => __mf_101,
	useAsyncError: () => __mf_102,
	useAsyncValue: () => __mf_103,
	useBeforeUnload: () => __mf_104,
	useBlocker: () => __mf_105,
	useFetcher: () => __mf_106,
	useFetchers: () => __mf_107,
	useFormAction: () => __mf_108,
	useHref: () => __mf_109,
	useInRouterContext: () => __mf_110,
	useLinkClickHandler: () => __mf_111,
	useLoaderData: () => __mf_112,
	useLocation: () => __mf_113,
	useMatch: () => __mf_114,
	useMatches: () => __mf_115,
	useNavigate: () => __mf_116,
	useNavigation: () => __mf_117,
	useNavigationType: () => __mf_118,
	useOutlet: () => __mf_119,
	useOutletContext: () => __mf_120,
	useParams: () => __mf_121,
	useResolvedPath: () => __mf_122,
	useRevalidator: () => __mf_123,
	useRouteError: () => __mf_124,
	useRouteLoaderData: () => __mf_125,
	useRoutes: () => __mf_126,
	useSearchParams: () => __mf_127,
	useSubmit: () => __mf_128,
	useViewTransitionState: () => __mf_129
});
var __mfPromiseGlobalKey$2 = "__mf_init__virtual:mf:__mfe_internal__app4__mf_owner__180866508359891__mf_v__runtimeInit__mf_v__.js__";
var __mfPromiseState$2 = globalThis[__mfPromiseGlobalKey$2];
if (!__mfPromiseState$2) {
	let initResolve, initReject;
	const initPromise = new Promise((re, rj) => {
		initResolve = re;
		initReject = rj;
	});
	__mfPromiseState$2 = globalThis[__mfPromiseGlobalKey$2] = {
		initPromise,
		initResolve,
		initReject
	};
}
var initPromise$2 = __mfPromiseState$2.initPromise;
var __mfCacheGlobalKey$2 = "__mf_module_cache__";
globalThis[__mfCacheGlobalKey$2] ||= {
	share: {},
	remote: {}
};
globalThis[__mfCacheGlobalKey$2].share ||= {};
globalThis[__mfCacheGlobalKey$2].remote ||= {};
var __mfModuleCache$2 = globalThis[__mfCacheGlobalKey$2];
var __mfTrackPendingShareLoad$2 = (promise) => {
	const pendingShareLoads = __mfModuleCache$2.pendingShareLoads ||= [];
	pendingShareLoads.push(promise);
	const cleanup = () => {
		const index = pendingShareLoads.indexOf(promise);
		if (index !== -1) pendingShareLoads.splice(index, 1);
	};
	promise.then(cleanup, cleanup);
	return promise;
};
for (const __mfShareKey of Object.keys(__mfModuleCache$2.share)) if (__mfShareKey.startsWith("default:")) {
	const __mfLegacyShareKey = __mfShareKey.slice(8);
	if (__mfModuleCache$2.share[__mfLegacyShareKey] === void 0) __mfModuleCache$2.share[__mfLegacyShareKey] = __mfModuleCache$2.share[__mfShareKey];
} else if (!__mfShareKey.includes(":")) {
	const __mfDefaultShareKey = "default:" + __mfShareKey;
	if (__mfModuleCache$2.share[__mfDefaultShareKey] === void 0) __mfModuleCache$2.share[__mfDefaultShareKey] = __mfModuleCache$2.share[__mfShareKey];
}
var __mfNormalizeShareModule$2 = (mod) => {
	const normalized = (() => {
		let current = mod;
		for (let i = 0; i < 5; i++) {
			const defaultExport = current?.default;
			if (!defaultExport || typeof defaultExport !== "object") break;
			const namedValues = Object.keys(current).filter((key) => key !== "default").map((key) => current[key]);
			if (namedValues.length > 0 && namedValues.some((value) => value !== void 0)) break;
			current = defaultExport;
		}
		return current;
	})();
	return normalized && Object.getPrototypeOf(normalized) === null ? Object.assign({}, normalized) : normalized;
};
var __mf_default$2;
var __mf_0$2;
var __mf_1$2;
var __mf_2$2;
var __mf_3$1;
var __mf_4$1;
var __mf_5$1;
var __mf_6$1;
var __mf_7$1;
var __mf_8$1;
var __mf_9$1;
var __mf_10$1;
var __mf_11$1;
var __mf_12$1;
var __mf_13$1;
var __mf_14$1;
var __mf_15;
var __mf_16;
var __mf_17;
var __mf_18;
var __mf_19;
var __mf_20;
var __mf_21;
var __mf_22;
var __mf_23;
var __mf_24;
var __mf_25;
var __mf_26;
var __mf_27;
var __mf_28;
var __mf_29;
var __mf_30;
var __mf_31;
var __mf_32;
var __mf_33;
var __mf_34;
var __mf_35;
var __mf_36;
var __mf_37;
var __mf_38;
var __mf_39;
var __mf_40;
var __mf_41;
var __mf_42;
var __mf_43;
var __mf_44;
var __mf_45;
var __mf_46;
var __mf_47;
var __mf_48;
var __mf_49;
var __mf_50;
var __mf_51;
var __mf_52;
var __mf_53;
var __mf_54;
var __mf_55;
var __mf_56;
var __mf_57;
var __mf_58;
var __mf_59;
var __mf_60;
var __mf_61;
var __mf_62;
var __mf_63;
var __mf_64;
var __mf_65;
var __mf_66;
var __mf_67;
var __mf_68;
var __mf_69;
var __mf_70;
var __mf_71;
var __mf_72;
var __mf_73;
var __mf_74;
var __mf_75;
var __mf_76;
var __mf_77;
var __mf_78;
var __mf_79;
var __mf_80;
var __mf_81;
var __mf_82;
var __mf_83;
var __mf_84;
var __mf_85;
var __mf_86;
var __mf_87;
var __mf_88;
var __mf_89;
var __mf_90;
var __mf_91;
var __mf_92;
var __mf_93;
var __mf_94;
var __mf_95;
var __mf_96;
var __mf_97;
var __mf_98;
var __mf_99;
var __mf_100;
var __mf_101;
var __mf_102;
var __mf_103;
var __mf_104;
var __mf_105;
var __mf_106;
var __mf_107;
var __mf_108;
var __mf_109;
var __mf_110;
var __mf_111;
var __mf_112;
var __mf_113;
var __mf_114;
var __mf_115;
var __mf_116;
var __mf_117;
var __mf_118;
var __mf_119;
var __mf_120;
var __mf_121;
var __mf_122;
var __mf_123;
var __mf_124;
var __mf_125;
var __mf_126;
var __mf_127;
var __mf_128;
var __mf_129;
var __mfApplyLazyShareExports$2 = (mod) => {
	exportModule$2 = mod;
	__mf_0$2 = mod["HydratedRouter"];
	__mf_1$2 = mod["RouterProvider"];
	__mf_2$2 = mod["Await"];
	__mf_3$1 = mod["BrowserRouter"];
	__mf_4$1 = mod["Form"];
	__mf_5$1 = mod["HashRouter"];
	__mf_6$1 = mod["IDLE_BLOCKER"];
	__mf_7$1 = mod["IDLE_FETCHER"];
	__mf_8$1 = mod["IDLE_NAVIGATION"];
	__mf_9$1 = mod["Link"];
	__mf_10$1 = mod["Links"];
	__mf_11$1 = mod["MemoryRouter"];
	__mf_12$1 = mod["Meta"];
	__mf_13$1 = mod["NavLink"];
	__mf_14$1 = mod["Navigate"];
	__mf_15 = mod["NavigationType"];
	__mf_16 = mod["Outlet"];
	__mf_17 = mod["PrefetchPageLinks"];
	__mf_18 = mod["Route"];
	__mf_19 = mod["Router"];
	__mf_20 = mod["RouterContextProvider"];
	__mf_21 = mod["Routes"];
	__mf_22 = mod["Scripts"];
	__mf_23 = mod["ScrollRestoration"];
	__mf_24 = mod["ServerRouter"];
	__mf_25 = mod["StaticRouter"];
	__mf_26 = mod["StaticRouterProvider"];
	__mf_27 = mod["UNSAFE_AwaitContextProvider"];
	__mf_28 = mod["UNSAFE_DataRouterContext"];
	__mf_29 = mod["UNSAFE_DataRouterStateContext"];
	__mf_30 = mod["UNSAFE_ErrorResponseImpl"];
	__mf_31 = mod["UNSAFE_FetchersContext"];
	__mf_32 = mod["UNSAFE_FrameworkContext"];
	__mf_33 = mod["UNSAFE_LocationContext"];
	__mf_34 = mod["UNSAFE_NavigationContext"];
	__mf_35 = mod["UNSAFE_RSCDefaultRootErrorBoundary"];
	__mf_36 = mod["UNSAFE_RemixErrorBoundary"];
	__mf_37 = mod["UNSAFE_RouteContext"];
	__mf_38 = mod["UNSAFE_ServerMode"];
	__mf_39 = mod["UNSAFE_SingleFetchRedirectSymbol"];
	__mf_40 = mod["UNSAFE_ViewTransitionContext"];
	__mf_41 = mod["UNSAFE_WithComponentProps"];
	__mf_42 = mod["UNSAFE_WithErrorBoundaryProps"];
	__mf_43 = mod["UNSAFE_WithHydrateFallbackProps"];
	__mf_44 = mod["UNSAFE_createBrowserHistory"];
	__mf_45 = mod["UNSAFE_createClientRoutes"];
	__mf_46 = mod["UNSAFE_createClientRoutesWithHMRRevalidationOptOut"];
	__mf_47 = mod["UNSAFE_createHashHistory"];
	__mf_48 = mod["UNSAFE_createMemoryHistory"];
	__mf_49 = mod["UNSAFE_createRouter"];
	__mf_50 = mod["UNSAFE_decodeViaTurboStream"];
	__mf_51 = mod["UNSAFE_getHydrationData"];
	__mf_52 = mod["UNSAFE_getPatchRoutesOnNavigationFunction"];
	__mf_53 = mod["UNSAFE_getTurboStreamSingleFetchDataStrategy"];
	__mf_54 = mod["UNSAFE_hydrationRouteProperties"];
	__mf_55 = mod["UNSAFE_invariant"];
	__mf_56 = mod["UNSAFE_mapRouteProperties"];
	__mf_57 = mod["UNSAFE_shouldHydrateRouteLoader"];
	__mf_58 = mod["UNSAFE_useFogOFWarDiscovery"];
	__mf_59 = mod["UNSAFE_useScrollRestoration"];
	__mf_60 = mod["UNSAFE_withComponentProps"];
	__mf_61 = mod["UNSAFE_withErrorBoundaryProps"];
	__mf_62 = mod["UNSAFE_withHydrateFallbackProps"];
	__mf_63 = mod["createBrowserRouter"];
	__mf_64 = mod["createContext"];
	__mf_65 = mod["createCookie"];
	__mf_66 = mod["createCookieSessionStorage"];
	__mf_67 = mod["createHashRouter"];
	__mf_68 = mod["createMemoryRouter"];
	__mf_69 = mod["createMemorySessionStorage"];
	__mf_70 = mod["createPath"];
	__mf_71 = mod["createRequestHandler"];
	__mf_72 = mod["createRoutesFromChildren"];
	__mf_73 = mod["createRoutesFromElements"];
	__mf_74 = mod["createRoutesStub"];
	__mf_75 = mod["createSearchParams"];
	__mf_76 = mod["createSession"];
	__mf_77 = mod["createSessionStorage"];
	__mf_78 = mod["createStaticHandler"];
	__mf_79 = mod["createStaticRouter"];
	__mf_80 = mod["data"];
	__mf_81 = mod["generatePath"];
	__mf_82 = mod["href"];
	__mf_83 = mod["isCookie"];
	__mf_84 = mod["isRouteErrorResponse"];
	__mf_85 = mod["isSession"];
	__mf_86 = mod["matchPath"];
	__mf_87 = mod["matchRoutes"];
	__mf_88 = mod["parsePath"];
	__mf_89 = mod["redirect"];
	__mf_90 = mod["redirectDocument"];
	__mf_91 = mod["renderMatches"];
	__mf_92 = mod["replace"];
	__mf_93 = mod["resolvePath"];
	__mf_94 = mod["unstable_HistoryRouter"];
	__mf_95 = mod["unstable_RSCStaticRouter"];
	__mf_96 = mod["unstable_routeRSCServerRequest"];
	__mf_97 = mod["unstable_setDevServerHooks"];
	__mf_98 = mod["unstable_usePrompt"];
	__mf_99 = mod["unstable_useRoute"];
	__mf_100 = mod["unstable_useRouterState"];
	__mf_101 = mod["useActionData"];
	__mf_102 = mod["useAsyncError"];
	__mf_103 = mod["useAsyncValue"];
	__mf_104 = mod["useBeforeUnload"];
	__mf_105 = mod["useBlocker"];
	__mf_106 = mod["useFetcher"];
	__mf_107 = mod["useFetchers"];
	__mf_108 = mod["useFormAction"];
	__mf_109 = mod["useHref"];
	__mf_110 = mod["useInRouterContext"];
	__mf_111 = mod["useLinkClickHandler"];
	__mf_112 = mod["useLoaderData"];
	__mf_113 = mod["useLocation"];
	__mf_114 = mod["useMatch"];
	__mf_115 = mod["useMatches"];
	__mf_116 = mod["useNavigate"];
	__mf_117 = mod["useNavigation"];
	__mf_118 = mod["useNavigationType"];
	__mf_119 = mod["useOutlet"];
	__mf_120 = mod["useOutletContext"];
	__mf_121 = mod["useParams"];
	__mf_122 = mod["useResolvedPath"];
	__mf_123 = mod["useRevalidator"];
	__mf_124 = mod["useRouteError"];
	__mf_125 = mod["useRouteLoaderData"];
	__mf_126 = mod["useRoutes"];
	__mf_127 = mod["useSearchParams"];
	__mf_128 = mod["useSubmit"];
	__mf_129 = mod["useViewTransitionState"];
	__mf_default$2 = mod.default ?? mod;
};
__mfSubscribeSharedCache(__mfModuleCache$2.share, {
	"canonical": "default:react-router-dom",
	"aliases": ["react-router-dom"]
}, __mfApplyLazyShareExports$2);
var exportModule$2 = __mfReadSharedCache(__mfModuleCache$2.share, {
	"canonical": "default:react-router-dom",
	"aliases": ["react-router-dom"]
});
if (exportModule$2 === void 0) __mfTrackPendingShareLoad$2(initPromise$2.then(() => {
	exportModule$2 = __mfReadSharedCache(__mfModuleCache$2.share, {
		"canonical": "default:react-router-dom",
		"aliases": ["react-router-dom"]
	});
	if (exportModule$2 !== void 0) {
		__mfApplyLazyShareExports$2(exportModule$2);
		return;
	}
	return __vitePreload(() => import("./_virtual_mf___mfe_internal__app4__mf_owner__180866508359891__prebuild__react_mf_2_router_mf_2_dom__prebuild__-DqF54C8r.js").then((mod) => {
		exportModule$2 = __mfNormalizeShareModule$2(mod);
		__mfWriteSharedCache(__mfModuleCache$2.share, {
			"canonical": "default:react-router-dom",
			"aliases": ["react-router-dom"]
		}, exportModule$2, "app4");
	}), []);
}));
else __mfApplyLazyShareExports$2(exportModule$2);
// \0virtual:mf:__mfe_internal__app4__mf_owner__180866508359891__loadShare__react_mf_1_jsx_mf_2_runtime__loadShare__.js
var __mfPromiseGlobalKey$1 = "__mf_init__virtual:mf:__mfe_internal__app4__mf_owner__180866508359891__mf_v__runtimeInit__mf_v__.js__";
var __mfPromiseState$1 = globalThis[__mfPromiseGlobalKey$1];
if (!__mfPromiseState$1) {
	let initResolve, initReject;
	const initPromise = new Promise((re, rj) => {
		initResolve = re;
		initReject = rj;
	});
	__mfPromiseState$1 = globalThis[__mfPromiseGlobalKey$1] = {
		initPromise,
		initResolve,
		initReject
	};
}
var initPromise$1 = __mfPromiseState$1.initPromise;
var __mfCacheGlobalKey$1 = "__mf_module_cache__";
globalThis[__mfCacheGlobalKey$1] ||= {
	share: {},
	remote: {}
};
globalThis[__mfCacheGlobalKey$1].share ||= {};
globalThis[__mfCacheGlobalKey$1].remote ||= {};
var __mfModuleCache$1 = globalThis[__mfCacheGlobalKey$1];
var __mfTrackPendingShareLoad$1 = (promise) => {
	const pendingShareLoads = __mfModuleCache$1.pendingShareLoads ||= [];
	pendingShareLoads.push(promise);
	const cleanup = () => {
		const index = pendingShareLoads.indexOf(promise);
		if (index !== -1) pendingShareLoads.splice(index, 1);
	};
	promise.then(cleanup, cleanup);
	return promise;
};
for (const __mfShareKey of Object.keys(__mfModuleCache$1.share)) if (__mfShareKey.startsWith("default:")) {
	const __mfLegacyShareKey = __mfShareKey.slice(8);
	if (__mfModuleCache$1.share[__mfLegacyShareKey] === void 0) __mfModuleCache$1.share[__mfLegacyShareKey] = __mfModuleCache$1.share[__mfShareKey];
} else if (!__mfShareKey.includes(":")) {
	const __mfDefaultShareKey = "default:" + __mfShareKey;
	if (__mfModuleCache$1.share[__mfDefaultShareKey] === void 0) __mfModuleCache$1.share[__mfDefaultShareKey] = __mfModuleCache$1.share[__mfShareKey];
}
var __mfNormalizeShareModule$1 = (mod) => {
	const normalized = (() => {
		let current = mod;
		for (let i = 0; i < 5; i++) {
			const defaultExport = current?.default;
			if (!defaultExport || typeof defaultExport !== "object") break;
			const namedValues = Object.keys(current).filter((key) => key !== "default").map((key) => current[key]);
			if (namedValues.length > 0 && namedValues.some((value) => value !== void 0)) break;
			current = defaultExport;
		}
		return current;
	})();
	return normalized && Object.getPrototypeOf(normalized) === null ? Object.assign({}, normalized) : normalized;
};
var __mf_0$1;
var __mf_1$1;
var __mf_2$1;
var __mfApplyLazyShareExports$1 = (mod) => {
	exportModule$1 = mod;
	__mf_0$1 = mod["Fragment"];
	__mf_1$1 = mod["jsx"];
	__mf_2$1 = mod["jsxs"];
	mod.default;
};
__mfSubscribeSharedCache(__mfModuleCache$1.share, {
	"canonical": "default:react/jsx-runtime",
	"aliases": ["react/jsx-runtime"]
}, __mfApplyLazyShareExports$1);
var exportModule$1 = __mfReadSharedCache(__mfModuleCache$1.share, {
	"canonical": "default:react/jsx-runtime",
	"aliases": ["react/jsx-runtime"]
});
if (exportModule$1 === void 0) __mfTrackPendingShareLoad$1(initPromise$1.then(() => {
	exportModule$1 = __mfReadSharedCache(__mfModuleCache$1.share, {
		"canonical": "default:react/jsx-runtime",
		"aliases": ["react/jsx-runtime"]
	});
	if (exportModule$1 !== void 0) {
		__mfApplyLazyShareExports$1(exportModule$1);
		return;
	}
	return __vitePreload(() => import("./_virtual_mf___mfe_internal__app4__mf_owner__180866508359891__prebuild__react_mf_1_jsx_mf_2_runtime__prebuild__-DPg1W8ho.js").then((mod) => {
		exportModule$1 = __mfNormalizeShareModule$1(mod);
		__mfWriteSharedCache(__mfModuleCache$1.share, {
			"canonical": "default:react/jsx-runtime",
			"aliases": ["react/jsx-runtime"]
		}, exportModule$1, "app4");
	}), []);
}));
else __mfApplyLazyShareExports$1(exportModule$1);
// \0virtual:mf:__mfe_internal__app4__mf_owner__180866508359891__loadShare__react_mf_2_dom__loadShare__.js
var _virtual_mf___mfe_internal__app4__mf_owner__180866508359891__loadShare__react_mf_2_dom__loadShare___exports = /* @__PURE__ */ __exportAll({
	__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE: () => __mf_0,
	__moduleExports: () => exportModule,
	browser: () => __mf_1,
	createPortal: () => __mf_2,
	default: () => __mf_default,
	flushSync: () => __mf_3,
	preconnect: () => __mf_4,
	prefetchDNS: () => __mf_5,
	preinit: () => __mf_6,
	preinitModule: () => __mf_7,
	preload: () => __mf_8,
	preloadModule: () => __mf_9,
	requestFormReset: () => __mf_10,
	unstable_batchedUpdates: () => __mf_11,
	useFormState: () => __mf_12,
	useFormStatus: () => __mf_13,
	version: () => __mf_14
});
var __mfPromiseGlobalKey = "__mf_init__virtual:mf:__mfe_internal__app4__mf_owner__180866508359891__mf_v__runtimeInit__mf_v__.js__";
var __mfPromiseState = globalThis[__mfPromiseGlobalKey];
if (!__mfPromiseState) {
	let initResolve, initReject;
	const initPromise = new Promise((re, rj) => {
		initResolve = re;
		initReject = rj;
	});
	__mfPromiseState = globalThis[__mfPromiseGlobalKey] = {
		initPromise,
		initResolve,
		initReject
	};
}
var initPromise = __mfPromiseState.initPromise;
var __mfCacheGlobalKey = "__mf_module_cache__";
globalThis[__mfCacheGlobalKey] ||= {
	share: {},
	remote: {}
};
globalThis[__mfCacheGlobalKey].share ||= {};
globalThis[__mfCacheGlobalKey].remote ||= {};
var __mfModuleCache = globalThis[__mfCacheGlobalKey];
var __mfTrackPendingShareLoad = (promise) => {
	const pendingShareLoads = __mfModuleCache.pendingShareLoads ||= [];
	pendingShareLoads.push(promise);
	const cleanup = () => {
		const index = pendingShareLoads.indexOf(promise);
		if (index !== -1) pendingShareLoads.splice(index, 1);
	};
	promise.then(cleanup, cleanup);
	return promise;
};
for (const __mfShareKey of Object.keys(__mfModuleCache.share)) if (__mfShareKey.startsWith("default:")) {
	const __mfLegacyShareKey = __mfShareKey.slice(8);
	if (__mfModuleCache.share[__mfLegacyShareKey] === void 0) __mfModuleCache.share[__mfLegacyShareKey] = __mfModuleCache.share[__mfShareKey];
} else if (!__mfShareKey.includes(":")) {
	const __mfDefaultShareKey = "default:" + __mfShareKey;
	if (__mfModuleCache.share[__mfDefaultShareKey] === void 0) __mfModuleCache.share[__mfDefaultShareKey] = __mfModuleCache.share[__mfShareKey];
}
var __mfNormalizeShareModule = (mod) => {
	const normalized = (() => {
		let current = mod;
		for (let i = 0; i < 5; i++) {
			const defaultExport = current?.default;
			if (!defaultExport || typeof defaultExport !== "object") break;
			const namedValues = Object.keys(current).filter((key) => key !== "default").map((key) => current[key]);
			if (namedValues.length > 0 && namedValues.some((value) => value !== void 0)) break;
			current = defaultExport;
		}
		return current;
	})();
	return normalized && Object.getPrototypeOf(normalized) === null ? Object.assign({}, normalized) : normalized;
};
var __mf_default;
var __mf_0;
var __mf_1;
var __mf_2;
var __mf_3;
var __mf_4;
var __mf_5;
var __mf_6;
var __mf_7;
var __mf_8;
var __mf_9;
var __mf_10;
var __mf_11;
var __mf_12;
var __mf_13;
var __mf_14;
var __mfApplyLazyShareExports = (mod) => {
	exportModule = mod;
	__mf_0 = mod["__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE"];
	__mf_1 = mod["browser"];
	__mf_2 = mod["createPortal"];
	__mf_3 = mod["flushSync"];
	__mf_4 = mod["preconnect"];
	__mf_5 = mod["prefetchDNS"];
	__mf_6 = mod["preinit"];
	__mf_7 = mod["preinitModule"];
	__mf_8 = mod["preload"];
	__mf_9 = mod["preloadModule"];
	__mf_10 = mod["requestFormReset"];
	__mf_11 = mod["unstable_batchedUpdates"];
	__mf_12 = mod["useFormState"];
	__mf_13 = mod["useFormStatus"];
	__mf_14 = mod["version"];
	__mf_default = mod.default ?? mod;
};
__mfSubscribeSharedCache(__mfModuleCache.share, {
	"canonical": "default:react-dom",
	"aliases": ["react-dom"]
}, __mfApplyLazyShareExports);
var exportModule = __mfReadSharedCache(__mfModuleCache.share, {
	"canonical": "default:react-dom",
	"aliases": ["react-dom"]
});
if (exportModule === void 0) __mfTrackPendingShareLoad(initPromise.then(() => {
	exportModule = __mfReadSharedCache(__mfModuleCache.share, {
		"canonical": "default:react-dom",
		"aliases": ["react-dom"]
	});
	if (exportModule !== void 0) {
		__mfApplyLazyShareExports(exportModule);
		return;
	}
	return __vitePreload(() => import("./_virtual_mf___mfe_internal__app4__mf_owner__180866508359891__prebuild__react_mf_2_dom__prebuild__-DJv4zfB4.js").then((mod) => {
		exportModule = __mfNormalizeShareModule(mod);
		__mfWriteSharedCache(__mfModuleCache.share, {
			"canonical": "default:react-dom",
			"aliases": ["react-dom"]
		}, exportModule, "app4");
	}), []);
}));
else __mfApplyLazyShareExports(exportModule);
export { __mf_27$1 as A, __mf_7$2 as B, __mf_18$1 as C, __mf_22$1 as D, __mf_21$1 as E, __mf_36$1 as F, _virtual_mf___mfe_internal__app4__mf_owner__180866508359891__loadShare__react__loadShare___exports as H, __mf_37$1 as I, __mf_39$1 as L, __mf_30$1 as M, __mf_32$1 as N, __mf_24$1 as O, __mf_35$1 as P, __mf_40$1 as R, __mf_16$1 as S, __mf_2$4 as T, __mf_default$4 as V, _virtual_mf___mfe_internal__app4__mf_owner__180866508359891__loadShare__react_mf_2_router_mf_2_dom__loadShare___exports as _, __mf_2$1 as a, __mf_14$2 as b, __mf_121 as c, __mf_14$1 as d, __mf_16 as f, __mf_9$1 as g, __mf_3$1 as h, __mf_1$1 as i, __mf_3$2 as j, __mf_26$1 as k, __mf_127 as l, __mf_21 as m, _virtual_mf___mfe_internal__app4__mf_owner__180866508359891__loadShare__react_mf_2_dom__loadShare___exports as n, __mf_110 as o, __mf_18 as p, __mf_0$1 as r, __mf_113 as s, __mf_3 as t, __mf_13$1 as u, __mf_0$3 as v, __mf_19$1 as w, __mf_15$1 as x, __mf_1$4 as y, __mf_6$2 as z };
