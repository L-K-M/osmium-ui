// Adding a rule to the page from Osmium UI's own code. A strict
// Content-Security-Policy without 'unsafe-inline' refuses an inline
// <style> element, but not the CSS Object Model: when the style sheet
// is refused (style.sheet is null), the same custom properties are
// written inline on <html> instead, where they inherit to the whole
// page and the stylesheet's own rules still read them.

/** Append `css` (a rule for :root) to the page. `declarations` are the
 * custom properties that rule sets, used as the fallback when `css` is
 * refused. Throws nothing when the page refuses the style sheet. */
export function addRootStyle(
  css: string,
  declarations: readonly (readonly [string, string])[],
  data: Readonly<Record<string, string>> = {},
): void {
  const style = document.createElement("style");
  for (const [key, value] of Object.entries(data)) style.dataset[key] = value;
  style.textContent = css;
  (document.head ?? document.documentElement).appendChild(style);
  if (style.sheet) return;
  // The browser refused the sheet (CSP style-src without 'unsafe-inline'):
  // take the dead element out and put the properties on the root.
  style.remove();
  const root = document.documentElement.style;
  for (const [name, value] of declarations) root.setProperty(name, value);
}
