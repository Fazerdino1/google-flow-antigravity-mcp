import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distIndex = path.resolve(__dirname, "../dist/server/index.js");
const dataDir = path.join(os.homedir(), ".config", "zed", "google-flow-mcp");
const cfgPath = path.join(os.homedir(), ".config", "zed", "settings.json");
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
let cfg = {};
if (fs.existsSync(cfgPath)) { fs.copyFileSync(cfgPath, cfgPath + ".bak"); try { cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8")); } catch {} }
cfg.context_servers = cfg.context_servers || {};
cfg.context_servers["google-flow"] = { command: { path: "node", args: [distIndex, "--data-dir=" + dataDir], env: {} } };
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
console.log("✔ Zed configuré dans " + cfgPath);
console.log("→ Web Studio local (40 langues) : npm run studio");
