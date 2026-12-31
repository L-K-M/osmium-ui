// Small DOM helpers shared by the demo's windows.

/** A new element with an optional class list and text. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

/** A push button (type=button, so it never submits anything). */
export function button(title: string, cls = ""): HTMLButtonElement {
  const b = el("button", `osm-button ${cls}`.trim(), title);
  b.type = "button";
  return b;
}

/** A labeled checkbox; the label is the control's hit area. */
export function checkbox(title: string, checked: boolean): HTMLLabelElement {
  const label = el("label", "osm-checkbox");
  const input = el("input");
  input.type = "checkbox";
  input.checked = checked;
  label.append(input, title);
  return label;
}

/** A labeled radio button in a named group. */
export function radio(title: string, name: string, value: string,
                     checked: boolean): HTMLLabelElement {
  const label = el("label", "osm-radio");
  const input = el("input");
  input.type = "radio";
  input.name = name;
  input.value = value;
  input.checked = checked;
  label.append(input, title);
  return label;
}

/** Keyboard-style slider parts: caption above, ticked track, end
 * captions below. Returns the unit and its range input (0..100). */
export function slider(title: string, ends: readonly [string, string],
                       value: number): { unit: HTMLElement;
                                         input: HTMLInputElement } {
  const unit = el("div", "demo-slider osm-slider-group");
  const input = el("input");
  input.type = "range";
  input.min = "0";
  input.max = "100";
  input.value = String(value);
  input.id = `slider-${++sliderSeq}`;
  const label = el("label", "osm-caption demo-slider-title", title);
  label.htmlFor = input.id;
  const track = el("div", "osm-slider");
  track.append(input);
  const endsRow = el("div", "osm-caption demo-slider-ends");
  endsRow.setAttribute("aria-hidden", "true");
  endsRow.append(el("span", "", ends[0]), el("span", "", ends[1]));
  unit.append(label, track, endsRow);
  return { unit, input };
}
let sliderSeq = 0;

/** A titled group box. */
export function group(title: string, cls = ""): HTMLElement {
  const box = el("div", `osm-group ${cls}`.trim());
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", title);
  box.append(el("div", "osm-group-title", title));
  return box;
}

/** A progress bar showing `value` (0..1), with its ARIA role and
 * value kept current; `label` names it for screen readers. */
export function progress(value: number, label = ""): { bar: HTMLElement;
                                                       set(v: number): void } {
  const bar = el("div", "osm-progress");
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-valuemin", "0");
  bar.setAttribute("aria-valuemax", "100");
  if (label) bar.setAttribute("aria-label", label);
  const track = el("div", "osm-progress-track");
  track.append(el("div", "osm-progress-fill"));
  bar.append(track);
  const set = (v: number) => {
    const c = Math.min(1, Math.max(0, v));
    bar.style.setProperty("--osm-value", String(c));
    bar.setAttribute("aria-valuenow", String(Math.round(c * 100)));
  };
  set(value);
  return { bar, set };
}

/** An indeterminate progress bar, the barber pole. ARIA marks progress
 * of unknown length as a progressbar without aria-valuenow. */
export function indeterminate(label: string): HTMLElement {
  const bar = el("div", "osm-progress osm-indeterminate");
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-label", label);
  bar.append(el("div", "osm-progress-track"));
  return bar;
}

/** Eat the click that follows a press, so a press that only closed a
 * menu or activated a window can't also press what was under it. */
export function swallowClick(): void {
  const eat = (ev: Event) => {
    ev.stopPropagation();
    ev.preventDefault();
    done();
  };
  const done = () => {
    document.removeEventListener("click", eat, true);
    document.removeEventListener("pointerdown", done, true);
  };
  document.addEventListener("click", eat, true);
  // A press that never becomes a click mustn't eat the next one.
  setTimeout(() => document.addEventListener("pointerdown", done, true));
}
