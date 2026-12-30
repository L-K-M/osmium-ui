// The version lives in three places that a release moves together:
// package.json, the version programs resolve; the README's "Latest
// release" marker; and the demo app's Info.plist, what the Finder's Get
// Info shows for the native demo. scripts/release.sh rewrites all three
// from one argument, so none may drift from package.json.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const text = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const version: string = JSON.parse(text("package.json")).version;

it("package.json has a plain X.Y.Z version", () => {
  expect(version).toMatch(/^\d+\.\d+\.\d+$/);
});

it("the README's release marker names the package's version", () => {
  expect(text("README.md"))
    .toContain(`<!-- version -->${version}<!-- /version -->`);
});

it("the demo app's Info.plist names the package's version", () => {
  const plist = text("demo/macos/Info.plist");
  const shown = plist.match(
    /<key>CFBundleShortVersionString<\/key>\s*<string>([^<]*)<\/string>/);
  expect(shown?.[1]).toBe(version);
});
