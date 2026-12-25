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

const args = new Set(process.argv.slice(2));
const doAll = args.has("--all") || (!args.has("--cli") && !args.has("--desktop"));
const doCli = doAll || args.has("--cli");
const doDesktop = doAll || args.has("--desktop");

const dataDir = path.join(os.homedir(), ".claude", "google-flow-mcp");
fs.mkdirSync(dataDir, { recursive: true });

const serverEntry = {
  command: "node",
  args: [distIndex, `--data-dir=${dataDir}`],
};

function upsertMcpJson(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  let cfg = {};
  if (fs.existsSync(filePath)) {
    fs.copyFileSync(filePath, `${filePath}.bak`);
    try {
      cfg = JSON.parse(fs.readFileSync(filePath, "utf8"));
    } catch {
      cfg = {};
    }
  }
  if (!cfg.mcpServers || typeof cfg.mcpServers !== "object") {
    cfg.mcpServers = {};
  }
  cfg.mcpServers["google-flow"] = serverEntry;
  fs.writeFileSync(filePath, JSON.stringify(cfg, null, 2) + "\n", "utf8");
}

function getClaudeDesktopConfigPath() {
  if (process.platform === "darwin") {
    return path.join(
      os.homedir(),
      "Library",
      "Application Support",
      "Claude",
      "claude_desktop_config.json"
    );
  }
  if (process.platform === "win32") {
    const appData = process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming");
    return path.join(appData, "Claude", "claude_desktop_config.json");
  }
  return path.join(os.homedir(), ".config", "Claude", "claude_desktop_config.json");
}

if (doCli) {
  const claudeJson = path.join(os.homedir(), ".claude.json");
  upsertMcpJson(claudeJson);

  const dstAgents = path.join(os.homedir(), ".claude", "agents");
  const dstSkills = path.join(os.homedir(), ".claude", "skills");
  fs.mkdirSync(dstAgents, { recursive: true });
  fs.mkdirSync(dstSkills, { recursive: true });

  let agentCount = 0;
  for (const file of fs.readdirSync(path.join(repoRoot, "agents"))) {
    if (!file.endsWith(".md")) continue;
    fs.copyFileSync(path.join(repoRoot, "agents", file), path.join(dstAgents, file));
    agentCount++;
  }

  let skillCount = 0;
  for (const name of fs.readdirSync(path.join(repoRoot, "skills"))) {
    fs.cpSync(path.join(repoRoot, "skills", name), path.join(dstSkills, name), {
      recursive: true,
      force: true,
    });
    skillCount++;
  }

  console.log(`✔ Claude Code CLI configuré dans ${claudeJson}`);
  console.log(`✔ ${agentCount} sous-agents copiés dans ${dstAgents}`);
  console.log(`✔ ${skillCount} skills copiés dans ${dstSkills}`);
}

if (doDesktop) {
  const desktopCfg = getClaudeDesktopConfigPath();
  upsertMcpJson(desktopCfg);
  console.log(`✔ Claude Desktop configuré dans ${desktopCfg}`);
  console.log("  → Redémarrez Claude Desktop pour charger les 54 outils MCP Google Flow.");
}

console.log(`✔ Dossier de données : ${dataDir}`);
console.log(`→ Web Studio local (40 langues) : npm run studio (http://127.0.0.1:48910)`);
