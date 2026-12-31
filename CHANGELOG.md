# Changelog

## Unreleased

## 0.4.0 - 2026-12-31

Everything since v0.3.0 ships here. The 0.3.1 version bump was committed
but never tagged or published, so an app pinned to that commit gets the
same APIs from this release.

- Add `attachWindowMovement(el, options)` for a window that floats in a
  browser tab: it returns the `onDrag`, `onGrow` and `onZoom` callbacks
  to give `mountWindow`, plus `destroy()` for a press in progress.
  Dragging, growing and zooming keep the title bar reachable, and a
  zoom restores the frame the previous zoom reached.
- Add `mountIconView`: a Finder-style icon view over keyed rows, with
  keyboard selection, type-select, `reveal(key)`, context menus and its
  own empty and loading text.
- Add `showModalDialog`: movable modal dialogs with content of one's own,
  `bindKeys(ok, cancel, actions)` and a place in the alert modal stack.
  The frame is the document window's, without its boxes.
- Add `mountDisclosure`, `mountStepper` (little arrows beside a number
  field) and `mountStatusIcon` (stop, caution and note), and radio
  buttons drawn with `.osm-radio` markup. Their bitmaps are drawn from
  the Mac OS 8 Human Interface Guidelines, not captured from Mac OS 8;
  `NOTICE` and the README say so.
- Add a Window menu of open windows (`windowMenu`, `windowMenuItems`,
  `WindowMenuEntry`); `OsmiumWindow.active` reports the active window.
- Add utility windows: `mountWindow({ kind: "utility" })` draws the
  crosshatched drag region, and the native host floats such a window.
- List views take `selection: "multiple"` with `selectedKeys`,
  `selectKeys` and `onSelectionChange`; tree rows take `depth`,
  `disclosure`, `onDisclosure` and `indent`; `reveal(key)` scrolls a row
  into view without selecting it, and the menu key opens the row menu.
- Menus take `submenu` entries; menu bar titles move with the arrow
  keys; `setMenus` keeps the focused title; `OsmiumMenuBar.destroy()`
  removes everything the bar added; `Popup.close()` closes without
  choosing; `isMenuOpen()` is exported; menus stay inside the viewport
  and follow the title or button they belong to.
- Menu key equivalents also match the physical key on layouts that type
  a non-Latin script, after an exact character match fails.
- `setEnabled` takes a push button or pop-up as well as an input, and a
  control that dims while it has the keyboard keeps the focus and is
  marked `aria-disabled` until focus leaves. Dimmed slider ticks and the
  focus rings of inactive windows follow the measured artwork.
- `HostOptions.beforeClose` lets a page ask before its window closes,
  from its own close box, Escape, `hosted.close()` and the native
  shell's Close command.
- `WindowOptions.onResize` makes the grow box usable from the keyboard,
  the titlebar boxes are real buttons with larger pointer targets, and
  long or empty titles stay inside the frame.
- Startup works under a strict Content-Security-Policy, a refused font
  install can be retried, list views work without inline style sheets,
  and two copies of the library in one page share one installation,
  appearance, list numbering and open-menu registry.
- Balloon Help attached to a `<label>` describes the control the label
  belongs to, and an attachment is released when its target leaves the
  page.
- A scroll bar track press pages in the direction it started and stops
  when the thumb passes the pointer; a press ends when its element
  leaves the page; a wheel over list view headers scrolls the rows.
- Keyboard and reading order: text views show a focus ring and draw
  right-to-left selections correctly, forced colors redraw the chrome
  with system colors, a sorted column header keeps a readable focus
  ring, lists keep focus when their rows change, checked menu items are
  named by their title, and an alert without a message keeps an
  accessible name.
- `stopCentering` is exported, `OsmiumTabs.destroy()` restores what the
  mount changed, and `trackPress` returns a function that ends a press
  and removes its listeners.
- The library no longer needs `Array.prototype.at` or `Object.hasOwn`,
  so list views, text views and `setAppearance` work in WebKit before
  Safari 15.4, and the package ships `osmium.css.d.ts` so that
  `import "osmium-ui/osmium.css"` type-checks.
- Demo, docs and packaging: a control gallery page, a complete Notes
  example under `examples/notes`, a phone layout, refreshed pictures in
  `docs/` with their generator `scripts/docs.mjs`, a README quick start
  and contents, and a demo app whose version follows the package's.

- The package ships `NOTICE`, and the README's License section says
  the same: the Unlicense covers Osmium UI's own code, not the Mac OS 8
  bitmap fonts, icons and control and window bitmaps it reproduces
  (`src/fonts/`, `src/alertsprites.ts`, `src/controlsprites.ts`,
  `src/sprites.ts`). The demo's About window and Read Me say so too.
- Hosted windows take `activation`: `"page"` (the default, as before)
  or `"manual"`, where the page's focus and blur leave the window alone
  and only `window.setActive()` and alerts with the window as `parent`
  change it. An alert still draws its parent inactive, and reactivates
  it on closing if it was active before. `isModal()` and
  `onModalChange(listener)` are exported; the listener hears the page
  turn modal and back, once each time the alert stack goes from empty
  to not and back, after the parent is redrawn. `HostedWindow.destroy()` and
  `OsmiumWindow.destroy()` remove every listener and observer they
  added to the page (Escape, resize, a grow in progress, focus, blur,
  the modal change, the title's resize observer), so windows can be
  hosted and taken down again and again without leaks; the chrome stays
  but no longer acts.
- List views take `setEmptyText` and `setLoadingText`, which update a
  shown placeholder in place. Their `destroy()` now also destroys the
  scroll bars, stops re-centering the placeholder and removes the
  host's listeners, so no resize observer is left observing and a host
  can take a new list view. List boxes (`mountList`) and text areas
  (`mountTextArea`) get a `destroy()` as well.
- Pop-up menus take `{ title, disabled }` items besides strings and
  `MENU_SEPARATOR`: a disabled one is drawn dimmed, like a menu bar's
  dimmed items, and the pointer, the arrow keys and type-select pass it
  by; it can still be the current item. String items and enabled
  object items are drawn as before. `Popup.destroy()` closes an open
  menu, ends a press on the button and removes every listener and
  registration the pop-up made.
- Add contextual menus (`showContextMenu`): a Mac OS 8 menu at a point,
  for Control-click, right-click and the menu key, drawn and keyed with
  the menu bar's code (now shared in `src/menu.ts`). Measured in Mac OS
  8.0's Finder 8.0 in an emulator: the outline's top-left pixel on the
  hot spot; a flip to the left of the hot spot when the menu would pass
  the right edge; the push back that keeps 3 columns right of and 5 rows
  below the outline, a flipped menu's too; after about half a second
  (520 ms stayed open, 550 ms closed; 533 ms, 32 ticks, is assumed), the
  release of the opening press choosing the item under it or else
  closing the menu, and a sooner one off the items leaving it open; a
  click outside only closing the menu; and a highlighted first or last
  item coloring its bevel row. Five captured menus and five highlights
  render with 0 differing pixels, submenu triangles and the emulator's
  pointer masked. Not measured: dimmed items and check marks (the
  Finder's contextual menus have none; they are the menu bar's),
  placement past the left or top edge, and menus taller than the window.
  Released over an item within the half second, the emulator chose it in
  22 of 47 trials and left the menu open in the rest, so that isn't
  known; here such a release always chooses. The keyboard (arrows,
  Return, Space, Escape, Tab, first letters) is Osmium's; Mac OS 8.0
  ignores keys in menus. An alert closes the menu, and none opens under
  one. The demo's Finder rows, desktop and desktop icons have contextual
  menus.
- Add chasing arrows (`mountChasingArrows`, `.osm-arrows`): the
  Appearance Manager's asynchronous arrows, 16 x 16, with `start()`,
  `stop()` and `destroy()`. The eight frames are the bitmaps in Mac OS
  8.0's Appearance Extension (CDEF 7, "Chasing Arrows"), in black, or
  in 88 in an inactive window, where they keep turning. Captured from
  Mac OS 8.0's Finder in an emulator (a window header while it expands
  folders), all eight frames match those bitmaps in both states, and
  Osmium's renders match the captures with 0 differing pixels over the
  arrows and a 1px margin. They step every 6 ticks (100 ms), the
  Finder's pace in the emulator when it wasn't busy (the CDEF allows
  2); not checked on real hardware.
  Inside a placard they sit where the Finder puts them, 4px in and 2px
  down. Not Mac OS: stopped arrows draw nothing and are `aria-hidden`,
  and `prefers-reduced-motion` holds frame 0. The disabled look was
  not captured and isn't offered.
- The demo's Finder window turns chasing arrows in its header for two
  seconds whenever it opens, in place of the header's text.
- Add the indeterminate progress bar, Mac OS 8's barber pole: add
  `osm-indeterminate` to `.osm-progress` (CSS only; mark it
  `role="progressbar"` without `aria-valuenow`). The stripe tile is
  read from Mac OS 8.0's Appearance Extension ('CDEF' 5, the same in
  8.1): each row 8px of an accent color and 8px of a gray, one pixel
  further right than the row above, the accent running A5 A4 A3 A2 A1
  A2 A3 A4 A5 A6 down the ten rows over 55 77 aa bb ff dd bb 99 77 55,
  and A2 over dd in an inactive window, where the rim goes and the
  stripes keep moving. QuickDraw never started a stripe in the last
  column, which repeats the one before it; Osmium does the same at any
  width. The stripes follow `setAppearance`, through a new accent
  palette key, `j` (A5). Captures of the Finder's "Preparing to copy…"
  bar render with 0 differing pixels over the bar, its rim and 1px of
  window around it: Mac OS 8.0 in Lavender and Ivy, active and
  inactive, and Mac OS 8.5 in Lavender. Every captured step (96 in 8.0,
  13 in 8.5) moved the stripes 4px right, as the CDEF's four phases do.
  The pace is the Finder's, not the control's: the CDEF steps whenever
  the application idles it, at most every 2 ticks. Osmium steps
  alternately 6 and 19 ticks apart (a 50-tick cycle), the pace 8.0's
  Finder kept in the emulator (Infinite Mac, at an unknown emulated
  CPU speed) while it counted the items to copy: 84 intervals in 12
  runs, 5 to 9 and 16 to 21 ticks, with the short wait on different
  steps from run to run. 8.5's Finder there stepped every 16 to 34
  ticks. The first frame is 8.0's CDEF's first, which stays still
  under `prefers-reduced-motion`. The Finder showed it for about 13
  ticks (4 to 23), as the CDEF's first idle call redraws it before
  stepping; Osmium shows it for 6. Derived, not captured: 8.0 accents
  other than Lavender and Ivy (the CDEF reads the same entries of any
  table) and 8.5 variations other than Lavender. Not included: the
  1-bit black and white stripes.
- The demo's Controls dialog has an indeterminate progress bar beside
  its buttons.
- Add text views (`mountTextView`): a document window's text as
  TeachText and SimpleText show it in Mac OS 8, on a native textarea.
  White, wrapped to the width with no horizontal scrolling, a vertical
  scroll bar over the content's edges and a blank 15px strip along the
  bottom beside the grow box. The geometry is measured from SimpleText
  1.4 on Mac OS 8.0 in an emulator; typed text, a wrapped long line, a
  resized window and an inactive window's framed selection render with
  0 differing pixels against the captures. The view adds TextEdit's
  single-level undo (by edit groups, undoing again redoes; Command-Z and
  the browser's Undo go to it), `"read-only"` documents that report
  typing to `onRejectedEdit`, a `maxLength` reported to `onLimit`, cut,
  copy, paste and clear that reject when the browser refuses the
  clipboard, double-click selection without the trailing space, and
  TextEdit's highlight where the browser draws none: an outline in an
  inactive window, a fill while a menu has the keyboard. `destroy()`
  disconnects its observers and listeners. Not TextEdit:
  the browser's caret sits 1px right, the browser's own selection
  doesn't run to the text rectangle's edges, Tab moves the focus, the
  text is plain, and a read-only document's text can be selected and
  copied. Not captured: the inactive bottom strip (55, like the frame)
  and the outline with a colored highlight (black).
- Add Geneva 12 (`--osm-font-document`, `.osm-document`), the document
  font of TeachText and SimpleText, extracted from SimpleText 1.4's
  text in Mac OS 8.0: ASCII and ten punctuation marks; a separately
  captured line matches with 0 differing pixels. Its leading is folded
  into the descent for TextEdit's 16px line. `installOsmium` registers
  it with synthesized bold.
- Menu bars take keyboard equivalents: a `MenuItem`'s `key` is drawn
  after the command key symbol, as SimpleText 1.4's menus draw it, and
  Command-key (Control-key where there is no Command key; `commandKey`
  chooses) chooses the item, flashing its title. Only enabled items
  claim keys, so browser shortcuts and text fields keep the rest; keys
  a control handled, keys under an alert or an open menu and keys aimed
  at an inert menu bar or one outside a modal `<dialog>` are left
  alone. `keyDispatch: "browser"` leaves a key to the
  browser (Cut, Copy and Paste in a text field). Items can show a check
  mark (`checked`).
- `mountMenuBar` returns a handle (`OsmiumMenuBar`) whose `setMenus`
  replaces the menus, for an application's own menus while its window
  is in front. Callers that ignored the old `void` result are unaffected.
- Menu bar menus leave 9px after an item without a key, 3px less than
  before (pop-up menus keep 12): SimpleText's File, Edit and Help menus,
  now reproduced with 0 differing pixels, measure so.
- Charcoal 12 has the command key symbol (U+2318), measured from
  SimpleText's menus. Its advance can't be read from a menu; 10 is
  chosen, which puts the key letter on its measured pen.
- `attachScrollbar` takes a function for its arrow step, read at each
  step (a line height that follows the font). Its `Scrollbar` has
  `destroy()`, which removes the bar and disconnects its resize
  observer.
- The demo has Foolscap, a text editor in the manner of TeachText 7.0,
  with its own menus in the menu bar while its window is in front, a
  movable modal Open dialog of sample documents (and text files from
  disk), Save and Save As that download a text file, a Save Changes
  alert, fonts and sizes, and a read-only Read Me that tours the kit.
  The Finder's menus have keyboard equivalents, and its window lists
  Foolscap and the Read Me. The native demo has an editor page, which
  closes without asking about unsaved changes (`hostWindow` has no
  close hook).
- Add accent and highlight colors (`setAppearance`, `getAppearance`,
  `nearestAccent`): Mac OS 8.0's 18 accent colors and 8.5's 20
  variations, and both releases' highlight colors, transcribed from
  Apple's own color tables, plus Black & White and any color (the
  panel's Other…). An accent recolors menu and menu bar highlights,
  scroll and slider thumbs, progress bars (the center row white for 8.0
  tables, the lightest color for 8.5 ones) and focus rings; the
  highlight colors list selections and selected text. Apps style their
  own elements with `--osm-accent-0` to `--osm-accent-7`,
  `--osm-highlight`, `--osm-highlight-text` and `--osm-focus-ring`, and
  `registerSprites(…, { accent: "follow" })` redraws a sprite in the
  accent. Not Mac OS: accents derived from any color (Apple offered
  only its tables), and focus rings that step to a darker accent color
  where A3 has less than 3:1 contrast on the dialog face. Inferred, not
  captured: the thumbs' color roles for accents other than Lavender
  and the inactive progress fill (A2). The Black & White accent is not
  offered; how Mac OS drew it was not measured. With the default
  Lavender every accent-colored pixel is unchanged. The demo's
  Appearance window now sets the variation and highlight color, with a
  browser color input for Other… (Osmium has no Color Picker).
- The default highlight is now Purple (black text on #ccccff) instead
  of Black & White, for list selections and selected text. Mac OS 8.0
  captures disagree on its default (one machine Black & White, another
  Purple); Mac OS 8.5's standard theme uses Purple. Call
  `setAppearance({ highlight: "black-white" })` for the old look.
- Add list views (`mountListView`): a Finder list view over any data,
  with column headers that pick the sort column, a sort order that
  applies to the whole list (normal or reversed, as Finder 8.1's), the
  sort order button above the vertical scroll bar, optional column
  resizing by the header dividers (Finder 8.5), small icons with
  accessible labels, app classes per row, controls inside cells, empty
  and loading placeholders, and `contentHeight` for resize to fit. Rows
  are keyed: `setRows` keeps each row's elements, its cells' nodes, the
  selection and the reader's place, and holds updates back while a
  press in the rows lasts. Keyboard: arrows, Home, End, Page keys,
  Return, Space for the selected row's control, and type-select that
  takes spaces. Screen readers get a grid with a status placeholder.
  The sort order button is measured from Mac OS 9.0 (Finder and
  Sherlock 2 agree pixel for pixel, and its 16th column is the list's
  black edge, as in the Finder); no 8.x list view capture was found.
  Not captured and approximated: the reversed button (the pyramid
  upside down, its steps keeping their shading), pressed headers and
  button (not drawn pressed), the divider's hit zone, cursor and
  narrowest width. Not Mac OS 8: `grow` widths, the placeholders, icon
  headers, Home, End and Page keys moving the selection, and a mouse
  drag moving the one selected row where the Finder selects a group.
  Measured with `osmium.css` at 4096 rows of six columns, every row in
  the DOM took Chromium 10 ms and WebKit 24 ms per inserted row and 0.2
  s and 0.7 s to reorder; above 1000 rows only the rows near the view
  get elements, which brings 4096 rows to 2 to 5 ms per insert and
  about 30 ms per reorder in Chromium, WebKit and Firefox, at the cost
  of find-in-page (`rendering: "all"` keeps every row).
- Unsorted list-view column headers (`.osm-colhead`) now end in the
  bevel Mac OS draws at their right edge, a column of 88 and a column
  of 33, which Osmium left out; titles stop 2px short of it. Measured
  from Mac OS 9.0's Finder and identical in Mac OS 7.6's Extensions
  Manager (Apple TN1091, figure 1); no Mac OS 8.x list view capture was
  found. The demo's Finder window changes by exactly those two columns
  at each unsorted header's right end. Sorted headers already matched.
- The demo's Finder window runs on `mountListView`, with the sort order
  button and column dividers to drag. Otherwise it draws as before,
  pixel for pixel, except that the selected name takes the highlight
  color rather than black.
- Add edit text: `<input class="osm-edit">` draws the Platinum field
  (22px, or 20px with `osm-compact`) with its bevel, the accent focus
  ring and the Highlight Color text highlight, and
  `<div class="osm-edit-area">` frames a multi-line `<textarea>`, to
  which `mountTextArea` adds a scroll bar. Measured from Mac OS 8.0
  Find File in an emulator (active and inactive) and Mac OS 9.0 Date
  Formats (focus ring). The disabled look wasn't captured and copies
  the inactive one; the bevel's top-right and bottom-left pixels are
  left open where Find File draws them gray; the caret sits one pixel
  right of TextEdit's; the selection doesn't run on to the field's
  right edge. A dimmed text area's scroll bar is blank and edged in
  the frame's gray, not captured either; labels beside fields stay
  black in an inactive window, where Mac OS 8.0 dims them. Placeholder
  text is an addition Mac OS 8 didn't have. The demo has a File
  Sharing window.
- `setEnabled` takes text fields and text areas.
- `bindDialogKeys` passes Return, Enter and Escape typed in a one-line
  edit text (`input.osm-edit`) on to the dialog's buttons, as the
  Dialog Manager does, unless the field's own handler calls
  `preventDefault()` or an input method is composing. Other text
  fields and text areas keep their keys, as before.
- Edit text shows its focus ring on any focus, not only while you use
  the keyboard: the ring marks where typing goes.
- Add Balloon Help (`attachBalloon`, `setBalloonHelp`, `balloonHelp`,
  `onBalloonHelpChange` and `balloonMenuItem` for a Help menu's Show
  Balloons / Hide Balloons). The balloon's body, its eight tails, its
  Geneva 9 text layout and its golden-ratio sizing are measured from
  Mac OS 8.0 in an emulator; rendered balloons match 13 captures with 0
  differing pixels. Not Mac OS: a `"hover"` trigger for apps without a
  Help menu, keyboard-focus balloons and Escape. Approximations: the
  order variants are tried in, the `"pointer"` tip, and the styling of
  rich (Node) content, including its synthesized bold Geneva 9, which
  `installOsmium` now registers. The sizing doesn't reproduce the Hide
  Balloons item's own balloon. The demo desktop has a Help menu and
  balloons on its controls, windows and icons.
- Add alert boxes (`showAlert`): stop, caution and note alerts with a
  message, an optional explanation and up to three buttons, which hold
  the page until a button is pressed. Return and Enter press the
  default button, Escape and Command-period the cancel button, and Tab
  stays inside the alert; the page behind is inert, menu bar titles dim
  and the parent window draws inactive. The frame, the stop and caution
  icons and the layout are measured from Mac OS 8.0's Finder alerts
  (Chromium's rendering of both, with grayscale text antialiasing,
  matches the captures pixel for pixel),
  and the placement from its Stickies, Process Manager and AppleCD
  Audio Player alerts. Not captured from a running system: the movable
  alert's title bar and the note icon come from the Mac OS 8 HIG's
  figures, and StandardAlert's own layout was never seen, so the
  explanation's spacing, the third button's place, button widths past
  59px and the growth rules are derived. Unlike Mac OS 8.0, menu bar
  icon titles keep their colors, the Help menu doesn't stay enabled,
  movable alerts drag live rather than as an outline, and no sound
  plays (`onBeep` is the hook). The demo has an Alerts window, also as
  a one-window page, and Special > Empty Trash….
- `bindDialogKeys` returns a function that removes its key handling.
- The native window host clips each window to its outline and drop
  shadow, so WebKit's white backdrop no longer shows as a stray pixel
  beside the shadow's ends (top right and bottom left).
- Add tab controls (`mountTabs`), measured from Mac OS 8.5's
  Appearance control panel: slanted Platinum tabs over a pane that
  shows one panel at a time, following the WAI-ARIA tabs pattern. The
  demo has a tabbed Appearance window. Pressed tabs and tabs in an
  inactive window weren't captured, so they keep the normal look.
- Add horizontal scroll bars: `attachScrollbar` takes an axis, and
  `mountList` a `scrollbars: "both"` option and a `header` whose column
  headers scroll sideways with the rows. The demo's Finder scrolls
  sideways when narrow instead of truncating its columns.
- Add menu separators (`MENU_SEPARATOR`) to pop-up menus, and the menu
  bar (`mountMenuBar`), which moves into the kit from the demo.
- Center bevel button icons, so bevel buttons can be wider than 40px,
  such as Desktop Pictures' 54 x 40 pane buttons.
- Lists no longer select a row when a tap only stops a scroll on a
  touch screen.
- Prepare the Swift window host and the demo app for Swift 6: they are
  explicitly main-actor isolated, and CI builds them in Swift 6
  language mode.
- Import the Mac OS 8 appearance kit from Finsical as Osmium UI: document
  windows with titlebar boxes, pinstripes, grow box and windowshade, plus
  the full control set, pixel-faithful in HTML and CSS.
- Ship the classic behaviour: mouse tracking, default-button pulses, and
  the rest of the interaction model from Mac OS 8.
- Add `osmium.css` with the one-window page layout and the demo pages:
  desktop, controls, Finder list view, control panel and About window.
- Add the Swift package (`macos/OsmiumWindows.swift`) wrapping the web UI
  for WKWebView apps, and a demo macOS app.
- Add pixel fonts (Geneva 9/10, Charcoal 12) as TypeScript data.
- Add CI (web checks on Ubuntu, SwiftPM compile and demo build on macOS).
