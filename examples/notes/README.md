# Notes example

A small complete Osmium UI program in one page: a menu bar, a window,
edit text, Add and Delete buttons, a sortable list view, alerts and
Balloon Help.

- `index.html` has the menu bar, the window element and the markup.
- `main.ts` mounts everything and holds the notes in memory.
- `notes.css` places the window on the desktop and lays out its content.
- `build.mjs` bundles the TypeScript and copies the stylesheet.

From the repository root:

```sh
npm install
node examples/notes/build.mjs --serve
```

Open the address it prints. Without `--serve`, the built files are in
`examples/notes/dist` and `index.html` can be opened there.

To use the example in a project that installed `osmium-ui` with npm,
copy `index.html`, `main.ts`, `notes.css` and `build.mjs` into a folder,
install `esbuild` there (`npm install --save-dev esbuild`), and run
`node build.mjs`. The script imports `osmium-ui` from `node_modules`
when it is not inside the Osmium UI source tree.

What to try:

- Type a note and press Return, or click Add.
- Click a column heading to sort; double-click a row to read it in an
  alert.
- Select a note and press Delete (or click Delete…): the caution alert
  defaults to Cancel, and Delete removes it. Text typed in the new-note
  field is kept while a dialog is open or cancelled.
- A long note opens in a scrollable alert whose OK stays on screen;
  Page Up/Down and Home/End scroll the note, Return presses OK, and its
  text can be selected.
- Choose Show Balloons from the Help menu, then rest the pointer on a
  control.
- Use the Notes menu for About, New Note (Command-N) and Delete Note…
  (dimmed when nothing is selected).
