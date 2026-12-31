# Osmium UI

> [!IMPORTANT]
> LLM disclosure: This codebase was written with substantial help from large language models: AI coding agents working from the [`AGENTS.md`](AGENTS.md) brief in this repo.

**Latest release:** v<!-- version -->0.3.1<!-- /version --> · [Download](https://github.com/L-K-M/osmium-ui/releases/latest)

The Mac OS 8 look, pixel for pixel, for web pages and WKWebView apps.

<p align="center">
  <img src="docs/demo@2x.png" width="1024" alt="The Osmium UI demo: a Mac OS 8 desktop with a dialog full of controls, a Finder list view, a control panel, an About window and desktop icons">
</p>

Osmium UI recreates the classic Mac OS 8 appearance in HTML and CSS:
document windows with their titlebar boxes, pinstripes, grow box and
windowshade, and the controls inside them, down to the last pixel of
every bevel. It also behaves like Mac OS 8: buttons track the mouse the
way the Control Manager did, pop-up menus stick open, lists
type-select, and Return presses the default button. For macOS apps
built on WKWebView it includes a native window host, so each page can
be a real, borderless window that moves, zooms and windowshades like
the original.

## Contents

Start with [Try the demo](#try-the-demo), then [Install](#install) and
[Use it](#use-it) for a first window, a first button, dialog keys and a
list view. The rest of the reference follows in the order a program
usually needs it:

- [What's in the box](#whats-in-the-box)
- [Try the demo](#try-the-demo)
- [Install](#install)
- [Use it](#use-it): first window, first button, dialog keys, list view
- [Controls at a glance](#controls-at-a-glance)
- [Indeterminate progress bar](#indeterminate-progress-bar)
- [Edit text](#edit-text)
- [Text view](#text-view)
- [Menu bar](#menu-bar)
- [Window menu](#window-menu)
- [Contextual menus](#contextual-menus)
- [Balloon Help](#balloon-help)
- [Chasing arrows](#chasing-arrows)
- [Alerts](#alerts)
- [Movable modal dialogs](#movable-modal-dialogs)
- [Small status icons](#small-status-icons)
- [Accent and highlight colors](#accent-and-highlight-colors)
- [List view](#list-view)
- [Icon view](#icon-view)
- [Your own icons](#your-own-icons)
- [Native windows on macOS](#native-windows-on-macos)
- [Browser support](#browser-support)
- [Development](#development), [Origin](#origin) and [License](#license)

## What's in the box

**Windows.** Close, zoom and collapse boxes with their pressed states,
a centered title that the pinstripes part around, the grow box, the
1px drop shadow, inactive windows, windowshade, and a Get Info style
information window (class `osm-info`, whose text dims when inactive).
Utility windows (`kind: "utility"`), the small floating palettes of
the time, replace the pinstripes with a crosshatch drag region across
the top, drawn from the Mac OS 8 HIG.

**Controls.**
- Push buttons, including the default button's ring, pressed and dimmed.
- Checkboxes, radio buttons and sliders with tick marks.
- Pop-up buttons with their menus, and separators and dimmed items in
  them.
- The menu bar, with pull-down menus, check marks and keyboard
  equivalents, and menus an application swaps in while its window is in
  front.
- Contextual menus (Control-click or right-click), placed and tracked
  as Finder 8.0's are.
- Group boxes, bevel buttons, disclosure triangles and little arrows beside a number field.
- Tab controls, measured from Mac OS 8.5's Appearance control panel.
- Scroll bars, vertical and horizontal, and list boxes.
- Finder list-view headers and placards.
- List views over any data: sortable columns, the Finder's sort order
  button, resizable columns, icons and controls in rows, and thousands
  of rows kept up to date by key.
- Icon views over any data: keyed tiles with 32px icons, names wrapped
  to two whole-pixel lines, an optional detail line, selection on the
  label, keyboard navigation and type-select, contextual menus, a
  scroll bar and placeholders.
- Progress bars, including the indeterminate barber pole, separators,
  wells, and label/value rows.
- Edit text fields, one-line and multi-line.
- Document text views: a document window's wrapped text with its scroll
  bar, as TeachText and SimpleText show it, with TextEdit's undo, its
  highlighting and read-only documents.
- Balloon Help: help balloons measured from Mac OS 8.0, with the Help
  menu's Show Balloons / Hide Balloons command.
- Chasing arrows: Mac OS 8.0's own eight frames, turning at the
  Finder's pace, gray in an inactive window.
- Alert boxes: stop, caution and note alerts, modal or movable. The
  modal frame, the stop and caution icons and the layout are measured
  from Mac OS 8.0's Finder; the movable title bar and the note icon
  come from the Mac OS 8 HIG's figures.
- Movable modal dialogs with content of your own, sharing the alerts'
  modal page blocking, stacking, focus return and parent handling.
- Small status icons: 16 x 16 stop, caution and note icons for a header
  or status line, drawn in code from the Mac OS 8 HIG's alert-icon
  figures (not measured).

**Colors.** The Appearance control panel's accent and highlight
colors, from Apple's own tables for Mac OS 8.0 and 8.5, or any color
(see [Accent and highlight colors](#accent-and-highlight-colors)).

**Fonts.** Charcoal 12, Geneva 12, Geneva 10 and Geneva 9 as bitmap
strikes. They are compiled into TrueType fonts in the browser at
startup, with QuickDraw-style synthesized bold, so text renders with
the original glyphs on any platform. Geneva 12 was captured for ASCII
and ten punctuation marks (curly quotes, bullet, ellipsis, dashes, © and
™); other characters fall through to the next font.

**Behavior.**
- Press tracking: releasing outside a control cancels.
- Return and Escape flash the default and cancel buttons.
- Pop-up and pull-down menus open on a click or a press-drag-release,
  with keyboard navigation. Menu bar titles move with the arrow keys
  while closed (Home and End go to the ends), and open with Return,
  Space or Down.
- Lists support arrow keys, Home/End, Page Up/Down and typing a name
  including spaces. Return opens the selected row when `onOpen` is set.
  When a focused row control is removed, focus returns to the list.
  Controls inside rows keep their own Return, Space and arrow keys.
- Scroll bars have auto-repeating arrows and a draggable thumb.
- Focus rings appear only while you use the keyboard, except on edit
  text: a field shows its ring however it got the focus, because the
  ring marks where typing goes.

Native `<button>` and `<input>` elements stay underneath, so keyboard
navigation and assistive technology keep working.

<p align="center">
  <img src="docs/controls.png" width="492" alt="A dialog with push buttons, checkboxes, sliders, a progress bar, a pop-up button, an indeterminate progress bar and text in Charcoal 12, Geneva 10 and Geneva 9">
  <img src="docs/finder.png" width="532" alt="A Finder list view with a placard, sortable column headers, icons, a selected row and scroll bars">
  <img src="docs/panel.png" width="552" alt="A control panel with bevel buttons, a list box, a preview well and a caption area">
  <img src="docs/appearance.png" width="492" alt="An Appearance window with Appearance, Fonts and Options tabs over a pane of titled pop-up buttons with captions">
</p>

**Native windows (macOS).** A Swift host opens each page in a
borderless NSWindow the page draws completely. The page's boxes drive
it: zoom (decided the way the Mac OS 8 Window Manager decides it),
windowshade, the grow box and dragging. The host also persists window
frames and lets the first click on an inactive window's title bar drag
it.

### How faithful is it?

Every bitmap was measured from Mac OS 8.0 itself: a running system in
an emulator (for pressed, dimmed and inactive states) and reference
screenshots. The radio button bitmaps are the exception: they are
drawn from the Mac OS 8 Human Interface Guidelines figures and are not
measured. The emulator captures were gamma-corrected back to the
Platinum palette.

During development, a harness rebuilt reference screens and compared
them pixel by pixel in normal, pressed, dimmed and inactive states. The screens were the
Open dialog, an alert, the Keyboard and Monitors & Sound control
panels, and a Finder list view.

One CSS pixel is one Mac pixel. Text and images are placed on whole
pixels the way QuickDraw placed them, and on a 2x display each Mac
pixel becomes a crisp 2x2 block.

## Try the demo

```sh
npm install
npm run demo
```

This builds the demo and serves it locally: a Mac OS 8 desktop with a
dialog full of controls, a Finder list view, a control panel, a tabbed
Appearance window that sets the accent and highlight colors, a File
Sharing window full of edit text, an Alerts window and an About window
(open them from their desktop icons or the crystal menu at the left of
the menu bar). Double-click the Read Me icon for a tour: it lists every
part of the kit and where the demo shows it. Control Gallery in the Help
menu (or `gallery.html` in the served demo) shows every control live
beside its markup and the call that wires it.

You can drag the windows, click to bring them to the front, close them
and windowshade them, and zoom and resize the Finder and Foolscap
windows. In the Finder window, click a column header to sort, the
button above the scroll bar to reverse the order, and drag the lines
between headers to resize columns. Choose Show Balloons from the Help
menu, then rest the pointer on a control, a window's title bar or a
desktop icon to see its help balloon. The Alerts window and Special >
Empty Trash… bring up alerts.

On a phone or a narrow window the desktop opens clean and scrolls: tap a
desktop icon to open its window, and drag the desktop to see the part of a
window that lies past the screen's edge.

Foolscap (its desktop icon) is a small text editor in the manner of
TeachText, built on the text view. While its window is in front the
menu bar shows its own menus, with keyboard equivalents: New, Open…,
Close (which asks about unsaved changes), Save and Save As… (which
download a text file), Undo, Cut, Copy, Paste, and fonts and sizes. The
Read Me is a read-only document: typing in it brings up an alert.

`examples/notes` is a small complete program built on the kit: a notes
window with a menu bar, edit text, a sortable list view, alerts and
Balloon Help. Run it with `node examples/notes/build.mjs --serve`; its
README explains what to try.

On a Mac with the Xcode command line tools, the same pages run as
native windows:

```sh
make -C demo/macos run
```

The native demo's editor window has no menu bar; its close box, Escape
and the native Close command ask about unsaved changes through
`hostWindow`'s `beforeClose` hook.

## Install

Osmium UI ships as TypeScript source plus one stylesheet. Add it as a
git dependency at the commit the quick start below is checked against:

```sh
npm install git+https://github.com/L-K-M/osmium-ui.git#0db1144cf8c9809adc3867f2c99c38fa7df4c023
```

The newest tagged release, `v0.3.0`, predates `mountListView` and the
unsubscribe function `bindDialogKeys` returns, so the four examples
below need this newer source. Pin a newer release tag in place of the
commit once a tag has the APIs you use.

Use a bundler that compiles TypeScript inside `node_modules`, such as
esbuild or Vite (with ts-loader, don't exclude `node_modules/osmium-ui`),
and a `moduleResolution` of `bundler` or `node16`. Copy
`node_modules/osmium-ui/osmium.css` next to your pages, or import it
through your bundler:

```ts
import "osmium-ui/osmium.css";
```

## Use it

### A first window

A window is an element with content. `mountWindow` adds the chrome
around it. Put the markup in your page:

```html
<link rel="stylesheet" href="osmium.css">

<div id="win" class="osm-window" style="left: 40px; top: 40px; width: 300px; height: 160px">
  <div class="osm-content osm-system" style="padding: 12px">
    <label class="osm-checkbox"><input type="checkbox" checked> Show warnings</label>
    <button id="ok" class="osm-button osm-default">OK</button>
  </div>
</div>
```

Then mount the window. `"manual"` activation lets several windows share
a page; the next two steps wire the button and the keyboard.

```ts
import { mountWindow } from "osmium-ui";

let shaded = false;
const win = mountWindow(document.getElementById("win")!, {
  title: "Settings",
  activation: "manual", // several windows share this page
  onClose: () => win.element.remove(),
  onCollapse: () => win.setShaded((shaded = !shaded)),
});
win.setActive(true);
```

For a floating window in a browser tab, `attachWindowMovement` supplies
the browser half of the drag, grow and zoom callbacks. Use it with an
absolutely positioned element whose containing block is the viewport.

```ts
import { attachWindowMovement, mountWindow } from "osmium-ui";

const winEl = document.getElementById("win")!;
const moves = attachWindowMovement(winEl, {
  top: 20, // keep the menu bar clear; omit it when the page has none
  minSize: { w: 240, h: 140 },
  standardSize: { w: 520, h: 360 },
});
const win = mountWindow(winEl, {
  title: "Document",
  activation: "manual",
  onClose: () => {
    win.destroy();
    moves.destroy();
    winEl.remove();
  },
  onDrag: moves.drag,
  onGrow: moves.grow,
  onZoom: moves.zoom,
});
```

Pass the callbacks you need. Dragging keeps the menu bar clear and
leaves 40px of the window on screen by default. Growing keeps the top
left corner fixed and respects both `minSize` and the visible strip.
Zoom alternates between the user's frame and `standardSize`, which can
also be a function of the current size. The standard frame leaves an
8px margin by default. If the viewport shrinks, restoring the user's
frame keeps the title bar within reach. Zooming from a manually moved
or resized frame makes that the next user frame.

The 40px strip and 8px margin are conveniences for browser pages, not
measurements of Mac OS 8. Sizes exclude the one-pixel shadow. Moving
switches the element to left/top positioning. Call `moves.destroy()`
along with `win.destroy()` to stop any drag or grow in progress.

`mountWindow`, `pushButton` and `centerText` call `installOsmium()` for
you. It registers the bitmap fonts and the sprites the stylesheet
draws with. Call it yourself if you use other controls without a
window. If two copies of the library end up in one page (two bundles,
say), they share one installation, one appearance setting and one
registry of accent-following sprites, so `setAppearance` from either is
seen by both and the sprites and fonts are added only once. Each list
view gets a unique number across both copies so its column widths,
row heights and active row ID stay separate.

A window's title is centered on the whole window, as the Window Manager
does, and its pinstripes part around it. When a title is too long for
the space between the boxes (including text in a fallback font for
characters outside the bitmap strike, or a narrow window), it is kept
inside that space and cut short with an ellipsis instead of running
under the boxes or outside the frame. An empty title lets the
pinstripes run across the center, and a window is at least 54px wide
and 50px tall (22px while shaded) so its boxes and grow box fit. The
centered title is measured; the truncation, the empty-title stripes and
the minimum size are Osmium's, not measured from Mac OS 8.

A window's close, zoom and collapse boxes are native buttons in the tab
order with the kit's keyboard focus ring (the box still takes no focus
from a mouse click). With the grow box focused, the arrow keys resize
the window by 1px (10px with Shift): `hostWindow` and the native host
do this, and `mountWindow` takes an `onResize(dw, dh)` option for it;
the grow box joins the tab order only when that handler is given. Touch
screens get larger invisible hit areas around the 13px boxes and the
grow box, and a touch drag on a box doesn't pan the page, while the
drawn pixels stay as measured. Mac OS 8 boxes took no keyboard focus;
Tab focus, the focus ring and keyboard resizing are Osmium additions.

### A first button

Give the button above its behaviour. `pushButton` tracks the press the
way the Control Manager did (releasing outside cancels), sizes the
button around its title and sets the title on a whole pixel:

```ts
import { pushButton } from "osmium-ui";

const ok = document.getElementById("ok") as HTMLButtonElement;
pushButton(ok, () => console.log("OK"));
```

To change the title later, call `setButtonTitle(ok, "Save")` rather
than setting `textContent` yourself.

### Dialog keys

Return and Enter press the default button and Escape and Command-period
press the cancel button, each flashing the button it presses:

```ts
import { bindDialogKeys } from "osmium-ui";

// Return presses OK while this window is the active one.
const unbind = bindDialogKeys(ok, null, {
  ok: () => console.log("OK"),
  active: () => !win.element.classList.contains("osm-inactive"),
});
```

Pass a cancel button in place of `null` to wire Escape to it.
`bindDialogKeys` returns a function that removes its key handling.
Single-line edit texts (`input.osm-edit`) in the dialog pass Return and
Escape on to these buttons; text areas and other fields keep their own
keys. While an alert is up the keys belong to the alert.

### A list view

A list view is a sized element plus your data. Give it columns, a key
for each row and a cell function, then pass the rows:

Placed below the window so the two snippets do not overlap:

```html
<div id="items" style="position: absolute; left: 40px; top: 220px; width: 300px; height: 120px"></div>
```

```ts
import { mountListView } from "osmium-ui";

type Item = { id: string; name: string; size: number; kind: string };
const items: Item[] = [
  { id: "notes", name: "Notes", size: 12, kind: "document" },
  { id: "readme", name: "Read Me", size: 8, kind: "document" },
];

const list = mountListView<Item>(document.getElementById("items")!, {
  label: "Items",
  columns: [
    { id: "name", title: "Name", width: 140 },
    { id: "size", title: "Size", width: 60, align: "right" },
    { id: "kind", title: "Kind", width: 80 },
  ],
  sortOrderButton: "none", // a static list; see List view for sorting
  key: (item) => item.id,
  cell: (item, column) =>
    column.id === "size" ? String(item.size) :
    column.id === "kind" ? item.kind : item.name,
});
list.setRows(items);
```

The [List view](#list-view) section below covers sorting, resizable
columns, icons, controls in rows and thousands of rows.

### Controls at a glance

| Control | Markup | Behavior |
| --- | --- | --- |
| Push button | `<button class="osm-button">`, add `osm-default` for the ring | `pushButton(el, action)`, `setButtonTitle(el, text)` |
| Checkbox | `<label class="osm-checkbox"><input type="checkbox"> Title</label>` | `trackHighlight(label)`; native `input.indeterminate = true` draws the mixed state |
| Radio button | `<label class="osm-radio"><input type="radio" name="..."> Title</label>` | `trackHighlight(label)`; native radio keys and roles; add `osm-mixed` to an input for the mixed state |
| Slider | `<div class="osm-slider"><input type="range" min="0" max="100"></div>` (125px wide, 100 steps) | native input |
| Pop-up button | `<button class="osm-popup">`, with an optional `<label class="osm-popup-title">` | `mountPopup(el, { items, selected, onChange })`; put `MENU_SEPARATOR` among the items for a dividing line, and `{ title, disabled: true }` for a dimmed item that can't be chosen. Tall menus scroll. The menu follows its button when the page scrolls or the window resizes and keeps the keyboard selection visible. You can still scroll the menu by hand. It closes if the button leaves view, is disabled or is removed. Call `close()` to dismiss the menu without choosing. `destroy()` also removes the listeners. |
| Menu bar | a `<div>` along the top of the page | `mountMenuBar(el, [{ title, items: () => [{ title, action, key }, MENU_SEPARATOR, …] }])`; an item without an `action` or `submenu` is dimmed, `key` is its keyboard equivalent, `checked` draws a check mark, `submenu` gives it a submenu, and `icon` names a 16x16 sprite to show instead of a title. The handle’s `destroy()` closes the menu and removes its titles and listeners. See [Menu bar](#menu-bar) |
| List box | `<div>` with a height | `mountList(el, { rowHeight, label, onSelect })`, then `setRows(rows)`. `scrollbars: "both"` adds a horizontal bar (give the rows a `min-width`), and `header` keeps a list view's column headers scrolled with the rows. `destroy()` takes it out of the element again |
| Scroll bar | a positioned `host` with a scrolling child `view` that leaves 15px on the right (or, for a horizontal bar, at the bottom) and hides its native scroll bars (as `mountList` sets up) | `attachScrollbar(host, view, lineHeight)`, or `attachScrollbar(host, view, step, "horizontal")`; an arrow press or thumb drag also ends if the bar leaves the document |
| Little arrows | `<div class="osm-stepper"></div>` | `mountStepper(el, { label, input?, onStep(delta) })` adds the two native arrow buttons and wires press/repeat and ArrowUp/ArrowDown; `setDisabled(on)`, `destroy()` |
| Disclosure triangle | `<button class="osm-disclosure" aria-expanded="false">Show Details</button>` | `mountDisclosure(el, { open, onToggle })`; click, Enter/Space (native button), ArrowRight opens and ArrowLeft closes |
| Bevel button | `<button class="osm-bevel">`, a 32x32 icon in `--osm-icon`, `osm-selected` for pushed in, a `.osm-bevel-caption` below. 40x40 as in Monitors & Sound; wider ones take any width, such as Desktop Pictures' 54px, and an odd width snaps the icon left to a whole pixel | `trackPress(el, action)` |
| Group box | `<div class="osm-group"><div class="osm-group-title">Title</div>…</div>` | none |
| Tab control | `<div>` holding `<div class="osm-tablist">` of `<button class="osm-tab">` and then `<div class="osm-tab-pane">` with one panel per tab, in order. Give the `<div>` a height to have the pane fill it | `mountTabs(el, { selected, onChange })`; the arrow keys, Home and End move between tabs. `destroy()` removes its listeners and restores the markup |
| List-view header | `<div class="osm-colheads"><button class="osm-colhead">Name</button>…</div>`, add `osm-sorted` to one header | none |
| List view | `<div>` with a size | `mountListView(el, { label, columns, key, cell })`, then `setRows(rows)`; see [List view](#list-view) |
| Icon view | `<div>` with a size | `mountIconView(el, { label, key, name, icon, detail })`, then `setRows(rows)`; see [Icon view](#icon-view) |
| Placard | `<div class="osm-placard">3 items</div>` | `centerText(el)`, and `stopCentering(el)` when its owner goes away |
| Progress bar | `.osm-progress > .osm-progress-track > .osm-progress-fill`, set `--osm-value` (0 to 1); add `osm-indeterminate` for the barber pole, see [Indeterminate progress bar](#indeterminate-progress-bar) | none |
| Label/value rows | `<div class="osm-fields">` of `.osm-label` and value pairs | none |
| Separator, well | `<div class="osm-separator">`, `<div class="osm-well">` | none |
| Edit text | `<input class="osm-edit">` (22px), add `osm-compact` for 20px; `<div class="osm-edit-area"><textarea></textarea></div>` for several lines | native input; `mountTextArea(el)` adds a scroll bar to a multi-line field; `setEnabled(field, on)` |
| Text view | a `<div>` filling a document window's content | `mountTextView(el, { label, text, mode, font })`; see [Text view](#text-view) |
| Chasing arrows | `<span class="osm-arrows" role="img" aria-label="Working">` (16 x 16); inside a placard it sits where the Finder puts it | `mountChasingArrows(el)`, then `start()` and `stop()`; see [Chasing arrows](#chasing-arrows) |
| Help balloon | none: attach it to any element | `attachBalloon(el, { content })`, and `balloonMenuItem()` in a Help menu; see [Balloon Help](#balloon-help) |
| Alert | built for you | `showAlert({ kind, message, explanation, buttons })`, see [Alerts](#alerts) |
| Movable modal dialog | built for you | `showModalDialog({ title, width, height, parent?, position?, onBeep? })`, fill `.content`, `bindKeys(ok, cancel, actions)`, `close()`, see [Movable modal dialogs](#movable-modal-dialogs) |
| Status icon | `<span class="osm-status-icon" data-kind="stop" role="img" aria-label="Stop"></span>` (16 x 16), `data-kind` `stop`, `caution` or `note` | `mountStatusIcon(el, kind)` sets the kind and label, `set(kind)` changes it; see [Small status icons](#small-status-icons) |

Disable a checkbox, radio button, slider, edit text, push button or pop-up with
`setEnabled(control, false)` so the whole control dims. A slider's title label dims with it; wrap a
slider and its captions in `.osm-slider-group` (or mark the captions
`.osm-disabled`) so the end labels dim too. The dimmed tick marks are
derived from the measured dimmed palette.

Dimming a focused push button or pop-up keeps the keyboard there.
While marked `aria-disabled` it ignores presses. It becomes disabled
when the keyboard leaves. Holding Return activates a tracked button once.

The radio buttons follow figures 2-4, 2-5 and 3-21/3-22 of the Mac OS 8 Human Interface Guidelines. The 12px circle is an estimate. It contains a dot when selected and a bar for the mixed state (`osm-mixed` on the input). Native radio inputs support Tab, arrow keys within the group and screen readers.

A disclosure triangle is a native button with
`mountDisclosure(el, { open, onToggle })`: its 10 x 10 sprite points right
when collapsed and down when expanded, its fill follows the accent, and
ArrowRight opens / ArrowLeft closes (Command-Right/Left too). The
triangle bitmaps are drawn from the Mac OS 8 Human Interface Guidelines
figures 2-23, 2-24 and 3-32, not captured or measured.

Little arrows (`mountStepper`) are a 16 x 30
stack of two native buttons; a press steps once and repeats while held
(250ms, then every 50ms), and ArrowUp/ArrowDown step from the buttons or
from the number field passed as `input`. Their bitmaps are drawn from
the Mac OS 8 Human Interface Guidelines figures 2-20 and 2-21, not
captured or measured.

A checkbox with `input.indeterminate = true`
shows the mixed state: the measured frame with the Mac OS 8 HIG figure
2-8 bar, drawn from the guideline and not captured.

The fonts are available as `osm-system` (Charcoal
12), `osm-small` (Geneva 10), `osm-caption` (Geneva 9) and `osm-document`
(Geneva 12 on 16px lines, the document font), or as the `--osm-font-*`
custom properties.

The demo's source (`demo/`) uses every control except the icon view.
It's the best place to see complete markup.

Pass `kind: "utility"` to `mountWindow` or `hostWindow` for a utility
window: the drag region across the top is crosshatched instead of
pinstriped, with the same measured boxes, title, frame and content. It
sits above document windows (`z-index: 20`; give it your own z-index to
stack several). In a native app, `OsmiumWindowSpec(..., utility: true)`
sets the NSWindow level to floating. The crosshatch pattern is drawn
from the description and Figure 5-4 in Chapter 5 of the Mac OS 8 Human
Interface Guidelines; it is not measured from Mac OS 8, while the rest
of the window is.

### Indeterminate progress bar

When there's no telling how long something will take, add
`osm-indeterminate` to a progress bar. It shows Mac OS 8's barber pole,
stripes in the accent color that move to the right:

```html
<div class="osm-progress osm-indeterminate" role="progressbar"
     aria-label="Preparing to copy">
  <div class="osm-progress-track"></div>
</div>
```

Leave out `aria-valuenow`: a progress bar without a value is how ARIA
marks progress of unknown length. A `.osm-progress-fill` inside stays
hidden while the class is on. In an inactive window the stripes dim
and keep moving, as on a Mac. With `prefers-reduced-motion` they stand
still. Remove the bar, or the class, when the work ends: while the
stripes move, Chromium recalculates style every frame, not only at
each step.

How faithful it is:

- The stripes are Mac OS 8.0's, read from the code that draws them
  (the Appearance Extension's progress bar CDEF, which 8.1 shares) and
  checked against the Finder's "Preparing to copy…" bar in an
  emulator. Captures in Lavender and Ivy, active and inactive, and in
  Mac OS 8.5's Lavender render with 0 differing pixels, rim and edge
  included. Other accents use the same entries of their own tables,
  which is what the CDEF does; 8.5's other variations weren't captured.
- Each step moves the stripes 4px, as every captured step did.
- The pace is the Finder's, not the control's. A Mac OS 8 application
  moved the stripes each time it gave the control idle time, at most
  every 2 ticks (1/30 s). Osmium steps alternately 6 and 19 ticks
  apart, the pace of Mac OS 8.0's Finder preparing a copy in the
  emulator (Infinite Mac, at an unknown emulated CPU speed), so a real
  Mac may have been faster or slower. Which steps got the short wait
  varied between runs. 8.5's Finder, in the same emulator, stepped
  every 16 to 34 ticks. The stripes move on their own in Osmium, as
  long as the element is shown.
- The Finder showed the first frame longer than Osmium's 6 ticks:
  about 13 (4 to 23 in ten runs), because the control's first idle
  call redraws that frame before it steps.
- The black-and-white stripes Mac OS drew on a 1-bit screen aren't
  included.

### Edit text

A one-line field is a native input that `osmium.css` draws completely,
for any text type, including `password`:

```html
<label for="name">Name:</label>
<input id="name" class="osm-edit" value="Macintosh HD" style="width: 160px">
<input class="osm-edit osm-compact" aria-label="Find" style="width: 120px">
```

The field's box is its black line, the way the Mac OS 8 guidelines
measure a field: 22px tall, or 20px with `osm-compact` for a field in a
row of 20px buttons and pop-ups. The 1px bevel and the 2px focus ring
are drawn outside that box, so keep 2px between a field and the edge
of anything that clips, such as a window's content. The guidelines
space things like this: 5px from a label to its field, 6px between
stacked fields, 4px between a field and its pop-up. Place a label 3px
below the field's top (2px beside a compact field) so their baselines
meet.

Mac OS 8 had no placeholder text and no search field. Placeholders
work, in a gray chosen for contrast, and `type="search"` looks like any
other field, without the magnifier or the clear button.

For several lines, put a `<textarea>` in an `osm-edit-area`. On its own
it is the Dialog Manager's multi-line edit text: the text wraps and is
clipped, and it scrolls with the caret but has no scroll bar.
`mountTextArea` adds an Osmium scroll bar that follows typing; call its
`update()` after setting the text from a script, and `destroy()` to
take the scroll bar out and stop following the text. Disable a text area
with `setEnabled`: the `disabled` attribute alone dims only its text,
not its frame or scroll bar. Give the area a height of 16px per line
plus 6px, so 54px for three lines:

```html
<div id="notes" class="osm-edit-area" style="width: 200px; height: 54px">
  <textarea aria-label="Notes"></textarea>
</div>
```

```ts
import { mountTextArea } from "osmium-ui";

const notes = mountTextArea(document.getElementById("notes")!);
notes.textarea.value = "Three lines,\nor more.";
notes.update();
```

In a dialog bound with `bindDialogKeys`, Return and Escape typed in a
one-line field press the default and cancel buttons, as the Mac OS 8
Dialog Manager does, unless your own keydown handler on the field calls
`preventDefault()` (to save on Return, say). Escape also cancels while
a push button has the keyboard. Return activates that button. Text
areas and other text fields keep their keys.

An inactive window's fields hide their ring, caret and selection. With
`activation: "manual"`, also blur a focused field when its window
deactivates, or typing still goes into it. The demo desktop does this.

The frame, the text placement, the caret's height and the inactive look
match Mac OS 8.0 Find File as captured in an emulator, and the ring
matches Mac OS 9.0 Date Formats. Some details differ:

- A disabled field wasn't captured. It is drawn like a field in an
  inactive window, which was.
- No dimmed scrolling text area was captured. In an inactive window or
  disabled, its scroll bar is blank like an inactive window's, but
  edged in the frame's gray (888888) rather than 555555, so the frame
  stays one gray line where the bar overlaps it.
- Mac OS 8.0 dims a window's static text in an inactive window, labels
  beside fields included. Osmium's plain labels stay black; dim them
  yourself if you want that.
- The top-right and bottom-left bevel pixels are left open. Mac OS 8.0
  Find File draws them gray, while other sources leave them open.
- The browser draws the caret one pixel right of where TextEdit does,
  and the selection covers only the selected characters. TextEdit
  extends it to the field's right edge when it reaches the end of the
  text.
- Selected text is white on 010101 rather than black: WebKit lightens
  an opaque black selection to 333333.

### Text view

<p align="center">
  <img src="docs/foolscap.png" width="512" alt="A document window titled Read Me: Geneva 12 text wrapped to the window, a phrase selected, a vertical scroll bar and a blank strip along the bottom beside the grow box">
</p>

`mountTextView` turns an element into a document window's text, the way
TeachText and SimpleText show it in Mac OS 8: white, wrapped to the
window's width with no horizontal scrolling, a vertical scroll bar whose
black edges lie on the content's edges, and a blank strip along the
bottom that leaves the corner to the window's grow box. Give it the
whole content area of a window:

```ts
import { mountTextView, mountWindow, showAlert } from "osmium-ui";

const win = mountWindow(el, { title: "Read Me", onGrow, onZoom, onClose });
const host = document.createElement("div");
host.style.cssText = "position: absolute; inset: 0";
win.content.append(host);
const view = mountTextView(host, {
  label: "Read Me",
  text: readMe,
  mode: "read-only",       // or "editable" (the default)
  font: "geneva-12",       // "geneva-10", "geneva-9", "charcoal-12"
  maxLength: 32767,        // TextEdit's own limit
  onChange: () => { dirty = true; },
  onLimit: () => showAlert({ kind: "stop", message: "The document is full." }),
  onRejectedEdit: () => showAlert({ kind: "stop", modality: "movable",
    message: "This document can only be read." }),
});
```

The text is a native `<textarea>` (`view.textarea`), so input methods,
the browser's clipboard shortcuts and assistive technology work as in
any text field. The view adds what a TeachText-style application needs
for its Edit menu:

- `undo()` is TextEdit's single level of undo, as a Mac OS 8
  application's Undo command offers it: it takes back the last edit (a
  run of typing, a cut, a paste, a clear, a drop) and redoes it when
  chosen again. Command-Z (Control-Z) and the browser's own Undo come to
  it too. `canUndo` says whether there is anything to undo. `setText`
  starts over.
- `cut()`, `copy()` and `paste()` use the clipboard as far as the
  browser allows, and reject rather than pretend when it refuses: a
  script may write to the clipboard only while handling the reader's own
  click or keystroke, and may read it only with the reader's permission
  (a prompt, or a Paste button of the browser's own). Chromium asked for
  that permission in testing, and its headless mode leaves the prompt
  unanswered. The keyboard's Command-X, C and V are the browser's own
  and need no permission, so a menu bar leaves them to it (see
  `keyDispatch` below). `clear()` deletes the selection, `selectAll()`
  selects everything, and `hasSelection` says whether anything is
  selected.
- `"read-only"` shows a document the way SimpleText shows its read-only
  (ttro) documents: no caret, and every attempt to type goes to
  `onRejectedEdit`, where SimpleText puts up a stop alert. Unlike
  SimpleText, its text can still be selected and copied, which readers
  and assistive technology need.
- A double-click selects a word without the space after it, as TextEdit
  does, in browsers that would take the space too.
- `setMode`, `setFont` and `setText` let one view show one document
  after another.
- `destroy()` ends a view: it disconnects the observers that follow
  window activation (on every ancestor), the view's size and its scroll
  bar's, removes its listeners and takes its parts out of the host.
  Call it before dropping a view: one only taken out of the page stays
  observed, and in memory, as long as its old ancestors are.

The geometry is measured from SimpleText 1.4 on Mac OS 8.0 in an
emulator: the text rectangle 4px inside the content area and 4px short
of the scroll bar and the strip, the first glyph 1px inside it, 16px
lines. Rendered in the same window with Geneva 12, typed text, a wrapped
long line, a window resized narrower and an inactive window's framed
selection match the captures with 0 differing pixels. In an inactive
window the text stays black, the caret goes, the scroll bar is blank
(white inside its 55 edges) and a selection is framed in a 1px outline,
TextEdit's outline highlighting.

What differs from TextEdit:

- The browser draws the caret, one pixel right of TextEdit's.
- While the text has the keyboard the browser draws the selection too:
  it covers only the selected characters, where TextEdit starts a line's
  highlight at the text rectangle's left edge and runs it on to the
  right edge when the selection goes past the line's end. The view draws
  TextEdit's region itself where the browser draws none: framed in an
  inactive window, and filled while a menu has the keyboard.
- The outline is black whatever the highlight color; it was captured
  only with the Black & White highlight. The bottom strip's line turns
  55 in an inactive window, which wasn't captured.
- Tab moves the keyboard to the next control, as in any web page, where
  TextEdit types a tab. Plain text only: no styles.
- While the keyboard drives, a focus ring outlines the view; TextEdit
  drew none, and a read-only document shows no caret. Right-to-left
  text and mixed-direction selections follow the browser's visual runs:
  in an RTL field a Latin run is highlighted left to right, in an LTR
  field a Hebrew run right to left, and when a selection skips an
  unselected glyph visually between runs it gets separate rectangles.
  On a plain RTL line the highlight extends to the left edge where
  TextEdit's LTR highlight extends to the right. A selected line break
  lights only the trailing margin of its line; a truly empty selected
  line lights its whole band.

### Menu bar

`mountMenuBar` returns a handle whose `setMenus` replaces the menus, so
an application can show its own while its window is in front, as the
demo's Foolscap does, and whose `destroy()` closes an open menu, removes
its title buttons and listeners and takes the `osm-menubar` class and
role off the element (after which `setMenus` throws).
If a title or an open menu had keyboard focus, the new title in that
position takes focus. A shorter menu bar uses its last title. Focus
elsewhere stays put.
With the menus closed, Left and Right move focus between titles. Home
and End go to the first and last title. Enter, Space or Down opens the
focused title's menu. A menu item's `key` is its keyboard equivalent,
drawn after the command key symbol in the columns SimpleText's menus use
in Mac OS 8.0:

```ts
const bar = mountMenuBar(el, finderMenus);
bar.setMenus([
  { title: "Edit", items: () => [
    { title: "Undo", key: "Z", ...(view.canUndo ? { action: view.undo } : {}) },
    MENU_SEPARATOR,
    // Typed while the text has the keyboard, Command-C stays the
    // browser's own copy, which needs no clipboard permission.
    { title: "Copy", key: "C", action: () => void view.copy(),
      keyDispatch: textHasKeyboard() ? "browser" : "action" },
    { title: "Select All", key: "A", action: () => view.selectAll() },
  ] },
  { title: "Size", items: () => [
    { title: "12", checked: true, action: () => setSize(12) },
  ] },
]);
```

Command and the key (Control where there is no Command key; pass
`{ commandKey: "meta" }` or `{ commandKey: "control" }` as the third
argument to choose) chooses the item and flashes its menu's title. The
command key symbol is drawn for either modifier; `aria-keyshortcuts`
names the one that works. Letters match without Shift; another
character matches as typed; on a layout that types a non-Latin letter
or number, an ASCII letter or digit also matches its key position
(`e.code`), and an exact enabled match across every menu (submenus
included) takes priority over that fallback. Punctuation never matches a digit's key position. Each menu's items and each
submenu's list are built once per keystroke. An enabled nested item
takes its key and keeps its `keyDispatch`; a dimmed item does not.
Only an enabled item takes
its key, so a dimmed item, and any key no item claims, leaves the
keystroke to the browser and to text fields. Keys a control already
handled (`preventDefault`), keys typed while an alert is up or a pop-up
or menu bar menu is open, and keys aimed at a menu bar under your own
modal dialog (the bar `inert`, or a `<dialog>` opened with
`showModal()` that the bar isn't in) are left alone too.

Browsers keep some keys for themselves and never pass them to a page:
in Chromium, for one, Control-N, Control-T and Control-W (Command on a
Mac) open and close windows and tabs.

Menu bar menus leave 9px after an item without a key and fit a key
equivalent in 32px more, as SimpleText's File, Edit and Help menus do;
rendered, they match those menus with 0 differing pixels.

`isMenuOpen()` says whether a pop-up menu, a menu bar menu or a
contextual menu is open, so a page can stand its own shortcuts and
focus tracking down while one is. The open-menu registry lives on the
current document, so two independently bundled copies of the library in
one page see each other's open menus and either copy's alert closes
them. A checked or current menu item's accessible name is its title:
`aria-checked` or `aria-selected` announces the state, and the drawn
check mark is kept out of the name.

An open menu stays inside the viewport: pushed left off the right edge,
and scrolling vertically when it is taller than the space below the bar.
It follows the bar when the page scrolls and closes if the bar leaves
the view. When the window resizes it refits and moves back inside.
A keyboard-highlighted item stays visible when the menu is resized or
repositioned; scrolling the menu yourself is left alone. These viewport
rules are Osmium's, not Mac OS 8's; a menu taller than the screen
scrolls with the browser's scroll bar rather than Mac OS's scroll
arrows.

An item can take a `submenu` instead of an `action`: an array of entries
or a function returning one, called once per open menu. It gets a
right-pointing triangle and is dimmed when none of its entries is
enabled. Hovering it, clicking it, pressing Return or pressing the Right
Arrow opens the submenu beside the menu; the Left Arrow closes it and
returns to the parent item. Selecting a submenu item runs its action and
closes every panel; an open pop-up menu and an alert clear them as
usual. The submenu's triangle is drawn from the Mac OS 8 HIG's submenu
indicator (4 x 8 pixels, white on a highlight or
`--osm-menu-highlight-text` when a page sets it), not measured; its
side placement, flip to the left at the right edge and hover opening are
Osmium's, not captured from Mac OS 8. When the window resizes, an open
submenu refits into the viewport and keeps its highlighted row visible,
or closes if its parent item leaves view.

On a page too narrow for the measured title spacing, the bar closes
the gaps between titles and their padding while keeping a readable gap
and never letting one title's box cover its neighbour's letters, then
scrolls sideways (wheel or trackpad over the bar) when even the minimum
spacing does not fit; the bar never widens the page. An open menu
follows its title when the bar relayouts. The exact spacing is kept
whenever it fits. This narrow-page rule is Osmium's, not Mac OS 8's.

### Window menu

`windowMenu` builds a `Menu` for `mountMenuBar` listing an application's
open windows. Its items are built each time the menu opens, so opening,
closing and switching windows needs no rebuild. The active window
(`OsmiumWindow.active`, kept current by `setActive` and by `"page"`
activation) gets a check mark, and choosing an item calls its `activate`.
`windowMenuItems` returns just the items, for a Window menu with your own
commands (Close, Zoom, a separator) above them:

```ts
import { mountMenuBar, windowMenu } from "osmium-ui";

mountMenuBar(bar, [
  // ... File, Edit ...
  windowMenu(() => wins.map((w) => ({
    title: w.title,
    active: w.win.active === true,
    activate: () => bringToFront(w),
  }))),
]);
```

The menu and its items are drawn by the menu bar's measured code, so
this adds no pixels; the order of a Window menu (the open windows below
an application's own commands, checked on the active one) follows Mac
OS 8 applications' Window menus and was not measured here.

### Contextual menus

`showContextMenu` shows a Mac OS 8 contextual menu at a point in client
coordinates. Its entries are the menu bar's: items with a `title`, an
`action` (dimmed without one) and `checked`, and `MENU_SEPARATOR`. A
`key` isn't drawn, because Mac OS 8 draws contextual menus without
keys. Call it while handling the press that asks for the menu (a
`contextmenu` event, say), so that a press-drag-release chooses:

```ts
const list = mountListView(el, {
  // ...
  onContextMenu(key, e) {
    showContextMenu({ x: e.clientX, y: e.clientY }, [
      { title: "Help", action: showHelp },
      MENU_SEPARATOR,
      { title: "Open", action: () => open(key) },
      { title: "Move To Trash" }, // dimmed
    ], { label: key });
  },
});
```

The Mac OS 8 guidelines make the first item Help, and put every item in
the menu bar too. Items can have `submenu` entries like the menu bar's
(see [Menu bar](#menu-bar)); the drawn triangle, side placement and
hover opening are Osmium's, not measured. `onClose(chosen)` is called
once, after a chosen item's action; selecting a submenu item closes all
its panels. The returned handle has the menu's `element`, `open` and
`close()`. One contextual menu is open at a time; an alert
(`showAlert`) closes it like other menus, and while one is up nothing
opens (`open` is false and `onClose(false)` comes in a microtask). The
list is a `ul.osm-menu.osm-pulldown.osm-contextmenu` with
`role="menu"`, appended to `<body>`.

Measured in Mac OS 8.0 with Finder 8.0 (in an emulator, 640 x 480):
- **Placement.** The menu's outline has its top-left pixel on the hot
  spot. When the menu would run past the right edge (its content, inside
  the outline), it flips: the outline's right column lands 1px left of
  the hot spot. Either way (a flipped menu too, at a hot spot x of 638
  or 639) the menu is then pushed left and up to keep 3 columns right
  of its outline and 5 rows below it (its 1px shadow and 2 or 4 more).
  It never flips upward.
- **Tracking.** The menu opens during the press. Released after about
  half a second, the press chooses the item under the pointer (11 of
  11 trials), or closes the menu off the items. Released sooner off
  the items, it leaves the menu open. A click outside an open menu only
  closes it: nothing under it gets the click, a menu bar title
  included. A click on a separator closes it too.
- **Look.** A menu bar menu's: outline, bevel, shadow, 16px items,
  6px separators, and the widest item plus 29px. A highlighted first or
  last item also colors the bevel row it sits on, as in Mac OS 8.0's
  menu bar menus. Rendered at 1x,
  five captured menus (a list-view row, an icon, empty window space,
  the desktop and the Trash, two of them flipped and two pushed back)
  and five highlights (first, middle and last items) match with 0
  differing pixels, with the captured submenu triangles and the
  emulator's pointer masked out. Osmium draws a submenu triangle of its
  own from the Mac OS 8 HIG's indicator (see Menu bar); it is not
  measured.

Not measured, or not Mac OS 8.0:
- The Finder's contextual menus have no dimmed items or check marks.
  They are drawn as in menu bar menus (dimmed text 88 on dd, as in Mac
  OS 8.0's Application menu).
- The half second: the menu stayed open after a 520 ms press and closed
  after 550 ms. Osmium uses 533 ms, assuming the default double-click
  time of 32 ticks is the limit.
- A press released over an item within the half second: in 47
  emulator trials it chose the item 22 times and left the menu open,
  the item highlighted, 25 times. Neither the time on the item nor the
  time since the press made a difference, and the menu stayed open
  even when it had been seen up with the item highlighted. Emulated
  input arrives late, so Mac OS 8.0's rule isn't known. Here a release
  over an item always chooses, as the longer presses did.
- Menus that would pass the left or top edge (not captured): here they
  are kept inside the window.
- Menus taller than the window (not captured; Mac OS presumably
  scrolls them with scroll arrows): here the menu scrolls with a scroll
  bar, and has no shadow while it does. A scroll of the page or a
  container around it closes the menu. Scrolling the menu or a submenu
  keeps it open. On a window resize a single menu closes. An open
  submenu and its parent are fitted to the new window size.
- Keys: Mac OS 8.0 ignores the keyboard while a menu is open. Here the
  menu bar menus' keys work (the arrow keys, Return, Space, Escape and
  Tab), and typing an item's first letter highlights it, which only
  contextual menus do.
- Mac OS 8.5 draws contextual menus 4px wider, with the text 2px
  further in. Osmium draws Mac OS 8.0's.

### Balloon Help

Give any element a help balloon, and put the Show Balloons command in
a Help menu:

```ts
import {
  MENU_SEPARATOR, attachBalloon, balloonMenuItem, mountMenuBar,
} from "osmium-ui";

mountMenuBar(bar, [
  // … your other menus
  { title: "Help", items: () => [
    { title: "About MyApp…", action: about }, MENU_SEPARATOR,
    balloonMenuItem(), // "Show Balloons" or "Hide Balloons"
  ] },
]);
attachBalloon(okButton, {
  content: "OK button\n\nTo save your changes, click here.",
});
// A message that follows the control's state:
attachBalloon(wake, {
  content: () => wake.disabled ? "Wake\n\nNot available during a scan."
                               : "Wake\n\nSends a wake-up packet.",
});
```

A `content` function runs again whenever the target's attributes change
(`disabled` above), it fires `input` or `change` (a checkbox's checked
state), or it gets focus, so the message stays current whether or not
the balloon is open. When the target is a `<label>`, changes to the
control it labels are followed too. State kept anywhere else needs
`balloon.setContent(fn)` to refresh it.

As in Mac OS 8, balloons open only while Balloon Help is on
(`setBalloonHelp("shown")`, or the menu command), once the pointer has
rested on the target for a tenth of a second, and close the moment it
leaves. One balloon is open at a time. An app without a Help menu can
pass `trigger: "hover"`: that balloon also opens while Balloon Help is
off, after `delay` ms (500 by default). Mac OS had no such mode.

The balloon picks its own width with the Help Manager's golden-ratio
search and wraps plain text the way Mac OS 8.0 did (`"\n"` starts a new
line; `"\n\n"` leaves a blank line). It prefers the `variant` you give
(`"left-top"` by default, tail on the left near the top) and flips to
another side near the screen's edges and away from a menu bar. The tip
points 10px in from the target's right and bottom edges, the Help
Manager's default for dialog items; `tip: "pointer"` points it where the
pointer rests instead. `content` can also be a DOM node, for bold text
(`<strong>`) or a list; it is copied each time the balloon opens.

The balloon is the target's `aria-describedby` description, so screen
readers read it whether or not Balloon Help is on. Attach it to the
focusable control itself or to its `<label>`. In either case the
description goes on the control, whether nested or named with `for`.
Pointing at either the label or the control opens its balloon. So does
moving keyboard focus to the control. Help attached directly to the
control takes precedence. Escape closes the balloon without cancelling
the dialog around it.
When its target leaves the page, the balloon closes and its attachment
is released. Call `detach()` to remove the help while the target stays.
Both paths preserve other descriptions on the control.
Drop the target's `title` attribute, or the browser shows its own
tooltip too.

What differs from Mac OS 8, on purpose or for want of a measurement:

- Keyboard focus and Escape are additions. Touch has no long-press;
  touch readers get the description instead.
- Balloons ignore the pointer and close when it leaves the target, as
  in Mac OS, so they are not "hoverable" as WCAG 1.4.13 asks.
- Balloons close when the page, or anything scrolling around the
  target, scrolls, and when the window resizes or loses focus.
- The size search reproduces all 11 fully read Mac OS 8.0 balloons, but
  not Hide Balloons' own "Turns Balloon help off." balloon (58 wide,
  where the search gives 38). Other widths are the model's.
- The order in which variants are tried was not measured, only that
  balloons flip. `tip: "pointer"` rests on the Finder's title-bar
  balloons alone.
- Rich content is styled by approximation: bold Geneva 9 is
  synthesized (it was never captured), lists and paragraph spacing are
  a guess, and code, italics and links draw as plain Geneva 9. Its
  lines break where the browser breaks them.

The balloon's shape, its eight tails and the text layout were compared
pixel for pixel with 13 Mac OS 8.0 balloons captured in an emulator,
covering all eight tails: 0 differing pixels, text included.

### Chasing arrows

Chasing arrows say that something of unknown length is under way, as
in a Finder window's header while the window fills:

```ts
import { mountChasingArrows } from "osmium-ui";

const arrows = mountChasingArrows(span); // stopped: nothing drawn
arrows.start(); // frame 0, then one frame every 6 ticks (100 ms)
// … when the work is done:
arrows.stop();  // blank again
```

In a window whose `.osm-inactive` class is set, the arrows keep turning
in 88 gray instead of black, as they do in Mac OS 8.0. With the reader's
`prefers-reduced-motion` setting, running arrows hold frame 0 (Mac OS
had no such setting). A stopped control is `aria-hidden`; a running one
is an image named "Working" unless you name it. It is not a live region,
so starting and stopping isn't announced: mark the region being filled
`aria-busy` if screen readers should know. `destroy()` stops the arrows
and removes the reduced-motion listener; the element stays blank and
`aria-hidden`.

What was measured and what wasn't:

- The eight frames are the bitmaps in Mac OS 8.0's Appearance
  Extension (resource CDEF 7, "Chasing Arrows"; Mac OS 8.1's copy is
  the same). Its code steps 0 to 7 and round, draws in black, or in
  8888/8888/8888 when the control is inactive or disabled, and steps
  only when the application idles it, at most once every 2 ticks.
- Captured from Mac OS 8.0's Finder in an emulator: all eight frames,
  active and inactive, match these bitmaps with 0 differing pixels, and
  Osmium's renders match the captures with 0 differing pixels over the
  arrows and a 1px margin. The arrows kept turning in an inactive
  window. The Finder stepped every 6 ticks while it wasn't busy; that
  pace is the emulator's Finder, not checked on real hardware. Osmium
  steps every 100 ms (6 ticks are 99.75 ms; browser timers take whole
  milliseconds).
- Opening a window, the Finder blanked the header while the arrows
  turned and put its text back after. Expanding all folders, it blanked
  the header too (the captures end before the arrows stopped). Expanding
  one folder, it kept the text beside the arrows. In an `.osm-placard`
  the arrows are absolutely positioned, so they don't move its text.
- Inside an `.osm-placard` the arrows sit 4px right of the header's
  left pixel and 2px below its top one, as in the Finder.
- Not captured: the disabled look (the CDEF's code draws it like the
  inactive one; Osmium has no disabled state for arrows).

The same captures show two things `.osm-placard` doesn't do yet: in an
inactive window the Finder draws its header flat (dd, without the white
and aa edges), and the header's bottom-left pixel is dd, not aa.

### Alerts

`showAlert` puts up a Mac OS 8 alert box, laid out with the metrics of
Mac OS 8.0's Finder alerts, and blocks the rest of the page until one
of its buttons is pressed:

```ts
import { showAlert } from "osmium-ui";

const alert = showAlert({
  kind: "caution", // "stop", "note", or "plain" (with your own icon)
  message: "Do you want to save the changes you made to “Report”?",
  explanation: "If you don’t save them, they will be lost.",
  buttons: { ok: "Save", cancel: "Cancel", other: "Don’t Save" },
  parent: win, // drawn inactive while the alert is up
});
if ((await alert.result) === "ok") save();
```

Return and Enter press the default button (`defaultButton`, OK unless
you say otherwise), and Escape and Command-period the cancel button
(`cancelButton`, Cancel when there is one). Pass `modality: "movable"`
for an alert with a title bar to drag it by, and `position: "parent"`
to center it on `parent` rather than on the page. Presses outside the
alert call `onBeep`, where Mac OS plays the alert sound; Osmium plays
none itself. `close()` takes the alert down from code.

The alert takes the keyboard focus itself, so no button shows a focus
ring until you press Tab; Tab and Shift-Tab then stay among its
buttons. While it is up the rest of the page is `inert`, menu bar
titles dim, `bindDialogKeys` handlers stand down, and a window with
`"page"` activation draws inactive.

`isModal()` says whether an alert or movable modal dialog is up.
`onModalChange(listener)` calls `listener(true)` when the first alert
or dialog opens and `listener(false)` when the last one closes, not for
modals opening over or closing under another; the function it returns
unsubscribes. By then a `parent` is drawn as the modal left it:
[Native windows](#native-windows-on-macos) shows a `"manual"` window
following both its shell and the alerts.

Some of the alert is derived rather than measured (the explanation's
spacing, the third button's place, how buttons and the alert grow);
the CHANGELOG lists which parts. A message may be empty (or only
whitespace) when the explanation or icon says enough: the blank
message line is left out, and the explanation becomes the alert's
accessible name (or, with neither text, the movable title, else
"Stop alert", "Caution alert", "Note alert" or "Alert"). Text with
visible characters keeps its original spacing. Long unbroken words
wrap inside the text column.

### Movable modal dialogs

`showModalDialog` puts up a movable modal dialog with a title bar to
drag it by and content of your own, holding the rest of the page until
`close()`:

```ts
import { pushButton, showModalDialog } from "osmium-ui";

const dlg = showModalDialog({
  title: "Save As", width: 321, height: 161,
  parent: win, // drawn inactive while the dialog is up
  onBeep: () => beep(), // presses outside the dialog
});
const label = document.createElement("label");
label.htmlFor = "name";
label.textContent = "Save this document as:";
const field = document.createElement("input");
field.id = "name";
field.className = "osm-edit";
const cancel = document.createElement("button");
cancel.className = "osm-button";
cancel.textContent = "Cancel";
const ok = document.createElement("button");
ok.className = "osm-button osm-default";
ok.textContent = "Save";
dlg.content.append(label, field, cancel, ok);
pushButton(ok, save);
pushButton(cancel, () => dlg.close());
dlg.bindKeys(ok, cancel, { ok: save, cancel: () => dlg.close() });
field.focus();
field.select();
```

The dialog joins the alerts' modal stack: the rest of the page is
`inert`, menu bar titles dim and its key equivalents stand down, open
menus close, a window with `"page"` activation and the `parent` draw
inactive, `bindDialogKeys` handlers stand down, and an alert opens over
the dialog. Tab and Shift-Tab stay among the dialog's focusable
controls, skipping invisible and inert ones and making a native radio
group one stop; `bindKeys` gives Return/Enter and Escape/Command-period
the Dialog Manager's rules (including one-line `input.osm-edit` fields
and input methods), keeps a focused button's native Enter/Space
activation, still cancels on Escape/Command-period from a focused button
or radio, and returns a function that removes the binding. A pop-up
menu opened from a control inside the dialog is drawn above the dialog
and its Escape closes the menu before the dialog.
Presses on the layer outside call `onBeep` and swallow the click;
wheels over non-scrolling parts do not scroll the page behind.
`position: "parent"` centers on `parent`, else `"screen"` is used.
Dragging the title bar keeps the box below the menu bar and in the
viewport. `close()` takes the dialog down, restores the page, parent
and focus, calls `onClose` once, and does nothing afterwards.

The dialog draws the document window's measured frame and title bar
without boxes, as the demo's dialogs did before; Mac OS 8's movable
modal dialog frame (kWindowMovableModalDialogProc) was not captured from
a running system. The modal behaviour, placement and drag are derived
from the alerts' rules, not a new measurement.

### Small status icons

For a window header or status line that needs a small alert icon, a
16 x 16 sprite shows a stop octagon, a caution triangle or a note speech
balloon. Use the markup with `role="img"` and a label, or let
`mountStatusIcon` add the class, `data-kind`, `role` and label:

```html
<span class="osm-status-icon" data-kind="caution" role="img"
      aria-label="Caution"></span>
```

```ts
import { mountStatusIcon } from "osmium-ui";

const icon = mountStatusIcon(element, "stop");
icon.set("caution"); // updates data-kind and the label
// icon.destroy() removes the class, data-kind, role and label it added
// (restoring any they had before).
```

The stop, caution and note icons are drawn in code for Osmium UI in
`src/statusiconsprites.ts`, at 16 x 16, using the kit's palette. They
follow the Mac OS 8 HIG's alert-icon figures and are not copied or
captured from Mac OS 8, and were not measured: their size and pixel
layout are this kit's own. They are not dimmed in an inactive window,
and there are no other sizes or disabled variants. For a decorative
icon, use the markup without `role`/`aria-label` and add
`aria-hidden="true"`.

### Accent and highlight colors

Mac OS 8's Appearance control panel has two color settings. The
accent color (8.5 calls it the variation) draws menu highlights,
scroll and slider thumbs, progress bars and focus rings; the highlight
color draws selected list rows and selected text. Osmium starts with
Lavender and the Purple highlight. `setAppearance` changes either for
the whole page, at any time:

```ts
import { nearestAccent, setAppearance } from "osmium-ui";

setAppearance({ accent: { release: "8.0", name: "Gold" } });
setAppearance({ highlight: "black-white" });
// Any color: a derived accent ramp, or the panel's Other… highlight.
setAppearance({ accent: { color: "#007AFF" },
                highlight: { color: "#b3d7ff" } });
// Or Apple's table that looks closest to a color, such as the host
// system's accent.
setAppearance({ accent: nearestAccent("#007AFF", "8.5") });
```

The named colors are Apple's own tables, read from the system
software: Mac OS 8.0's 18 accent colors and 9 highlight colors
(`release: "8.0"`), and Mac OS 8.5's 20 variations and 9 highlight
colors (`release: "8.5"`). Some names mean different colors in the two
releases. A progress bar's center row is white with an 8.0 accent and
the accent's lightest color with an 8.5 one, as each release draws it.
Black & White is only a highlight: it inverts, white text on black. A
colored highlight keeps black text, as on a Mac, so choose a light one.
`getAppearance()` returns the current setting. Invalid input throws
and changes nothing.

Not Mac OS:

- An accent from `{ color }` is derived around that color (it becomes
  the swatch color, A3). Apple offered only its tables.
- Focus rings use the accent's A3, as Mac OS draws an edit text's
  ring, unless A3 has less than 3:1 contrast on the `#dddddd` dialog
  face; then they use the first darker accent color that has it. Gold
  and Pistachio, for example, get darker rings than Apple's.
- The Mac OS 8.0 default highlight is unclear: captures from one
  machine show Black & White, from another Purple. Osmium uses Purple,
  the default of Mac OS 8.5's standard theme.

Menu and menu-bar highlights (text on the accent's A4) keep Apple's
white text on every 8.0 accent and on Lavender, but where white falls
below 4.5:1 they use black instead: Pistachio (1.90:1 white, 11.06:1
black), Sunny (2.22:1, 9.46:1) and Poppy (3.50:1, 5.99:1) in Mac OS
8.5, and derived accents that are as light. That is a deliberate
departure from Mac OS 8.5, which kept white text on them; every
8.5 variation now reaches 4.5:1.

Your own styles can follow the setting through custom properties on
the root: `--osm-accent-0` (lightest) to `--osm-accent-7` (black),
`--osm-highlight` and `--osm-highlight-text`,
`--osm-menu-highlight-text` (menu highlight text) and
`--osm-focus-ring`.

### List view

`mountListView` builds a Finder list view from your data: column
headers that pick the sort column, the sort order button above the
scroll bar, both scroll bars, and rows with small icons. Rows are
matched by key, so you can call `setRows` as often as your data changes
(a network scan, say) and the selection, each row's elements and the
reader's place survive.

```ts
import { mountListView } from "osmium-ui";

const list = mountListView<Host>(document.getElementById("hosts")!, {
  label: "Hosts",
  columns: [
    { id: "fav", title: "Fav.", width: 30 },
    { id: "ip", title: "IP", width: 120, sort: "ascending" },
    { id: "ports", title: "Ports", width: 60, sort: "descending",
      align: "right" },
  ],
  primary: "ip", // gets the icon and the Finder's "label" highlight
  key: (h) => h.ip,
  cell(h, column, width, current) {
    if (column.id === "ip") return h.ip;
    if (column.id === "ports") return String(h.ports.length);
    // Update the node you returned before, so the control keeps it.
    const star = (current as HTMLButtonElement | null) ?? makeStar(h.ip);
    star.setAttribute("aria-pressed", String(favorites.has(h.ip)));
    return star;
  },
  icon: (h) => ({ image: "var(--osm-sprite-icon-printer)", label: "Printer" }),
  rowClass: (h) => (h.stale ? ["stale"] : []),
  sort: { column: "ip", order: "normal" },
  onSort: (s) => list.setRows(sortHosts(hosts, s), { scroll: "top" }),
  onSelect: (ip) => showDetails(ip),
  onContextMenu: (ip, event) => openMenu(ip, event.clientX, event.clientY),
  emptyText: "No hosts yet. Start a scan.",
  loadingText: "Scanning...",
});
list.setRows(sortHosts(hosts, list.sort!));
```

**Sorting.** As in the Finder, the list has one sort column and one
order for the whole list: `"normal"`, the column's own order (names A
to Z, sizes largest first), or `"reversed"`. A click on a header picks
that column and keeps the order; the sort order button (Finder 8.1)
flips the order. Clicking the sorted header again does nothing. The
list shows the sort and reports it to `onSort`; you sort the rows by
the column's normal order, turn the whole list over when it is
reversed, and pass them to `setRows`. A column's `sort` names its
normal direction, which screen readers hear as `aria-sort`.

**Selecting rows.** By default one row is selected at a time, as a
List Manager list does. Pass `selection: "multiple"` for Finder-style
group selection: Shift-click selects the range from the anchor row,
Command-click (Control-click where there is no Command key) toggles a
row, dragging across rows selects a range, and Shift with the arrow,
Home, End, Page Up and Page Down keys extends the range. `selected` is
the lead row's key (null when none), `selectedKeys` lists every selected
key in display order (keys with no row now after the rest), and
`selectKeys(keys)` replaces the selection (more than one key throws in
`"single"` mode). `onSelect(lead)` and `onSelectionChange(keys)` report
changes once per press or key; `onSelectionChange` also works in
`"single"` mode. Rows carry `aria-selected`, and in `"multiple"` mode the
grid is `aria-multiselectable="true"`.

**Updates.** `setRows` takes the rows in display order. A row whose
object is the same (`===`) as before keeps its cells untouched, so treat
rows as immutable values and call `refresh()` when something else that
`cell`, `icon`, `disclosure`, `depth` or `rowClass` reads has changed. The selection stays with its key,
even while the row is filtered out. While the list is scrolled, the row
at the top of the view stays put as rows arrive above it; at the very
top, arrivals show. `{ scroll: "top" }` goes back to the top and then to
the selection, for a new order. `cell` gets the cell's width, so you can
shorten a date as its column narrows, as the Finder does. Focus stays on
a control in a row that is kept; when its row or control leaves, the
grid takes the keyboard back instead of losing focus to the page.
`reveal(key)` scrolls a row into view without changing the selection or notifying the caller.

**Controls in rows.** A press on a button, input, label, link or an
element marked `data-osm-control` inside a cell belongs to that
control: the selection doesn't move, the list doesn't capture the
pointer, and double-clicks don't open the row. While a press in the rows
lasts, and until its click is over, the list holds updates back, so no
control is replaced or moved under the pointer. Give such controls
`tabIndex = -1` so the list stays one tab stop; Space then clicks the
selected row's first control, so they stay usable from the keyboard.

**Keyboard.** The arrow keys, Home, End, Page Up and Page Down move the
selection, Return calls `onOpen`, and typing selects the first row whose
primary text (or `typeSelect(row)`) starts with what you typed within
the last second, spaces included. A space while you type is part of the
name; Space on its own goes to the row's control. A contextual menu
request from the keyboard (the menu key or Shift-F10) is for the selected
row: the list opens it at the row's name itself where the browser sends
no `contextmenu` event (WebKit sends none for the menu key), and drops
the duplicate event where it does.

**Resize to fit.** `contentHeight` is the height the rows need (or the
placeholder's, while there are none) and `viewportHeight` the height
they have now; a zoom box or "resize to fit" adds the difference.

A wheel over the column headers, or over the sort order button, scrolls
the rows; a sideways wheel or trackpad gesture there scrolls the columns.

**Placeholders.** While there are no rows, the list shows `loadingText`
after `setLoading("loading")` and `emptyText` after
`setLoading("loaded")` (the default). `setEmptyText` and
`setLoadingText` change them later (to show a scan's progress, say),
updating a shown placeholder in place; `""` shows none.

**Folders in place.** Pass `disclosure` and `onDisclosure` for tree
rows, and `depth` for each row's indent level (0 at the top level). The
list draws a disclosure triangle in the primary column, indents by
`indent` pixels per level (default 12), and makes the grid a
`treegrid` with `aria-level` and `aria-expanded` rows. The application
owns the expanded state and which rows are visible: `disclosure(row)`
returns `"collapsed"`, `"expanded"` or `"none"`, and `onDisclosure(row)`
asks the application to toggle the state and call `setRows` with the
new visible rows.

```ts
list = mountListView(host, {
  // …
  depth: (r) => r.depth,
  disclosure: (r) => !r.children?.length ? "none"
    : expanded.has(r) ? "expanded" : "collapsed",
  onDisclosure(r) {
    if (expanded.has(r)) expanded.delete(r);
    else expanded.add(r);
    list.setRows(visibleRows());
    list.refresh(); // expanded lives outside the row objects
  },
});
```

Clicking a triangle, pressing Space on the selected expandable row, or
ArrowRight on a collapsed row and ArrowLeft on an expanded one calls
`onDisclosure`. ArrowRight on an expanded row selects its first child,
and ArrowLeft on a nested row selects its parent. `disclosure` needs
`onDisclosure`; depths are whole numbers 0 or more. The triangle is
drawn in CSS from the Mac OS 8 guidelines' disclosure triangle; its
exact size and place, and the default 12px indent, were not measured
from a running system.

**Taking it down.** `destroy()` releases every node from `cell`,
destroys the scroll bars, disconnects the observers, removes the
listeners and empties the host.

**Long lists.** Up to 1000 rows, every row is in the DOM, laid out
lazily with `content-visibility`. Above that (`rendering: "auto"`, the
default) only the rows in and near the view, the selected row and rows
under a press have elements: 4096 rows then take 2 to 5 ms per update
and about 30 ms to reorder in Chromium, WebKit and Firefox, where every
row in the DOM costs WebKit 24 ms per update and 0.7 s to reorder.
Browser find-in-page doesn't see rows without elements; pass
`rendering: "all"` to keep them all. `cell` must be cheap either way.
The widths, row pitch and icon images are shared CSS rules rather than
per-cell inline styles; this sharing is part of the speed. If a content
security policy refuses inline style sheets, the rules go into the last
modifiable unconditional style sheet the document already loaded (the
same-origin osmium.css link, in practice) and `destroy()` removes them.
A sheet behind a media query is not used: the query can stop matching
after mounting. The list needs no `unsafe-inline` exception for that.

**Assistive technology.** The rows form a `grid` with the headers as
its first row. The selected row is the grid's active descendant, row
icons carry their `label`, and the placeholder is a status message.
Sortable headers and the sort order button are buttons of their own, so
the list takes one tab stop for the rows plus one per sortable column
and one for the button.

Options: `highlight: "label"` highlights only the primary column's name
and darkens its icon, as the Finder does, instead of the whole row;
`resize: "drag"` lets the reader drag the dividers between header cells
(Finder 8.5) and reports widths to `onColumnResize`; a column's `grow`
shares out width beyond the columns' total; `sortOrderButton: "none"`
leaves the button out, as in Finder 8.0. The selection uses
`--osm-highlight` and `--osm-highlight-text`.

What differs from Mac OS 8:

- No Mac OS 8.x list view capture was found, so the sort order button
  and the unsorted header's right end were measured from Mac OS 9.0
  (Finder and Sherlock 2), and the header end also from Mac OS 7.6's
  Extensions Manager. The reversed button was never captured: its
  pyramid is drawn upside down from the captured one's steps and
  shading. Pressed headers and a pressed sort order button weren't
  captured either, so they don't look pressed.
- The divider's hit zone (7px), its cursor (the browser's `col-resize`)
  and the 24px narrowest column are guesses. Mac OS 8.5's theme cursor
  wasn't captured.
- The default selects one row at a time and a mouse drag moves the
  selection, as in a List Manager list. `selection: "multiple"` adds
  Shift- and Command-click, dragging a range, and Shift with the
  movement keys. A marquee frame and dragging rows themselves are not
  drawn or handled; group selection uses the same highlight color.
- Folders opening in place (`disclosure`, `depth`) are Osmium's, with
  the application supplying the visible rows and expanded state. The
  disclosure triangle is drawn from the guidelines rather than a
  capture, so its exact size and place are approximations, as is the
  12px default indent; Left and Right moving between child and parent
  and Space toggling follow the WAI-ARIA treegrid pattern.
- Home, End and the Page keys move the selection, like `mountList`;
  the Finder only scrolled. Type-select matches the start of a name
  rather than the List Manager's nearest match, and Tab doesn't move
  through the items alphabetically as it does in the Finder.
- `grow`, the placeholder text, icon headers and controls in rows are
  additions; so is a contextual menu request from the keyboard.
- Text insets follow the kit's earlier Finder window (text 4px in, the
  icon at 26px, the name at 48px); Mac OS 9.0 measures 6 or 7, 22 and
  42.

### Icon view

`mountIconView` builds a Finder-style icon view from your data: a keyed
grid of 32px icons with names wrapped to at most two lines and an
optional smaller detail line, single selection highlighted on the label
with the icon darkened, keyboard navigation, type-select, contextual
menus and a scroll bar. Give the host a size.

```ts
import { mountIconView } from "osmium-ui";

const view = mountIconView<Host>(document.getElementById("hosts")!, {
  label: "Hosts",
  key: (h) => h.ip,
  name: (h) => h.name || h.ip,
  detail: (h) => h.name ? h.ip : "",
  icon: (h) => ({ image: "var(--osm-sprite-icon-printer)", label: "Printer" }),
  rowClass: (h) => (h.stale ? ["stale"] : []),
  rowLabel: (h) => `${h.name || h.ip}, ${h.ip}, ${h.icon.label}`,
  typeSelect: (h) => h.name || h.ip,
  onSelect: (ip) => showDetails(ip),
  onOpen: (ip) => openHost(ip),
  onContextMenu: (ip, e) => openMenu(ip, e.clientX, e.clientY),
  emptyText: "No hosts yet. Start a scan.",
  loadingText: "Scanning...",
});
view.setRows(hosts);
```

**Updates.** Rows are matched by key; a row whose object is the same
(`===`) as before keeps its tile element untouched, so treat rows as
immutable values and call `refresh()` when state that `name`, `detail`,
`icon`, `rowClass` or `rowLabel` reads has changed elsewhere. The
selection stays with its key while the row is filtered out, and shows
again when it returns. Moving or removing the focused tile keeps the
keyboard in the grid: on the same tile if it stayed, else on the
selected tile if it is still there, else on the grid itself; focus on a
control outside the grid is left alone. New rows arrive without moving
the scroll position; `{ scroll: "top" }` goes back to the top and then
to the selection. `reveal(key)` scrolls a tile into view without
selecting it.

**Keyboard and pointer.** The view is a `listbox` of `option` tiles with
a roving tab index: one tile (or the grid when empty) is in the Tab
order. The arrow keys, Home, End and Page Up/Down move the selection;
Return or a double-click calls `onOpen` (once, not on a repeated key);
typing selects the first tile whose `typeSelect` text (default `name`)
starts with what you typed within the last second, spaces included. A
press selects and focuses the tile. A contextual menu request on a tile
(Control-click, right-click, the Menu key or Shift-F10) selects it and
calls `onContextMenu`; a request on empty space is left to the page, as
is a menu key press with nothing selected. The tiles carry an
`aria-label` from `rowLabel`, or by default the name, detail and icon
label joined with commas.

**Placeholders and taking it down.** While there are no rows, the list
shows `loadingText` after `setLoading("loading")` and `emptyText` after
`setLoading("loaded")` (the default); `setEmptyText` and
`setLoadingText` update a shown placeholder in place, and `""` shows
none. `contentHeight` and `viewportHeight` give the tiles' height and
the view's. `focus()` gives the keyboard to the selected tile or the
grid. `destroy()` removes the tiles, scroll bar and listeners, takes
out the style sheet it added and restores the host so it can be
mounted again.

What was measured and what wasn't:

- No Mac OS 8 icon-view capture was measured for this kit. The 112px
  columns 6px apart, 72px tiles 14px apart, 12px/14px padding, the 32px
  icon 40px in, the 3px label padding and two-line wrapping with an
  ellipsis follow the kit's earlier Finder-style icon grid and the
  Mac OS 8 HIG's icon-view layout; they are this kit's own numbers.
- The title and detail lines are centred on whole pixels in the caption
  font (Geneva 9), measured with the font in the tile so weight set on
  the tile or `.osm-iv-name` by a row class is taken into account.
- Selection highlights the label's lines in `--osm-highlight` with
  `--osm-highlight-text` and darkens the icon, also in an inactive
  window (as the Finder keeps a selection). There is one selection at a
  time, no drag-marquee or group selection, and no inactive dimming of
  the whole view.
- The detail line, placeholders, Home/End/Page keys, type-select from
  the start of a name, the keyboard menu-key handling, the focus ring
  and `aria-label` are additions. All tiles are in the DOM at once; the
  list view is the kit's long-list view.

### Your own icons

Sprites are pixel grids, one character per pixel. Hex digits are gray
levels (`0` is black, `f` white), other letters are palette colors
(`g` to `z`, or uppercase), and `.` is transparent. Osmium's own
letters are the accent ramp (`w`, `q`, `p`, `m`, `l`, `j`, `n` from
lightest to darkest, Lavender unless the sprite follows the accent, and
`h`, a progress bar's center row) and the alert icons' colors (`R`, `P`,
`M`, `N`, `Y`, `K`, `k`, `y`, `s`); your palette may redefine any of
them.
Register yours and use them as custom properties:

```ts
import { registerSprites } from "osmium-ui";

registerSprites({
  "icon-disk": [
    "................................",
    "....000000000000000000000000....",
    // … 32 rows of 32 characters
  ],
}, { y: "#ffcc00" });
// Now available as var(--osm-sprite-icon-disk), for example as a
// bevel button's --osm-icon.
```

Icons keep their colors when the accent changes. For a sprite drawn in
the accent ramp that should follow it, as the demo's menu bar logo
does, pass `{ accent: "follow" }` as a third argument.

## Native windows on macOS

In a WKWebView app, every Osmium window can be its own borderless
NSWindow. The page fills the web view and draws the whole window,
including its 1px shadow:

```html
<html class="osm-page">
  <link rel="stylesheet" href="osmium.css">
  <body>
    <div id="win" class="osm-page-window">
      <div class="osm-content">…</div>
    </div>
    <script src="overview.js"></script>
  </body>
</html>
```

The page calls `hostWindow` instead of `mountWindow`:

```ts
import { hostWindow } from "osmium-ui";

hostWindow(document.getElementById("win")!, {
  title: "Tank Overview",
  zoom: { standard: { w: 520, h: 380 } }, // zoomed size in a browser tab
  grow: { min: { w: 360, h: 200 } },      // smallest size in a browser tab
});
```

On the Swift side, `OsmiumWindowHost` opens the pages and applies what
their boxes ask for. Keep the host for as long as its windows are open;
the windows only reference it weakly. The host belongs to the main
actor, so keep it in a class that is `@MainActor` too, as this app
delegate is:

```swift
import Cocoa
import OsmiumUI // with Swift Package Manager

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate {
    let host = OsmiumWindowHost(frames: OsmiumFrameStore(prefix: "MyAppFrame."))

    func applicationDidFinishLaunching(_ notification: Notification) {
        let overview = host.add(OsmiumWindowSpec(
            url: Bundle.main.url(forResource: "overview", withExtension: "html",
                                 subdirectory: "web")!,
            title: "Tank Overview", frameKey: "Overview",
            size: NSSize(width: 521, height: 381),
            minSize: NSSize(width: 361, height: 201)))
        host.show(overview)
    }
}
```

In a native window the Swift spec decides the geometry: `size` is the
first and the zoomed (standard) size, both counting the 1px shadow, and
`minSize` makes the window growable and zoomable. Give zoom and grow
boxes only to pages whose spec has a `minSize`. Pass `utility: true`
for a page drawn with `kind: "utility"` and the window floats above
document windows.

Pages loaded from file URLs can't run module scripts, so bundle their
scripts as classic scripts (for example with esbuild's
`--format=iife`), or serve the pages through a URL scheme handler set
up in the host's `configuration` closure.

Add the host with Swift Package Manager:

```swift
.package(url: "https://github.com/L-K-M/osmium-ui.git", from: "0.1.0")
```

and depend on the `OsmiumUI` product, or compile
`macos/OsmiumWindows.swift` into your app directly. It needs macOS 12
or later.

The page talks to the host through the `osmium` script message
handler, which the host registers on each window's web view. It sends
these ops:

| Op | Effect |
| --- | --- |
| `winClose` | Close the window. |
| `winZoom` | Toggle between the user size and the standard size. |
| `winShade` `{on}` | Fold the window to its titlebar and back. |
| `winGrow` | Track the grow box. |
| `winResize` `{dw, dh}` | Keyboard resize from the focused grow box (1px, or 10px with Shift); the host clamps to `minSize` with the top-left corner pinned. |
| `dragWindow` | Move the window with the mouse. |

If your app already relays page messages, pass
`messageHandlerName: nil` and call `host.handle(body, from: webView)`.
Give `hostWindow` your own `post` function to match; the page then
counts as native.

A page that must ask before closing (about unsaved changes, say) passes
`beforeClose` to `hostWindow`. It runs for the close box, Escape,
`hosted.close()` and the native shell's Close command (Command-W, the
Window menu), may return a boolean or a Promise of one for an alert, and
anything but `true` keeps the window open. `hostWindow` installs
`window.__osmiumRequestClose` for the Swift host to call with
`callAsyncJavaScript`; a page that does not use `hostWindow` can define
that function itself, returning a boolean or a Promise of it. Pages
without it close as before, and the `winClose` op still closes at once
because the page has already asked.

Escape closes a hosted window unless the page handles the key itself,
the focus is in a text field, or an alert is up. Pass `escape: "ignore"` for a window
that shouldn't close.

A hosted window is active while its page has the focus. A shell that
knows better which window is active (one whose web view keeps the
focus while the app is in the background, say) passes
`activation: "manual"`: the page's focus and blur then leave the window
alone, and only `hosted.window.setActive()` and alerts with the window
as `parent` change it. An alert draws the window inactive while it is
up; closing it reactivates the window if it was active when the alert
opened, and never deactivates it. So follow the shell and the alerts
together:

```ts
import { hostWindow, isModal, onModalChange } from "osmium-ui";

const hosted = hostWindow(document.getElementById("win")!, {
  title: "Tank Overview", activation: "manual",
});
let key = true;
const sync = () => hosted.window.setActive(key && !isModal());
const unsubscribe = onModalChange(sync);
// Where the shell reports its window's key state changing:
function shellKeyChanged(isKey: boolean) { key = isKey; sync(); }
// When the component goes away:
function teardown() { unsubscribe(); hosted.destroy(); }
```

`hosted.destroy()` removes every listener and observer `hostWindow`
and the window added to the page (Escape, resize, a grow in progress,
focus, blur, the alerts' modal change and the title's resize observer),
so a component can host a window, take it down and host one again
without leaks. An `onModalChange` subscription is the app's own: call
its `unsubscribe()` too. The chrome stays in the element but its boxes,
titlebar and grow box no longer act; remove the element yourself, and
host the next window on a fresh one. A window from `mountWindow` has
the same `destroy()`.

In a plain browser tab, the same page fills the tab and does what a tab
can.

## Browser support

Osmium UI runs in Safari 15.4 and later, current Chromium and Firefox,
and in WKWebView on macOS 12 and later. It relies on the FontFace API,
ResizeObserver and CSS `border-image`.

Strict Content-Security-Policy: the sprite bitmaps are `data:` image URLs
used as CSS backgrounds, so the policy must allow them (`img-src data:`,
or `data:` in `default-src`). The fonts are built from bytes in memory,
not fetched. When `style-src` refuses an inline stylesheet,
`installOsmium()` and `registerSprites()` set the same custom properties
inline on `<html>` through the CSSOM instead, so `'unsafe-inline'` is not
needed for them; the browser still reports the refused `<style>` as a
violation. Verified in Chromium, WebKit and Firefox with `style-src
'self'; script-src 'self'; img-src 'self' data:`: all built-in sprites and 8
fonts load and a window's close box draws.

Under forced colors (Windows High Contrast and its browser
equivalents) a `forced-colors: active` block redraws window and alert
outlines, titlebar edges, muted and disabled text, selections, menu and
menubar highlights, fields, column headers, scroll bars and text view
highlights in system colors. Buttons, pop-ups, tabs, bevels and slider
tracks become flat system-colored controls there, with a CSS triangle
for a pop-up's arrow; the sprite icons and the checkbox and slider
images keep their bitmaps. These rules are additions for accessibility,
not measured from Mac OS 8, and leave normal rendering unchanged.

## Development

```sh
npm install
npm run typecheck
npm test
npm run demo:build
```

The pictures in `docs/` are made from the demo by `scripts/docs.mjs`.
Playwright is not a package dependency; install it temporarily, then
run the script:

```sh
npm install --no-save playwright
npx playwright install chromium
node scripts/docs.mjs
```

It builds the demo, opens it in Chromium at 1024 x 720 with a device
scale factor of 2 and the page clock fixed at 9:41 AM UTC (so the menu
bar clock is reproducible while timers still run), sets the states the
pictures show (Diamonds selected in the Control Panel, Control Panel
selected in the Finder, "read-only documents" selected in the Read Me),
and writes `docs/demo@2x.png` plus each window cropped with 16px of
desktop around it, its icon column hidden.

## Origin

Osmium UI started as the window kit of
[Finsical](https://github.com/L-K-M/Finsical), a retro virtual
aquarium for macOS.

## License

Osmium UI's own code is released under the [Unlicense](LICENSE): the
TypeScript and CSS, the Swift window host, the TrueType writer and the
font encoding, the four arrow glyphs (U+2190..2193) added to Charcoal
12 and Geneva 10, the radio button bitmaps in `src/radiosprites.ts`, the
disclosure triangle bitmaps in `src/disclosuresprites.ts` and the little
arrows in `src/steppersprites.ts` (drawn from the Mac OS 8 Human
Interface Guidelines figures, not captured from the system), and the
demo. The package bundles no third-party libraries.

The Unlicense does not cover the Mac OS 8 bitmaps and icon figures that
Osmium UI reproduces: the Charcoal 12 and Geneva 12, 10 and 9 strikes in
`src/fonts/` (every glyph but those four arrows), from which
`installOsmium()` builds browser fonts, the alert icons and the small
status icons in `src/alertsprites.ts` and `src/statusiconsprites.ts`
(the status icons are drawn in code from the HIG's alert-icon figures,
not captured), and the control bitmaps in `src/controlsprites.ts`
(other than the radio button, disclosure triangle and little arrow
bitmaps above) and the window sprites in `src/sprites.ts`. They were
captured,
redrawn or drawn from Apple's Mac OS 8.0, 8.5 and 9.0 screen output, the
Mac OS 8 Human Interface Guidelines and Mac OS 8.0's Appearance
Extension. This project does not dedicate them to the
public domain and grants no rights in them; Apple keeps whatever
rights it holds. The screenshots in `docs/` contain them as well.
`NOTICE` says the same and ships in the package, so apps that bundle
Osmium UI can carry it with their other notices.

Mac OS, Charcoal, Geneva and Platinum are trademarks of Apple Inc.
Osmium UI is not affiliated with or endorsed by Apple.
