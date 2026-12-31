// A program that follows the README's Install section writes
// `import "osmium-ui/osmium.css"`. That line has to resolve for the
// program's compiler as it does for its bundler, so this compiles and
// bundles a small program against the checkout, the way a program
// outside this repository would.
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import {
  mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, expect, it } from "vitest";

const root = process.cwd();
const tsc = join(root, "node_modules", "typescript", "bin", "tsc");

/** The README's import, beside one of the library, in a fresh folder
 * with the checkout as its osmium-ui. */
const folders: string[] = [];
function program(): string {
  const dir = mkdtempSync(join(tmpdir(), "osmium-ui-program-"));
  folders.push(dir);
  mkdirSync(join(dir, "node_modules"));
  symlinkSync(root, join(dir, "node_modules", "osmium-ui"),
              process.platform === "win32" ? "junction" : "dir");
  writeFileSync(join(dir, "package.json"), '{ "type": "module" }');
  writeFileSync(join(dir, "app.ts"),
                'import { pushButton } from "osmium-ui";\n' +
                'import "osmium-ui/osmium.css";\n' +
                "pushButton(document.querySelector(\"button\")!, () => {});\n");
  return dir;
}

/** What `tsc --noEmit` reports about the program: "" only when the
 * compiler ran to its end, exited 0 and had nothing to say. */
function typecheck(resolution: "bundler" | "node16"): string {
  const dir = program();
  writeFileSync(join(dir, "tsconfig.json"), JSON.stringify({
    compilerOptions: {
      target: "ES2022", module: resolution === "bundler" ? "ESNext" : "node16",
      moduleResolution: resolution, lib: ["ES2022", "DOM"], strict: true,
      noEmit: true, skipLibCheck: true, types: [],
      noUncheckedSideEffectImports: true,
    },
    files: ["app.ts"],
  }));
  const done = spawnSync(process.execPath, [tsc, "-p", dir, "--pretty", "false"],
                         { encoding: "utf8" });
  const said = (done.stdout ?? "") + (done.stderr ?? "");
  // A compiler that could not start or was killed prints nothing and
  // leaves its status null: that must not read as a pass.
  if (done.error) return `${done.error}\n${said}`;
  if (done.status !== 0)
    return `tsc ${done.signal ? `was killed by ${done.signal}` : `exited with status ${done.status}`}\n${said}`;
  return said;
}

afterAll(() => {
  for (const dir of folders) rmSync(dir, { recursive: true, force: true });
});

// The two resolutions the README's Install section names.
it.each(["bundler", "node16"] as const)(
  "type-checks the style sheet import in a program (%s)",
  (resolution) => { expect(typecheck(resolution)).toBe(""); }, 60_000);

/** esbuild's style sheet output for an entry `name`.ts in `dir`. */
async function bundledCss(dir: string, name: string): Promise<string> {
  const out = join(dir, `${name}-out`);
  await build({ entryPoints: [join(dir, `${name}.ts`)], outdir: out, bundle: true,
                format: "esm", logLevel: "silent" });
  return readFileSync(join(out, `${name}.css`), "utf8");
}

it("bundles the same style sheet as the file itself", async () => {
  const dir = program();
  const throughPackage = await bundledCss(dir, "app");
  writeFileSync(join(dir, "direct.ts"),
                `import ${JSON.stringify(join(root, "osmium.css"))};\n`);
  expect(throughPackage).toContain("--osm-sprite-");
  expect(throughPackage).toBe(await bundledCss(dir, "direct"));
}, 60_000);
