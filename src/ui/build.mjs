import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distUiDir = path.resolve(__dirname, "../../dist/ui");
fs.mkdirSync(distUiDir, { recursive: true });

const result = await build({
  entryPoints: [path.join(__dirname, "app.ts")],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2022"],
  minify: true,
  write: false,
});

const js = result.outputFiles[0].text;
const css = fs.readFileSync(path.join(__dirname, "styles.css"), "utf8");
const template = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");

const html = template
  .replace("/*__INLINE_CSS__*/", () => css)
  .replace("/*__INLINE_JS__*/", () => js);

const outFile = path.join(distUiDir, "app.html");
fs.writeFileSync(outFile, html, "utf8");
console.log(`UI bundle built: ${outFile} (${Math.round(Buffer.byteLength(html) / 1024)} KB)`);
