// The control gallery: every control in the kit, live beside its markup
// and the call that wires it. Built as demo/gallery.html (see
// demo/build.mjs); the demo's Help menu opens it.
import {
  MENU_SEPARATOR, attachBalloon, attachScrollbar, centerText,
  installOsmium, mountChasingArrows, mountList, mountListView,
  mountMenuBar, mountPopup, mountTabs, mountTextArea, mountTextView,
  pushButton, showAlert, showContextMenu, trackHighlight, trackPress,
} from "../src/index.js";
import type { ListViewSort, OsmiumListView } from "../src/index.js";
import {
  button, checkbox, el, group, indeterminate, progress, slider,
} from "./dom.js";
import { registerDemoSprites, sprite } from "./icons.js";

registerDemoSprites();
void installOsmium().catch(() => {});

const gallery = document.getElementById("gallery")!;
const index = document.getElementById("gal-index")!;

function status(box: HTMLElement, text: string): HTMLElement {
  const line = el("div", "gal-status");
  line.setAttribute("aria-live", "polite");
  box.append(line);
  return line;
}

/** Append `code` only after the section's DOM is ready. */
interface Section {
  id: string;
  title: string;
  note: string;
  code: string;
  build(box: HTMLElement): void;
}

const section = (s: Section): void => {
  const row = el("section", "gal-row");
  row.id = s.id;
  const info = el("div", "gal-info");
  info.append(el("h2", "", s.title), el("p", "gal-note", s.note));
  const demo = el("div", "gal-demo");
  info.append(demo);
  s.build(demo);
  const pre = el("pre", "gal-code");
  const code = el("code", "", s.code.trim());
  pre.append(code);
  row.append(info, pre);
  gallery.append(row);
  const link = el("a", "", s.title);
  link.href = `#${s.id}`;
  index.append(link);
};

// ---- push buttons ----------------------------------------------------------

section({
  id: "push-buttons",
  title: "Push buttons",
  note: "A plain and a default push button. Releasing outside cancels, " +
    "and the native button underneath keeps keyboard and screen reader use.",
  code: `
<button id="beep" class="osm-button" type="button">Beep</button>
<button id="ok" class="osm-button osm-default" type="button">OK</button>

pushButton(beep, () => console.log("Beep"));
pushButton(ok, () => console.log("OK"));
`,
  build(box) {
    const beep = button("Beep");
    const ok = button("OK", "osm-default");
    const buttons = el("div", "gal-inline");
    buttons.append(beep, ok);
    box.append(buttons);
    const line = status(box, "");
    pushButton(beep, () => { line.textContent = "Beep pressed."; });
    pushButton(ok, () => { line.textContent = "OK pressed."; });
  },
});

// ---- checkboxes ------------------------------------------------------------

section({
  id: "checkboxes",
  title: "Checkboxes",
  note: "The label is the hit area and the native checkbox toggles it. " +
    "trackHighlight adds the pressed look while the pointer is over it.",
  code: `
<label class="osm-checkbox">
  <input type="checkbox" checked> Show warnings
</label>

const box = document.querySelector<HTMLElement>(".osm-checkbox")!;
trackHighlight(box);
`,
  build(box) {
    const label = checkbox("Show warnings", true);
    trackHighlight(label);
    box.append(label);
  },
});

// ---- sliders ---------------------------------------------------------------

section({
  id: "sliders",
  title: "Sliders",
  note: "A native range input on a 125px track with five tick marks, " +
    "100 steps to the pixel.",
  code: `
<div class="osm-slider">
  <input id="level" type="range" min="0" max="100" value="60"
         aria-label="Level">
</div>

level.addEventListener("input", () => {
  console.log(level.value);
});
`,
  build(box) {
    const unit = slider("Level", ["Low", "High"], 60);
    box.append(unit.unit);
    const line = status(box, "Value: 60");
    unit.input.addEventListener("input", () => {
      line.textContent = `Value: ${unit.input.value}`;
    });
  },
});

// ---- pop-up buttons --------------------------------------------------------

section({
  id: "pop-ups",
  title: "Pop-up buttons",
  note: "The button opens a Mac OS 8 pop-up menu; the arrow keys, " +
    "type-select, Return and Escape work while it is open.",
  code: `
<label class="osm-popup-title" for="size">Size:</label>
<button id="size" class="osm-popup" type="button"></button>

mountPopup(size, {
  items: ["Small", "Medium", "Large"],
  selected: 1,
  label: "Size",
  onChange: (i) => console.log(i),
});
`,
  build(box) {
    const row = el("div", "gal-inline");
    const title = el("label", "osm-popup-title", "Size:");
    const pop = el("button", "osm-popup");
    pop.type = "button";
    pop.id = "gal-size";
    title.htmlFor = pop.id;
    row.append(title, pop);
    box.append(row);
    const line = status(box, "");
    mountPopup(pop, {
      items: ["Small", "Medium", "Large"], selected: 1, label: "Size",
      onChange: () => {
        line.textContent = `Chose ${pop.textContent}.`;
      },
    });
  },
});

// ---- menu bar --------------------------------------------------------------

section({
  id: "menu-bar",
  title: "Menu bar",
  note: "A menu bar with pull-down menus, a separator, a dimmed item " +
    "and keyboard equivalents. Copy leaves Command-C to the browser so " +
    "selected text still copies.",
  code: `
mountMenuBar(document.getElementById("menu")!, [
  { title: "File", items: () => [
    { title: "New", key: "N", action: newDocument },
    MENU_SEPARATOR,
    { title: "Close", action: closeDocument },
  ] },
  { title: "Edit", items: () => [
    { title: "Undo", key: "Z" }, // no action: dimmed
    { title: "Copy", key: "C", keyDispatch: "browser", action: copy },
  ] },
]);
`,
  build(box) {
    const host = el("div", "gal-menubar-host");
    host.id = "gal-menu";
    box.append(host);
    const line = status(box, "");
    mountMenuBar(host, [
      { title: "File", items: () => [
        { title: "New", key: "N", action: () => {
          line.textContent = "File > New chosen.";
        } },
        MENU_SEPARATOR,
        { title: "Close", action: () => {
          line.textContent = "File > Close chosen.";
        } },
      ] },
      { title: "Edit", items: () => [
        { title: "Undo", key: "Z" },
        { title: "Copy", key: "C", keyDispatch: "browser", action: () => {
          line.textContent = "Edit > Copy chosen.";
        } },
      ] },
    ]);
  },
});

// ---- contextual menus ------------------------------------------------------

section({
  id: "contextual-menus",
  title: "Contextual menus",
  note: "Right-click, Control-click or focus the box and press the menu " +
    "key (Shift-F10 where a keyboard has no menu key).",
  code: `
box.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  showContextMenu({ x: e.clientX, y: e.clientY }, [
    { title: "Open", action: openItem },
    MENU_SEPARATOR,
    { title: "Copy" }, // dimmed
  ], { label: "Item" });
});
`,
  build(box) {
    const target = el("div", "gal-ctx", "Right-click here");
    target.tabIndex = 0;
    const line = el("div", "gal-status");
    line.setAttribute("aria-live", "polite");
    const menu = (x: number, y: number) => showContextMenu({ x, y }, [
      { title: "Open", action: () => { line.textContent = "Open chosen."; } },
      MENU_SEPARATOR,
      { title: "Copy" },
    ], { label: "Item" });
    target.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      menu(e.clientX, e.clientY);
    });
    target.addEventListener("keydown", (e) => {
      if (e.key !== "ContextMenu" && !(e.shiftKey && e.key === "F10"))
        return;
      e.preventDefault();
      const r = target.getBoundingClientRect();
      menu(r.left + 12, r.bottom);
    });
    box.append(target);
    box.append(line);
  },
});

// ---- list boxes ------------------------------------------------------------

section({
  id: "list-boxes",
  title: "List boxes",
  note: "A scrolling single-selection list with its own scroll bar; " +
    "arrows, Home, End, Page keys and type-select move the selection.",
  code: `
const list = mountList(patterns, { rowHeight: 16, label: "Patterns" });
list.setRows(["Lavender", "Diamonds", "Stripes"].map((name) => {
  const row = document.createElement("div");
  row.textContent = name;
  row.dataset.name = name;
  return row;
}), { keep: 0 });
`,
  build(box) {
    const host = el("div");
    host.style.cssText = "width: 180px; height: 90px";
    box.append(host);
    const line = status(box, "");
    const names = ["Lavender", "Diamonds", "Stripes", "Weave", "Bricks"];
    const list = mountList(host, {
      rowHeight: 16, label: "Patterns",
      onSelect: (i) => { line.textContent = `Selected: ${names[i] ?? "none"}.`; },
    });
    list.setRows(names.map((name) => {
      const row = el("div", "", name);
      row.dataset.name = name;
      return row;
    }), { keep: 0 });
    line.textContent = "Selected: Lavender.";
  },
});

// ---- scroll bars -----------------------------------------------------------

section({
  id: "scroll-bars",
  title: "Scroll bars",
  note: "attachScrollbar puts a vertical bar over the edge of any " +
    "scrolling element; its arrows repeat while held and the thumb drags.",
  code: `
const bar = attachScrollbar(host, view, 16);
bar.update();

// Later, when the content changes size:
bar.update();
`,
  build(box) {
    const host = el("div", "gal-scroll");
    const view = el("div", "gal-scroll-view");
    for (let i = 1; i <= 8; i++) view.append(el("p", "", `Line ${i} of the scrolling view.`));
    host.append(view);
    box.append(host);
    const bar = attachScrollbar(host, view, 16);
    bar.update();
  },
});

// ---- bevel buttons ---------------------------------------------------------

section({
  id: "bevel-buttons",
  title: "Bevel buttons",
  note: "A 40 x 40 bevel with a 32 x 32 icon and a Geneva 9 caption. " +
    "osm-selected shows it pushed in.",
  code: `
<button class="osm-bevel" type="button" aria-pressed="false"
        style="--osm-icon: var(--osm-sprite-pane-picture)"></button>
<span class="osm-bevel-caption">Picture</span>

trackPress(button, () => {
  const on = button.classList.toggle("osm-selected");
  button.setAttribute("aria-pressed", String(on));
});
`,
  build(box) {
    const unit = el("div", "gal-bevel-unit");
    const btn = el("button", "osm-bevel");
    btn.type = "button";
    btn.setAttribute("aria-pressed", "false");
    btn.style.setProperty("--osm-icon", sprite("pane-picture"));
    const cap = el("span", "osm-bevel-caption", "Picture");
    unit.append(btn, cap);
    centerText(cap, true);
    trackPress(btn, () => {
      const on = btn.classList.toggle("osm-selected");
      btn.setAttribute("aria-pressed", String(on));
    });
    box.append(unit);
  },
});

// ---- group boxes -----------------------------------------------------------

section({
  id: "group-boxes",
  title: "Group boxes",
  note: "An engraved frame with its title on the top line; " +
    "role=\"group\" and aria-label name it for assistive technology.",
  code: `
<div class="osm-group" role="group" aria-label="Options">
  <div class="osm-group-title">Options</div>
  <div class="osm-system">Inside the group box.</div>
</div>
`,
  build(box) {
    const g = group("Options", "gal-group");
    g.append(el("div", "osm-system", "Inside the group box."));
    box.append(g);
  },
});

// ---- tabs ------------------------------------------------------------------

section({
  id: "tabs",
  title: "Tabs",
  note: "Slanted Platinum tabs over a pane showing one panel at a time; " +
    "the arrow keys, Home and End move between tabs.",
  code: `
<div class="osm-tabs">
  <div class="osm-tablist" role="tablist" aria-label="Tabs">
    <button class="osm-tab" type="button">One</button>
    <button class="osm-tab" type="button">Two</button>
  </div>
  <div class="osm-tab-pane">
    <div>First panel.</div>
    <div>Second panel.</div>
  </div>
</div>

mountTabs(host, { selected: 0, label: "Tabs" });
`,
  build(box) {
    const host = el("div", "gal-tabs");
    const list = el("div", "osm-tablist");
    for (const name of ["One", "Two"]) {
      const tab = el("button", "osm-tab", name);
      tab.type = "button";
      list.append(tab);
    }
    const pane = el("div", "osm-tab-pane");
    pane.append(el("div", "gal-pane", "First panel."),
                el("div", "gal-pane", "Second panel."));
    host.append(list, pane);
    box.append(host);
    mountTabs(host, { selected: 0, label: "Tabs" });
  },
});

// ---- list views ------------------------------------------------------------

interface DemoRow { readonly id: string; readonly name: string; readonly kind: string }

section({
  id: "list-views",
  title: "List views",
  note: "A Finder list view: sortable headers, a sort order button, " +
    "rows with labels and selection. onSort sorts the rows and " +
    "setRows passes them back.",
  code: `
const list = mountListView<Row>(host, {
  label: "Items",
  columns: [
    { id: "name", title: "Name", width: 150, sort: "ascending" },
    { id: "kind", title: "Kind", width: 100, sort: "ascending" },
  ],
  sort: { column: "name", order: "normal" },
  key: (row) => row.id,
  cell: (row, column) =>
    column.id === "kind" ? row.kind : row.name,
  onSort: (sort) => list.setRows(sortRows(sort)),
});
list.setRows(sortRows({ column: "name", order: "normal" }));
`,
  build(box) {
    const rows: DemoRow[] = [
      { id: "notes", name: "Notes", kind: "document" },
      { id: "readme", name: "Read Me", kind: "document" },
      { id: "app", name: "Solitaire", kind: "application" },
    ];
    const host = el("div");
    host.style.cssText = "width: 100%; max-width: 320px; height: 120px";
    box.append(host);
    const sortRows = (sort: ListViewSort): DemoRow[] => {
      const sign = sort.order === "reversed" ? -1 : 1;
      return [...rows].sort((a, b) => sign * (sort.column === "kind"
        ? a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name)
        : a.name.localeCompare(b.name)));
    };
    let list: OsmiumListView<DemoRow>;
    list = mountListView<DemoRow>(host, {
      label: "Items",
      columns: [
        { id: "name", title: "Name", width: 150, sort: "ascending" },
        { id: "kind", title: "Kind", width: 100, sort: "ascending" },
      ],
      sort: { column: "name", order: "normal" },
      key: (row) => row.id,
      cell: (row, column) => column.id === "kind" ? row.kind : row.name,
      onSort: (sort) => list.setRows(sortRows(sort)),
    });
    list.setRows(sortRows({ column: "name", order: "normal" }));
  },
});

// ---- placards --------------------------------------------------------------

section({
  id: "placards",
  title: "Placards",
  note: "The Finder window's header strip: a raised dd bar with its " +
    "text centered on a whole pixel.",
  code: `
<div class="osm-placard" id="placard">3 items</div>

centerText(document.getElementById("placard")!);
`,
  build(box) {
    const placard = el("div", "osm-placard", "3 items");
    placard.style.width = "180px";
    box.append(placard);
    centerText(placard);
  },
});

// ---- progress bars ---------------------------------------------------------

section({
  id: "progress-bars",
  title: "Progress bars",
  note: "A determinate bar takes a value from 0 to 1 in --osm-value. " +
    "The indeterminate barber pole is below.",
  code: `
<div class="osm-progress">
  <div class="osm-progress-track">
    <div class="osm-progress-fill"></div>
  </div>
</div>

bar.style.setProperty("--osm-value", String(0.6));
`,
  build(box) {
    const bar = progress(0.6);
    bar.bar.style.width = "160px";
    const caption = el("div", "osm-caption", "60%");
    caption.style.width = "160px";
    caption.style.marginTop = "4px";
    box.append(bar.bar, caption);
    centerText(caption);
  },
});

section({
  id: "indeterminate",
  title: "Indeterminate progress bar",
  note: "For work of unknown length: the barber pole's stripes move " +
    "to the right, dim in an inactive window, and hold still under " +
    "prefers-reduced-motion.",
  code: `
<div class="osm-progress osm-indeterminate" role="progressbar"
     aria-label="Preparing to copy">
  <div class="osm-progress-track"></div>
</div>
`,
  build(box) {
    const bar = indeterminate("Working");
    bar.style.width = "160px";
    box.append(bar);
  },
});

// ---- separators and wells --------------------------------------------------

section({
  id: "separators-wells",
  title: "Separators and wells",
  note: "An engraved divider and a black-edged white well for previews " +
    "and information areas.",
  code: `
<div class="osm-separator"></div>
<div class="osm-well">A well</div>
`,
  build(box) {
    const sep = el("div", "osm-separator");
    sep.style.width = "200px";
    const well = el("div", "osm-well osm-system", "A well");
    well.style.cssText = "width: 200px; height: 48px; padding: 4px; margin-top: 8px";
    box.append(sep, well);
  },
});

// ---- label/value rows ------------------------------------------------------

section({
  id: "fields",
  title: "Label/value rows",
  note: "Get Info style: bold labels right-aligned on a shared edge, " +
    "values 4px after it, one 17px row each.",
  code: `
<div class="osm-fields">
  <span class="osm-label">Kind:</span><span>document</span>
  <span class="osm-label">Size:</span><span>12K</span>
</div>
`,
  build(box) {
    const fields = el("div", "osm-fields gal-fields");
    fields.append(el("span", "osm-label", "Kind:"), el("span", "", "document"),
                  el("span", "osm-label", "Size:"), el("span", "", "12K"));
    box.append(fields);
  },
});

// ---- edit text -------------------------------------------------------------

section({
  id: "edit-text",
  title: "Edit text",
  note: "A one-line field is a native input drawn by osmium.css, with " +
    "its focus ring and Highlight Color selection. osm-compact is the " +
    "20px field for a row of 20px buttons.",
  code: `
<label for="host-name">Name:</label>
<input id="host-name" class="osm-edit" value="Macintosh HD"
       style="width: 160px">
<input class="osm-edit osm-compact" aria-label="Find"
       style="width: 100px">
`,
  build(box) {
    const row = el("div", "gal-inline");
    const label = el("label", "osm-system", "Name:");
    const input = el("input", "osm-edit");
    input.id = "gal-host-name";
    label.htmlFor = input.id;
    input.value = "Macintosh HD";
    input.style.width = "160px";
    const compact = el("input", "osm-edit osm-compact");
    compact.setAttribute("aria-label", "Find");
    compact.style.width = "100px";
    row.append(label, input, compact);
    box.append(row);
  },
});

// ---- text areas ------------------------------------------------------------

section({
  id: "text-areas",
  title: "Text areas",
  note: "A multi-line edit text framed by .osm-edit-area; " +
    "mountTextArea adds the scroll bar that follows typing.",
  code: `
<div class="osm-edit-area" style="width: 220px; height: 54px">
  <textarea aria-label="Notes">Three lines,
or more.</textarea>
</div>

const area = mountTextArea(host);
area.update(); // after setting the value from script
`,
  build(box) {
    const host = el("div", "osm-edit-area");
    host.style.cssText = "width: 220px; height: 54px";
    const ta = el("textarea");
    ta.setAttribute("aria-label", "Notes");
    ta.value = "Three lines,\nor more.\nAnd a third.";
    host.append(ta);
    box.append(host);
    mountTextArea(host);
  },
});

// ---- text views ------------------------------------------------------------

section({
  id: "text-views",
  title: "Text views",
  note: "A TeachText-style document view on a native textarea with its " +
    "vertical scroll bar, wrapped text, undo and highlighted selection.",
  code: `
const view = mountTextView(host, {
  label: "Note",
  text: "Type here. The text wraps to the view.",
  font: "geneva-12",
  onChange: () => console.log("edited"),
});
`,
  build(box) {
    const host = el("div", "gal-tv");
    box.append(host);
    mountTextView(host, {
      label: "Note",
      text: "Type here. The text wraps to the view, the scroll bar " +
        "follows it, and the browser's undo belongs to the view.",
      font: "geneva-12",
      onChange: () => {},
    });
  },
});

// ---- chasing arrows --------------------------------------------------------

section({
  id: "chasing-arrows",
  title: "Chasing arrows",
  note: "The Appearance Manager's eight 16 x 16 frames, turning every " +
    "100 ms while something of unknown length is under way.",
  code: `
<span class="osm-arrows" role="img" aria-label="Working"></span>

const arrows = mountChasingArrows(span);
arrows.start(); // stop() blanks it again
`,
  build(box) {
    const placard = el("div", "osm-placard");
    placard.style.width = "180px";
    const arrows = el("span");
    const text = el("span", "", "Reading…");
    placard.append(arrows, text);
    box.append(placard);
    const control = mountChasingArrows(arrows);
    control.start();
    centerText(placard);
  },
});

// ---- balloons --------------------------------------------------------------

section({
  id: "balloon-help",
  title: "Balloon Help",
  note: "Rest the pointer on or focus the button to open its balloon. " +
    "trigger: \"hover\" works without a Balloon Help menu; the demo's " +
    "desktop uses the Help menu's Show Balloons command.",
  code: `
attachBalloon(help, {
  trigger: "hover",
  content: "Help balloon\\n\\nA short explanation beside the control.",
});
`,
  build(box) {
    const help = button("Help balloon");
    attachBalloon(help, {
      trigger: "hover",
      delay: 200,
      content: "Help balloon\n\nRest the pointer here, or focus the " +
        "button, to open this balloon. A content function can keep it " +
        "in step with the control's state.",
    });
    box.append(help);
  },
});

// ---- alerts ----------------------------------------------------------------

section({
  id: "alerts",
  title: "Alerts",
  note: "showAlert puts up a Mac OS 8 alert box and blocks the page " +
    "until a button is pressed; Return presses OK and Escape cancels.",
  code: `
const alert = showAlert({
  kind: "caution",
  message: "Do you want to save the changes you made?",
  explanation: "If you don't save them, they will be lost.",
  buttons: { ok: "Save", cancel: "Cancel", other: "Don't Save" },
});
if ((await alert.result) === "ok") save();
`,
  build(box) {
    const open = button("Show alert");
    box.append(open);
    const line = status(box, "");
    pushButton(open, () => {
      void showAlert({
        kind: "caution",
        message: "Do you want to save the changes you made?",
        explanation: "If you don’t save them, they will be lost.",
        buttons: { ok: "Save", cancel: "Cancel", other: "Don’t Save" },
      }).result.then((result) => {
        line.textContent = `Alert ended: ${result}.`;
      });
    });
  },
});
