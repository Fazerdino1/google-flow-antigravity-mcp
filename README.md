<!-- I18N_LANG_BAR_START -->
<details>
<summary>🌐 <strong>Languages (40)</strong> — Français · English · Español · Português · Deutsch · Italiano · العربية · 简体中文 · 日本語 · 한국어 · +30</summary>

**Français** · [English](./docs/i18n/README.en.md) · [Español](./docs/i18n/README.es.md) · [Português](./docs/i18n/README.pt.md) · [Deutsch](./docs/i18n/README.de.md) · [Italiano](./docs/i18n/README.it.md) · [Nederlands](./docs/i18n/README.nl.md) · [Polski](./docs/i18n/README.pl.md) · [Русский](./docs/i18n/README.ru.md) · [Українська](./docs/i18n/README.uk.md) · [Türkçe](./docs/i18n/README.tr.md) · [العربية](./docs/i18n/README.ar.md) · [עברית](./docs/i18n/README.he.md) · [فارسی](./docs/i18n/README.fa.md) · [اردو](./docs/i18n/README.ur.md) · [हिन्दी](./docs/i18n/README.hi.md) · [বাংলা](./docs/i18n/README.bn.md) · [ਪੰਜਾਬੀ](./docs/i18n/README.pa.md) · [தமிழ்](./docs/i18n/README.ta.md) · [తెలుగు](./docs/i18n/README.te.md) · [ไทย](./docs/i18n/README.th.md) · [Tiếng Việt](./docs/i18n/README.vi.md) · [Bahasa Indonesia](./docs/i18n/README.id.md) · [Bahasa Melayu](./docs/i18n/README.ms.md) · [Filipino](./docs/i18n/README.tl.md) · [简体中文](./docs/i18n/README.zh-CN.md) · [繁體中文](./docs/i18n/README.zh-TW.md) · [日本語](./docs/i18n/README.ja.md) · [한국어](./docs/i18n/README.ko.md) · [Svenska](./docs/i18n/README.sv.md) · [Dansk](./docs/i18n/README.da.md) · [Norsk](./docs/i18n/README.no.md) · [Suomi](./docs/i18n/README.fi.md) · [Čeština](./docs/i18n/README.cs.md) · [Slovenčina](./docs/i18n/README.sk.md) · [Magyar](./docs/i18n/README.hu.md) · [Română](./docs/i18n/README.ro.md) · [Български](./docs/i18n/README.bg.md) · [Ελληνικά](./docs/i18n/README.el.md) · [Hrvatski](./docs/i18n/README.hr.md)

</details>
<!-- I18N_LANG_BAR_END -->

<div align="center">

# Google Flow MCP — Édition Claude Code (CLI) & Claude Desktop

**Pilotez Google Flow (`Nano Banana 3`, `2.1` & `2 Lite`) nativement dans Claude Code CLI et Claude Desktop : 54 outils MCP, Web Studio local 40 langues (RTL), 16 sous-agents, 36 skills/commandes slash et plugin `.claude-plugin/`.**

[![Branche](https://img.shields.io/badge/branche-claude--code-d97757?style=flat-square)](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/claude-code)
[![Version](https://img.shields.io/badge/version-2.6.0-3b82f6?style=flat-square)](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/claude-code)
[![Licence](https://img.shields.io/badge/licence-MIT-22c55e?style=flat-square)](./LICENSE)
[![Outils MCP](https://img.shields.io/badge/outils%20MCP-54-38bdf8?style=flat-square)](#-les-54-outils-mcp)
[![Langues](https://img.shields.io/badge/langues-40%20%28RTL%29-a855f7?style=flat-square)](#-web-studio-local-6-onglets--40-langues)
[![Agents](https://img.shields.io/badge/sous--agents-16-818cf8?style=flat-square)](#-16-sous-agents--36-skills-natifs)

[Prompt Claude Code CLI](#-prompt-dinstallation-automatique--claude-code-cli) · [Prompt Claude Desktop](#-prompt-dinstallation-automatique--claude-desktop) · [Installation manuelle](#-installation-manuelle-rapide) · [Conditions & Support](#-conditions-dutilisation--rapport)

</div>

---

## Compatibilité double : Claude Code CLI + Claude Desktop

Cette branche **`claude-code`** convertit l'intégralité du projet pour **les deux environnements Anthropic** :
- **Claude Code CLI** : manifeste `.claude-plugin/plugin.json`, `.mcp.json`, `CLAUDE.md`, **16 sous-agents** (`agents/*.md`) et **36 skills / commandes slash** (`skills/*/SKILL.md`) installables en 1 commande dans `~/.claude/`.
- **Claude Desktop (Windows / macOS / Linux)** : installateur automatique `npm run install:claude-desktop` qui détecte votre OS et fusionne proprement le serveur `google-flow` dans `claude_desktop_config.json` (avec sauvegarde `.bak`).
- **Web Studio local (`http://127.0.0.1:48910`)** : interface graphique 6 onglets + **40 langues (avec RTL)** accessible via `open_studio` ou `npm run studio`.

---

## Prompt d'installation automatique — Claude Code CLI

Copiez-collez ce prompt dans **Claude Code CLI** :

```text
Installe et configure entièrement "Google Flow MCP — Édition Claude Code" depuis la branche `claude-code` du dépôt officiel :
https://github.com/Fazerdino1/google-flow-antigravity-mcp.git

Étapes obligatoires dans l'ordre :
1. Vérifie les prérequis système : Node.js >= 22, npm, git, et Google Chrome / Chromium.
2. Clone la branche `claude-code` (ou mets-la à jour) dans :
   ~/.claude/google-flow-claude-mcp
   via : git clone -b claude-code https://github.com/Fazerdino1/google-flow-antigravity-mcp.git ~/.claude/google-flow-claude-mcp
3. Dans ce dossier, exécute :
   npm install && npm run build && npm test
   Vérifie que 100 % des tests passent (21/21).
4. Exécute `npm run install:all` (ou `npm run install:claude-code` si je n'utilise pas Claude Desktop) pour configurer `~/.claude.json`, installer les 16 sous-agents dans `~/.claude/agents/` et les 36 skills dans `~/.claude/skills/`.
5. Vérifie la détection du serveur MCP `google-flow` (`claude mcp list`).
6. Si le serveur MCP est déjà actif, appelle `flow_status` :
   - Si je ne suis pas connecté, indique-moi d'appeler `flow_login` pour me connecter moi-même (ne tente jamais de contourner un 2FA ou CAPTCHA).
   - Sinon affiche mes crédits et quotas via `flow_model_quotas`.
7. Indique-moi comment ouvrir le Web Studio local 40 langues (`npm run studio` ou `open_studio` → http://127.0.0.1:48910) et liste mes 3 premières commandes slash recommandées (`/grill-me-image`, `/flowstatus`, `/planimage`).
```

---

## Prompt d'installation automatique — Claude Desktop

Si vous utilisez **Claude Desktop** (avec un outil terminal/filesystem ou pour obtenir la procédure guidée exacte) :

```text
Aide-moi à installer et configurer "Google Flow MCP" dans Claude Desktop depuis la branche `claude-code` de :
https://github.com/Fazerdino1/google-flow-antigravity-mcp.git

Donne-moi (ou exécute si tu as un terminal) les commandes exactes pour mon système d'exploitation afin de :
1. Cloner la branche `claude-code` dans `~/.claude/google-flow-claude-mcp`,
2. Exécuter `npm install && npm run build && npm test` (vérifier 21/21 tests),
3. Exécuter `npm run install:claude-desktop` pour mettre à jour automatiquement `claude_desktop_config.json` (avec sauvegarde `.bak`),
4. Redémarrer Claude Desktop puis vérifier la connexion avec `flow_status` / `flow_login` et ouvrir le Web Studio 40 langues (`open_studio`).
```

---

## Installation manuelle rapide

```bash
git clone -b claude-code https://github.com/Fazerdino1/google-flow-antigravity-mcp.git ~/.claude/google-flow-claude-mcp
cd ~/.claude/google-flow-claude-mcp
npm install && npm run build && npm test

# Choisissez votre cible :
npm run install:claude-code      # Claude Code CLI (~/.claude.json + agents + skills)
npm run install:claude-desktop   # Claude Desktop (claude_desktop_config.json)
npm run install:all              # Les deux en 1 commande !
```

Emplacements `claude_desktop_config.json` gérés automatiquement :
- **macOS** : `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows** : `%APPDATA%\Claude\claude_desktop_config.json`
- **Linux** : `~/.config/Claude/claude_desktop_config.json`

---

## Web Studio local (6 onglets + 40 langues)

```bash
npm run studio
# → http://127.0.0.1:48910 (ou appelez l'outil MCP `open_studio`)
```

- **6 onglets** : `Galerie`, `Générer` (Unitaire + Batch), `Presets`, `Règles` (auto-injectées + JSON), `Compte` (multi-comptes isolés + anneaux SVG de quotas), `Conditions` (CGU + rapport e-mail).
- **40 langues hors-ligne + RTL (`ar`, `he`, `fa`, `ur`)** : `fr`, `en`, `es`, `pt`, `de`, `it`, `nl`, `pl`, `ru`, `uk`, `tr`, `ar`, `he`, `fa`, `ur`, `hi`, `bn`, `pa`, `ta`, `te`, `th`, `vi`, `id`, `ms`, `tl`, `zh-CN`, `zh-TW`, `ja`, `ko`, `sv`, `da`, `no`, `fi`, `cs`, `sk`, `hu`, `ro`, `bg`, `el`, `hr`.

---

## 16 Sous-agents & 36 Skills natifs

- **16 sous-agents (`agents/`)** : `flow-orchestrator`, `flow-synthesizer`, `flow-generator`, `flow-editor`, `flow-qa-auditor`, `flow-art-director`, `flow-concept-artist`, `flow-lighting-director`, `flow-environment-artist`, `flow-rigging-artist`, `flow-texture-artist`, `flow-spritesheet`, `flow-ui-designer`, `flow-typo-poster-designer`, `flow-prompt-architect`, `flow-batch-producer`.
- **36 skills / commandes slash (`skills/`)** : `/grill-me-image`, `/planimage`, `/planandtaskimage`, `/turnaround`, `/expressions`, `/posesheet`, `/redesign`, `/envart`, `/storyboard`, `/texture`, `/lighting`, `/imgvar`, `/imgstyle`, `/spritesheet`, `/poster`, `/auditimage`, `/fiximage`, `/imgdiff`, `/cutout`, `/recolor`, `/compareall`, `/upscalecheck`, `/batchimage`, `/exportpack`, `/flowstatus`, `/switchacc`, `/imgrule`, `/flowdoctor`, `/promptrefine` + 7 guides techniques.

---

## Les 54 Outils MCP

`48` outils `flow_*` + `5` outils UI `app_*` + `open_studio` (génération 2K PNG, batch, édition chirurgicale NB3, grille `10×10`, zoom `0.05`, diff rouge, `flow_slice_sheet` via `sharp`, multi-comptes, quotas, règles).

---

## Autres branches disponibles

| Plateforme | Branche |
| :--- | :--- |
| **Antigravity (AGY)** | [`antigravity`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/antigravity) |
| **OpenAI Codex (CLI & App)** | [`codex`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/codex) |
| **Claude Code (CLI & Desktop)** | [`claude-code`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/claude-code) *(branche actuelle)* |
| **OpenCode** | [`opencode`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/opencode) |

---

## Conditions d'utilisation & Rapport

- Logiciel open source indépendant sous licence [MIT](./LICENSE) (`© 2026 Fazerdino1`), non affilié à Google LLC ni Anthropic.
- Utilisez uniquement vos propres comptes Google dans le respect des CGU Google Flow (`flow.google.com`). Zéro contournement auth/2FA/CAPTCHA, 100 % local sans télémétrie.
- **Signaler un bug, une faille ou proposer une amélioration** : [`fazerdinotheck@outlook.fr`](mailto:fazerdinotheck@outlook.fr?subject=Rapport%20Google%20Flow%20MCP%20Claude%20v2.6.0) (ou directement via l'onglet **Conditions** du Web Studio).
