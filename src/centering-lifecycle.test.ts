// @vitest-environment happy-dom
// happy-dom lays nothing out; clientWidth is stubbed where a size matters.
import { afterEach, describe, expect, it, vi } from "vitest";

interface Deferred {
  promise: Promise<void>;
  resolve(): void;
}

function deferred(): Deferred {
  let resolve = () => {};
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
}

async function mockedCentering() {
  vi.resetModules();
  const installs: Deferred[] = [];
  vi.doMock("./install.js", () => ({
    installOsmium() {
      const install = deferred();
      installs.push(install);
      return install.promise;
    },
  }));
  const controls = await import("./controls.js");
  return { ...controls, installs };
}

function placard(): HTMLElement {
  const el = document.createElement("div");
  document.body.append(el);
  el.textContent = "Folder";
  Object.defineProperty(el, "clientWidth", { value: 101,
                                             configurable: true });
  return el;
}

const settle = () => new Promise((done) => setTimeout(done, 0));

afterEach(() => {
  document.body.textContent = "";
  vi.doUnmock("./install.js");
  vi.resetModules();
});

describe("centerText lifecycle", () => {
  it("keeps a stopped element's own style when the delayed font pass finishes", async () => {
    const { centerText, stopCentering, installs } = await mockedCentering();
    const el = placard();
    centerText(el);
    expect(installs.length).toBe(1);
    stopCentering(el);
    el.style.textAlign = "right";
    el.style.textIndent = "7px";
    installs[0]!.resolve();
    await settle();
    expect(el.style.textAlign).toBe("right");
    expect(el.style.textIndent).toBe("7px");
  });

  it("does not revive a stale observation after the element is centered again", async () => {
    const { centerText, stopCentering, installs } = await mockedCentering();
    const el = placard();
    centerText(el, true); // 51px for the odd 101px width
    expect(el.style.textIndent).toBe("51px");
    stopCentering(el);
    centerText(el); // 50px, rounding down
    expect(el.style.textIndent).toBe("50px");
    expect(installs.length).toBe(2);
    installs[1]!.resolve();
    await settle();
    expect(el.style.textIndent).toBe("50px");
    installs[0]!.resolve();
    await settle();
    expect(el.style.textIndent).toBe("50px");
  });
});
