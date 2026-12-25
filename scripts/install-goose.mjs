import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distIndex = path.resolve(__dirname, "../dist/server/index.js");
const dataDir = path.join(os.homedir(), ".config", "goose", "google-flow-mcp");
const cfgPath = path.join(os.homedir(), ".config", "goose", "config.yaml");
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
let existing = fs.existsSync(cfgPath) ? fs.readFileSync(cfgPath, "utf8") : "extensions:\n";
if (fs.existsSync(cfgPath)) fs.copyFileSync(cfgPath, cfgPath + ".bak");
if (!existing.includes("google-flow:")) {
  if (!existing.includes("extensions:")) existing += "\nextensions:\n";
  existing += `  google-flow:\n    name: Google Flow MCP\n    type: stdio\n    cmd: node\n    args:\n      - ${JSON.stringify(distIndex)}\n      - ${JSON.stringify("--data-dir=" + dataDir)}\n    enabled: true\n    timeout: 300\n`;
  fs.writeFileSync(cfgPath, existing, "utf8");
}
console.log("✔ Goose configuré dans " + cfgPath);
console.log("→ Web Studio local (40 langues) : npm run studio");
