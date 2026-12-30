// A movable modal dialog for the demo's own dialogs (Foolscap's Open
// and Save As). The library's showModalDialog does the work: a document
// window's frame and title bar without boxes, holding the rest of the
// page until it closes.
import { showModalDialog } from "../src/index.js";
import type { OsmiumWindow } from "../src/index.js";

export interface DemoDialog {
  readonly window: OsmiumWindow;
  /** The dialog's content area, to fill. */
  readonly content: HTMLElement;
  /** Wire Return and Escape to the dialog's buttons. */
  bindKeys(ok: HTMLButtonElement, cancel: HTMLButtonElement,
           actions: { ok(): void; cancel(): void }): void;
  /** Take the dialog down and give the page back. */
  close(): void;
}

export interface DialogOptions {
  readonly title: string;
  /** The drawn window's size. */
  readonly width: number;
  readonly height: number;
  /** The window the dialog is about, drawn inactive while it is up. */
  readonly parent?: OsmiumWindow;
  readonly onBeep?: () => void;
}

export function openDialog(opts: DialogOptions): DemoDialog {
  const d = showModalDialog({
    title: opts.title,
    width: opts.width,
    height: opts.height,
    ...(opts.parent ? { parent: opts.parent } : {}),
    ...(opts.onBeep ? { onBeep: opts.onBeep } : {}),
  });
  return {
    window: d.window,
    content: d.content,
    bindKeys: (ok, cancel, actions) => { d.bindKeys(ok, cancel, actions); },
    close: () => d.close(),
  };
}
