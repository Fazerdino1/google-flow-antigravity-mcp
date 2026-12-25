<!-- I18N_LANG_BAR_START -->
<details>
<summary>🌐 <strong>Languages (40)</strong> — Français · English · Español · Português · Deutsch · Italiano · العربية · 简体中文 · 日本語 · 한국어 · +30</summary>

**Français** · [English](./docs/i18n/README.en.md) · [Español](./docs/i18n/README.es.md) · [Português](./docs/i18n/README.pt.md) · [Deutsch](./docs/i18n/README.de.md) · [Italiano](./docs/i18n/README.it.md) · [Nederlands](./docs/i18n/README.nl.md) · [Polski](./docs/i18n/README.pl.md) · [Русский](./docs/i18n/README.ru.md) · [Українська](./docs/i18n/README.uk.md) · [Türkçe](./docs/i18n/README.tr.md) · [العربية](./docs/i18n/README.ar.md) · [עברית](./docs/i18n/README.he.md) · [فارسی](./docs/i18n/README.fa.md) · [اردو](./docs/i18n/README.ur.md) · [हिन्दी](./docs/i18n/README.hi.md) · [বাংলা](./docs/i18n/README.bn.md) · [ਪੰਜਾਬੀ](./docs/i18n/README.pa.md) · [தமிழ்](./docs/i18n/README.ta.md) · [తెలుగు](./docs/i18n/README.te.md) · [ไทย](./docs/i18n/README.th.md) · [Tiếng Việt](./docs/i18n/README.vi.md) · [Bahasa Indonesia](./docs/i18n/README.id.md) · [Bahasa Melayu](./docs/i18n/README.ms.md) · [Filipino](./docs/i18n/README.tl.md) · [简体中文](./docs/i18n/README.zh-CN.md) · [繁體中文](./docs/i18n/README.zh-TW.md) · [日本語](./docs/i18n/README.ja.md) · [한국어](./docs/i18n/README.ko.md) · [Svenska](./docs/i18n/README.sv.md) · [Dansk](./docs/i18n/README.da.md) · [Norsk](./docs/i18n/README.no.md) · [Suomi](./docs/i18n/README.fi.md) · [Čeština](./docs/i18n/README.cs.md) · [Slovenčina](./docs/i18n/README.sk.md) · [Magyar](./docs/i18n/README.hu.md) · [Română](./docs/i18n/README.ro.md) · [Български](./docs/i18n/README.bg.md) · [Ελληνικά](./docs/i18n/README.el.md) · [Hrvatski](./docs/i18n/README.hr.md)

</details>
<!-- I18N_LANG_BAR_END -->

<div align="center">

# Google Flow MCP — Édition OpenCode

**Pilotez Google Flow (`Nano Banana 3`, `2.1` & `2 Lite`) nativement dans OpenCode : 54 outils MCP, Web Studio local 40 langues (RTL), 16 sous-agents `.opencode/agents/`, 29 commandes slash `.opencode/commands/` et 36 skills `.opencode/skills/`.**

[![Branche](https://img.shields.io/badge/branche-opencode-0ea5e9?style=flat-square)](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/opencode)
[![Version](https://img.shields.io/badge/version-2.6.0-3b82f6?style=flat-square)](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/opencode)
[![Licence](https://img.shields.io/badge/licence-MIT-22c55e?style=flat-square)](./LICENSE)
[![Outils MCP](https://img.shields.io/badge/outils%20MCP-54-38bdf8?style=flat-square)](#-les-54-outils-mcp)
[![Langues](https://img.shields.io/badge/langues-40%20%28RTL%29-a855f7?style=flat-square)](#-web-studio-local-6-onglets--40-langues)
[![Commandes](https://img.shields.io/badge/commandes%20slash-29-f59e0b?style=flat-square)](#-16-sous-agents-29-commandes-slash--36-skills)

[Installation en 1 prompt OpenCode](#-installation-automatique-en-1-prompt-pour-opencode) · [Installation manuelle](#-installation-manuelle-rapide) · [Web Studio](#-web-studio-local-6-onglets--40-langues) · [Conditions & Support](#-conditions-dutilisation--rapport)

</div>

---

## Pourquoi Google Flow MCP sur OpenCode ?

Cette branche **`opencode`** convertit intégralement le projet aux standards natifs d'**OpenCode** :
- **`opencode.json`** conforme au schéma `https://opencode.ai/config.json` (`mcp.servers["google-flow"]`).
- **16 sous-agents natifs** dans `.opencode/agents/*.md` (`mode: subagent`).
- **29 commandes slash natives** dans `.opencode/commands/*.md` avec prise en charge de `$ARGUMENTS` (`/grill-me-image`, `/planimage`, `/turnaround`, `/fiximage`, `/spritesheet`, `/flowstatus`, etc.).
- **36 skills** dans `.opencode/skills/*/SKILL.md` + `AGENTS.md` à la racine.
- **Web Studio local autonome (`http://127.0.0.1:48910`)** : interface graphique 6 onglets + **40 langues (avec RTL)** accessible via `open_studio` ou `npm run studio`.

---

## Installation automatique en 1 prompt (pour OpenCode)

Copiez-collez ce prompt **tel quel** dans **OpenCode** :

```text
Installe et configure entièrement "Google Flow MCP — Édition OpenCode" depuis la branche `opencode` du dépôt officiel :
https://github.com/Fazerdino1/google-flow-antigravity-mcp.git

Étapes obligatoires dans l'ordre :
1. Vérifie les prérequis système : Node.js >= 22, npm, git, et Google Chrome / Chromium.
2. Clone la branche `opencode` (ou mets-la à jour) dans :
   ~/.config/opencode/google-flow-opencode-mcp
   via : git clone -b opencode https://github.com/Fazerdino1/google-flow-antigravity-mcp.git ~/.config/opencode/google-flow-opencode-mcp
3. Dans ce dossier, exécute :
   npm install && npm run build && npm test
   Vérifie que 100 % des tests passent (21/21).
4. Exécute `npm run install:opencode` pour fusionner proprement `mcp.servers["google-flow"]` dans `~/.config/opencode/opencode.json` (avec sauvegarde `.bak`) et installer les 16 sous-agents, 29 commandes slash et 36 skills dans `~/.config/opencode/`.
5. Si le serveur MCP `google-flow` est déjà chargé, appelle `flow_status` :
   - Si je ne suis pas connecté, indique-moi d'appeler `flow_login` pour me connecter manuellement (ne contourne jamais un 2FA ou CAPTCHA).
   - Sinon affiche mes crédits et quotas via `flow_model_quotas`.
6. Indique-moi comment ouvrir le Web Studio local 40 langues (`npm run studio` ou `open_studio` → http://127.0.0.1:48910) et liste mes 3 premières commandes recommandées (`/grill-me-image`, `/flowstatus`, `/planimage`).
```

---

## Installation manuelle rapide

```bash
git clone -b opencode https://github.com/Fazerdino1/google-flow-antigravity-mcp.git ~/.config/opencode/google-flow-opencode-mcp
cd ~/.config/opencode/google-flow-opencode-mcp
npm install && npm run build && npm test
npm run install:opencode
```

---

## Web Studio local (6 onglets + 40 langues)

```bash
npm run studio
# → http://127.0.0.1:48910 (ou appelez l'outil MCP `open_studio`)
```

- **6 onglets** : `Galerie` (Lightbox, Avant/Après, Zone NB3), `Générer` (Unitaire + Batch 10 prompts), `Presets`, `Règles` (auto-injectées + Import/Export JSON), `Compte` (multi-comptes isolés + anneaux SVG de quotas), `Conditions` (CGU + rapport rapide).
- **40 langues hors-ligne + RTL (`ar`, `he`, `fa`, `ur`)** : `fr`, `en`, `es`, `pt`, `de`, `it`, `nl`, `pl`, `ru`, `uk`, `tr`, `ar`, `he`, `fa`, `ur`, `hi`, `bn`, `pa`, `ta`, `te`, `th`, `vi`, `id`, `ms`, `tl`, `zh-CN`, `zh-TW`, `ja`, `ko`, `sv`, `da`, `no`, `fi`, `cs`, `sk`, `hu`, `ro`, `bg`, `el`, `hr`.

---

## 16 Sous-agents, 29 Commandes Slash & 36 Skills

- **16 sous-agents (`.opencode/agents/`)** : `flow-orchestrator`, `flow-synthesizer`, `flow-generator`, `flow-editor`, `flow-qa-auditor`, `flow-art-director`, `flow-concept-artist`, `flow-lighting-director`, `flow-environment-artist`, `flow-rigging-artist`, `flow-texture-artist`, `flow-spritesheet`, `flow-ui-designer`, `flow-typo-poster-designer`, `flow-prompt-architect`, `flow-batch-producer`.
- **29 commandes slash (`.opencode/commands/`)** : `/grill-me-image`, `/planimage`, `/planandtaskimage`, `/promptrefine`, `/turnaround`, `/expressions`, `/posesheet`, `/redesign`, `/envart`, `/storyboard`, `/texture`, `/lighting`, `/imgvar`, `/imgstyle`, `/spritesheet`, `/poster`, `/auditimage`, `/fiximage`, `/imgdiff`, `/cutout`, `/recolor`, `/compareall`, `/upscalecheck`, `/batchimage`, `/exportpack`, `/flowstatus`, `/switchacc`, `/imgrule`, `/flowdoctor`.
- **36 skills (`.opencode/skills/`)** : toutes les procédures complètes + 7 guides techniques (`flow-prompt-engineering`, `flow-surgical-editing`, `flow-visual-qa`, `flow-character-consistency`, `flow-batch-production`, `flow-pixelart-minecraft`, `google-flow-mcp`).

---

## Les 54 Outils MCP

`48` outils `flow_*` + `5` outils UI `app_*` + `open_studio` (génération 2K PNG, batch, édition chirurgicale NB3, grille `10×10`, zoom `0.05`, diff rouge, `flow_slice_sheet` via `sharp`, multi-comptes, quotas, règles).

---

## Autres branches disponibles

| Plateforme | Branche |
| :--- | :--- |
| **Antigravity (AGY)** | [`antigravity`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/antigravity) |
| **OpenAI Codex (CLI & App)** | [`codex`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/codex) |
| **Claude Code (CLI & Desktop)** | [`claude-code`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/claude-code) |
| **OpenCode** | [`opencode`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/opencode) *(branche actuelle)* |

---

## Conditions d'utilisation & Rapport

- Logiciel open source indépendant sous licence [MIT](./LICENSE) (`© 2026 Fazerdino1`), non affilié à Google LLC ni OpenCode.
- Utilisez uniquement vos propres comptes Google dans le respect des CGU Google Flow (`flow.google.com`). Zéro contournement auth/2FA/CAPTCHA, 100 % local sans télémétrie.
- **Signaler un bug, une faille ou proposer une amélioration** : [`fazerdinotheck@outlook.fr`](mailto:fazerdinotheck@outlook.fr?subject=Rapport%20Google%20Flow%20MCP%20OpenCode%20v2.6.0) (ou directement via l'onglet **Conditions** du Web Studio).
