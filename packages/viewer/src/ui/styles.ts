/**
 * Shadow DOM styles. Every visual decision reads a --pv-* custom property so
 * the viewer can be rebranded from the host page without touching this file.
 */
export const STYLES = /* css */ `
:host {
  --_accent: var(--pv-accent, #4f46e5);
  --_accent-2: var(--pv-accent-2, #06b6d4);
  --_accent-contrast: var(--pv-accent-contrast, #ffffff);
  --_surface: var(--pv-surface, rgba(255, 255, 255, 0.72));
  --_surface-hover: var(--pv-surface-hover, rgba(255, 255, 255, 0.95));
  --_surface-fg: var(--pv-surface-foreground, #0b0d14);
  --_muted: var(--pv-muted, #555c6b);
  --_border: var(--pv-border, rgba(16, 20, 40, 0.12));
  --_focus: var(--pv-focus-ring, #2563eb);
  --_radius: var(--pv-radius, 16px);
  --_control-radius: var(--pv-control-radius, 999px);
  --_swatch-size: var(--pv-swatch-size, 28px);
  --_hotspot-size: var(--pv-hotspot-size, 26px);
  --_blur: var(--pv-blur, 18px);
  --_shadow: var(--pv-shadow, 0 1px 0 rgba(255, 255, 255, 0.35) inset, 0 10px 30px -10px rgba(10, 12, 30, 0.35));
  display: block;
  position: relative;
  width: 100%;
  aspect-ratio: var(--pv-aspect-ratio, 4 / 3);
  min-height: 240px;
  overflow: hidden;
  border-radius: var(--_radius);
  background: var(--pv-background, transparent);
  color: var(--_surface-fg);
  font-family: var(--pv-font-family, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif);
  font-size: 14px;
  line-height: 1.4;
  contain: layout paint;
  -webkit-tap-highlight-color: transparent;
}
:host([hidden]) { display: none; }
:host(:fullscreen) {
  border-radius: 0;
  background: var(--pv-fullscreen-background, #f8fafc);
}

* { box-sizing: border-box; }
[hidden] { display: none !important; }

.glass {
  background: var(--_surface);
  -webkit-backdrop-filter: blur(var(--_blur)) saturate(1.6);
  backdrop-filter: blur(var(--_blur)) saturate(1.6);
  border: 1px solid var(--_border);
  box-shadow: var(--_shadow);
}

.stage { position: absolute; inset: 0; }
.canvas-host { position: absolute; inset: 0; outline: none; }
.canvas-host canvas { display: block; width: 100%; height: 100%; touch-action: none; cursor: grab; }
.canvas-host canvas:active { cursor: grabbing; }
.canvas-host:focus-visible { box-shadow: inset 0 0 0 2px var(--_focus); border-radius: var(--_radius); }

.poster, .placeholder {
  position: absolute; inset: 0; width: 100%; height: 100%;
  transition: opacity 500ms ease, filter 500ms ease;
  pointer-events: none;
}
.poster { object-fit: contain; }
:host([data-state="loading"]) .poster { filter: saturate(0.85); }
.placeholder {
  display: grid; place-items: center;
  background: var(--pv-placeholder-background, #f3f4f6);
  color: var(--_muted);
  overflow: hidden;
}
.placeholder::after {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(100deg, transparent 30%, color-mix(in srgb, var(--_surface-fg) 6%, transparent) 50%, transparent 70%);
  transform: translateX(-100%);
  animation: shimmer 1.8s ease-in-out infinite;
}
.placeholder svg { width: 44px; height: 44px; opacity: 0.45; }
:host([data-state="ready"]) .poster,
:host([data-state="ready"]) .placeholder { opacity: 0; }

.progress {
  position: absolute; left: 50%; bottom: 16px; width: min(180px, 50%); height: 3px;
  transform: translateX(-50%);
  border-radius: 999px; overflow: hidden;
  background: color-mix(in srgb, var(--_surface-fg) 10%, transparent);
  opacity: 0; transition: opacity 250ms ease;
}
.progress .bar {
  height: 100%; width: 100%; border-radius: inherit;
  background: linear-gradient(90deg, var(--_accent), var(--_accent-2));
  box-shadow: 0 0 12px var(--_accent-2);
  transform-origin: left; transform: scaleX(var(--progress, 0.05));
  transition: transform 200ms ease;
}
:host([data-state="loading"]) .progress { opacity: 1; }

button {
  font: inherit; color: inherit; cursor: pointer;
  border: 0; background: none; padding: 0; margin: 0;
}
button:focus-visible { outline: 2px solid var(--_focus); outline-offset: 2px; }

.pill-button {
  display: inline-flex; align-items: center; gap: 8px;
  min-height: 44px; padding: 0 20px;
  border-radius: var(--_control-radius);
  background: linear-gradient(180deg, color-mix(in srgb, var(--_accent) 85%, white), var(--_accent));
  color: var(--_accent-contrast);
  font-weight: 600; letter-spacing: -0.01em;
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.3) inset, 0 10px 28px -10px var(--_accent);
  transition: transform 150ms ease;
}
.pill-button:hover { transform: translateY(-1px); }
.pill-button svg { width: 18px; height: 18px; }

.center {
  position: absolute; inset: 0; display: grid; place-items: center; padding: 16px; text-align: center;
}
.message {
  max-width: 320px; padding: 20px 22px; border-radius: calc(var(--_radius) - 2px);
  display: grid; gap: 10px; justify-items: center;
}
.message p { margin: 0; }
.message .title { font-weight: 600; letter-spacing: -0.01em; }
.message .detail { color: var(--_muted); font-size: 13px; }

.toolbar {
  position: absolute; top: 12px; right: 12px; display: flex; gap: 8px;
}
.icon-button {
  display: grid; place-items: center;
  width: 44px; height: 44px; border-radius: var(--_control-radius);
  color: var(--_surface-fg);
  transition: background-color 150ms ease, transform 150ms ease;
}
.icon-button:hover { background: var(--_surface-hover); transform: translateY(-1px); }
.icon-button svg { width: 19px; height: 19px; }

/* Swatches */
.swatches {
  position: absolute; display: flex; gap: 4px; padding: 5px;
  max-width: calc(100% - 24px); max-height: calc(100% - 24px);
  overflow: auto; scrollbar-width: none;
  border-radius: var(--_control-radius);
}
.swatches::-webkit-scrollbar { display: none; }
.swatches[data-position="bottom"] { bottom: 14px; left: 50%; transform: translateX(-50%); }
.swatches[data-position="top"] { top: 14px; left: 50%; transform: translateX(-50%); }
.swatches[data-position="left"], .swatches[data-position="right"] {
  top: 50%; transform: translateY(-50%); flex-direction: column;
}
.swatches[data-position="left"] { left: 14px; }
.swatches[data-position="right"] { right: 14px; }
:host([data-state="ready"]) .swatches { animation: rise 400ms cubic-bezier(0.2, 0.8, 0.2, 1); }

.swatch {
  display: inline-flex; align-items: center; gap: 8px; flex: none;
  min-height: 44px; min-width: 44px; padding: 8px; justify-content: center;
  border-radius: var(--_control-radius);
  transition: background-color 150ms ease;
}
.swatch:hover { background: color-mix(in srgb, var(--_surface-fg) 7%, transparent); }
.swatch .chip {
  width: var(--_swatch-size); height: var(--_swatch-size); flex: none;
  border-radius: 50%;
  background: var(--swatch, transparent) center / cover;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.14), inset 0 1px 1px rgba(255, 255, 255, 0.35);
  transition: box-shadow 200ms ease, transform 200ms ease;
}
.swatches[data-shape="square"] .chip { border-radius: 7px; }
.swatches[data-shape="pill"] .chip { width: calc(var(--_swatch-size) * 1.6); border-radius: 999px; }
.swatch .label { padding-right: 6px; white-space: nowrap; font-weight: 500; font-size: 13px; letter-spacing: -0.01em; }
.swatch[aria-checked="true"] .chip {
  transform: scale(0.86);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--_surface) 100%, transparent), 0 0 0 5px var(--_accent), 0 0 16px 2px color-mix(in srgb, var(--_accent) 45%, transparent);
}
.swatch[aria-checked="true"] { background: color-mix(in srgb, var(--_accent) 10%, transparent); }
.swatch.text-only { padding: 8px 14px; }
.swatch.text-only[aria-checked="true"] { box-shadow: inset 0 0 0 1.5px var(--_accent); }

/* Hotspots */
.hotspots { position: absolute; inset: 0; pointer-events: none; }
.hotspot {
  position: absolute; left: 0; top: 0;
  transition: opacity 250ms ease;
  will-change: transform;
}
.hotspot[data-facing="false"] { opacity: 0.3; }
.hotspot-button {
  pointer-events: auto;
  position: relative;
  width: var(--_hotspot-size); height: var(--_hotspot-size);
  margin: calc(var(--_hotspot-size) / -2) 0 0 calc(var(--_hotspot-size) / -2);
  border-radius: 50%;
  background: var(--pv-hotspot-background, #ffffff); color: var(--pv-hotspot-foreground, #0b0d14);
  border: 1.5px solid var(--pv-hotspot-border, var(--_accent));
  box-shadow: 0 6px 18px -6px rgba(10, 12, 30, 0.5);
  font-size: 11px; font-weight: 700; font-variant-numeric: tabular-nums;
  display: grid; place-items: center;
  transition: transform 200ms ease, background-color 200ms ease, color 200ms ease;
}
.hotspot-button:hover { transform: scale(1.12); }
/* Radar ping draws the eye to interactive points; disabled for reduced motion below. */
.hotspot-button::before {
  content: ""; position: absolute; inset: -2px; border-radius: 50%;
  border: 1.5px solid var(--_accent);
  animation: ping 2.4s cubic-bezier(0, 0, 0.2, 1) infinite;
  pointer-events: none;
}
.hotspot[data-facing="false"] .hotspot-button::before { animation: none; opacity: 0; }
/* Bigger hit area than the visible dot for touch. */
.hotspot-button::after { content: ""; position: absolute; inset: -9px; }
.hotspot-button[aria-expanded="true"] {
  background: var(--_accent); color: var(--_accent-contrast); border-color: transparent;
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--_accent) 25%, transparent), 0 8px 22px -6px var(--_accent);
}
.hotspot-label {
  position: absolute; left: calc(var(--_hotspot-size) / 2 + 10px); top: 0;
  transform: translate(-4px, -50%);
  width: max-content; max-width: min(240px, 60vw);
  padding: 9px 13px; border-radius: 12px;
  opacity: 0; visibility: hidden;
  transition: opacity 180ms ease, transform 180ms ease, visibility 180ms;
  pointer-events: auto;
}
.hotspot[data-flip="true"] .hotspot-label {
  left: auto; right: calc(var(--_hotspot-size) / 2 + 10px); transform: translate(4px, -50%);
}
.hotspot-label strong { display: block; font-weight: 600; font-size: 13px; letter-spacing: -0.01em; }
.hotspot-label span { display: block; margin-top: 3px; color: var(--_muted); font-size: 12.5px; line-height: 1.45; }
.hotspot:hover .hotspot-label,
.hotspot:focus-within .hotspot-label,
.hotspot[data-open="true"] .hotspot-label { opacity: 1; visibility: visible; transform: translate(0, -50%); }
.hotspot:not([data-open="true"]) .hotspot-label span { display: none; }

.sr-only {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}

@keyframes rise { from { opacity: 0; translate: 0 8px; } to { opacity: 1; translate: 0 0; } }
@keyframes shimmer { to { transform: translateX(100%); } }
@keyframes ping { 0% { transform: scale(1); opacity: 0.7; } 80%, 100% { transform: scale(1.9); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; animation: none !important; }
}
`;
