// Notes: a small complete Osmium UI program. A menu bar, a window, an
// edit text and Add/Delete buttons, a sortable list view, alerts and
// Balloon Help, in one file.
import {
  MENU_SEPARATOR, attachBalloon, balloonMenuItem, bindDialogKeys,
  centerText, installOsmium, mountListView, mountMenuBar, mountWindow,
  pushButton, showAlert,
} from "osmium-ui";
import type { ListViewSort, OsmiumListView } from "osmium-ui";

interface Note {
  readonly id: string;
  readonly text: string;
}

const starter: readonly string[] = [
  "Welcome to Notes. Type a note and press Return to add it.",
  "Click a column heading to sort; double-click a row to read it.",
  "Select a note and click Delete… to remove it.",
];
const notes: Note[] = starter.map((text, i) => ({ id: `note-${i + 1}`, text }));
let nextId = notes.length + 1;
let selectedKey: string | null = null;
let sort: ListViewSort = { column: "note", order: "normal" };

void installOsmium().catch(() => {});

const menubar = document.getElementById("menubar")!;
const win = mountWindow(document.getElementById("win")!, { title: "Notes" });
const input = document.getElementById("note-input") as HTMLInputElement;
const addButton = document.getElementById("add") as HTMLButtonElement;
const deleteButton = document.getElementById("delete") as HTMLButtonElement;
const count = document.getElementById("count")!;
const listHost = document.getElementById("notes-list")!;

const sortedNotes = (): Note[] => {
  const sign = sort.order === "reversed" ? -1 : 1;
  return [...notes].sort((a, b) => {
    const order = sort.column === "chars"
      ? b.text.length - a.text.length || b.text.localeCompare(a.text)
      : a.text.localeCompare(b.text);
    return sign * order;
  });
};

let list: OsmiumListView<Note>;
list = mountListView<Note>(listHost, {
  label: "Notes",
  columns: [
    { id: "note", title: "Note", width: 120, grow: 1, sort: "ascending" },
    { id: "chars", title: "Characters", width: 90, align: "right",
      sort: "descending" },
  ],
  sort,
  sortOrderButton: "none",
  emptyText: "No notes yet. Write one above.",
  key: (note) => note.id,
  cell: (note, column) => column.id === "chars"
    ? String(note.text.length) : note.text,
  onSort(next) {
    sort = next;
    list.setRows(sortedNotes());
  },
  onSelect(key) {
    selectedKey = key;
    updateDelete();
  },
  onOpen(key) {
    const note = notes.find((n) => n.id === key);
    if (note) readNote(note);
  },
});

/** Open a note in an alert; long notes scroll inside the message with
 * Page Up/Down and Home/End, while Return still presses OK. */
function readNote(note: Note): void {
  const alert = showAlert({
    kind: "note",
    message: note.text,
    parent: win,
  });
  const message = alert.element.querySelector<HTMLElement>(
    ".osm-alert-message");
  // Let the message keep its own wheel and touch scrolling; the alert's
  // box and layer otherwise cancel those for the whole page.
  message?.addEventListener("wheel", (e) => e.stopPropagation(),
                            { passive: true });
  message?.addEventListener("touchmove", (e) => e.stopPropagation(),
                            { passive: true });
  // A window capture listener runs before modal.ts's document capture
  // listener, and only while this alert is the top one takes keys.
  const onKey = (e: KeyboardEvent) => {
    if (!alert.element.classList.contains("osm-top") || !message) return;
    if (e.key !== "PageDown" && e.key !== "PageUp" &&
        e.key !== "Home" && e.key !== "End") return;
    const page = Math.max(16, message.clientHeight - 16);
    if (e.key === "PageDown") message.scrollTop += page;
    else if (e.key === "PageUp") message.scrollTop -= page;
    else if (e.key === "Home") message.scrollTop = 0;
    else message.scrollTop = message.scrollHeight;
    e.preventDefault();
    e.stopPropagation();
  };
  window.addEventListener("keydown", onKey, true);
  void alert.result.finally(() => {
    window.removeEventListener("keydown", onKey, true);
  });
}

function updateDelete(): void {
  deleteButton.disabled = selectedKey === null;
}

function updateCount(): void {
  count.textContent = `${notes.length} ${notes.length === 1 ? "note" : "notes"}`;
  centerText(count);
}

function addNote(): void {
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }
  const note: Note = { id: `note-${nextId++}`, text };
  notes.push(note);
  input.value = "";
  selectedKey = note.id;
  list.setRows(sortedNotes());
  list.select(note.id);
  input.focus();
  updateCount();
  updateDelete();
}

/** A short one-line version of a note for the delete confirmation. */
function preview(text: string): string {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > 72 ? `${line.slice(0, 72)}…` : line;
}

function deleteSelected(): void {
  const note = notes.find((n) => n.id === selectedKey);
  if (!note) return;
  void showAlert({
    kind: "caution",
    message: `Delete “${preview(note.text)}”?`,
    explanation: "This can’t be undone.",
    buttons: { ok: "Delete", cancel: "Cancel" },
    defaultButton: "cancel",
    parent: win,
  }).result.then((result) => {
    if (result !== "ok") return;
    const at = notes.findIndex((n) => n.id === note.id);
    if (at >= 0) notes.splice(at, 1);
    selectedKey = null;
    list.setRows(sortedNotes());
    list.select(null, "silent");
    updateCount();
    updateDelete();
  });
}

function about(): void {
  void showAlert({
    kind: "note",
    message: "Notes 1.0",
    explanation: "A small complete example program built with Osmium UI: " +
      "a menu bar, a window, edit text, a list view, buttons, alerts and " +
      "Balloon Help.",
  }).result;
}

pushButton(addButton, addNote);
pushButton(deleteButton, deleteSelected);
bindDialogKeys(addButton, null, { ok: addNote, active: () => true });

mountMenuBar(menubar, [
  { title: "Notes", items: () => [
    { title: "About Notes…", action: about },
    MENU_SEPARATOR,
    { title: "New Note", key: "N", action: () => input.focus() },
    { title: "Delete Note…",
      ...(selectedKey ? { action: deleteSelected } : {}) },
  ] },
  { title: "Help", items: () => [balloonMenuItem()] },
]);

attachBalloon(input, { content: "New note\n\nType a note here, then " +
  "press Return or click Add." });
attachBalloon(addButton, { content: "Add button\n\nAdds what you typed " +
  "to the list." });
attachBalloon(deleteButton, { content: () => deleteButton.disabled
  ? "Delete button\n\nSelect a note in the list first."
  : "Delete button\n\nRemoves the selected note after asking." });
attachBalloon(listHost, { content: "Notes list\n\nClick a heading to " +
  "sort, double-click a row to read it, or select a row and press " +
  "Delete or click Delete…." });

// Delete works while the list has the keyboard, as its balloon says.
listHost.addEventListener("keydown", (e) => {
  if (e.key !== "Delete" && e.key !== "Backspace") return;
  if (e.metaKey || e.ctrlKey || e.altKey || !selectedKey) return;
  e.preventDefault();
  deleteSelected();
});

list.setRows(sortedNotes());
updateCount();
updateDelete();
