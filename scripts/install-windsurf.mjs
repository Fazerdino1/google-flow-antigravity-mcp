import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distIndex = path.resolve(__dirname, "../dist/server/index.js");
if (!fs.existsSync(distIndex)) {
  console.error("Erreur : lancez d'abord npm run build.");
  process.exit(1);
}
const dataDir = path.join(os.homedir(), ".codeium", "windsurf", "google-flow-mcp");
const targetJson = path.join(os.homedir(), ".codeium", "windsurf", "mcp_config.json");
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(path.dirname(targetJson), { recursive: true });
let cfg = {};
if (fs.existsSync(targetJson)) {
  fs.copyFileSync(targetJson, targetJson + ".bak");
  try { cfg = JSON.parse(fs.readFileSync(targetJson, "utf8")); } catch {}
}
if (!cfg["mcpServers"] || typeof cfg["mcpServers"] !== "object") {
  cfg["mcpServers"] = {};
}
cfg["mcpServers"]["google-flow"] = {
  command: "node",
  args: [distIndex, "--data-dir=" + dataDir]
};
fs.writeFileSync(targetJson, JSON.stringify(cfg, null, 2) + "\n", "utf8");
console.log("✔ Windsurf (~/.codeium/windsurf/mcp_config.json) configuré : " + targetJson);
console.log("✔ Dossier de données : " + dataDir);
console.log("→ Web Studio local (40 langues) : npm run studio (http://127.0.0.1:48910)");
