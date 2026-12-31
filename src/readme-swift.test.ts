// The README's Swift is the first thing a reader of "Native windows on
// macOS" compiles. This type-checks each block that imports OsmiumUI
// against the window host, the way a program that compiles
// macos/OsmiumWindows.swift into its app does, in both Swift language
// modes. Skipped where no Swift compiler is installed (the CI job that
// runs on every pull request is on Linux).
import { spawnSync } from "node:child_process";
import {
  mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const root = process.cwd();

/** The Swift compiler's name where one can be used, else null (no
 * toolchain: asking for it there would only prompt to install one). */
function swiftCompiler(): string | null {
  const tools = spawnSync("xcode-select", ["-p"], { encoding: "utf8" });
  if (tools.error || tools.status !== 0) return null;
  const version = spawnSync("swiftc", ["--version"], { encoding: "utf8" });
  return version.error || version.status !== 0 ? null : "swiftc";
}

const swiftc = swiftCompiler();

it.skipIf(swiftc === null)("the README's Swift compiles against the host", () => {
  const readme = readFileSync(join(root, "README.md"), "utf8");
  // The window host is not a module here: it is compiled in.
  const blocks = [...readme.matchAll(/^```swift\n([\s\S]*?)^```/gm)]
    .map((m) => m[1]!)
    .filter((code) => /^import OsmiumUI/m.test(code))
    .map((code) => code.replace(/^import OsmiumUI.*$/m,
                                "// OsmiumUI: macos/OsmiumWindows.swift, compiled in."));
  expect(blocks.length).toBeGreaterThan(0);
  const dir = mkdtempSync(join(tmpdir(), "osmium-ui-readme-swift-"));
  try {
    for (const [i, code] of blocks.entries()) {
      const file = join(dir, `readme-${i + 1}.swift`);
      writeFileSync(file, code);
      for (const mode of ["5", "6"]) {
        const done = spawnSync(swiftc!, ["-typecheck", "-swift-version", mode,
                                         file, join(root, "macos", "OsmiumWindows.swift")],
                               { encoding: "utf8" });
        const said = (done.stdout ?? "") + (done.stderr ?? "");
        // A compiler that could not start or was killed says nothing
        // and leaves its status null: that is not a pass.
        const failed = done.error ? String(done.error)
          : done.signal ? `swiftc was killed by ${done.signal}` : "";
        expect(failed || (done.status === 0 ? "" : said),
               `Swift ${mode} language mode:\n${said}`).toBe("");
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 300_000);
