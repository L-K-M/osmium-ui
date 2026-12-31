// @vitest-environment happy-dom
// hostWindow's beforeClose hook: the page can ask about unsaved changes
// before its window closes from the close box, Escape, close() or the
// native shell, and the shell asks through window.__osmiumRequestClose.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hostWindow } from "./host.js";
import type { HostedWindow, HostOptions, WindowOp } from "./host.js";

const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
let windows: HostedWindow[] = [];
let error: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  document.body.textContent = "";
  delete (window as unknown as Record<string, unknown>)["__osmiumRequestClose"];
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
  });
  error = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  for (const h of windows) h.destroy();
  windows = [];
  delete (window as unknown as Record<string, unknown>)["__osmiumRequestClose"];
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  error.mockRestore();
});

function host(opts: Partial<HostOptions> = {}) {
  const el = document.createElement("div");
  document.body.append(el);
  const ops: WindowOp[] = [];
  const h = hostWindow(el, {
    title: "Report", post: (op) => ops.push(op), ...opts,
  });
  windows.push(h);
  const closeWins = () => ops.filter((o) => o.op === "winClose").length;
  const clickBox = (cls: string) => el.querySelector(cls)!.dispatchEvent(
    new MouseEvent("click", { detail: 0, bubbles: true }));
  return { el, ops, h, closeWins, clickBox };
}

describe("beforeClose", () => {
  it("asks on the close box and keeps the window open unless it returns true", () => {
    let allow = false;
    let calls = 0;
    const { clickBox, closeWins } = host({
      beforeClose: () => { calls++; return allow; },
    });
    clickBox(".osm-close");
    expect(calls).toBe(1);
    expect(closeWins()).toBe(0);
    allow = true;
    clickBox(".osm-close");
    expect(calls).toBe(2);
    expect(closeWins()).toBe(1);
  });

  it("waits for an async answer and ignores requests while one is pending", async () => {
    let answer: ((v: boolean) => void) | undefined;
    let calls = 0;
    const { clickBox, closeWins } = host({
      beforeClose: () => {
        calls++;
        return new Promise<boolean>((r) => { answer = r; });
      },
    });
    clickBox(".osm-close");
    expect(calls).toBe(1);
    clickBox(".osm-close");
    expect(calls).toBe(1);
    answer!(false);
    await wait();
    expect(closeWins()).toBe(0);
    clickBox(".osm-close");
    expect(calls).toBe(2);
    answer!(true);
    await wait();
    expect(closeWins()).toBe(1);
  });

  it("also asks for Escape, close() and the shell's question", async () => {
    let allow = false;
    const { el, h, closeWins } = host({
      beforeClose: () => allow,
    });
    window.dispatchEvent(new KeyboardEvent("keydown", {
      key: "Escape", bubbles: true,
    }));
    await wait(5);
    expect(closeWins()).toBe(0);
    h.close();
    expect(closeWins()).toBe(0);
    allow = true;
    window.dispatchEvent(new KeyboardEvent("keydown", {
      key: "Escape", bubbles: true,
    }));
    await wait(5);
    expect(closeWins()).toBe(1);
    h.close();
    expect(closeWins()).toBe(2);

    // The bridge only answers; it does not post winClose itself.
    const bridge = (window as unknown as {
      __osmiumRequestClose?: () => boolean | Promise<boolean>;
    }).__osmiumRequestClose!;
    expect(typeof bridge).toBe("function");
    expect(await bridge()).toBe(true);
    expect(closeWins()).toBe(2);
    const before = (el as { __?: unknown }).__;
    expect(before).toBeUndefined();
  });

  it("leaves Escape alone when the page prevented it", async () => {
    let calls = 0;
    const { closeWins } = host({
      beforeClose: () => { calls++; return true; },
    });
    window.addEventListener("keydown", (e) => e.preventDefault(), {
      once: true,
    });
    window.dispatchEvent(new KeyboardEvent("keydown", {
      key: "Escape", bubbles: true, cancelable: true,
    }));
    await wait(5);
    expect(calls).toBe(0);
    expect(closeWins()).toBe(0);
  });

  it("keeps the window open when the hook throws", async () => {
    const { clickBox, closeWins } = host({
      beforeClose: () => { throw new Error("alert failed"); },
    });
    clickBox(".osm-close");
    expect(closeWins()).toBe(0);
    expect(error).toHaveBeenCalled();
    const bridge = (window as unknown as {
      __osmiumRequestClose?: () => boolean | Promise<boolean>;
    }).__osmiumRequestClose!;
    expect(await bridge()).toBe(false);
  });

  it("shares one pending question between the close box and the shell bridge", async () => {
    let answer: ((v: boolean) => void) | undefined;
    let calls = 0;
    const { clickBox, closeWins } = host({
      beforeClose: () => {
        calls++;
        return new Promise<boolean>((r) => { answer = r; });
      },
    });
    const bridge = () => (window as unknown as {
      __osmiumRequestClose: () => boolean | Promise<boolean>;
    }).__osmiumRequestClose();

    clickBox(".osm-close");
    expect(calls).toBe(1);
    // A shell question while the box's is pending does not ask again and
    // gets no second closing answer.
    expect(bridge()).toBe(false);
    expect(calls).toBe(1);
    answer!(true);
    await wait();
    expect(calls).toBe(1);
    expect(closeWins()).toBe(1);
  });

  it("lets the shell's question win when it starts first, and Cancel frees both", async () => {
    let answer: ((v: boolean) => void) | undefined;
    let calls = 0;
    const { clickBox, closeWins } = host({
      beforeClose: () => {
        calls++;
        return new Promise<boolean>((r) => { answer = r; });
      },
    });
    const bridge = () => (window as unknown as {
      __osmiumRequestClose: () => boolean | Promise<boolean>;
    }).__osmiumRequestClose();

    const first = bridge();
    expect(first).toBeInstanceOf(Promise);
    // The box and a second shell call while the shell's question is
    // pending neither ask again nor post a second winClose.
    clickBox(".osm-close");
    expect(bridge()).toBe(false);
    expect(calls).toBe(1);
    expect(closeWins()).toBe(0);
    answer!(false);
    expect(await first).toBe(false);
    await wait();
    expect(closeWins()).toBe(0);

    // Cancel leaves both paths free; now the box asks and closes once.
    clickBox(".osm-close");
    expect(calls).toBe(2);
    expect(bridge()).toBe(false);
    answer!(true);
    await wait();
    expect(closeWins()).toBe(1);
  });

  it("closes nothing when destroyed while a question is pending on either path", async () => {
    let answerA: ((v: boolean) => void) | undefined;
    const a = host({
      beforeClose: () => new Promise<boolean>((r) => { answerA = r; }),
    });
    a.clickBox(".osm-close");
    a.h.destroy();
    answerA!(true);
    await wait();
    expect(a.closeWins()).toBe(0);

    let answerB: ((v: boolean) => void) | undefined;
    let callsB = 0;
    const b = host({
      beforeClose: () => {
        callsB++;
        return new Promise<boolean>((r) => { answerB = r; });
      },
    });
    const bridgeB = () => (window as unknown as {
      __osmiumRequestClose: () => boolean | Promise<boolean>;
    }).__osmiumRequestClose();
    const pending = bridgeB() as Promise<boolean>;
    b.clickBox(".osm-close");
    expect(callsB).toBe(1);
    b.h.destroy();
    answerB!(true);
    expect(await pending).toBe(false);
    await wait();
    expect(callsB).toBe(1);
    expect(b.closeWins()).toBe(0);
  });

  it("still closes at once without a hook and changes nothing for winClose", () => {
    const { clickBox, h, closeWins } = host();
    expect((window as unknown as Record<string, unknown>)
      .__osmiumRequestClose).toBeUndefined();
    clickBox(".osm-close");
    expect(closeWins()).toBe(1);
    h.close();
    expect(closeWins()).toBe(2);
  });

  it("removes the bridge on destroy and stops a pending close", async () => {
    let answer: ((v: boolean) => void) | undefined;
    const { el, h, clickBox, closeWins } = host({
      beforeClose: () => new Promise<boolean>((r) => { answer = r; }),
    });
    const bridge = (window as unknown as Record<string, unknown>)
      .__osmiumRequestClose;
    expect(typeof bridge).toBe("function");
    clickBox(".osm-close");
    h.destroy();
    expect((window as unknown as Record<string, unknown>)
      .__osmiumRequestClose).toBeUndefined();
    answer!(true);
    await wait();
    expect(closeWins()).toBe(0);
    h.close();
    expect(closeWins()).toBe(0);
    expect(el.querySelector(".osm-close")).not.toBeNull();
  });
});
