// One demo window per page, for the native demo app: each of
// controls.html, finder.html, panel.html, appearance.html, about.html,
// sharing.html, alerts.html and editor.html holds one .osm-page-window
// naming its window in data-window. hostWindow sends the window's gestures to the
// native shell (the "osmium" message handler OsmiumWindowHost
// registers); in a browser tab the window fills the tab. The native
// demo app also listens on a "demo" handler for the Finder's requests
// to open other windows.
import { hostWindow } from "../src/index.js";
import type { HostedWindow } from "../src/index.js";
import { registerDemoSprites } from "./icons.js";
import { registerPatterns } from "./patterns.js";
import { windowSpec } from "./windows.js";

const win = document.querySelector<HTMLElement>(".osm-page-window");
const spec = windowSpec(win?.dataset.window ?? "");
if (!win || !spec) throw new Error("page has no known .osm-page-window");
registerDemoSprites();
registerPatterns();
if (spec.info) win.classList.add("osm-info");

const content = win.querySelector<HTMLElement>(":scope > .osm-content");
if (!content) throw new Error("page window has no .osm-content");
type DemoHandler = { postMessage(m: unknown): void };
const demoApp = (window as {
  webkit?: { messageHandlers?: { demo?: DemoHandler } };
}).webkit?.messageHandlers?.demo;

let hosted: HostedWindow | undefined;
const built = spec.build(content, {
  close: () => hosted?.close(),
  // The page is the window, so keys only arrive while it is active.
  isActive: () => true,
  balloons: "hover",
  window: () => hosted?.window,
  ...(demoApp ? { open: (id: string) => demoApp.postMessage({ op: "open", id }) }
              : {}),
});
const minus1 = (s: { w: number; h: number }) => ({ w: s.w - 1, h: s.h - 1 });
const confirmClose = built.confirmClose;
hosted = hostWindow(win, {
  title: spec.title,
  ...(confirmClose ? { beforeClose: () => confirmClose() } : {}),
  ...(spec.zoom ? { zoom: { standard: spec.standard ?? spec.size } } : {}),
  // The in-tab resize bounds the drawn window, without its shadow.
  ...(spec.min ? { grow: { min: minus1(spec.min) } } : {}),
});
built.focus?.();
