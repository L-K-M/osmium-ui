// Builds examples/notes into examples/notes/dist. Inside the Osmium UI
// repository it reads src/ and the repository stylesheet; in a project
// that installed the npm package it resolves osmium-ui and its
// stylesheet from node_modules.
//
//   node examples/notes/build.mjs
//   node examples/notes/build.mjs --serve
import { copyFile, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../..");
const out = join(here, "dist");
const localSrc = join(repo, "src/index.ts");
const localCss = join(repo, "osmium.css");
const local = existsSync(localSrc) && existsSync(localCss);
const require = createRequire(import.meta.url);

await rm(out, { recursive: true, force: true });
await mkdir(out);
await esbuild.build({
  entryPoints: [join(here, "main.ts")],
  outfile: join(out, "main.js"),
  bundle: true,
  format: "iife",
  target: "safari15",
  logLevel: "warning",
  ...(local ? { alias: { "osmium-ui": localSrc } } : {}),
});
await copyFile(local ? localCss
  : require.resolve("osmium-ui/osmium.css"), join(out, "osmium.css"));
await copyFile(join(here, "index.html"), join(out, "index.html"));
await copyFile(join(here, "notes.css"), join(out, "notes.css"));

if (process.argv.includes("--serve")) {
  const ctx = await esbuild.context({});
  const { port } = await ctx.serve({ servedir: out });
  console.log(`Notes example: http://localhost:${port}/`);
} else {
  console.log("Built examples/notes/dist (open index.html, or run with --serve).");
}
