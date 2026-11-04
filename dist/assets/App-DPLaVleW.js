import { F as __mf_36, L as __mf_39, M as __mf_30, R as __mf_40, a as __mf_2, c as __mf_121, d as __mf_14, f as __mf_16, g as __mf_9, h as __mf_3, i as __mf_1, l as __mf_127, m as __mf_21, o as __mf_110, p as __mf_18, r as __mf_0, s as __mf_113, u as __mf_13 } from "./_virtual_mf___mfe_internal__app4__mf_owner__180866508359891__loadShare__shared-B32_WWrG.js";
// src/components/BrandLogo.tsx
/** Brand logo — cube mark or theme-aware main wordmark. */
function BrandLogo({ className = "", size = 52, variant = "mark", theme = "light" }) {
	if (variant === "main") return /* @__PURE__ */ __mf_1("img", {
		src: theme === "dark" ? "/image/logo-main-white.png" : "/image/logo-main-black.png",
		alt: "BCBP Solutions",
		className: `mx-auto h-11 w-auto max-w-[12.5rem] object-contain object-center ${className}`
	});
	return /* @__PURE__ */ __mf_1("img", {
		src: "/image/logo.png",
		alt: "Beyond Code",
		width: size,
		height: size,
		className: `object-contain mix-blend-lighten ${className}`,
		style: {
			width: size,
			height: size
		}
	});
}
// src/components/NavIcons.tsx
function IconHome({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_1("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: /* @__PURE__ */ __mf_1("path", {
			d: "M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1v-9.5z",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinejoin: "round"
		})
	});
}
function IconUsers({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_1("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: /* @__PURE__ */ __mf_1("path", {
			d: "M16 11a3 3 0 100-6 3 3 0 000 6zM8 11a3 3 0 100-6 3 3 0 000 6zM8 13c-2.8 0-5 1.8-5 4v1h10v-1c0-2.2-2.2-4-5-4zM16 13c-.7 0-1.4.1-2 .4 1.2.9 2 2.2 2 3.6V18h5v-1c0-2.2-2.2-4-5-4z",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinejoin: "round"
		})
	});
}
function IconTenders({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_1("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: /* @__PURE__ */ __mf_1("path", {
			d: "M8 4h8a2 2 0 012 2v14l-6-3-6 3V6a2 2 0 012-2z",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinejoin: "round"
		})
	});
}
function IconDrafting({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_2("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: [/* @__PURE__ */ __mf_1("path", {
			d: "M5 19h4l9.5-9.5a1.5 1.5 0 00-2.1-2.1L7 16.9V19z",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinejoin: "round"
		}), /* @__PURE__ */ __mf_1("path", {
			d: "M13.5 6.5l2.1 2.1",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinecap: "round"
		})]
	});
}
function IconList({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_1("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: /* @__PURE__ */ __mf_1("path", {
			d: "M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinecap: "round"
		})
	});
}
function IconInbox({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_2("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: [/* @__PURE__ */ __mf_1("path", {
			d: "M4 13l2.2-7.2A2 2 0 018.1 4.5h7.8a2 2 0 011.9 1.3L20 13v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5z",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinejoin: "round"
		}), /* @__PURE__ */ __mf_1("path", {
			d: "M4 13h4.2a2 2 0 011.8 1.1l.4.8a2 2 0 001.8 1.1h1.6a2 2 0 001.8-1.1l.4-.8A2 2 0 0115.8 13H20",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinejoin: "round"
		})]
	});
}
function IconSearch({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_2("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: [/* @__PURE__ */ __mf_1("circle", {
			cx: "11",
			cy: "11",
			r: "6.5",
			stroke: "currentColor",
			strokeWidth: "1.5"
		}), /* @__PURE__ */ __mf_1("path", {
			d: "M16 16l4 4",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinecap: "round"
		})]
	});
}
function IconSidebar({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_2("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: [/* @__PURE__ */ __mf_1("rect", {
			x: "3.5",
			y: "4.5",
			width: "17",
			height: "15",
			rx: "2",
			stroke: "currentColor",
			strokeWidth: "1.5"
		}), /* @__PURE__ */ __mf_1("path", {
			d: "M9 5v14",
			stroke: "currentColor",
			strokeWidth: "1.5"
		})]
	});
}
function IconBell({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_2("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: [/* @__PURE__ */ __mf_1("path", {
			d: "M6 17h12l-1.2-1.5a6.5 6.5 0 01-1.3-4V9a4.5 4.5 0 00-9 0v2.5c0 1.5-.5 2.9-1.3 4L6 17z",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinejoin: "round"
		}), /* @__PURE__ */ __mf_1("path", {
			d: "M10 19a2 2 0 004 0",
			stroke: "currentColor",
			strokeWidth: "1.5"
		})]
	});
}
function IconChevronDown({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_1("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: /* @__PURE__ */ __mf_1("path", {
			d: "M6 9l6 6 6-6",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinecap: "round"
		})
	});
}
function IconPowerSimple({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_2("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: [/* @__PURE__ */ __mf_1("path", {
			d: "M12 3v9",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinecap: "round"
		}), /* @__PURE__ */ __mf_1("path", {
			d: "M7.5 6.5a7 7 0 109 0",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinecap: "round"
		})]
	});
}
function IconUser({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_2("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: [/* @__PURE__ */ __mf_1("circle", {
			cx: "12",
			cy: "8",
			r: "3.5",
			stroke: "currentColor",
			strokeWidth: "1.5"
		}), /* @__PURE__ */ __mf_1("path", {
			d: "M5 19c1.5-3 4-4.5 7-4.5S17.5 16 19 19",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinecap: "round"
		})]
	});
}
function IconGlobe({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_2("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: [/* @__PURE__ */ __mf_1("circle", {
			cx: "12",
			cy: "12",
			r: "8",
			stroke: "currentColor",
			strokeWidth: "1.5"
		}), /* @__PURE__ */ __mf_1("path", {
			d: "M4 12h16M12 4a12 12 0 010 16M12 4a12 12 0 000 16",
			stroke: "currentColor",
			strokeWidth: "1.5"
		})]
	});
}
function IconThemeMode({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_1("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: /* @__PURE__ */ __mf_1("path", {
			d: "M12 3a9 9 0 109 9 7 7 0 01-9-9z",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinejoin: "round"
		})
	});
}
function IconCalendar({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_2("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: [/* @__PURE__ */ __mf_1("rect", {
			x: "3.5",
			y: "5",
			width: "17",
			height: "15",
			rx: "2",
			stroke: "currentColor",
			strokeWidth: "1.5"
		}), /* @__PURE__ */ __mf_1("path", {
			d: "M8 3.5V7M16 3.5V7M3.5 10h17",
			stroke: "currentColor",
			strokeWidth: "1.5",
			strokeLinecap: "round"
		})]
	});
}
// src/theme/daisyThemes.ts
var daisyThemeRecord = {
	"synthwave": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(15% 0.09 281.288)",
		"--color-base-200": "oklch(20% 0.09 281.288)",
		"--color-base-300": "oklch(25% 0.09 281.288)",
		"--color-base-content": "oklch(78% 0.115 274.713)",
		"--color-primary": "oklch(71% 0.202 349.761)",
		"--color-primary-content": "oklch(28% 0.109 3.907)",
		"--color-secondary": "oklch(82% 0.111 230.318)",
		"--color-secondary-content": "oklch(29% 0.066 243.157)",
		"--color-accent": "oklch(75% 0.183 55.934)",
		"--color-accent-content": "oklch(26% 0.079 36.259)",
		"--color-neutral": "oklch(45% 0.24 277.023)",
		"--color-neutral-content": "oklch(87% 0.065 274.039)",
		"--color-info": "oklch(74% 0.16 232.661)",
		"--color-info-content": "oklch(29% 0.066 243.157)",
		"--color-success": "oklch(77% 0.152 181.912)",
		"--color-success-content": "oklch(27% 0.046 192.524)",
		"--color-warning": "oklch(90% 0.182 98.111)",
		"--color-warning-content": "oklch(42% 0.095 57.708)",
		"--color-error": "oklch(73.7% 0.121 32.639)",
		"--color-error-content": "oklch(23.501% 0.096 290.329)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"dark": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(25.33% 0.016 252.42)",
		"--color-base-200": "oklch(23.26% 0.014 253.1)",
		"--color-base-300": "oklch(21.15% 0.012 254.09)",
		"--color-base-content": "oklch(97.807% 0.029 256.847)",
		"--color-primary": "oklch(58% 0.233 277.117)",
		"--color-primary-content": "oklch(96% 0.018 272.314)",
		"--color-secondary": "oklch(65% 0.241 354.308)",
		"--color-secondary-content": "oklch(94% 0.028 342.258)",
		"--color-accent": "oklch(77% 0.152 181.912)",
		"--color-accent-content": "oklch(38% 0.063 188.416)",
		"--color-neutral": "oklch(14% 0.005 285.823)",
		"--color-neutral-content": "oklch(92% 0.004 286.32)",
		"--color-info": "oklch(74% 0.16 232.661)",
		"--color-info-content": "oklch(29% 0.066 243.157)",
		"--color-success": "oklch(76% 0.177 163.223)",
		"--color-success-content": "oklch(37% 0.077 168.94)",
		"--color-warning": "oklch(82% 0.189 84.429)",
		"--color-warning-content": "oklch(41% 0.112 45.904)",
		"--color-error": "oklch(71% 0.194 13.428)",
		"--color-error-content": "oklch(27% 0.105 12.094)",
		"--radius-selector": "0.5rem",
		"--radius-field": "0.25rem",
		"--radius-box": "0.5rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "1",
		"--noise": "0"
	},
	"corporate": {
		"color-scheme": "light",
		"--color-base-100": "oklch(100% 0 0)",
		"--color-base-200": "oklch(93% 0 0)",
		"--color-base-300": "oklch(86% 0 0)",
		"--color-base-content": "oklch(22.389% 0.031 278.072)",
		"--color-primary": "oklch(58% 0.158 241.966)",
		"--color-primary-content": "oklch(100% 0 0)",
		"--color-secondary": "oklch(55% 0.046 257.417)",
		"--color-secondary-content": "oklch(100% 0 0)",
		"--color-accent": "oklch(60% 0.118 184.704)",
		"--color-accent-content": "oklch(100% 0 0)",
		"--color-neutral": "oklch(0% 0 0)",
		"--color-neutral-content": "oklch(100% 0 0)",
		"--color-info": "oklch(60% 0.126 221.723)",
		"--color-info-content": "oklch(100% 0 0)",
		"--color-success": "oklch(62% 0.194 149.214)",
		"--color-success-content": "oklch(100% 0 0)",
		"--color-warning": "oklch(85% 0.199 91.936)",
		"--color-warning-content": "oklch(0% 0 0)",
		"--color-error": "oklch(70% 0.191 22.216)",
		"--color-error-content": "oklch(0% 0 0)",
		"--radius-selector": "0.25rem",
		"--radius-field": "0.25rem",
		"--radius-box": "0.25rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"forest": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(20.84% 0.008 17.911)",
		"--color-base-200": "oklch(18.522% 0.007 17.911)",
		"--color-base-300": "oklch(16.203% 0.007 17.911)",
		"--color-base-content": "oklch(83.768% 0.001 17.911)",
		"--color-primary": "oklch(68.628% 0.185 148.958)",
		"--color-primary-content": "oklch(0% 0 0)",
		"--color-secondary": "oklch(69.776% 0.135 168.327)",
		"--color-secondary-content": "oklch(13.955% 0.027 168.327)",
		"--color-accent": "oklch(70.628% 0.119 185.713)",
		"--color-accent-content": "oklch(14.125% 0.023 185.713)",
		"--color-neutral": "oklch(30.698% 0.039 171.364)",
		"--color-neutral-content": "oklch(86.139% 0.007 171.364)",
		"--color-info": "oklch(72.06% 0.191 231.6)",
		"--color-info-content": "oklch(0% 0 0)",
		"--color-success": "oklch(64.8% 0.15 160)",
		"--color-success-content": "oklch(0% 0 0)",
		"--color-warning": "oklch(84.71% 0.199 83.87)",
		"--color-warning-content": "oklch(0% 0 0)",
		"--color-error": "oklch(71.76% 0.221 22.18)",
		"--color-error-content": "oklch(0% 0 0)",
		"--radius-selector": "1rem",
		"--radius-field": "2rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"bumblebee": {
		"color-scheme": "light",
		"--color-base-100": "oklch(100% 0 0)",
		"--color-base-200": "oklch(97% 0 0)",
		"--color-base-300": "oklch(92% 0 0)",
		"--color-base-content": "oklch(20% 0 0)",
		"--color-primary": "oklch(85% 0.199 91.936)",
		"--color-primary-content": "oklch(42% 0.095 57.708)",
		"--color-secondary": "oklch(75% 0.183 55.934)",
		"--color-secondary-content": "oklch(40% 0.123 38.172)",
		"--color-accent": "oklch(0% 0 0)",
		"--color-accent-content": "oklch(100% 0 0)",
		"--color-neutral": "oklch(37% 0.01 67.558)",
		"--color-neutral-content": "oklch(92% 0.003 48.717)",
		"--color-info": "oklch(74% 0.16 232.661)",
		"--color-info-content": "oklch(39% 0.09 240.876)",
		"--color-success": "oklch(76% 0.177 163.223)",
		"--color-success-content": "oklch(37% 0.077 168.94)",
		"--color-warning": "oklch(82% 0.189 84.429)",
		"--color-warning-content": "oklch(41% 0.112 45.904)",
		"--color-error": "oklch(70% 0.191 22.216)",
		"--color-error-content": "oklch(39% 0.141 25.723)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "1",
		"--noise": "0"
	},
	"retro": {
		"color-scheme": "light",
		"--color-base-100": "oklch(91.637% 0.034 90.515)",
		"--color-base-200": "oklch(88.272% 0.049 91.774)",
		"--color-base-300": "oklch(84.133% 0.065 90.856)",
		"--color-base-content": "oklch(41% 0.112 45.904)",
		"--color-primary": "oklch(80% 0.114 19.571)",
		"--color-primary-content": "oklch(39% 0.141 25.723)",
		"--color-secondary": "oklch(92% 0.084 155.995)",
		"--color-secondary-content": "oklch(44% 0.119 151.328)",
		"--color-accent": "oklch(68% 0.162 75.834)",
		"--color-accent-content": "oklch(41% 0.112 45.904)",
		"--color-neutral": "oklch(44% 0.011 73.639)",
		"--color-neutral-content": "oklch(86% 0.005 56.366)",
		"--color-info": "oklch(58% 0.158 241.966)",
		"--color-info-content": "oklch(96% 0.059 95.617)",
		"--color-success": "oklch(51% 0.096 186.391)",
		"--color-success-content": "oklch(96% 0.059 95.617)",
		"--color-warning": "oklch(64% 0.222 41.116)",
		"--color-warning-content": "oklch(96% 0.059 95.617)",
		"--color-error": "oklch(70% 0.191 22.216)",
		"--color-error-content": "oklch(40% 0.123 38.172)",
		"--radius-selector": "0.25rem",
		"--radius-field": "0.25rem",
		"--radius-box": "0.5rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"night": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(20.768% 0.039 265.754)",
		"--color-base-200": "oklch(19.314% 0.037 265.754)",
		"--color-base-300": "oklch(17.86% 0.034 265.754)",
		"--color-base-content": "oklch(84.153% 0.007 265.754)",
		"--color-primary": "oklch(75.351% 0.138 232.661)",
		"--color-primary-content": "oklch(15.07% 0.027 232.661)",
		"--color-secondary": "oklch(68.011% 0.158 276.934)",
		"--color-secondary-content": "oklch(13.602% 0.031 276.934)",
		"--color-accent": "oklch(72.36% 0.176 350.048)",
		"--color-accent-content": "oklch(14.472% 0.035 350.048)",
		"--color-neutral": "oklch(27.949% 0.036 260.03)",
		"--color-neutral-content": "oklch(85.589% 0.007 260.03)",
		"--color-info": "oklch(68.455% 0.148 237.251)",
		"--color-info-content": "oklch(0% 0 0)",
		"--color-success": "oklch(78.452% 0.132 181.911)",
		"--color-success-content": "oklch(15.69% 0.026 181.911)",
		"--color-warning": "oklch(83.242% 0.139 82.95)",
		"--color-warning-content": "oklch(16.648% 0.027 82.95)",
		"--color-error": "oklch(71.785% 0.17 13.118)",
		"--color-error-content": "oklch(14.357% 0.034 13.118)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"cmyk": {
		"color-scheme": "light",
		"--color-base-100": "oklch(100% 0 0)",
		"--color-base-200": "oklch(95% 0 0)",
		"--color-base-300": "oklch(90% 0 0)",
		"--color-base-content": "oklch(20% 0 0)",
		"--color-primary": "oklch(71.772% 0.133 239.443)",
		"--color-primary-content": "oklch(14.354% 0.026 239.443)",
		"--color-secondary": "oklch(64.476% 0.202 359.339)",
		"--color-secondary-content": "oklch(12.895% 0.04 359.339)",
		"--color-accent": "oklch(94.228% 0.189 105.306)",
		"--color-accent-content": "oklch(18.845% 0.037 105.306)",
		"--color-neutral": "oklch(21.778% 0 0)",
		"--color-neutral-content": "oklch(84.355% 0 0)",
		"--color-info": "oklch(68.475% 0.094 217.284)",
		"--color-info-content": "oklch(13.695% 0.018 217.284)",
		"--color-success": "oklch(46.949% 0.162 321.406)",
		"--color-success-content": "oklch(89.389% 0.032 321.406)",
		"--color-warning": "oklch(71.236% 0.159 52.023)",
		"--color-warning-content": "oklch(14.247% 0.031 52.023)",
		"--color-error": "oklch(62.013% 0.208 28.717)",
		"--color-error-content": "oklch(12.402% 0.041 28.717)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"coffee": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(24% 0.023 329.708)",
		"--color-base-200": "oklch(21% 0.021 329.708)",
		"--color-base-300": "oklch(16% 0.019 329.708)",
		"--color-base-content": "oklch(72.354% 0.092 79.129)",
		"--color-primary": "oklch(71.996% 0.123 62.756)",
		"--color-primary-content": "oklch(14.399% 0.024 62.756)",
		"--color-secondary": "oklch(34.465% 0.029 199.194)",
		"--color-secondary-content": "oklch(86.893% 0.005 199.194)",
		"--color-accent": "oklch(42.621% 0.074 224.389)",
		"--color-accent-content": "oklch(88.524% 0.014 224.389)",
		"--color-neutral": "oklch(16.51% 0.015 326.261)",
		"--color-neutral-content": "oklch(83.302% 0.003 326.261)",
		"--color-info": "oklch(79.49% 0.063 184.558)",
		"--color-info-content": "oklch(15.898% 0.012 184.558)",
		"--color-success": "oklch(74.722% 0.072 131.116)",
		"--color-success-content": "oklch(14.944% 0.014 131.116)",
		"--color-warning": "oklch(88.15% 0.14 87.722)",
		"--color-warning-content": "oklch(17.63% 0.028 87.722)",
		"--color-error": "oklch(77.318% 0.128 31.871)",
		"--color-error-content": "oklch(15.463% 0.025 31.871)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"dim": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(30.857% 0.023 264.149)",
		"--color-base-200": "oklch(28.036% 0.019 264.182)",
		"--color-base-300": "oklch(26.346% 0.018 262.177)",
		"--color-base-content": "oklch(82.901% 0.031 222.959)",
		"--color-primary": "oklch(86.133% 0.141 139.549)",
		"--color-primary-content": "oklch(17.226% 0.028 139.549)",
		"--color-secondary": "oklch(73.375% 0.165 35.353)",
		"--color-secondary-content": "oklch(14.675% 0.033 35.353)",
		"--color-accent": "oklch(74.229% 0.133 311.379)",
		"--color-accent-content": "oklch(14.845% 0.026 311.379)",
		"--color-neutral": "oklch(24.731% 0.02 264.094)",
		"--color-neutral-content": "oklch(82.901% 0.031 222.959)",
		"--color-info": "oklch(86.078% 0.142 206.182)",
		"--color-info-content": "oklch(17.215% 0.028 206.182)",
		"--color-success": "oklch(86.171% 0.142 166.534)",
		"--color-success-content": "oklch(17.234% 0.028 166.534)",
		"--color-warning": "oklch(86.163% 0.142 94.818)",
		"--color-warning-content": "oklch(17.232% 0.028 94.818)",
		"--color-error": "oklch(82.418% 0.099 33.756)",
		"--color-error-content": "oklch(16.483% 0.019 33.756)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"nord": {
		"color-scheme": "light",
		"--color-base-100": "oklch(95.127% 0.007 260.731)",
		"--color-base-200": "oklch(93.299% 0.01 261.788)",
		"--color-base-300": "oklch(89.925% 0.016 262.749)",
		"--color-base-content": "oklch(32.437% 0.022 264.182)",
		"--color-primary": "oklch(59.435% 0.077 254.027)",
		"--color-primary-content": "oklch(11.887% 0.015 254.027)",
		"--color-secondary": "oklch(69.651% 0.059 248.687)",
		"--color-secondary-content": "oklch(13.93% 0.011 248.687)",
		"--color-accent": "oklch(77.464% 0.062 217.469)",
		"--color-accent-content": "oklch(15.492% 0.012 217.469)",
		"--color-neutral": "oklch(45.229% 0.035 264.131)",
		"--color-neutral-content": "oklch(89.925% 0.016 262.749)",
		"--color-info": "oklch(69.207% 0.062 332.664)",
		"--color-info-content": "oklch(13.841% 0.012 332.664)",
		"--color-success": "oklch(76.827% 0.074 131.063)",
		"--color-success-content": "oklch(15.365% 0.014 131.063)",
		"--color-warning": "oklch(85.486% 0.089 84.093)",
		"--color-warning-content": "oklch(17.097% 0.017 84.093)",
		"--color-error": "oklch(60.61% 0.12 15.341)",
		"--color-error-content": "oklch(12.122% 0.024 15.341)",
		"--radius-selector": "1rem",
		"--radius-field": "0.25rem",
		"--radius-box": "0.5rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"abyss": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(20% 0.08 209)",
		"--color-base-200": "oklch(15% 0.08 209)",
		"--color-base-300": "oklch(10% 0.08 209)",
		"--color-base-content": "oklch(90% 0.076 70.697)",
		"--color-primary": "oklch(92% 0.2653 125)",
		"--color-primary-content": "oklch(50% 0.2653 125)",
		"--color-secondary": "oklch(83.27% 0.0764 298.3)",
		"--color-secondary-content": "oklch(43.27% 0.0764 298.3)",
		"--color-accent": "oklch(43% 0 0)",
		"--color-accent-content": "oklch(98% 0 0)",
		"--color-neutral": "oklch(30% 0.08 209)",
		"--color-neutral-content": "oklch(90% 0.076 70.697)",
		"--color-info": "oklch(74% 0.16 232.661)",
		"--color-info-content": "oklch(29% 0.066 243.157)",
		"--color-success": "oklch(79% 0.209 151.711)",
		"--color-success-content": "oklch(26% 0.065 152.934)",
		"--color-warning": "oklch(84.8% 0.1962 84.62)",
		"--color-warning-content": "oklch(44.8% 0.1962 84.62)",
		"--color-error": "oklch(65% 0.1985 24.22)",
		"--color-error-content": "oklch(27% 0.1985 24.22)",
		"--radius-selector": "2rem",
		"--radius-field": "0.25rem",
		"--radius-box": "0.5rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "1",
		"--noise": "0"
	},
	"lofi": {
		"color-scheme": "light",
		"--color-base-100": "oklch(100% 0 0)",
		"--color-base-200": "oklch(97% 0 0)",
		"--color-base-300": "oklch(94% 0 0)",
		"--color-base-content": "oklch(0% 0 0)",
		"--color-primary": "oklch(15.906% 0 0)",
		"--color-primary-content": "oklch(100% 0 0)",
		"--color-secondary": "oklch(21.455% 0.001 17.278)",
		"--color-secondary-content": "oklch(100% 0 0)",
		"--color-accent": "oklch(26.861% 0 0)",
		"--color-accent-content": "oklch(100% 0 0)",
		"--color-neutral": "oklch(0% 0 0)",
		"--color-neutral-content": "oklch(100% 0 0)",
		"--color-info": "oklch(79.54% 0.103 205.9)",
		"--color-info-content": "oklch(15.908% 0.02 205.9)",
		"--color-success": "oklch(90.13% 0.153 164.14)",
		"--color-success-content": "oklch(18.026% 0.03 164.14)",
		"--color-warning": "oklch(88.37% 0.135 79.94)",
		"--color-warning-content": "oklch(17.674% 0.027 79.94)",
		"--color-error": "oklch(78.66% 0.15 28.47)",
		"--color-error-content": "oklch(15.732% 0.03 28.47)",
		"--radius-selector": "2rem",
		"--radius-field": "0.25rem",
		"--radius-box": "0.5rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"silk": {
		"color-scheme": "light",
		"--color-base-100": "oklch(97% 0.0035 67.78)",
		"--color-base-200": "oklch(95% 0.0081 61.42)",
		"--color-base-300": "oklch(90% 0.0081 61.42)",
		"--color-base-content": "oklch(40% 0.0081 61.42)",
		"--color-primary": "oklch(23.27% 0.0249 284.3)",
		"--color-primary-content": "oklch(94.22% 0.2505 117.44)",
		"--color-secondary": "oklch(23.27% 0.0249 284.3)",
		"--color-secondary-content": "oklch(73.92% 0.2135 50.94)",
		"--color-accent": "oklch(23.27% 0.0249 284.3)",
		"--color-accent-content": "oklch(88.92% 0.2061 189.9)",
		"--color-neutral": "oklch(20% 0 0)",
		"--color-neutral-content": "oklch(80% 0.0081 61.42)",
		"--color-info": "oklch(80.39% 0.1148 241.68)",
		"--color-info-content": "oklch(30.39% 0.1148 241.68)",
		"--color-success": "oklch(83.92% 0.0901 136.87)",
		"--color-success-content": "oklch(23.92% 0.0901 136.87)",
		"--color-warning": "oklch(83.92% 0.1085 80)",
		"--color-warning-content": "oklch(43.92% 0.1085 80)",
		"--color-error": "oklch(75.1% 0.1814 22.37)",
		"--color-error-content": "oklch(35.1% 0.1814 22.37)",
		"--radius-selector": "2rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "2px",
		"--depth": "1",
		"--noise": "0"
	},
	"valentine": {
		"color-scheme": "light",
		"--color-base-100": "oklch(97% 0.014 343.198)",
		"--color-base-200": "oklch(94% 0.028 342.258)",
		"--color-base-300": "oklch(89% 0.061 343.231)",
		"--color-base-content": "oklch(52% 0.223 3.958)",
		"--color-primary": "oklch(65% 0.241 354.308)",
		"--color-primary-content": "oklch(100% 0 0)",
		"--color-secondary": "oklch(62% 0.265 303.9)",
		"--color-secondary-content": "oklch(97% 0.014 308.299)",
		"--color-accent": "oklch(82% 0.111 230.318)",
		"--color-accent-content": "oklch(39% 0.09 240.876)",
		"--color-neutral": "oklch(40% 0.153 2.432)",
		"--color-neutral-content": "oklch(89% 0.061 343.231)",
		"--color-info": "oklch(86% 0.127 207.078)",
		"--color-info-content": "oklch(44% 0.11 240.79)",
		"--color-success": "oklch(84% 0.143 164.978)",
		"--color-success-content": "oklch(43% 0.095 166.913)",
		"--color-warning": "oklch(75% 0.183 55.934)",
		"--color-warning-content": "oklch(26% 0.079 36.259)",
		"--color-error": "oklch(63% 0.237 25.331)",
		"--color-error-content": "oklch(97% 0.013 17.38)",
		"--radius-selector": "1rem",
		"--radius-field": "2rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"cyberpunk": {
		"color-scheme": "light",
		"--color-base-100": "oklch(94.51% 0.179 104.32)",
		"--color-base-200": "oklch(91.51% 0.179 104.32)",
		"--color-base-300": "oklch(85.51% 0.179 104.32)",
		"--color-base-content": "oklch(0% 0 0)",
		"--color-primary": "oklch(74.22% 0.209 6.35)",
		"--color-primary-content": "oklch(14.844% 0.041 6.35)",
		"--color-secondary": "oklch(83.33% 0.184 204.72)",
		"--color-secondary-content": "oklch(16.666% 0.036 204.72)",
		"--color-accent": "oklch(71.86% 0.217 310.43)",
		"--color-accent-content": "oklch(14.372% 0.043 310.43)",
		"--color-neutral": "oklch(23.04% 0.065 269.31)",
		"--color-neutral-content": "oklch(94.51% 0.179 104.32)",
		"--color-info": "oklch(72.06% 0.191 231.6)",
		"--color-info-content": "oklch(0% 0 0)",
		"--color-success": "oklch(64.8% 0.15 160)",
		"--color-success-content": "oklch(0% 0 0)",
		"--color-warning": "oklch(84.71% 0.199 83.87)",
		"--color-warning-content": "oklch(0% 0 0)",
		"--color-error": "oklch(71.76% 0.221 22.18)",
		"--color-error-content": "oklch(0% 0 0)",
		"--radius-selector": "0rem",
		"--radius-field": "0rem",
		"--radius-box": "0rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"winter": {
		"color-scheme": "light",
		"--color-base-100": "oklch(100% 0 0)",
		"--color-base-200": "oklch(97.466% 0.011 259.822)",
		"--color-base-300": "oklch(93.268% 0.016 262.751)",
		"--color-base-content": "oklch(41.886% 0.053 255.824)",
		"--color-primary": "oklch(56.86% 0.255 257.57)",
		"--color-primary-content": "oklch(91.372% 0.051 257.57)",
		"--color-secondary": "oklch(42.551% 0.161 282.339)",
		"--color-secondary-content": "oklch(88.51% 0.032 282.339)",
		"--color-accent": "oklch(59.939% 0.191 335.171)",
		"--color-accent-content": "oklch(11.988% 0.038 335.171)",
		"--color-neutral": "oklch(19.616% 0.063 257.651)",
		"--color-neutral-content": "oklch(83.923% 0.012 257.651)",
		"--color-info": "oklch(88.127% 0.085 214.515)",
		"--color-info-content": "oklch(17.625% 0.017 214.515)",
		"--color-success": "oklch(80.494% 0.077 197.823)",
		"--color-success-content": "oklch(16.098% 0.015 197.823)",
		"--color-warning": "oklch(89.172% 0.045 71.47)",
		"--color-warning-content": "oklch(17.834% 0.009 71.47)",
		"--color-error": "oklch(73.092% 0.11 20.076)",
		"--color-error-content": "oklch(14.618% 0.022 20.076)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"halloween": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(21% 0.006 56.043)",
		"--color-base-200": "oklch(14% 0.004 49.25)",
		"--color-base-300": "oklch(0% 0 0)",
		"--color-base-content": "oklch(84.955% 0 0)",
		"--color-primary": "oklch(77.48% 0.204 60.62)",
		"--color-primary-content": "oklch(19.693% 0.004 196.779)",
		"--color-secondary": "oklch(45.98% 0.248 305.03)",
		"--color-secondary-content": "oklch(89.196% 0.049 305.03)",
		"--color-accent": "oklch(64.8% 0.223 136.073)",
		"--color-accent-content": "oklch(0% 0 0)",
		"--color-neutral": "oklch(24.371% 0.046 65.681)",
		"--color-neutral-content": "oklch(84.874% 0.009 65.681)",
		"--color-info": "oklch(54.615% 0.215 262.88)",
		"--color-info-content": "oklch(90.923% 0.043 262.88)",
		"--color-success": "oklch(62.705% 0.169 149.213)",
		"--color-success-content": "oklch(12.541% 0.033 149.213)",
		"--color-warning": "oklch(66.584% 0.157 58.318)",
		"--color-warning-content": "oklch(13.316% 0.031 58.318)",
		"--color-error": "oklch(65.72% 0.199 27.33)",
		"--color-error-content": "oklch(13.144% 0.039 27.33)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "1",
		"--noise": "0"
	},
	"luxury": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(14.076% 0.004 285.822)",
		"--color-base-200": "oklch(20.219% 0.004 308.229)",
		"--color-base-300": "oklch(23.219% 0.004 308.229)",
		"--color-base-content": "oklch(75.687% 0.123 76.89)",
		"--color-primary": "oklch(100% 0 0)",
		"--color-primary-content": "oklch(20% 0 0)",
		"--color-secondary": "oklch(27.581% 0.064 261.069)",
		"--color-secondary-content": "oklch(85.516% 0.012 261.069)",
		"--color-accent": "oklch(36.674% 0.051 338.825)",
		"--color-accent-content": "oklch(87.334% 0.01 338.825)",
		"--color-neutral": "oklch(24.27% 0.057 59.825)",
		"--color-neutral-content": "oklch(93.203% 0.089 90.861)",
		"--color-info": "oklch(79.061% 0.121 237.133)",
		"--color-info-content": "oklch(15.812% 0.024 237.133)",
		"--color-success": "oklch(78.119% 0.192 132.154)",
		"--color-success-content": "oklch(15.623% 0.038 132.154)",
		"--color-warning": "oklch(86.127% 0.136 102.891)",
		"--color-warning-content": "oklch(17.225% 0.027 102.891)",
		"--color-error": "oklch(71.753% 0.176 22.568)",
		"--color-error-content": "oklch(14.35% 0.035 22.568)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "1",
		"--noise": "0"
	},
	"acid": {
		"color-scheme": "light",
		"--color-base-100": "oklch(98% 0 0)",
		"--color-base-200": "oklch(95% 0 0)",
		"--color-base-300": "oklch(91% 0 0)",
		"--color-base-content": "oklch(0% 0 0)",
		"--color-primary": "oklch(71.9% 0.357 330.759)",
		"--color-primary-content": "oklch(14.38% 0.071 330.759)",
		"--color-secondary": "oklch(73.37% 0.224 48.25)",
		"--color-secondary-content": "oklch(14.674% 0.044 48.25)",
		"--color-accent": "oklch(92.78% 0.264 122.962)",
		"--color-accent-content": "oklch(18.556% 0.052 122.962)",
		"--color-neutral": "oklch(21.31% 0.128 278.68)",
		"--color-neutral-content": "oklch(84.262% 0.025 278.68)",
		"--color-info": "oklch(60.72% 0.227 252.05)",
		"--color-info-content": "oklch(12.144% 0.045 252.05)",
		"--color-success": "oklch(85.72% 0.266 158.53)",
		"--color-success-content": "oklch(17.144% 0.053 158.53)",
		"--color-warning": "oklch(91.01% 0.212 100.5)",
		"--color-warning-content": "oklch(18.202% 0.042 100.5)",
		"--color-error": "oklch(64.84% 0.293 29.349)",
		"--color-error-content": "oklch(12.968% 0.058 29.349)",
		"--radius-selector": "1rem",
		"--radius-field": "1rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "1",
		"--noise": "0"
	},
	"business": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(24.353% 0 0)",
		"--color-base-200": "oklch(22.648% 0 0)",
		"--color-base-300": "oklch(20.944% 0 0)",
		"--color-base-content": "oklch(84.87% 0 0)",
		"--color-primary": "oklch(41.703% 0.099 251.473)",
		"--color-primary-content": "oklch(88.34% 0.019 251.473)",
		"--color-secondary": "oklch(64.092% 0.027 229.389)",
		"--color-secondary-content": "oklch(12.818% 0.005 229.389)",
		"--color-accent": "oklch(67.271% 0.167 35.791)",
		"--color-accent-content": "oklch(13.454% 0.033 35.791)",
		"--color-neutral": "oklch(27.441% 0.013 253.041)",
		"--color-neutral-content": "oklch(85.488% 0.002 253.041)",
		"--color-info": "oklch(62.616% 0.143 240.033)",
		"--color-info-content": "oklch(12.523% 0.028 240.033)",
		"--color-success": "oklch(70.226% 0.094 156.596)",
		"--color-success-content": "oklch(14.045% 0.018 156.596)",
		"--color-warning": "oklch(77.482% 0.115 81.519)",
		"--color-warning-content": "oklch(15.496% 0.023 81.519)",
		"--color-error": "oklch(51.61% 0.146 29.674)",
		"--color-error-content": "oklch(90.322% 0.029 29.674)",
		"--radius-selector": "0rem",
		"--radius-field": "0.25rem",
		"--radius-box": "0.25rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"aqua": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(37% 0.146 265.522)",
		"--color-base-200": "oklch(28% 0.091 267.935)",
		"--color-base-300": "oklch(22% 0.091 267.935)",
		"--color-base-content": "oklch(90% 0.058 230.902)",
		"--color-primary": "oklch(85.661% 0.144 198.645)",
		"--color-primary-content": "oklch(40.124% 0.068 197.603)",
		"--color-secondary": "oklch(60.682% 0.108 309.782)",
		"--color-secondary-content": "oklch(96% 0.016 293.756)",
		"--color-accent": "oklch(93.426% 0.102 94.555)",
		"--color-accent-content": "oklch(18.685% 0.02 94.555)",
		"--color-neutral": "oklch(27% 0.146 265.522)",
		"--color-neutral-content": "oklch(80% 0.146 265.522)",
		"--color-info": "oklch(54.615% 0.215 262.88)",
		"--color-info-content": "oklch(90.923% 0.043 262.88)",
		"--color-success": "oklch(62.705% 0.169 149.213)",
		"--color-success-content": "oklch(12.541% 0.033 149.213)",
		"--color-warning": "oklch(66.584% 0.157 58.318)",
		"--color-warning-content": "oklch(27% 0.077 45.635)",
		"--color-error": "oklch(73.95% 0.19 27.33)",
		"--color-error-content": "oklch(14.79% 0.038 27.33)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "1",
		"--noise": "0"
	},
	"fantasy": {
		"color-scheme": "light",
		"--color-base-100": "oklch(100% 0 0)",
		"--color-base-200": "oklch(93% 0 0)",
		"--color-base-300": "oklch(86% 0 0)",
		"--color-base-content": "oklch(27.807% 0.029 256.847)",
		"--color-primary": "oklch(37.45% 0.189 325.02)",
		"--color-primary-content": "oklch(87.49% 0.037 325.02)",
		"--color-secondary": "oklch(53.92% 0.162 241.36)",
		"--color-secondary-content": "oklch(90.784% 0.032 241.36)",
		"--color-accent": "oklch(75.98% 0.204 56.72)",
		"--color-accent-content": "oklch(15.196% 0.04 56.72)",
		"--color-neutral": "oklch(27.807% 0.029 256.847)",
		"--color-neutral-content": "oklch(85.561% 0.005 256.847)",
		"--color-info": "oklch(72.06% 0.191 231.6)",
		"--color-info-content": "oklch(0% 0 0)",
		"--color-success": "oklch(64.8% 0.15 160)",
		"--color-success-content": "oklch(0% 0 0)",
		"--color-warning": "oklch(84.71% 0.199 83.87)",
		"--color-warning-content": "oklch(0% 0 0)",
		"--color-error": "oklch(71.76% 0.221 22.18)",
		"--color-error-content": "oklch(0% 0 0)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "1",
		"--noise": "0"
	},
	"garden": {
		"color-scheme": "light",
		"--color-base-100": "oklch(92.951% 0.002 17.197)",
		"--color-base-200": "oklch(86.445% 0.002 17.197)",
		"--color-base-300": "oklch(79.938% 0.001 17.197)",
		"--color-base-content": "oklch(16.961% 0.001 17.32)",
		"--color-primary": "oklch(62.45% 0.278 3.836)",
		"--color-primary-content": "oklch(100% 0 0)",
		"--color-secondary": "oklch(48.495% 0.11 355.095)",
		"--color-secondary-content": "oklch(89.699% 0.022 355.095)",
		"--color-accent": "oklch(56.273% 0.054 154.39)",
		"--color-accent-content": "oklch(100% 0 0)",
		"--color-neutral": "oklch(24.155% 0.049 89.07)",
		"--color-neutral-content": "oklch(92.951% 0.002 17.197)",
		"--color-info": "oklch(72.06% 0.191 231.6)",
		"--color-info-content": "oklch(0% 0 0)",
		"--color-success": "oklch(64.8% 0.15 160)",
		"--color-success-content": "oklch(0% 0 0)",
		"--color-warning": "oklch(84.71% 0.199 83.87)",
		"--color-warning-content": "oklch(0% 0 0)",
		"--color-error": "oklch(71.76% 0.221 22.18)",
		"--color-error-content": "oklch(0% 0 0)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"caramellatte": {
		"color-scheme": "light",
		"--color-base-100": "oklch(98% 0.016 73.684)",
		"--color-base-200": "oklch(95% 0.038 75.164)",
		"--color-base-300": "oklch(90% 0.076 70.697)",
		"--color-base-content": "oklch(40% 0.123 38.172)",
		"--color-primary": "oklch(0% 0 0)",
		"--color-primary-content": "oklch(100% 0 0)",
		"--color-secondary": "oklch(22.45% 0.075 37.85)",
		"--color-secondary-content": "oklch(90% 0.076 70.697)",
		"--color-accent": "oklch(46.44% 0.111 37.85)",
		"--color-accent-content": "oklch(90% 0.076 70.697)",
		"--color-neutral": "oklch(55% 0.195 38.402)",
		"--color-neutral-content": "oklch(98% 0.016 73.684)",
		"--color-info": "oklch(42% 0.199 265.638)",
		"--color-info-content": "oklch(90% 0.076 70.697)",
		"--color-success": "oklch(43% 0.095 166.913)",
		"--color-success-content": "oklch(90% 0.076 70.697)",
		"--color-warning": "oklch(82% 0.189 84.429)",
		"--color-warning-content": "oklch(41% 0.112 45.904)",
		"--color-error": "oklch(70% 0.191 22.216)",
		"--color-error-content": "oklch(39% 0.141 25.723)",
		"--radius-selector": "2rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "2px",
		"--depth": "1",
		"--noise": "1"
	},
	"autumn": {
		"color-scheme": "light",
		"--color-base-100": "oklch(95.814% 0 0)",
		"--color-base-200": "oklch(89.107% 0 0)",
		"--color-base-300": "oklch(82.4% 0 0)",
		"--color-base-content": "oklch(19.162% 0 0)",
		"--color-primary": "oklch(40.723% 0.161 17.53)",
		"--color-primary-content": "oklch(88.144% 0.032 17.53)",
		"--color-secondary": "oklch(61.676% 0.169 23.865)",
		"--color-secondary-content": "oklch(12.335% 0.033 23.865)",
		"--color-accent": "oklch(73.425% 0.094 60.729)",
		"--color-accent-content": "oklch(14.685% 0.018 60.729)",
		"--color-neutral": "oklch(54.367% 0.037 51.902)",
		"--color-neutral-content": "oklch(90.873% 0.007 51.902)",
		"--color-info": "oklch(69.224% 0.097 207.284)",
		"--color-info-content": "oklch(13.844% 0.019 207.284)",
		"--color-success": "oklch(60.995% 0.08 174.616)",
		"--color-success-content": "oklch(12.199% 0.016 174.616)",
		"--color-warning": "oklch(70.081% 0.164 56.844)",
		"--color-warning-content": "oklch(14.016% 0.032 56.844)",
		"--color-error": "oklch(53.07% 0.241 24.16)",
		"--color-error-content": "oklch(90.614% 0.048 24.16)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "1",
		"--noise": "0"
	},
	"dracula": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(28.822% 0.022 277.508)",
		"--color-base-200": "oklch(26.805% 0.02 277.508)",
		"--color-base-300": "oklch(24.787% 0.019 277.508)",
		"--color-base-content": "oklch(97.747% 0.007 106.545)",
		"--color-primary": "oklch(75.461% 0.183 346.812)",
		"--color-primary-content": "oklch(15.092% 0.036 346.812)",
		"--color-secondary": "oklch(74.202% 0.148 301.883)",
		"--color-secondary-content": "oklch(14.84% 0.029 301.883)",
		"--color-accent": "oklch(83.392% 0.124 66.558)",
		"--color-accent-content": "oklch(16.678% 0.024 66.558)",
		"--color-neutral": "oklch(39.445% 0.032 275.524)",
		"--color-neutral-content": "oklch(87.889% 0.006 275.524)",
		"--color-info": "oklch(88.263% 0.093 212.846)",
		"--color-info-content": "oklch(17.652% 0.018 212.846)",
		"--color-success": "oklch(87.099% 0.219 148.024)",
		"--color-success-content": "oklch(17.419% 0.043 148.024)",
		"--color-warning": "oklch(95.533% 0.134 112.757)",
		"--color-warning-content": "oklch(19.106% 0.026 112.757)",
		"--color-error": "oklch(68.22% 0.206 24.43)",
		"--color-error-content": "oklch(13.644% 0.041 24.43)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"light": {
		"color-scheme": "light",
		"--color-base-100": "oklch(100% 0 0)",
		"--color-base-200": "oklch(98% 0 0)",
		"--color-base-300": "oklch(95% 0 0)",
		"--color-base-content": "oklch(21% 0.006 285.885)",
		"--color-primary": "oklch(45% 0.24 277.023)",
		"--color-primary-content": "oklch(93% 0.034 272.788)",
		"--color-secondary": "oklch(65% 0.241 354.308)",
		"--color-secondary-content": "oklch(94% 0.028 342.258)",
		"--color-accent": "oklch(77% 0.152 181.912)",
		"--color-accent-content": "oklch(38% 0.063 188.416)",
		"--color-neutral": "oklch(14% 0.005 285.823)",
		"--color-neutral-content": "oklch(92% 0.004 286.32)",
		"--color-info": "oklch(74% 0.16 232.661)",
		"--color-info-content": "oklch(29% 0.066 243.157)",
		"--color-success": "oklch(76% 0.177 163.223)",
		"--color-success-content": "oklch(37% 0.077 168.94)",
		"--color-warning": "oklch(82% 0.189 84.429)",
		"--color-warning-content": "oklch(41% 0.112 45.904)",
		"--color-error": "oklch(71% 0.194 13.428)",
		"--color-error-content": "oklch(27% 0.105 12.094)",
		"--radius-selector": "0.5rem",
		"--radius-field": "0.25rem",
		"--radius-box": "0.5rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "1",
		"--noise": "0"
	},
	"lemonade": {
		"color-scheme": "light",
		"--color-base-100": "oklch(98.71% 0.02 123.72)",
		"--color-base-200": "oklch(91.8% 0.018 123.72)",
		"--color-base-300": "oklch(84.89% 0.017 123.72)",
		"--color-base-content": "oklch(19.742% 0.004 123.72)",
		"--color-primary": "oklch(58.92% 0.199 134.6)",
		"--color-primary-content": "oklch(11.784% 0.039 134.6)",
		"--color-secondary": "oklch(77.75% 0.196 111.09)",
		"--color-secondary-content": "oklch(15.55% 0.039 111.09)",
		"--color-accent": "oklch(85.39% 0.201 100.73)",
		"--color-accent-content": "oklch(17.078% 0.04 100.73)",
		"--color-neutral": "oklch(30.98% 0.075 108.6)",
		"--color-neutral-content": "oklch(86.196% 0.015 108.6)",
		"--color-info": "oklch(86.19% 0.047 224.14)",
		"--color-info-content": "oklch(17.238% 0.009 224.14)",
		"--color-success": "oklch(86.19% 0.047 157.85)",
		"--color-success-content": "oklch(17.238% 0.009 157.85)",
		"--color-warning": "oklch(86.19% 0.047 102.15)",
		"--color-warning-content": "oklch(17.238% 0.009 102.15)",
		"--color-error": "oklch(86.19% 0.047 25.85)",
		"--color-error-content": "oklch(17.238% 0.009 25.85)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"sunset": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(22% 0.019 237.69)",
		"--color-base-200": "oklch(20% 0.019 237.69)",
		"--color-base-300": "oklch(18% 0.019 237.69)",
		"--color-base-content": "oklch(77.383% 0.043 245.096)",
		"--color-primary": "oklch(74.703% 0.158 39.947)",
		"--color-primary-content": "oklch(14.94% 0.031 39.947)",
		"--color-secondary": "oklch(72.537% 0.177 2.72)",
		"--color-secondary-content": "oklch(14.507% 0.035 2.72)",
		"--color-accent": "oklch(71.294% 0.166 299.844)",
		"--color-accent-content": "oklch(14.258% 0.033 299.844)",
		"--color-neutral": "oklch(26% 0.019 237.69)",
		"--color-neutral-content": "oklch(70% 0.019 237.69)",
		"--color-info": "oklch(85.559% 0.085 206.015)",
		"--color-info-content": "oklch(17.111% 0.017 206.015)",
		"--color-success": "oklch(85.56% 0.085 144.778)",
		"--color-success-content": "oklch(17.112% 0.017 144.778)",
		"--color-warning": "oklch(85.569% 0.084 74.427)",
		"--color-warning-content": "oklch(17.113% 0.016 74.427)",
		"--color-error": "oklch(85.511% 0.078 16.886)",
		"--color-error-content": "oklch(17.102% 0.015 16.886)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"black": {
		"color-scheme": "dark",
		"--color-base-100": "oklch(0% 0 0)",
		"--color-base-200": "oklch(19% 0 0)",
		"--color-base-300": "oklch(22% 0 0)",
		"--color-base-content": "oklch(87.609% 0 0)",
		"--color-primary": "oklch(35% 0 0)",
		"--color-primary-content": "oklch(100% 0 0)",
		"--color-secondary": "oklch(35% 0 0)",
		"--color-secondary-content": "oklch(100% 0 0)",
		"--color-accent": "oklch(35% 0 0)",
		"--color-accent-content": "oklch(100% 0 0)",
		"--color-neutral": "oklch(35% 0 0)",
		"--color-neutral-content": "oklch(100% 0 0)",
		"--color-info": "oklch(45.201% 0.313 264.052)",
		"--color-info-content": "oklch(89.04% 0.062 264.052)",
		"--color-success": "oklch(51.975% 0.176 142.495)",
		"--color-success-content": "oklch(90.395% 0.035 142.495)",
		"--color-warning": "oklch(96.798% 0.211 109.769)",
		"--color-warning-content": "oklch(19.359% 0.042 109.769)",
		"--color-error": "oklch(62.795% 0.257 29.233)",
		"--color-error-content": "oklch(12.559% 0.051 29.233)",
		"--radius-selector": "0rem",
		"--radius-field": "0rem",
		"--radius-box": "0rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"wireframe": {
		"color-scheme": "light",
		"--color-base-100": "oklch(100% 0 0)",
		"--color-base-200": "oklch(97% 0 0)",
		"--color-base-300": "oklch(94% 0 0)",
		"--color-base-content": "oklch(20% 0 0)",
		"--color-primary": "oklch(87% 0 0)",
		"--color-primary-content": "oklch(26% 0 0)",
		"--color-secondary": "oklch(87% 0 0)",
		"--color-secondary-content": "oklch(26% 0 0)",
		"--color-accent": "oklch(87% 0 0)",
		"--color-accent-content": "oklch(26% 0 0)",
		"--color-neutral": "oklch(87% 0 0)",
		"--color-neutral-content": "oklch(26% 0 0)",
		"--color-info": "oklch(44% 0.11 240.79)",
		"--color-info-content": "oklch(90% 0.058 230.902)",
		"--color-success": "oklch(43% 0.095 166.913)",
		"--color-success-content": "oklch(90% 0.093 164.15)",
		"--color-warning": "oklch(47% 0.137 46.201)",
		"--color-warning-content": "oklch(92% 0.12 95.746)",
		"--color-error": "oklch(44% 0.177 26.899)",
		"--color-error-content": "oklch(88% 0.062 18.334)",
		"--radius-selector": "0rem",
		"--radius-field": "0.25rem",
		"--radius-box": "0.25rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	},
	"pastel": {
		"color-scheme": "light",
		"--color-base-100": "oklch(100% 0 0)",
		"--color-base-200": "oklch(98.462% 0.001 247.838)",
		"--color-base-300": "oklch(92.462% 0.001 247.838)",
		"--color-base-content": "oklch(20% 0 0)",
		"--color-primary": "oklch(90% 0.063 306.703)",
		"--color-primary-content": "oklch(49% 0.265 301.924)",
		"--color-secondary": "oklch(89% 0.058 10.001)",
		"--color-secondary-content": "oklch(51% 0.222 16.935)",
		"--color-accent": "oklch(90% 0.093 164.15)",
		"--color-accent-content": "oklch(50% 0.118 165.612)",
		"--color-neutral": "oklch(55% 0.046 257.417)",
		"--color-neutral-content": "oklch(92% 0.013 255.508)",
		"--color-info": "oklch(86% 0.127 207.078)",
		"--color-info-content": "oklch(52% 0.105 223.128)",
		"--color-success": "oklch(87% 0.15 154.449)",
		"--color-success-content": "oklch(52% 0.154 150.069)",
		"--color-warning": "oklch(83% 0.128 66.29)",
		"--color-warning-content": "oklch(55% 0.195 38.402)",
		"--color-error": "oklch(80% 0.114 19.571)",
		"--color-error-content": "oklch(50% 0.213 27.518)",
		"--radius-selector": "1rem",
		"--radius-field": "2rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "2px",
		"--depth": "0",
		"--noise": "0"
	},
	"cupcake": {
		"color-scheme": "light",
		"--color-base-100": "oklch(97.788% 0.004 56.375)",
		"--color-base-200": "oklch(93.982% 0.007 61.449)",
		"--color-base-300": "oklch(91.586% 0.006 53.44)",
		"--color-base-content": "oklch(23.574% 0.066 313.189)",
		"--color-primary": "oklch(85% 0.138 181.071)",
		"--color-primary-content": "oklch(43% 0.078 188.216)",
		"--color-secondary": "oklch(89% 0.061 343.231)",
		"--color-secondary-content": "oklch(45% 0.187 3.815)",
		"--color-accent": "oklch(90% 0.076 70.697)",
		"--color-accent-content": "oklch(47% 0.157 37.304)",
		"--color-neutral": "oklch(27% 0.006 286.033)",
		"--color-neutral-content": "oklch(92% 0.004 286.32)",
		"--color-info": "oklch(68% 0.169 237.323)",
		"--color-info-content": "oklch(29% 0.066 243.157)",
		"--color-success": "oklch(69% 0.17 162.48)",
		"--color-success-content": "oklch(26% 0.051 172.552)",
		"--color-warning": "oklch(79% 0.184 86.047)",
		"--color-warning-content": "oklch(28% 0.066 53.813)",
		"--color-error": "oklch(64% 0.246 16.439)",
		"--color-error-content": "oklch(27% 0.105 12.094)",
		"--radius-selector": "1rem",
		"--radius-field": "2rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "2px",
		"--depth": "1",
		"--noise": "0"
	},
	"emerald": {
		"color-scheme": "light",
		"--color-base-100": "oklch(100% 0 0)",
		"--color-base-200": "oklch(93% 0 0)",
		"--color-base-300": "oklch(86% 0 0)",
		"--color-base-content": "oklch(35.519% 0.032 262.988)",
		"--color-primary": "oklch(76.662% 0.135 153.45)",
		"--color-primary-content": "oklch(33.387% 0.04 162.24)",
		"--color-secondary": "oklch(61.302% 0.202 261.294)",
		"--color-secondary-content": "oklch(100% 0 0)",
		"--color-accent": "oklch(72.772% 0.149 33.2)",
		"--color-accent-content": "oklch(0% 0 0)",
		"--color-neutral": "oklch(35.519% 0.032 262.988)",
		"--color-neutral-content": "oklch(98.462% 0.001 247.838)",
		"--color-info": "oklch(72.06% 0.191 231.6)",
		"--color-info-content": "oklch(0% 0 0)",
		"--color-success": "oklch(64.8% 0.15 160)",
		"--color-success-content": "oklch(0% 0 0)",
		"--color-warning": "oklch(84.71% 0.199 83.87)",
		"--color-warning-content": "oklch(0% 0 0)",
		"--color-error": "oklch(71.76% 0.221 22.18)",
		"--color-error-content": "oklch(0% 0 0)",
		"--radius-selector": "1rem",
		"--radius-field": "0.5rem",
		"--radius-box": "1rem",
		"--size-selector": "0.25rem",
		"--size-field": "0.25rem",
		"--border": "1px",
		"--depth": "0",
		"--noise": "0"
	}
};
var daisyThemeIds = Object.keys(daisyThemeRecord).filter((id) => id !== "light" && id !== "dark").sort();
function formatThemeLabel(id) {
	return id.split(/[-_]/).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}
var APP_THEME_OPTIONS = [
	{
		id: "light",
		label: "Light mode",
		group: "aura"
	},
	{
		id: "dark",
		label: "Dark mode",
		group: "aura"
	},
	...daisyThemeIds.map((id) => ({
		id,
		label: formatThemeLabel(id),
		group: "daisy"
	}))
];
function isAuraTheme(themeId) {
	return themeId === "light" || themeId === "dark";
}
function isThemeDark(themeId) {
	if (themeId === "dark") return true;
	if (themeId === "light") return false;
	return daisyThemeRecord[themeId]?.["color-scheme"] === "dark";
}
function auraModeFromAppTheme(themeId) {
	return isThemeDark(themeId) ? "dark" : "light";
}
// src/theme/themeMode.ts
var STORAGE_KEY = "bcbp.themeMode";
var APP_THEME_STORAGE_KEY = "bcbp.appTheme";
function readStoredAppTheme() {
	const storedApp = localStorage.getItem(APP_THEME_STORAGE_KEY);
	if (storedApp) return storedApp;
	return readStoredThemeMode();
}
function readStoredThemeMode() {
	return localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
}
function applyAppTheme(themeId) {
	document.documentElement.dataset.theme = themeId;
	localStorage.setItem(APP_THEME_STORAGE_KEY, themeId);
	if (isAuraTheme(themeId)) localStorage.setItem(STORAGE_KEY, themeId);
}
function toggleThemeMode(current) {
	return current === "light" ? "dark" : "light";
}
function logoThemeFromAppTheme(themeId) {
	return auraModeFromAppTheme(themeId);
}
var dashShellClass = "bg-aura-canvas text-aura-text";
var dashSurfaceClass = "bg-aura-surface";
var dashBorderClass = "border-aura-border";
var dashSidebarClass = "bg-aura-surface border-r border-aura-border";
var dashHeaderClass = "bg-aura-surface border-b border-aura-border shadow-dash";
// src/components/ThemePicker.tsx
function IconPalette({ className = "h-5 w-5" }) {
	return /* @__PURE__ */ __mf_2("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className,
		"aria-hidden": true,
		children: [
			/* @__PURE__ */ __mf_1("path", {
				d: "M12 3a9 9 0 100 18h1.5a2.5 2.5 0 002.5-2.5V18a2 2 0 012-2h.5A6.5 6.5 0 0012 3z",
				stroke: "currentColor",
				strokeWidth: "1.5"
			}),
			/* @__PURE__ */ __mf_1("circle", {
				cx: "7.5",
				cy: "10",
				r: "1.2",
				fill: "currentColor"
			}),
			/* @__PURE__ */ __mf_1("circle", {
				cx: "10.5",
				cy: "7.5",
				r: "1.2",
				fill: "currentColor"
			}),
			/* @__PURE__ */ __mf_1("circle", {
				cx: "14",
				cy: "8",
				r: "1.2",
				fill: "currentColor"
			}),
			/* @__PURE__ */ __mf_1("circle", {
				cx: "16",
				cy: "11.5",
				r: "1.2",
				fill: "currentColor"
			})
		]
	});
}
function ThemePicker({ activeThemeId, open, onOpenChange, onSelect }) {
	const panelRef = __mf_39(null);
	__mf_30(() => {
		if (!open) return;
		const onPointerDown = (event) => {
			const target = event.target;
			if (panelRef.current?.contains(target)) return;
			if (target instanceof Element && target.closest("[data-theme-picker-trigger]")) return;
			onOpenChange(false);
		};
		document.addEventListener("mousedown", onPointerDown);
		return () => document.removeEventListener("mousedown", onPointerDown);
	}, [open, onOpenChange]);
	const auraThemes = APP_THEME_OPTIONS.filter((t) => t.group === "aura");
	const daisyThemes = APP_THEME_OPTIONS.filter((t) => t.group === "daisy");
	return /* @__PURE__ */ __mf_2("div", {
		className: "relative",
		children: [/* @__PURE__ */ __mf_1("button", {
			type: "button",
			"data-theme-picker-trigger": true,
			onClick: () => onOpenChange(!open),
			className: "rounded-lg p-2 text-aura-muted hover:bg-aura-hover",
			"aria-label": "Choose theme",
			"aria-expanded": open,
			"aria-haspopup": "listbox",
			children: /* @__PURE__ */ __mf_1(IconPalette, { className: "h-5 w-5 text-aura-text" })
		}), open ? /* @__PURE__ */ __mf_2("div", {
			ref: panelRef,
			role: "listbox",
			"aria-label": "Themes",
			className: `absolute right-0 top-[calc(100%+0.35rem)] z-50 max-h-[min(24rem,70vh)] w-[min(100vw-2rem,14rem)] overflow-y-auto rounded-xl border py-2 shadow-lg ${dashBorderClass} ${dashSurfaceClass}`,
			children: [
				/* @__PURE__ */ __mf_1("p", {
					className: "px-3 pb-1 pt-0.5 text-[0.65rem] font-semibold uppercase tracking-wider text-aura-muted",
					children: "App themes"
				}),
				auraThemes.map((theme) => /* @__PURE__ */ __mf_1(ThemeOption, {
					label: theme.label,
					selected: activeThemeId === theme.id,
					onSelect: () => {
						onSelect(theme.id);
						onOpenChange(false);
					}
				}, theme.id)),
				/* @__PURE__ */ __mf_1("div", {
					className: `my-1.5 border-t ${dashBorderClass}`,
					role: "separator"
				}),
				/* @__PURE__ */ __mf_1("p", {
					className: "px-3 pb-1 text-[0.65rem] font-semibold uppercase tracking-wider text-aura-muted",
					children: "daisyUI"
				}),
				daisyThemes.map((theme) => /* @__PURE__ */ __mf_1(ThemeOption, {
					label: theme.label,
					selected: activeThemeId === theme.id,
					onSelect: () => {
						onSelect(theme.id);
						onOpenChange(false);
					}
				}, theme.id))
			]
		}) : null]
	});
}
function ThemeOption({ label, selected, onSelect }) {
	return /* @__PURE__ */ __mf_2("button", {
		type: "button",
		role: "option",
		"aria-selected": selected,
		onClick: onSelect,
		className: `flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-aura-hover ${selected ? "bg-aura-primary-soft font-medium text-aura-primary" : "text-aura-text"}`,
		children: [/* @__PURE__ */ __mf_1("span", {
			className: `h-2 w-2 shrink-0 rounded-full ${selected ? "bg-aura-primary" : "bg-aura-border"}`,
			"aria-hidden": true
		}), label]
	});
}
// src/layouts/AppShellLayout.tsx
var LANGUAGE_LABELS = { en: "English" };
function userInitials(name) {
	const parts = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
	return (parts[0]?.[0] ?? "U").toUpperCase() + (parts[1]?.[0] ?? parts[0]?.[1] ?? "").toUpperCase();
}
function formatDisplayName(name) {
	const local = name.split("@")[0] ?? name;
	const parts = local.split(/[._-]+/).filter(Boolean);
	if (parts.length >= 2) return `${parts[0][0].toUpperCase()}${parts[0].slice(1)} ${parts[1][0].toUpperCase()}.`;
	return local;
}
function navLinkClass({ isActive }) {
	return `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium no-underline transition-colors ${isActive ? "bg-aura-primary-soft text-aura-primary" : "text-aura-muted hover:bg-aura-hover hover:text-aura-text"}`;
}
function subNavLinkClass({ isActive }) {
	return `flex items-center gap-2.5 px-3 py-2 text-sm font-medium no-underline transition-colors ml-4 border-l border-aura-border pl-3 ${isActive ? "text-aura-primary" : "text-aura-muted hover:text-aura-text"}`;
}
function UserMenuItem({ icon, label, hint, onClick }) {
	return /* @__PURE__ */ __mf_2("button", {
		type: "button",
		role: "menuitem",
		onClick,
		className: "flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm text-aura-text hover:bg-aura-hover",
		children: [
			/* @__PURE__ */ __mf_1("span", {
				className: "text-aura-muted",
				children: icon
			}),
			/* @__PURE__ */ __mf_1("span", {
				className: "min-w-0 flex-1",
				children: label
			}),
			hint ? /* @__PURE__ */ __mf_1("span", {
				className: "text-xs text-aura-muted",
				children: hint
			}) : null
		]
	});
}
function defaultLogout() {
	const app1Url = "http://localhost:5001".replace(/\/$/, "");
	window.location.assign(app1Url);
}
function AppShellLayout({ userLabel = "User", onLogout = defaultLogout }) {
	const location = __mf_113();
	const [search, setSearch] = __mf_40("");
	const [userMenuOpen, setUserMenuOpen] = __mf_40(false);
	const [sidebarOpen, setSidebarOpen] = __mf_40(true);
	const [appTheme, setAppTheme] = __mf_40(() => readStoredAppTheme());
	const [themePickerOpen, setThemePickerOpen] = __mf_40(false);
	const [language] = __mf_40("en");
	const userMenuPanelRef = __mf_39(null);
	const themeMode = auraModeFromAppTheme(appTheme);
	const unreadNotifications = 3;
	const isUserManagement = location.pathname.includes("/user-management");
	const isTenders = location.pathname.includes("/tenders");
	const isDrafting = location.pathname.includes("/drafting");
	const [tendersMenuOpen, setTendersMenuOpen] = __mf_40(isTenders);
	const [draftingMenuOpen, setDraftingMenuOpen] = __mf_40(isDrafting);
	__mf_30(() => {
		if (isTenders) setTendersMenuOpen(true);
	}, [isTenders]);
	__mf_30(() => {
		if (isDrafting) setDraftingMenuOpen(true);
	}, [isDrafting]);
	__mf_30(() => {
		applyAppTheme(appTheme);
	}, [appTheme]);
	__mf_30(() => {
		if (!userMenuOpen) return;
		const onPointerDown = (event) => {
			const target = event.target;
			if (userMenuPanelRef.current?.contains(target)) return;
			if (target instanceof Element && target.closest("[data-user-menu-trigger]")) return;
			setUserMenuOpen(false);
		};
		document.addEventListener("mousedown", onPointerDown);
		return () => document.removeEventListener("mousedown", onPointerDown);
	}, [userMenuOpen]);
	function toggleUserMenu() {
		setUserMenuOpen((open) => !open);
	}
	const profileMenu = userMenuOpen ? /* @__PURE__ */ __mf_2("div", {
		ref: userMenuPanelRef,
		role: "menu",
		className: `absolute right-0 top-[calc(100%+0.35rem)] z-50 min-w-[14.5rem] rounded-xl border py-1 shadow-lg ${dashBorderClass} ${dashSurfaceClass}`,
		children: [
			/* @__PURE__ */ __mf_1(UserMenuItem, {
				icon: /* @__PURE__ */ __mf_1(IconUser, { className: "h-4 w-4" }),
				label: "User profile",
				onClick: () => setUserMenuOpen(false)
			}),
			/* @__PURE__ */ __mf_1(UserMenuItem, {
				icon: /* @__PURE__ */ __mf_1(IconGlobe, { className: "h-4 w-4" }),
				label: "Language",
				hint: LANGUAGE_LABELS[language],
				onClick: () => setUserMenuOpen(false)
			}),
			/* @__PURE__ */ __mf_1(UserMenuItem, {
				icon: /* @__PURE__ */ __mf_1(IconThemeMode, { className: "h-4 w-4" }),
				label: "Theme mode",
				hint: themeMode === "dark" ? "Dark" : "Light",
				onClick: () => {
					setAppTheme((current) => {
						const next = toggleThemeMode(auraModeFromAppTheme(current));
						applyAppTheme(next);
						return next;
					});
				}
			}),
			/* @__PURE__ */ __mf_1(UserMenuItem, {
				icon: /* @__PURE__ */ __mf_1(IconCalendar, { className: "h-4 w-4" }),
				label: "Holiday management",
				onClick: () => setUserMenuOpen(false)
			}),
			/* @__PURE__ */ __mf_1("div", {
				className: `my-1 border-t ${dashBorderClass}`,
				role: "separator"
			}),
			/* @__PURE__ */ __mf_1(UserMenuItem, {
				icon: /* @__PURE__ */ __mf_1(IconPowerSimple, { className: "h-4 w-4" }),
				label: "Logout",
				onClick: () => {
					setUserMenuOpen(false);
					onLogout();
				}
			})
		]
	}) : null;
	const outletContext = { search };
	return /* @__PURE__ */ __mf_2("div", {
		className: `min-h-dvh font-sans ${dashShellClass}`,
		children: [/* @__PURE__ */ __mf_2("aside", {
			className: `fixed inset-y-0 left-0 z-40 flex w-[17.5rem] flex-col transition-transform duration-200 ease-out ${dashSidebarClass} ${sidebarOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"}`,
			"aria-hidden": !sidebarOpen,
			children: [
				/* @__PURE__ */ __mf_1("div", {
					className: "flex justify-center px-4 pb-4 pt-5",
					children: /* @__PURE__ */ __mf_1(BrandLogo, {
						variant: "main",
						theme: logoThemeFromAppTheme(appTheme),
						className: "!mix-blend-normal"
					})
				}),
				/* @__PURE__ */ __mf_2("nav", {
					className: "flex-1 space-y-4 overflow-y-auto px-3 pt-3",
					children: [/* @__PURE__ */ __mf_1("p", {
						className: "px-2 pb-1 text-[0.65rem] font-semibold uppercase tracking-wider text-aura-muted",
						children: "Menu"
					}), /* @__PURE__ */ __mf_2("div", {
						className: "space-y-1",
						children: [
							/* @__PURE__ */ __mf_2(__mf_13, {
								to: "/dashboard",
								end: true,
								className: navLinkClass,
								children: [/* @__PURE__ */ __mf_1(IconHome, { className: "h-[1.125rem] w-[1.125rem]" }), "Dashboard"]
							}),
							/* @__PURE__ */ __mf_2("div", { children: [/* @__PURE__ */ __mf_2("button", {
								type: "button",
								onClick: () => setTendersMenuOpen((open) => !open),
								className: `${navLinkClass({ isActive: isTenders })} w-full`,
								"aria-expanded": tendersMenuOpen,
								"aria-controls": "tenders-submenu",
								children: [
									/* @__PURE__ */ __mf_1(IconTenders, { className: "h-[1.125rem] w-[1.125rem]" }),
									/* @__PURE__ */ __mf_1("span", {
										className: "flex-1 text-left",
										children: "Tenders"
									}),
									/* @__PURE__ */ __mf_1(IconChevronDown, { className: `h-4 w-4 shrink-0 transition-transform ${tendersMenuOpen ? "rotate-180" : ""}` })
								]
							}), tendersMenuOpen ? /* @__PURE__ */ __mf_2("div", {
								id: "tenders-submenu",
								className: "mt-1 space-y-1",
								children: [/* @__PURE__ */ __mf_2(__mf_13, {
									to: "/t/demo/tenders",
									end: true,
									className: subNavLinkClass,
									children: [/* @__PURE__ */ __mf_1(IconList, { className: "h-[1.125rem] w-[1.125rem]" }), "All tenders"]
								}), /* @__PURE__ */ __mf_2(__mf_13, {
									to: "/t/demo/tenders/intake",
									className: subNavLinkClass,
									children: [/* @__PURE__ */ __mf_1(IconInbox, { className: "h-[1.125rem] w-[1.125rem]" }), "Intake inbox"]
								})]
							}) : null] }),
							/* @__PURE__ */ __mf_2("div", { children: [/* @__PURE__ */ __mf_2("button", {
								type: "button",
								onClick: () => setDraftingMenuOpen((open) => !open),
								className: `${navLinkClass({ isActive: isDrafting })} w-full`,
								"aria-expanded": draftingMenuOpen,
								"aria-controls": "drafting-submenu",
								children: [
									/* @__PURE__ */ __mf_1(IconDrafting, { className: "h-[1.125rem] w-[1.125rem]" }),
									/* @__PURE__ */ __mf_1("span", {
										className: "flex-1 text-left",
										children: "Drafting"
									}),
									/* @__PURE__ */ __mf_1(IconChevronDown, { className: `h-4 w-4 shrink-0 transition-transform ${draftingMenuOpen ? "rotate-180" : ""}` })
								]
							}), draftingMenuOpen ? /* @__PURE__ */ __mf_2("div", {
								id: "drafting-submenu",
								className: "mt-1 space-y-1",
								children: [
									/* @__PURE__ */ __mf_2(__mf_13, {
										to: "/t/demo/drafting",
										end: true,
										className: subNavLinkClass,
										children: [/* @__PURE__ */ __mf_1(IconList, { className: "h-[1.125rem] w-[1.125rem]" }), "Overview"]
									}),
									/* @__PURE__ */ __mf_2(__mf_13, {
										to: "/t/demo/drafting/sections/sec-methodology?mode=draft",
										className: subNavLinkClass,
										children: [/* @__PURE__ */ __mf_1(IconDrafting, { className: "h-[1.125rem] w-[1.125rem]" }), "Section workspace"]
									}),
									/* @__PURE__ */ __mf_2(__mf_13, {
										to: "/t/demo/drafting/generate/gen-tech-1",
										className: subNavLinkClass,
										children: [/* @__PURE__ */ __mf_1(IconInbox, { className: "h-[1.125rem] w-[1.125rem]" }), "Generation"]
									}),
									/* @__PURE__ */ __mf_2(__mf_13, {
										to: "/t/demo/drafting/approve/apr-tech-1",
										className: subNavLinkClass,
										children: [/* @__PURE__ */ __mf_1(IconUsers, { className: "h-[1.125rem] w-[1.125rem]" }), "Approve & sign"]
									})
								]
							}) : null] }),
							/* @__PURE__ */ __mf_2(__mf_13, {
								to: "/dashboard/user-management",
								className: navLinkClass,
								children: [/* @__PURE__ */ __mf_1(IconUsers, { className: "h-[1.125rem] w-[1.125rem]" }), "User management"]
							})
						]
					})]
				}),
				/* @__PURE__ */ __mf_2("button", {
					type: "button",
					onClick: () => onLogout(),
					className: "mx-3 mb-5 mt-2 flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-aura-muted hover:bg-aura-hover hover:text-aura-text",
					children: [/* @__PURE__ */ __mf_1(IconPowerSimple, {}), "Logout"]
				})
			]
		}), /* @__PURE__ */ __mf_2("div", {
			className: `flex min-h-dvh min-w-0 flex-col transition-[padding] duration-200 ease-out ${sidebarOpen ? "pl-[17.5rem]" : "pl-0"}`,
			children: [/* @__PURE__ */ __mf_2("header", {
				className: `sticky top-0 z-30 flex flex-wrap items-center gap-2 px-4 py-2.5 md:gap-3 md:px-5 ${dashHeaderClass}`,
				children: [
					/* @__PURE__ */ __mf_1("button", {
						type: "button",
						onClick: () => setSidebarOpen((open) => !open),
						className: "inline-flex cursor-pointer rounded-lg p-2 text-aura-muted hover:bg-aura-hover",
						"aria-label": sidebarOpen ? "Hide sidebar" : "Show sidebar",
						"aria-expanded": sidebarOpen,
						children: /* @__PURE__ */ __mf_1(IconSidebar, {})
					}),
					/* @__PURE__ */ __mf_2("div", {
						className: "relative min-w-[12rem] flex-1 md:max-w-xl",
						children: [/* @__PURE__ */ __mf_1(IconSearch, { className: "pointer-events-none absolute left-3.5 top-1/2 h-[1.125rem] w-[1.125rem] -translate-y-1/2 text-aura-muted" }), /* @__PURE__ */ __mf_1("input", {
							type: "search",
							value: search,
							onChange: (e) => setSearch(e.target.value),
							placeholder: isUserManagement ? "Search users by name or email…" : isTenders ? "Search tenders…" : "Search tickets, tenders, clients...",
							className: "w-full rounded-full border border-aura-border bg-aura-canvas py-2.5 pl-10 pr-4 text-sm text-aura-text outline-none ring-1 ring-transparent focus:border-aura-primary/40 focus:bg-aura-surface focus:ring-aura-primary/25",
							"aria-label": "Search tenders"
						})]
					}),
					/* @__PURE__ */ __mf_2("div", {
						className: "ml-auto flex flex-wrap items-center gap-1 sm:gap-2",
						children: [
							/* @__PURE__ */ __mf_2("button", {
								type: "button",
								className: "relative rounded-lg p-2 text-aura-muted hover:bg-aura-hover",
								"aria-label": "Notifications",
								children: [/* @__PURE__ */ __mf_1(IconBell, { className: "h-5 w-5 text-aura-text" }), /* @__PURE__ */ __mf_1("span", {
									className: "absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[0.55rem] font-bold text-white",
									children: unreadNotifications
								})]
							}),
							/* @__PURE__ */ __mf_1(ThemePicker, {
								activeThemeId: appTheme,
								open: themePickerOpen,
								onOpenChange: setThemePickerOpen,
								onSelect: (themeId) => setAppTheme(themeId)
							}),
							/* @__PURE__ */ __mf_2("button", {
								type: "button",
								className: `inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${dashBorderClass} bg-aura-canvas`,
								children: [
									/* @__PURE__ */ __mf_1("span", { className: "h-2 w-2 rounded-full bg-emerald-500" }),
									"Available",
									/* @__PURE__ */ __mf_1(IconChevronDown, { className: "h-3.5 w-3.5 text-aura-muted" })
								]
							}),
							/* @__PURE__ */ __mf_2("div", {
								className: "relative",
								children: [/* @__PURE__ */ __mf_2("button", {
									type: "button",
									"data-user-menu-trigger": true,
									onClick: toggleUserMenu,
									className: `inline-flex cursor-pointer items-center gap-2 rounded-lg py-1 pl-1 pr-2 ${dashBorderClass}`,
									"aria-expanded": userMenuOpen,
									"aria-haspopup": "menu",
									children: [
										/* @__PURE__ */ __mf_1("span", {
											className: "flex h-8 w-8 items-center justify-center rounded-full bg-aura-primary text-xs font-bold text-white",
											children: userInitials(userLabel)
										}),
										/* @__PURE__ */ __mf_1("span", {
											className: "hidden text-sm font-medium text-aura-text sm:inline",
											children: formatDisplayName(userLabel)
										}),
										/* @__PURE__ */ __mf_1(IconChevronDown, { className: "h-4 w-4 text-aura-muted" })
									]
								}), profileMenu]
							})
						]
					})
				]
			}), /* @__PURE__ */ __mf_1("main", {
				className: "flex-1 overflow-auto p-4 md:p-6",
				children: /* @__PURE__ */ __mf_1(__mf_16, { context: outletContext })
			})]
		})]
	});
}
// src/components/drafting/ui.tsx
function PageHeader({ title, subtitle, actions }) {
	return /* @__PURE__ */ __mf_2("div", {
		className: "mb-5 flex flex-wrap items-start justify-between gap-3",
		children: [/* @__PURE__ */ __mf_2("div", { children: [/* @__PURE__ */ __mf_1("h1", {
			className: "m-0 text-2xl font-semibold text-aura-text",
			style: { fontFamily: "Inter, sans-serif" },
			children: title
		}), subtitle ? /* @__PURE__ */ __mf_1("p", {
			className: "mt-1 text-sm text-aura-muted",
			children: subtitle
		}) : null] }), actions ? /* @__PURE__ */ __mf_1("div", {
			className: "flex flex-wrap items-center gap-2",
			children: actions
		}) : null]
	});
}
function Panel({ title, children, actions, className = "" }) {
	return /* @__PURE__ */ __mf_2("section", {
		className: `rounded-xl border border-aura-border bg-white p-4 shadow-sm dark:bg-aura-surface ${className}`,
		children: [title || actions ? /* @__PURE__ */ __mf_2("div", {
			className: "mb-3 flex flex-wrap items-center justify-between gap-2",
			children: [title ? /* @__PURE__ */ __mf_1("h2", {
				className: "m-0 text-sm font-semibold text-aura-text",
				style: { fontFamily: "Inter, sans-serif" },
				children: title
			}) : /* @__PURE__ */ __mf_1("span", {}), actions]
		}) : null, children]
	});
}
function PrimaryButton({ children, onClick, disabled }) {
	return /* @__PURE__ */ __mf_1("button", {
		type: "button",
		onClick,
		disabled,
		className: "cursor-pointer rounded-lg border-0 bg-[linear-gradient(90deg,#ff4fa3_0%,#8b5cf6_100%)] px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-60",
		children
	});
}
function SecondaryButton({ children, onClick, disabled }) {
	return /* @__PURE__ */ __mf_1("button", {
		type: "button",
		onClick,
		disabled,
		className: "cursor-pointer rounded-lg border border-aura-border bg-white px-3.5 py-2 text-sm font-medium text-aura-text hover:bg-aura-hover disabled:opacity-60 dark:bg-aura-surface",
		children
	});
}
function EvidenceGradeBadge({ grade }) {
	const item = {
		A: {
			label: "🟢 Grade A",
			className: "border-emerald-200 bg-emerald-50 text-emerald-700"
		},
		B: {
			label: "🔵 Grade B",
			className: "border-blue-200 bg-blue-50 text-blue-700"
		},
		C: {
			label: "🟠 Grade C",
			className: "border-amber-200 bg-amber-50 text-amber-700"
		},
		Weak: {
			label: "🟧 Weak Evidence",
			className: "border-orange-200 bg-orange-50 text-orange-800"
		},
		Ungraded: {
			label: "🔴 Not Graded",
			className: "border-red-200 bg-red-50 text-red-700"
		}
	}[grade];
	return /* @__PURE__ */ __mf_1("span", {
		className: `inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${item.className}`,
		children: item.label
	});
}
function ProgressBar({ value }) {
	return /* @__PURE__ */ __mf_1("div", {
		className: "h-2.5 overflow-hidden rounded-full bg-aura-hover",
		children: /* @__PURE__ */ __mf_1("div", {
			className: "h-full rounded-full bg-[linear-gradient(90deg,#06b6d4,#8b5cf6)]",
			style: { width: `${Math.min(100, Math.max(0, value))}%` }
		})
	});
}
function MessageBanner({ children, tone = "info" }) {
	return /* @__PURE__ */ __mf_1("p", {
		className: `rounded-md border px-3 py-2 text-xs ${{
			info: "border-sky-200 bg-sky-50 text-sky-900",
			warning: "border-amber-200 bg-amber-50 text-amber-950",
			danger: "border-red-200 bg-red-50 text-red-900",
			success: "border-emerald-200 bg-emerald-50 text-emerald-900"
		}[tone]}`,
		children
	});
}
// src/mocks/drafting.ts
var MOCK_SECTION = {
	id: "sec-methodology",
	tenderTitle: "Digital Transformation Program",
	deliverableName: "Technical Proposal",
	sectionName: "Methodology",
	grade: "A",
	version: 12,
	latestVersion: 13,
	slaDays: 2,
	role: "Preparator",
	requiredFactsComplete: 4,
	requiredFactsTotal: 5,
	completeness: 92,
	unsupportedCount: 2,
	openGaps: 1,
	bodyHtml: "",
	sources: [{
		id: "src-1",
		name: "Tender.pdf",
		page: 22,
		confidence: "A",
		quote: "The Supplier shall describe a phased implementation approach covering discovery, build, and transition.",
		whySelected: "Matches methodology requirement in evaluation criteria §4.2"
	}, {
		id: "src-2",
		name: "Company-History.pdf",
		page: 8,
		confidence: "B",
		quote: "Delivered 40+ public-sector transformation programmes since 2018.",
		whySelected: "Supports organisational capability claims"
	}],
	comments: [
		{
			id: "c-1",
			author: "Sarah J.",
			body: "Missing evidence for enterprise implementation count.",
			status: "open",
			at: "2026-11-02T09:12:00Z"
		},
		{
			id: "c-2",
			author: "Legal Review",
			body: "Clarify warranty wording before approval.",
			status: "open",
			at: "2026-11-02T08:40:00Z"
		},
		{
			id: "c-3",
			author: "Tech Lead",
			body: "Phasing looks good — resolved after citation added.",
			status: "resolved",
			at: "2026-11-01T16:20:00Z"
		}
	],
	unsupportedClaims: [{
		id: "uc-1",
		text: "The company has delivered 120 enterprise implementations."
	}],
	gaps: [{
		id: "gap-1",
		title: "Client Reference",
		requirement: "Required by Tender"
	}]
};
var MOCK_APPROVAL = {
	id: "apr-tech-1",
	deliverableName: "Technical Proposal",
	grade: "A",
	supportedClaims: 84,
	openComments: 3,
	openGaps: 1,
	hash: "AB23C8913FE12D44A901…",
	signatureAvailable: true
};
var MOCK_GENERATION = {
	id: "gen-tech-1",
	title: "Technical Proposal Generation",
	status: "awaiting_outline",
	progress: 0,
	currentStage: "Generating Methodology",
	outline: [
		"Executive Summary",
		"Organization Profile",
		"Technical Approach",
		"Delivery Plan",
		"Risk Matrix"
	],
	sections: [
		{
			id: "s1",
			name: "Executive Summary",
			status: "done",
			grade: "A",
			progress: 100,
			sources: 12,
			claimsVerified: 9
		},
		{
			id: "s2",
			name: "Company Profile",
			status: "done",
			grade: "A",
			progress: 100,
			sources: 18,
			claimsVerified: 14
		},
		{
			id: "s3",
			name: "Methodology",
			status: "running",
			grade: "A",
			progress: 85,
			sources: 27,
			claimsVerified: 18
		},
		{
			id: "s4",
			name: "Deliverables",
			status: "pending"
		},
		{
			id: "s5",
			name: "Risk Management",
			status: "pending"
		},
		{
			id: "s6",
			name: "Pricing",
			status: "pending"
		}
	]
};
var SECTION_LIST = [
	{
		id: "sec-methodology",
		name: "Methodology",
		deliverable: "Technical Proposal",
		mode: "draft"
	},
	{
		id: "sec-exec",
		name: "Executive Summary",
		deliverable: "Technical Proposal",
		mode: "review"
	},
	{
		id: "sec-risk",
		name: "Risk Matrix",
		deliverable: "Technical Proposal",
		mode: "draft"
	}
];
function getSection(id) {
	if (!SECTION_LIST.some((s) => s.id === id) && id !== MOCK_SECTION.id) return void 0;
	return {
		...MOCK_SECTION,
		id,
		sectionName: SECTION_LIST.find((s) => s.id === id)?.name ?? MOCK_SECTION.sectionName
	};
}
// src/pages/ApproveSignPage.tsx
function ApproveSignPage() {
	const { slug = "demo" } = __mf_121();
	const record = MOCK_APPROVAL;
	const [message, setMessage] = __mf_40(null);
	const [mfaOpen, setMfaOpen] = __mf_40(false);
	const [invalidated, setInvalidated] = __mf_40(false);
	return /* @__PURE__ */ __mf_2("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ __mf_1(PageHeader, {
				title: "Deliverable Approval",
				subtitle: record.deliverableName,
				actions: /* @__PURE__ */ __mf_1(__mf_9, {
					to: `/t/${slug}/drafting`,
					className: "text-sm text-aura-primary no-underline",
					children: "Back to drafting"
				})
			}),
			/* @__PURE__ */ __mf_1("div", {
				className: "rounded-xl border border-aura-border bg-white p-4 shadow-sm dark:bg-aura-surface",
				children: /* @__PURE__ */ __mf_1(EvidenceGradeBadge, { grade: record.grade })
			}),
			message ? /* @__PURE__ */ __mf_1(MessageBanner, {
				tone: "info",
				children: message
			}) : null,
			invalidated ? /* @__PURE__ */ __mf_1(MessageBanner, {
				tone: "warning",
				children: "⚠ Content changed since preview generation. Approval invalidated. A fresh preview has been generated."
			}) : null,
			/* @__PURE__ */ __mf_2("div", {
				className: "grid gap-4 lg:grid-cols-[0.9fr_1.1fr]",
				children: [/* @__PURE__ */ __mf_1(Panel, {
					title: "Evidence Score",
					children: /* @__PURE__ */ __mf_2("dl", {
						className: "m-0 space-y-3 text-sm",
						children: [
							/* @__PURE__ */ __mf_2("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ __mf_1("dt", {
									className: "text-aura-muted",
									children: "Grade"
								}), /* @__PURE__ */ __mf_1("dd", {
									className: "m-0",
									children: /* @__PURE__ */ __mf_1(EvidenceGradeBadge, { grade: record.grade })
								})]
							}),
							/* @__PURE__ */ __mf_2("div", {
								className: "flex justify-between",
								children: [/* @__PURE__ */ __mf_1("dt", {
									className: "text-aura-muted",
									children: "Supported Claims"
								}), /* @__PURE__ */ __mf_1("dd", {
									className: "m-0 font-semibold",
									children: record.supportedClaims
								})]
							}),
							/* @__PURE__ */ __mf_2("div", {
								className: "flex justify-between",
								children: [/* @__PURE__ */ __mf_1("dt", {
									className: "text-aura-muted",
									children: "Open Comments"
								}), /* @__PURE__ */ __mf_1("dd", {
									className: "m-0 font-semibold",
									children: record.openComments
								})]
							}),
							/* @__PURE__ */ __mf_2("div", {
								className: "flex justify-between",
								children: [/* @__PURE__ */ __mf_1("dt", {
									className: "text-aura-muted",
									children: "Open Gaps"
								}), /* @__PURE__ */ __mf_1("dd", {
									className: "m-0 font-semibold",
									children: record.openGaps
								})]
							})
						]
					})
				}), /* @__PURE__ */ __mf_2(Panel, {
					title: "Artifact Preview",
					actions: /* @__PURE__ */ __mf_1(SecondaryButton, {
						onClick: () => setInvalidated(true),
						children: "Simulate content change"
					}),
					children: [
						/* @__PURE__ */ __mf_1("div", {
							className: "flex h-56 items-center justify-center rounded-lg border border-dashed border-aura-border bg-aura-canvas text-sm text-aura-muted",
							children: "PDF Viewer"
						}),
						/* @__PURE__ */ __mf_1("p", {
							className: "mt-3 m-0 text-xs text-aura-muted",
							children: "Document Hash"
						}),
						/* @__PURE__ */ __mf_2("p", {
							className: "m-0 mt-1 font-mono text-sm",
							children: ["SHA256: ", record.hash]
						})
					]
				})]
			}),
			/* @__PURE__ */ __mf_2(Panel, {
				title: "Declaration",
				children: [
					/* @__PURE__ */ __mf_1("p", {
						className: "m-0 text-sm text-aura-muted",
						children: "Your approval confirms internal review approval only. It does not execute a legal contract."
					}),
					/* @__PURE__ */ __mf_2("p", {
						className: "mt-3 m-0 text-sm",
						children: [
							"Electronic Signature:",
							" ",
							/* @__PURE__ */ __mf_1("strong", {
								className: "text-emerald-700",
								children: record.signatureAvailable ? "✓ Available" : "Unavailable"
							})
						]
					}),
					/* @__PURE__ */ __mf_1("div", {
						className: "mt-4 flex flex-wrap gap-2",
						children: invalidated ? /* @__PURE__ */ __mf_1(PrimaryButton, {
							onClick: () => {
								setInvalidated(false);
								setMessage("Latest preview loaded.");
							},
							children: "Review Latest"
						}) : /* @__PURE__ */ __mf_1(PrimaryButton, {
							onClick: () => setMfaOpen(true),
							children: "Approve & Sign"
						})
					})
				]
			}),
			mfaOpen ? /* @__PURE__ */ __mf_1("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4",
				children: /* @__PURE__ */ __mf_2("div", {
					className: "w-full max-w-md rounded-xl border border-aura-border bg-white p-6 text-center shadow-xl dark:bg-aura-surface",
					role: "dialog",
					"aria-labelledby": "mfa-title",
					children: [
						/* @__PURE__ */ __mf_1("h2", {
							id: "mfa-title",
							className: "m-0 text-xl font-semibold",
							children: "Identity Verification Required"
						}),
						/* @__PURE__ */ __mf_1("p", {
							className: "mt-3 text-sm text-aura-muted",
							children: "For signing approval you must re-authenticate."
						}),
						/* @__PURE__ */ __mf_2("div", {
							className: "mt-5 flex justify-center gap-2",
							children: [/* @__PURE__ */ __mf_1(PrimaryButton, {
								onClick: () => {
									setMfaOpen(false);
									setMessage("Approval signed after MFA verification.");
								},
								children: "Verify With MFA"
							}), /* @__PURE__ */ __mf_1(SecondaryButton, {
								onClick: () => setMfaOpen(false),
								children: "Cancel"
							})]
						})
					]
				})
			}) : null
		]
	});
}
// src/pages/DraftingHomePage.tsx
function DraftingHomePage() {
	const { slug = "demo" } = __mf_121();
	const base = `/t/${slug}/drafting`;
	return /* @__PURE__ */ __mf_2("div", {
		className: "space-y-4",
		children: [/* @__PURE__ */ __mf_1(PageHeader, {
			title: "Drafting",
			subtitle: "Section workspaces, automated generation and deliverable approval. C9–C11."
		}), /* @__PURE__ */ __mf_2("div", {
			className: "grid gap-4 lg:grid-cols-3",
			children: [
				/* @__PURE__ */ __mf_1(Panel, {
					title: "Section workspaces (C9)",
					children: /* @__PURE__ */ __mf_1("ul", {
						className: "m-0 space-y-2 p-0 list-none",
						children: SECTION_LIST.map((section) => /* @__PURE__ */ __mf_1("li", { children: /* @__PURE__ */ __mf_2(__mf_9, {
							to: `${base}/sections/${section.id}?mode=${section.mode}`,
							className: "block rounded-lg border border-aura-border px-3 py-2 text-sm no-underline hover:bg-aura-hover",
							children: [/* @__PURE__ */ __mf_1("span", {
								className: "font-medium text-aura-text",
								children: section.name
							}), /* @__PURE__ */ __mf_2("span", {
								className: "mt-0.5 block text-xs text-aura-muted",
								children: [
									section.deliverable,
									" · ",
									section.mode
								]
							})]
						}) }, section.id))
					})
				}),
				/* @__PURE__ */ __mf_2(Panel, {
					title: "Automated generation (C11)",
					actions: /* @__PURE__ */ __mf_1(EvidenceGradeBadge, { grade: "A" }),
					children: [
						/* @__PURE__ */ __mf_1("p", {
							className: "m-0 text-sm text-aura-muted",
							children: MOCK_GENERATION.title
						}),
						/* @__PURE__ */ __mf_2("p", {
							className: "mt-2 text-2xl font-semibold text-aura-text",
							children: [MOCK_GENERATION.progress, "%"]
						}),
						/* @__PURE__ */ __mf_1("p", {
							className: "mt-1 text-xs text-aura-muted",
							children: MOCK_GENERATION.currentStage
						}),
						/* @__PURE__ */ __mf_1("div", {
							className: "mt-3",
							children: /* @__PURE__ */ __mf_1(__mf_9, {
								to: `${base}/generate/${MOCK_GENERATION.id}`,
								children: /* @__PURE__ */ __mf_1(PrimaryButton, { children: "Open dashboard" })
							})
						})
					]
				}),
				/* @__PURE__ */ __mf_2(Panel, {
					title: "Approve & sign (C10)",
					actions: /* @__PURE__ */ __mf_1(EvidenceGradeBadge, { grade: MOCK_APPROVAL.grade }),
					children: [
						/* @__PURE__ */ __mf_1("p", {
							className: "m-0 text-sm font-medium text-aura-text",
							children: MOCK_APPROVAL.deliverableName
						}),
						/* @__PURE__ */ __mf_2("p", {
							className: "mt-2 text-xs text-aura-muted",
							children: [
								MOCK_APPROVAL.supportedClaims,
								" supported claims · ",
								MOCK_APPROVAL.openComments,
								" comments"
							]
						}),
						/* @__PURE__ */ __mf_1("div", {
							className: "mt-3",
							children: /* @__PURE__ */ __mf_1(__mf_9, {
								to: `${base}/approve/${MOCK_APPROVAL.id}`,
								children: /* @__PURE__ */ __mf_1(PrimaryButton, { children: "Open approval" })
							})
						})
					]
				})
			]
		})]
	});
}
// src/pages/GenerationDashboardPage.tsx
function GenerationDashboardPage() {
	const { slug = "demo" } = __mf_121();
	const [job, setJob] = __mf_40(MOCK_GENERATION);
	const [message, setMessage] = __mf_40(null);
	const [outlineMode, setOutlineMode] = __mf_40(job.status === "awaiting_outline");
	return /* @__PURE__ */ __mf_2("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ __mf_1(PageHeader, {
				title: job.title,
				subtitle: "Automated generation dashboard — outline approval, progress and suspended quota states.",
				actions: /* @__PURE__ */ __mf_1(__mf_9, {
					to: `/t/${slug}/drafting`,
					className: "text-sm text-aura-primary no-underline",
					children: "Back to drafting"
				})
			}),
			message ? /* @__PURE__ */ __mf_1(MessageBanner, {
				tone: "info",
				children: message
			}) : null,
			outlineMode ? /* @__PURE__ */ __mf_2(Panel, {
				title: "Awaiting Outline Approval",
				actions: /* @__PURE__ */ __mf_1("span", {
					className: "text-xs text-amber-700",
					children: "Status: Awaiting Approval"
				}),
				children: [/* @__PURE__ */ __mf_1("ol", {
					className: "m-0 list-decimal space-y-1 pl-5 text-sm",
					children: job.outline.map((item) => /* @__PURE__ */ __mf_1("li", { children: item }, item))
				}), /* @__PURE__ */ __mf_2("div", {
					className: "mt-4 flex flex-wrap gap-2",
					children: [
						/* @__PURE__ */ __mf_1(SecondaryButton, {
							onClick: () => setMessage("Outline editor opened (mock)."),
							children: "Edit"
						}),
						/* @__PURE__ */ __mf_1(PrimaryButton, {
							onClick: () => {
								setOutlineMode(false);
								setJob((j) => ({
									...j,
									status: "running",
									progress: 72
								}));
								setMessage("Outline approved — generation started.");
							},
							children: "Approve"
						}),
						/* @__PURE__ */ __mf_1(SecondaryButton, {
							onClick: () => setMessage("Outline regeneration queued."),
							children: "Regenerate"
						})
					]
				})]
			}) : null,
			!outlineMode && job.status !== "suspended" ? /* @__PURE__ */ __mf_2(Panel, {
				title: "Overall Progress",
				children: [
					/* @__PURE__ */ __mf_1(ProgressBar, { value: job.progress }),
					/* @__PURE__ */ __mf_2("p", {
						className: "mt-2 text-2xl font-semibold",
						children: [job.progress, "%"]
					}),
					/* @__PURE__ */ __mf_2("p", {
						className: "mt-1 text-sm text-aura-muted",
						children: ["Current Stage: ", job.currentStage]
					})
				]
			}) : null,
			job.status === "suspended" || job.quotaExhausted ? /* @__PURE__ */ __mf_2(Panel, {
				title: "Generation Paused",
				children: [
					/* @__PURE__ */ __mf_1("p", {
						className: "m-0 text-sm font-semibold text-amber-800",
						children: "Token Quota Reached"
					}),
					/* @__PURE__ */ __mf_1("p", {
						className: "mt-2 m-0 text-sm text-aura-muted",
						children: "Generation will automatically continue when quota becomes available."
					}),
					/* @__PURE__ */ __mf_1("div", {
						className: "mt-3",
						children: /* @__PURE__ */ __mf_1(PrimaryButton, {
							onClick: () => setMessage("Upgrade plan opened (mock)."),
							children: "Upgrade"
						})
					})
				]
			}) : null,
			/* @__PURE__ */ __mf_1(Panel, {
				title: "Sections",
				children: /* @__PURE__ */ __mf_1("ul", {
					className: "m-0 space-y-3 p-0 list-none",
					children: job.sections.map((section) => /* @__PURE__ */ __mf_2("li", {
						className: "rounded-xl border border-aura-border px-4 py-3",
						children: [
							/* @__PURE__ */ __mf_2("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ __mf_2("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ __mf_1("span", { children: section.status === "done" ? "✅" : section.status === "running" ? "⏳" : "○" }), /* @__PURE__ */ __mf_1("span", {
										className: "font-medium text-aura-text",
										children: section.name
									})]
								}), section.grade ? /* @__PURE__ */ __mf_1(EvidenceGradeBadge, { grade: section.grade }) : null]
							}),
							section.status !== "pending" ? /* @__PURE__ */ __mf_2("div", {
								className: "mt-3 grid gap-2 text-xs text-aura-muted sm:grid-cols-3",
								children: [
									/* @__PURE__ */ __mf_2("span", { children: [
										"Progress ",
										section.progress ?? 0,
										"%"
									] }),
									/* @__PURE__ */ __mf_2("span", { children: ["Sources ", section.sources ?? 0] }),
									/* @__PURE__ */ __mf_2("span", { children: [
										"Claims ",
										section.claimsVerified ?? 0,
										" Verified"
									] })
								]
							}) : null,
							section.status === "running" && section.progress != null ? /* @__PURE__ */ __mf_1("div", {
								className: "mt-2",
								children: /* @__PURE__ */ __mf_1(ProgressBar, { value: section.progress })
							}) : null
						]
					}, section.id))
				})
			}),
			/* @__PURE__ */ __mf_2("div", {
				className: "flex flex-wrap gap-2",
				children: [
					/* @__PURE__ */ __mf_1(SecondaryButton, {
						onClick: () => {
							setOutlineMode(true);
							setJob((j) => ({
								...j,
								status: "awaiting_outline"
							}));
						},
						children: "Show outline approval"
					}),
					/* @__PURE__ */ __mf_1(SecondaryButton, {
						onClick: () => setJob((j) => ({
							...j,
							status: "suspended",
							quotaExhausted: true
						})),
						children: "Simulate quota pause"
					}),
					/* @__PURE__ */ __mf_1(SecondaryButton, {
						onClick: () => setJob((j) => ({
							...j,
							status: "running",
							quotaExhausted: false,
							progress: 72
						})),
						children: "Resume running"
					})
				]
			})
		]
	});
}
// src/components/drafting/AskAiDrawer.tsx
function AskAiDrawer({ open, onClose, onInsert }) {
	const [phase, setPhase] = __mf_40("form");
	const [action, setAction] = __mf_40("Draft Section");
	const [instruction, setInstruction] = __mf_40("Improve methodology");
	const [scope, setScope] = __mf_40({
		tender: true,
		history: true,
		library: true
	});
	const [streamText, setStreamText] = __mf_40("");
	__mf_30(() => {
		if (!open) {
			setPhase("form");
			setStreamText("");
		}
	}, [open]);
	__mf_30(() => {
		if (!open) return;
		const onKey = (e) => {
			if (e.key === "Escape") onClose();
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [open, onClose]);
	if (!open) return null;
	function generate() {
		if (instruction.toLowerCase().includes("quota")) {
			setPhase("quota");
			return;
		}
		setPhase("streaming");
		setStreamText("");
		const chunks = [
			"The proposed implementation ",
			"approach follows a phased ",
			"delivery model covering discovery, ",
			"build and transition activities."
		];
		let i = 0;
		const timer = window.setInterval(() => {
			setStreamText((prev) => prev + (chunks[i] ?? ""));
			i += 1;
			if (i >= chunks.length) {
				window.clearInterval(timer);
				window.setTimeout(() => setPhase("verified"), 600);
			}
		}, 280);
	}
	return /* @__PURE__ */ __mf_2(__mf_0, { children: [/* @__PURE__ */ __mf_1("button", {
		type: "button",
		className: "fixed inset-0 z-40 cursor-default bg-black/30",
		"aria-label": "Close AI assistant",
		onClick: onClose
	}), /* @__PURE__ */ __mf_2("aside", {
		className: "fixed inset-y-0 right-0 z-50 flex w-[min(100%,24rem)] flex-col border-l border-cyan-200 bg-white shadow-xl dark:bg-aura-surface",
		role: "dialog",
		"aria-labelledby": "ask-ai-title",
		children: [/* @__PURE__ */ __mf_2("div", {
			className: "flex items-center justify-between border-b border-cyan-100 px-4 py-3",
			children: [/* @__PURE__ */ __mf_1("h2", {
				id: "ask-ai-title",
				className: "m-0 text-base font-semibold text-cyan-800",
				children: "AI Assistant"
			}), /* @__PURE__ */ __mf_1(SecondaryButton, {
				onClick: onClose,
				children: "Close"
			})]
		}), /* @__PURE__ */ __mf_2("div", {
			className: "flex-1 overflow-y-auto px-4 py-4",
			children: [
				phase === "form" ? /* @__PURE__ */ __mf_2("div", {
					className: "space-y-4 text-sm",
					children: [
						/* @__PURE__ */ __mf_2("div", { children: [/* @__PURE__ */ __mf_1("p", {
							className: "m-0 mb-2 text-xs font-semibold uppercase text-aura-muted",
							children: "Action"
						}), [
							"Draft Section",
							"Improve Text",
							"Ask Question",
							"Extract Table"
						].map((item) => /* @__PURE__ */ __mf_2("label", {
							className: "mb-1 flex items-center gap-2",
							children: [/* @__PURE__ */ __mf_1("input", {
								type: "radio",
								name: "ai-action",
								checked: action === item,
								onChange: () => setAction(item)
							}), item]
						}, item))] }),
						/* @__PURE__ */ __mf_2("label", {
							className: "block text-xs font-semibold uppercase text-aura-muted",
							children: ["Instruction", /* @__PURE__ */ __mf_1("textarea", {
								value: instruction,
								onChange: (e) => setInstruction(e.target.value),
								className: "mt-1 w-full rounded-md border border-aura-border px-2.5 py-2 text-sm normal-case",
								rows: 3
							})]
						}),
						/* @__PURE__ */ __mf_2("div", { children: [/* @__PURE__ */ __mf_1("p", {
							className: "m-0 mb-2 text-xs font-semibold uppercase text-aura-muted",
							children: "Scope"
						}), [
							["tender", "Tender Document"],
							["history", "Company History"],
							["library", "Reference Library"]
						].map(([key, label]) => /* @__PURE__ */ __mf_2("label", {
							className: "mb-1 flex items-center gap-2",
							children: [/* @__PURE__ */ __mf_1("input", {
								type: "checkbox",
								checked: scope[key],
								onChange: (e) => setScope((s) => ({
									...s,
									[key]: e.target.checked
								}))
							}), label]
						}, key))] }),
						/* @__PURE__ */ __mf_1(PrimaryButton, {
							onClick: generate,
							children: "Generate"
						})
					]
				}) : null,
				phase === "streaming" ? /* @__PURE__ */ __mf_2("div", {
					className: "space-y-3 text-sm",
					children: [
						/* @__PURE__ */ __mf_1("p", {
							className: "m-0 font-medium text-cyan-700",
							children: "Generating..."
						}),
						/* @__PURE__ */ __mf_1("p", {
							className: "m-0 whitespace-pre-wrap leading-6",
							children: streamText
						}),
						streamText ? /* @__PURE__ */ __mf_2("div", {
							className: "rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 font-mono text-[12px] text-indigo-900",
							children: [
								"[Provisional Citation]",
								/* @__PURE__ */ __mf_1("br", {}),
								"Tender.pdf Page 22"
							]
						}) : null,
						/* @__PURE__ */ __mf_1("p", {
							className: "m-0 text-xs text-aura-muted",
							children: "Verifying Evidence..."
						})
					]
				}) : null,
				phase === "verified" ? /* @__PURE__ */ __mf_2("div", {
					className: "space-y-3 text-sm",
					children: [
						/* @__PURE__ */ __mf_1("p", {
							className: "m-0 text-base font-semibold text-emerald-700",
							children: "✅ VERIFIED"
						}),
						/* @__PURE__ */ __mf_1(EvidenceGradeBadge, { grade: "A" }),
						/* @__PURE__ */ __mf_2("dl", {
							className: "m-0 grid gap-2",
							children: [
								/* @__PURE__ */ __mf_2("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ __mf_1("dt", {
										className: "text-aura-muted",
										children: "Completeness Score"
									}), /* @__PURE__ */ __mf_1("dd", {
										className: "m-0 font-semibold",
										children: "95%"
									})]
								}),
								/* @__PURE__ */ __mf_2("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ __mf_1("dt", {
										className: "text-aura-muted",
										children: "Supported Claims"
									}), /* @__PURE__ */ __mf_1("dd", {
										className: "m-0 font-semibold",
										children: "18"
									})]
								}),
								/* @__PURE__ */ __mf_2("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ __mf_1("dt", {
										className: "text-aura-muted",
										children: "Missing Requirement"
									}), /* @__PURE__ */ __mf_1("dd", {
										className: "m-0 font-semibold",
										children: "1"
									})]
								})
							]
						}),
						/* @__PURE__ */ __mf_2("div", {
							className: "flex flex-wrap gap-2 pt-2",
							children: [/* @__PURE__ */ __mf_1(PrimaryButton, {
								onClick: () => {
									onInsert("AI draft inserted into section.");
									onClose();
								},
								children: "Insert As Draft"
							}), /* @__PURE__ */ __mf_1(SecondaryButton, {
								onClick: onClose,
								children: "Discard"
							})]
						})
					]
				}) : null,
				phase === "quota" ? /* @__PURE__ */ __mf_2("div", {
					className: "space-y-3 text-sm",
					children: [
						/* @__PURE__ */ __mf_1("p", {
							className: "m-0 font-semibold text-amber-800",
							children: "⚠ AI Credits Exhausted"
						}),
						/* @__PURE__ */ __mf_1("p", {
							className: "m-0 text-aura-muted",
							children: "Generation is paused."
						}),
						/* @__PURE__ */ __mf_1("p", {
							className: "m-0 text-aura-muted",
							children: "Automatic resume available."
						}),
						/* @__PURE__ */ __mf_1(PrimaryButton, {
							onClick: () => onInsert("Upgrade plan opened (mock)."),
							children: "Upgrade Plan"
						})
					]
				}) : null
			]
		})]
	})] });
}
// src/pages/SectionWorkspacePage.tsx
function SectionWorkspacePage() {
	const { slug = "demo", sectionId = "" } = __mf_121();
	const [params] = __mf_127();
	const mode = params.get("mode") === "review" ? "review" : "draft";
	const section = getSection(sectionId);
	const [message, setMessage] = __mf_40(null);
	const [askAiOpen, setAskAiOpen] = __mf_40(false);
	const [conflictOpen, setConflictOpen] = __mf_40(false);
	const [reviewDecision, setReviewDecision] = __mf_40("");
	const [reviewComment, setReviewComment] = __mf_40("");
	const [comments, setComments] = __mf_40(section?.comments ?? []);
	const openComments = __mf_36(() => comments.filter((c) => c.status === "open"), [comments]);
	if (!section) return /* @__PURE__ */ __mf_1("div", {
		className: "rounded-xl border border-aura-border bg-white p-8 text-center text-sm text-aura-muted",
		children: "Section not found."
	});
	return /* @__PURE__ */ __mf_2("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ __mf_2("div", {
				className: "rounded-xl border border-aura-border bg-white shadow-sm dark:bg-aura-surface",
				children: [/* @__PURE__ */ __mf_2("div", {
					className: "border-b border-aura-border px-4 py-3 text-sm text-aura-muted",
					children: [
						/* @__PURE__ */ __mf_1(__mf_9, {
							to: `/t/${slug}/drafting`,
							className: "text-aura-primary no-underline",
							children: "Tender"
						}),
						/* @__PURE__ */ __mf_2("span", { children: [
							" > ",
							section.deliverableName,
							" > "
						] }),
						/* @__PURE__ */ __mf_1("span", {
							className: "font-medium text-aura-text",
							children: section.sectionName
						})
					]
				}), /* @__PURE__ */ __mf_2("div", {
					className: "flex flex-wrap items-center gap-3 px-4 py-3",
					children: [
						/* @__PURE__ */ __mf_1(EvidenceGradeBadge, { grade: section.grade }),
						/* @__PURE__ */ __mf_2("label", {
							className: "text-sm text-aura-muted",
							children: [
								"Version",
								" ",
								/* @__PURE__ */ __mf_2("select", {
									className: "ml-1 rounded-md border border-aura-border px-2 py-1 text-sm text-aura-text",
									children: [/* @__PURE__ */ __mf_2("option", { children: ["v", section.version] }), /* @__PURE__ */ __mf_2("option", { children: ["v", section.latestVersion] })]
								})
							]
						}),
						/* @__PURE__ */ __mf_2("span", {
							className: "text-sm text-aura-muted",
							children: [
								"SLA ",
								section.slaDays,
								" Days"
							]
						}),
						/* @__PURE__ */ __mf_2("span", {
							className: "text-sm text-aura-muted",
							children: ["Role: ", section.role]
						}),
						/* @__PURE__ */ __mf_2("span", {
							className: "text-sm font-medium text-aura-text",
							children: [
								"Required Facts ",
								section.requiredFactsComplete,
								"/",
								section.requiredFactsTotal,
								" Complete"
							]
						}),
						/* @__PURE__ */ __mf_2("div", {
							className: "ml-auto flex gap-2",
							children: [/* @__PURE__ */ __mf_1(__mf_9, {
								to: `?mode=draft`,
								className: `rounded-full px-3 py-1 text-xs font-medium no-underline ${mode === "draft" ? "bg-aura-primary-soft text-aura-primary" : "text-aura-muted"}`,
								children: "Draft"
							}), /* @__PURE__ */ __mf_1(__mf_9, {
								to: `?mode=review`,
								className: `rounded-full px-3 py-1 text-xs font-medium no-underline ${mode === "review" ? "bg-aura-primary-soft text-aura-primary" : "text-aura-muted"}`,
								children: "Review"
							})]
						})
					]
				})]
			}),
			message ? /* @__PURE__ */ __mf_1(MessageBanner, {
				tone: "info",
				children: message
			}) : null,
			mode === "review" ? /* @__PURE__ */ __mf_2("div", {
				className: "rounded-xl border border-aura-border bg-white p-4 shadow-sm dark:bg-aura-surface",
				children: [/* @__PURE__ */ __mf_1(EvidenceGradeBadge, { grade: section.grade }), /* @__PURE__ */ __mf_2("div", {
					className: "mt-3 grid gap-2 text-sm sm:grid-cols-3",
					children: [
						/* @__PURE__ */ __mf_2("p", {
							className: "m-0",
							children: [
								"Completeness ",
								section.completeness,
								"%"
							]
						}),
						/* @__PURE__ */ __mf_2("p", {
							className: "m-0",
							children: ["Unsupported Claims: ", section.unsupportedCount]
						}),
						/* @__PURE__ */ __mf_2("p", {
							className: "m-0",
							children: ["Open Gaps: ", section.openGaps]
						})
					]
				})]
			}) : null,
			/* @__PURE__ */ __mf_2("div", {
				className: "grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)_360px]",
				children: [
					/* @__PURE__ */ __mf_2("aside", {
						className: "rounded-xl border border-aura-border bg-white p-3 shadow-sm dark:bg-aura-surface",
						children: [
							/* @__PURE__ */ __mf_1("h2", {
								className: "m-0 text-sm font-semibold",
								children: "Sources"
							}),
							/* @__PURE__ */ __mf_1("input", {
								type: "search",
								placeholder: "Search Source",
								className: "mt-3 w-full rounded-md border border-aura-border px-2.5 py-2 text-sm",
								"aria-label": "Search Source"
							}),
							/* @__PURE__ */ __mf_1("ul", {
								className: "mt-3 m-0 space-y-3 p-0 list-none",
								children: section.sources.map((source) => /* @__PURE__ */ __mf_2("li", {
									className: "rounded-lg border border-aura-border p-3",
									children: [
										/* @__PURE__ */ __mf_1("p", {
											className: "m-0 text-sm font-medium",
											children: source.name
										}),
										/* @__PURE__ */ __mf_2("p", {
											className: "mt-1 text-xs text-aura-muted",
											children: ["Page ", source.page]
										}),
										/* @__PURE__ */ __mf_1("div", {
											className: "mt-2",
											children: /* @__PURE__ */ __mf_1(EvidenceGradeBadge, { grade: source.confidence })
										}),
										/* @__PURE__ */ __mf_1("p", {
											className: "mt-2 rounded bg-indigo-50 px-2 py-1 font-mono text-[12px] text-indigo-900",
											children: source.quote
										}),
										/* @__PURE__ */ __mf_2("p", {
											className: "mt-2 text-xs text-aura-muted",
											children: ["Why selected: ", source.whySelected]
										})
									]
								}, source.id))
							})
						]
					}),
					/* @__PURE__ */ __mf_2("main", {
						className: "rounded-xl border border-aura-border bg-white p-4 shadow-sm dark:bg-aura-surface",
						children: [
							mode === "draft" ? /* @__PURE__ */ __mf_1("div", {
								className: "mb-3 flex flex-wrap gap-1 border-b border-aura-border pb-3 text-xs text-aura-muted",
								children: [
									"B",
									"I",
									"H1",
									"H2",
									"Cite",
									"List"
								].map((tool) => /* @__PURE__ */ __mf_1("button", {
									type: "button",
									className: "cursor-pointer rounded border border-aura-border px-2 py-1 hover:bg-aura-hover",
									children: tool
								}, tool))
							}) : null,
							/* @__PURE__ */ __mf_2("article", {
								className: `space-y-4 text-sm leading-6 text-aura-text ${mode === "review" ? "select-text" : ""}`,
								style: {
									fontFamily: "Inter, sans-serif",
									fontSize: 14
								},
								children: [
									/* @__PURE__ */ __mf_1("h3", {
										className: "m-0 text-xl font-semibold",
										children: "Our implementation approach"
									}),
									/* @__PURE__ */ __mf_2("p", {
										className: "m-0",
										children: [
											"The proposed implementation approach follows a phased delivery model covering discovery, build and transition.",
											" ",
											/* @__PURE__ */ __mf_1("span", {
												className: "rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[12px] text-indigo-800",
												children: "[1]"
											})
										]
									}),
									/* @__PURE__ */ __mf_2("div", {
										className: "rounded-lg border border-amber-300 bg-amber-50 px-3 py-3 text-amber-950",
										children: [
											/* @__PURE__ */ __mf_1("p", {
												className: "m-0 font-medium",
												children: section.unsupportedClaims[0]?.text
											}),
											/* @__PURE__ */ __mf_1("p", {
												className: "mt-2 m-0 text-xs",
												children: "⚠ No supporting evidence found"
											}),
											/* @__PURE__ */ __mf_2("div", {
												className: "mt-3 flex flex-wrap gap-2",
												children: [
													/* @__PURE__ */ __mf_1(SecondaryButton, {
														onClick: () => setMessage("Citation picker opened (mock)."),
														children: "Add Citation"
													}),
													/* @__PURE__ */ __mf_1(SecondaryButton, {
														onClick: () => setMessage("Statement removed (mock)."),
														children: "Remove Statement"
													}),
													/* @__PURE__ */ __mf_1(SecondaryButton, {
														onClick: () => setMessage("Risk accepted for unsupported claim."),
														children: "Accept Risk"
													})
												]
											})
										]
									}),
									/* @__PURE__ */ __mf_2("div", {
										className: "rounded-lg border border-dashed border-red-400 bg-red-50/60 px-3 py-3 text-red-900",
										children: [
											/* @__PURE__ */ __mf_1("p", {
												className: "m-0 text-xs font-semibold uppercase tracking-wide",
												children: "Missing Information"
											}),
											/* @__PURE__ */ __mf_1("p", {
												className: "mt-1 m-0 font-medium",
												children: section.gaps[0]?.title
											}),
											/* @__PURE__ */ __mf_1("p", {
												className: "mt-1 m-0 text-xs",
												children: section.gaps[0]?.requirement
											}),
											/* @__PURE__ */ __mf_2("div", {
												className: "mt-3 flex flex-wrap gap-2",
												children: [/* @__PURE__ */ __mf_1(SecondaryButton, {
													onClick: () => setMessage("Information requested (mock)."),
													children: "Request Information"
												}), /* @__PURE__ */ __mf_1(SecondaryButton, {
													onClick: () => setMessage("Gap ignored for now."),
													children: "Ignore For Now"
												})]
											})
										]
									}),
									/* @__PURE__ */ __mf_1("p", {
										className: "m-0 rounded bg-yellow-100 px-2 py-1",
										children: "⚠ Unsupported Claim — capability statement needs evidence before final approval."
									})
								]
							}),
							mode === "draft" ? /* @__PURE__ */ __mf_2("div", {
								className: "mt-5 flex flex-wrap gap-2 border-t border-aura-border pt-4",
								children: [
									/* @__PURE__ */ __mf_1(PrimaryButton, {
										onClick: () => setMessage("Draft saved."),
										children: "Save Draft"
									}),
									/* @__PURE__ */ __mf_1(SecondaryButton, {
										onClick: () => setAskAiOpen(true),
										children: "Ask AI"
									}),
									/* @__PURE__ */ __mf_1(SecondaryButton, {
										onClick: () => setMessage("Regeneration queued."),
										children: "Regenerate"
									}),
									/* @__PURE__ */ __mf_1(PrimaryButton, {
										onClick: () => setMessage("Submitted for review."),
										children: "Submit For Review"
									}),
									/* @__PURE__ */ __mf_1(SecondaryButton, {
										onClick: () => setConflictOpen(true),
										children: "Simulate Version Conflict"
									})
								]
							}) : /* @__PURE__ */ __mf_2("div", {
								className: "mt-5 space-y-3 border-t border-aura-border pt-4",
								children: [
									/* @__PURE__ */ __mf_1("h3", {
										className: "m-0 text-sm font-semibold",
										children: "Review Decision"
									}),
									[
										"Approve",
										"Return To Draft",
										"Accept Assumption"
									].map((option) => /* @__PURE__ */ __mf_2("label", {
										className: "flex items-center gap-2 text-sm",
										children: [/* @__PURE__ */ __mf_1("input", {
											type: "radio",
											name: "review-decision",
											checked: reviewDecision === option,
											onChange: () => setReviewDecision(option)
										}), option]
									}, option)),
									/* @__PURE__ */ __mf_2("label", {
										className: "block text-xs font-medium text-aura-muted",
										children: ["Comment", /* @__PURE__ */ __mf_1("textarea", {
											value: reviewComment,
											onChange: (e) => setReviewComment(e.target.value),
											className: "mt-1 w-full rounded-md border border-aura-border px-2.5 py-2 text-sm",
											rows: 3
										})]
									}),
									/* @__PURE__ */ __mf_1(PrimaryButton, {
										onClick: () => {
											if (!reviewDecision) {
												setMessage("Select a review decision.");
												return;
											}
											setMessage(`Review decision submitted: ${reviewDecision}`);
										},
										children: "Submit Decision"
									})
								]
							})
						]
					}),
					/* @__PURE__ */ __mf_2("aside", {
						className: "rounded-xl border border-aura-border bg-white p-3 shadow-sm dark:bg-aura-surface",
						children: [
							/* @__PURE__ */ __mf_2("h2", {
								className: "m-0 text-sm font-semibold text-purple-700",
								children: [
									"Open Comments (",
									openComments.length,
									")"
								]
							}),
							/* @__PURE__ */ __mf_1("ul", {
								className: "mt-3 m-0 space-y-3 p-0 list-none",
								children: openComments.map((comment) => /* @__PURE__ */ __mf_2("li", {
									className: "rounded-lg border border-purple-200 bg-purple-50/50 p-3",
									children: [
										/* @__PURE__ */ __mf_1("p", {
											className: "m-0 text-sm font-semibold text-purple-900",
											children: comment.author
										}),
										/* @__PURE__ */ __mf_1("p", {
											className: "mt-1 m-0 text-[13px] text-aura-text",
											children: comment.body
										}),
										/* @__PURE__ */ __mf_2("div", {
											className: "mt-2 flex gap-2",
											children: [/* @__PURE__ */ __mf_1(SecondaryButton, {
												onClick: () => setComments((prev) => prev.map((c) => c.id === comment.id ? {
													...c,
													status: "resolved"
												} : c)),
												children: "Resolve"
											}), /* @__PURE__ */ __mf_1(SecondaryButton, {
												onClick: () => setMessage(`Reply started for ${comment.author}.`),
												children: "Reply"
											})]
										})
									]
								}, comment.id))
							}),
							/* @__PURE__ */ __mf_1("h3", {
								className: "mb-0 mt-4 text-sm font-semibold",
								children: "Resolved Issues"
							}),
							/* @__PURE__ */ __mf_1("ul", {
								className: "mt-2 m-0 space-y-2 p-0 list-none text-[13px] text-aura-muted",
								children: comments.filter((c) => c.status === "resolved").map((comment) => /* @__PURE__ */ __mf_2("li", { children: [
									comment.author,
									": ",
									comment.body
								] }, comment.id))
							})
						]
					})
				]
			}),
			conflictOpen && mode === "draft" ? /* @__PURE__ */ __mf_1("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4",
				children: /* @__PURE__ */ __mf_2("div", {
					className: "w-full max-w-md rounded-xl border border-aura-border bg-white p-5 shadow-xl dark:bg-aura-surface",
					role: "dialog",
					"aria-labelledby": "version-conflict-title",
					children: [
						/* @__PURE__ */ __mf_1("h2", {
							id: "version-conflict-title",
							className: "m-0 text-lg font-semibold",
							children: "Version Conflict"
						}),
						/* @__PURE__ */ __mf_1("p", {
							className: "mt-2 text-sm text-aura-muted",
							children: "A newer version exists."
						}),
						/* @__PURE__ */ __mf_2("p", {
							className: "mt-3 text-sm",
							children: ["Your Version : ", /* @__PURE__ */ __mf_2("strong", { children: ["v", section.version] })]
						}),
						/* @__PURE__ */ __mf_2("p", {
							className: "mt-1 text-sm",
							children: ["Latest Version : ", /* @__PURE__ */ __mf_2("strong", { children: ["v", section.latestVersion] })]
						}),
						/* @__PURE__ */ __mf_2("div", {
							className: "mt-4 flex flex-wrap gap-2",
							children: [
								/* @__PURE__ */ __mf_1(SecondaryButton, {
									onClick: () => setMessage("Diff viewer opened (mock)."),
									children: "View Diff"
								}),
								/* @__PURE__ */ __mf_1(SecondaryButton, {
									onClick: () => {
										setConflictOpen(false);
										setMessage("Changes merged into latest version.");
									},
									children: "Merge Changes"
								}),
								/* @__PURE__ */ __mf_1(PrimaryButton, {
									onClick: () => {
										setConflictOpen(false);
										setMessage("Local draft discarded.");
									},
									children: "Discard Mine"
								})
							]
						})
					]
				})
			}) : null,
			/* @__PURE__ */ __mf_1(AskAiDrawer, {
				open: askAiOpen,
				onClose: () => setAskAiOpen(false),
				onInsert: (text) => setMessage(text)
			})
		]
	});
}
// src/App.tsx
function DraftingRoutes({ userLabel, onLogout }) {
	return /* @__PURE__ */ __mf_1(__mf_21, { children: /* @__PURE__ */ __mf_2(__mf_18, {
		element: /* @__PURE__ */ __mf_1(AppShellLayout, {
			userLabel,
			onLogout
		}),
		children: [
			/* @__PURE__ */ __mf_1(__mf_18, {
				index: true,
				element: /* @__PURE__ */ __mf_1(DraftingHomePage, {})
			}),
			/* @__PURE__ */ __mf_1(__mf_18, {
				path: "sections/:sectionId",
				element: /* @__PURE__ */ __mf_1(SectionWorkspacePage, {})
			}),
			/* @__PURE__ */ __mf_1(__mf_18, {
				path: "approve/:deliverableId",
				element: /* @__PURE__ */ __mf_1(ApproveSignPage, {})
			}),
			/* @__PURE__ */ __mf_1(__mf_18, {
				path: "generate/:jobId",
				element: /* @__PURE__ */ __mf_1(GenerationDashboardPage, {})
			})
		]
	}) });
}
function App(props) {
	if (__mf_110()) return /* @__PURE__ */ __mf_1(DraftingRoutes, { ...props });
	return /* @__PURE__ */ __mf_1(__mf_3, { children: /* @__PURE__ */ __mf_2(__mf_21, { children: [
		/* @__PURE__ */ __mf_1(__mf_18, {
			path: "/t/:slug/drafting/*",
			element: /* @__PURE__ */ __mf_1(DraftingRoutes, { ...props })
		}),
		/* @__PURE__ */ __mf_1(__mf_18, {
			path: "/",
			element: /* @__PURE__ */ __mf_1(__mf_14, {
				to: "/t/demo/drafting",
				replace: true
			})
		}),
		/* @__PURE__ */ __mf_1(__mf_18, {
			path: "*",
			element: /* @__PURE__ */ __mf_1(__mf_14, {
				to: "/t/demo/drafting",
				replace: true
			})
		})
	] }) });
}
export { applyAppTheme as n, readStoredAppTheme as r, App as t };
