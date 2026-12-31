// @vitest-environment happy-dom
// WebKit before Safari 15.4, the WKWebView of macOS 12.0 to 12.2, has
// neither Array.prototype.at nor Object.hasOwn: Safari 15.4 added both
// (WebKit's release notes for it), and macOS 12.3 shipped with that
// version. The package promises macOS 12 (Package.swift, the demo's
// Info.plist and Makefile), so the kit has to run without them.
//
// Node has both, so each test takes one away around the calls that
// need it and puts it back at once: Node's own modules, happy-dom and
// the test framework call Object.hasOwn too, so whatever touches them
// (a view's destroy, an assertion) runs outside that window.
import { afterEach, expect, it } from "vitest";
import { getAppearance, setAppearance } from "./appearance.js";
import type { AccentChoice } from "./appearance.js";
import { mountListView } from "./listview.js";
import { mountTextView } from "./textview.js";
import type { TextViewFont } from "./textview.js";

/** `body()` with `object[key]` missing, as older WebKit has it. */
async function without<T>(object: object, key: string,
                          body: () => T): Promise<T> {
  const own = Object.getOwnPropertyDescriptor(object, key);
  if (!own) throw new Error(`${key} is not there to take away`);
  Reflect.deleteProperty(object, key);
  try {
    return await body();
  } finally {
    Object.defineProperty(object, key, own);
  }
}

/** An element in the page, for a view to fill. */
function inPage(): HTMLElement {
  const el = document.createElement("div");
  document.body.append(el);
  return el;
}

afterEach(() => {
  document.body.textContent = "";
  setAppearance({ accent: { release: "8.0", name: "Lavender" },
                  highlight: { release: "8.0", name: "Purple" } });
});

it("mounts and refills a list view without Array.prototype.at", async () => {
  const list = await without(Array.prototype, "at", () => {
    const list = mountListView<string>(inPage(), {
      label: "Hosts",
      columns: [{ id: "name", title: "Name", width: 80 }],
      key: (row) => row,
      cell: (row) => row,
    });
    list.setRows(["a", "b", "c"]);
    list.setRows(["c", "a", "b"]); // rows move: some stay where they are
    return list;
  });
  expect(list.rows).toEqual(["c", "a", "b"]);
  expect(list.columnWidths).toEqual({ name: 80 });
  list.destroy();
});

/** What `body` came back with, and the error it threw, if it threw one. */
async function outcome<T>(body: () => T | Promise<T>):
    Promise<{ value: Awaited<T> | null; error: unknown }> {
  try {
    return { value: await body(), error: null };
  } catch (error) {
    return { value: null, error };
  }
}

it("mounts a text view without Object.hasOwn", async () => {
  const { value, error } = await outcome(() =>
    without(Object, "hasOwn", () => {
      const view = mountTextView(inPage(), { label: "Read Me", text: "x" });
      view.setFont("geneva-9");
      const refused = outcome(() => view.setFont("geneva-8" as TextViewFont));
      return { view, refused };
    }));
  expect(error).toBeNull();
  expect(value!.view.font).toBe("geneva-9");
  expect((await value!.refused).error).toBeInstanceOf(RangeError);
  value!.view.destroy();
});

it("sets named colors without Object.hasOwn", async () => {
  const { value, error } = await outcome(() =>
    without(Object, "hasOwn", () => {
      setAppearance({ accent: { release: "8.5", name: "Bondi" },
                      highlight: { release: "8.0", name: "Red" } });
      const current = getAppearance();
      const unknown =
        { release: "8.5", name: "Nope" } as unknown as AccentChoice;
      const refused = outcome(() => setAppearance({ accent: unknown }));
      return { current, refused };
    }));
  expect(error).toBeNull();
  expect(value!.current).toEqual({
    accent: { release: "8.5", name: "Bondi" },
    highlight: { release: "8.0", name: "Red" },
  });
  expect((await value!.refused).error).toBeInstanceOf(RangeError);
  expect(getAppearance()).toEqual(value!.current);
});
