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
const dataDir = path.join(os.homedir(), ".vscode", "google-flow-mcp");
const targetJson = process.platform === "darwin" ? path.join(os.homedir(), "Library/Application Support/Code/User/mcp.json") : process.platform === "win32" ? path.join(process.env.APPDATA || os.homedir(), "Code/User/mcp.json") : path.join(os.homedir(), ".config/Code/User/mcp.json");
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(path.dirname(targetJson), { recursive: true });
let cfg = {};
if (fs.existsSync(targetJson)) {
  fs.copyFileSync(targetJson, targetJson + ".bak");
  try { cfg = JSON.parse(fs.readFileSync(targetJson, "utf8")); } catch {}
}
if (!cfg["servers"] || typeof cfg["servers"] !== "object") {
  cfg["servers"] = {};
}
cfg["servers"]["google-flow"] = {
  command: "node",
  args: [distIndex, "--data-dir=" + dataDir], ...{"type":"stdio"}
};
fs.writeFileSync(targetJson, JSON.stringify(cfg, null, 2) + "\n", "utf8");
console.log("✔ VS Code User mcp.json configuré : " + targetJson);
console.log("✔ Dossier de données : " + dataDir);
console.log("→ Web Studio local (40 langues) : npm run studio (http://127.0.0.1:48910)");
