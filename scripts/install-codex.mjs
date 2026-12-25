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

const codexDir = path.join(os.homedir(), ".codex");
const dataDir = path.join(codexDir, "google-flow-mcp");
const configPath = path.join(codexDir, "config.toml");
const globalSkillsDir = path.join(os.homedir(), ".agents", "skills");

fs.mkdirSync(codexDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(globalSkillsDir, { recursive: true });

const tomlBlock = [
  "",
  "# >>> google-flow-codex-mcp >>>",
  "[mcp_servers.google-flow]",
  `command = "node"`,
  `args = [${JSON.stringify(distIndex)}, ${JSON.stringify(`--data-dir=${dataDir}`)}]`,
  "startup_timeout_sec = 30",
  "tool_timeout_sec = 300",
  "# <<< google-flow-codex-mcp <<<",
  "",
].join("\n");

let existing = fs.existsSync(configPath) ? fs.readFileSync(configPath, "utf8") : "";
if (existing) {
  fs.copyFileSync(configPath, `${configPath}.bak`);
}

const markerRe = /# >>> google-flow-codex-mcp >>>[\s\S]*?# <<< google-flow-codex-mcp <<</m;
if (markerRe.test(existing)) {
  existing = existing.replace(markerRe, tomlBlock.trim());
} else if (!existing.includes("[mcp_servers.google-flow]")) {
  existing = existing.trimEnd() + "\n" + tomlBlock;
}
fs.writeFileSync(configPath, existing.trimStart(), "utf8");

// Copy skills into ~/.agents/skills/
const srcSkillsDir = path.join(repoRoot, ".agents", "skills");
let copiedSkills = 0;
if (fs.existsSync(srcSkillsDir)) {
  for (const name of fs.readdirSync(srcSkillsDir)) {
    const src = path.join(srcSkillsDir, name);
    const dst = path.join(globalSkillsDir, name);
    fs.cpSync(src, dst, { recursive: true, force: true });
    copiedSkills++;
  }
}

console.log(`✔ Serveur MCP [mcp_servers.google-flow] configuré dans ${configPath}`);
console.log(`✔ ${copiedSkills} skills installés dans ${globalSkillsDir}`);
console.log(`✔ Dossier de données : ${dataDir}`);
console.log(`→ Vérifiez avec : codex mcp list`);
console.log(`→ Ouvrez le Web Studio (40 langues) : npm run studio`);
