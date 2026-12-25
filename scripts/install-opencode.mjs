import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const distIndex = path.join(repoRoot, "dist", "server", "index.js");

if (!fs.existsSync(distIndex)) {
  console.error("Erreur : dist/server/index.js introuvable. Lancez d'abord `npm run build`.");
  process.exit(1);
}

const ocDir = path.join(os.homedir(), ".config", "opencode");
const dataDir = path.join(ocDir, "google-flow-mcp");
const configPath = path.join(ocDir, "opencode.json");

fs.mkdirSync(ocDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });

let cfg = { $schema: "https://opencode.ai/config.json" };
if (fs.existsSync(configPath)) {
  fs.copyFileSync(configPath, `${configPath}.bak`);
  try {
    cfg = JSON.parse(fs.readFileSync(configPath, "utf8"));
  } catch {
    cfg = { $schema: "https://opencode.ai/config.json" };
  }
}
if (!cfg.mcp || typeof cfg.mcp !== "object") cfg.mcp = {};
if (!cfg.mcp.servers || typeof cfg.mcp.servers !== "object") cfg.mcp.servers = {};

cfg.mcp.servers["google-flow"] = {
  type: "local",
  command: ["node", distIndex, `--data-dir=${dataDir}`],
  disabled: false,
};

fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2) + "\n", "utf8");

function copyTree(sub) {
  const src = path.join(repoRoot, ".opencode", sub);
  const dst = path.join(ocDir, sub);
  fs.mkdirSync(dst, { recursive: true });
  let count = 0;
  if (fs.existsSync(src)) {
    for (const entry of fs.readdirSync(src)) {
      fs.cpSync(path.join(src, entry), path.join(dst, entry), {
        recursive: true,
        force: true,
      });
      count++;
    }
  }
  return count;
}

const agents = copyTree("agents");
const commands = copyTree("commands");
const skills = copyTree("skills");

console.log(`✔ Serveur MCP google-flow configuré dans ${configPath}`);
console.log(`✔ ${agents} sous-agents, ${commands} commandes slash et ${skills} skills copiés dans ${ocDir}`);
console.log(`✔ Dossier de données : ${dataDir}`);
console.log(`→ Web Studio local (40 langues) : npm run studio (http://127.0.0.1:48910)`);
