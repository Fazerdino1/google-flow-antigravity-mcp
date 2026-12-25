<!-- I18N_LANG_BAR_START -->
<details>
<summary>🌐 <strong>Languages (40)</strong> — Français · English · Español · Português · Deutsch · Italiano · العربية · 简体中文 · 日本語 · 한국어 · +30</summary>

**Français** · [English](./docs/i18n/README.en.md) · [Español](./docs/i18n/README.es.md) · [Português](./docs/i18n/README.pt.md) · [Deutsch](./docs/i18n/README.de.md) · [Italiano](./docs/i18n/README.it.md) · [Nederlands](./docs/i18n/README.nl.md) · [Polski](./docs/i18n/README.pl.md) · [Русский](./docs/i18n/README.ru.md) · [Українська](./docs/i18n/README.uk.md) · [Türkçe](./docs/i18n/README.tr.md) · [العربية](./docs/i18n/README.ar.md) · [עברית](./docs/i18n/README.he.md) · [فارسی](./docs/i18n/README.fa.md) · [اردو](./docs/i18n/README.ur.md) · [हिन्दी](./docs/i18n/README.hi.md) · [বাংলা](./docs/i18n/README.bn.md) · [ਪੰਜਾਬੀ](./docs/i18n/README.pa.md) · [தமிழ்](./docs/i18n/README.ta.md) · [తెలుగు](./docs/i18n/README.te.md) · [ไทย](./docs/i18n/README.th.md) · [Tiếng Việt](./docs/i18n/README.vi.md) · [Bahasa Indonesia](./docs/i18n/README.id.md) · [Bahasa Melayu](./docs/i18n/README.ms.md) · [Filipino](./docs/i18n/README.tl.md) · [简体中文](./docs/i18n/README.zh-CN.md) · [繁體中文](./docs/i18n/README.zh-TW.md) · [日本語](./docs/i18n/README.ja.md) · [한국어](./docs/i18n/README.ko.md) · [Svenska](./docs/i18n/README.sv.md) · [Dansk](./docs/i18n/README.da.md) · [Norsk](./docs/i18n/README.no.md) · [Suomi](./docs/i18n/README.fi.md) · [Čeština](./docs/i18n/README.cs.md) · [Slovenčina](./docs/i18n/README.sk.md) · [Magyar](./docs/i18n/README.hu.md) · [Română](./docs/i18n/README.ro.md) · [Български](./docs/i18n/README.bg.md) · [Ελληνικά](./docs/i18n/README.el.md) · [Hrvatski](./docs/i18n/README.hr.md)

</details>
<!-- I18N_LANG_BAR_END -->

<div align="center">

# Google Flow MCP — Édition OpenAI Codex (CLI & App)

**Pilotez Google Flow (`Nano Banana 3`, `2.1` & `2 Lite`) directement depuis OpenAI Codex avec 54 outils MCP, un Web Studio local 40 langues (RTL inclus), 16 playbooks d'agents et 36 skills natifs `.agents/skills/`.**

[![Branche](https://img.shields.io/badge/branche-codex-10a37f?style=flat-square)](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/codex)
[![Version](https://img.shields.io/badge/version-2.6.0-3b82f6?style=flat-square)](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/codex)
[![Licence](https://img.shields.io/badge/licence-MIT-22c55e?style=flat-square)](./LICENSE)
[![Outils MCP](https://img.shields.io/badge/outils%20MCP-54-38bdf8?style=flat-square)](#-les-54-outils-mcp)
[![Langues](https://img.shields.io/badge/langues-40%20%28RTL%29-a855f7?style=flat-square)](#-web-studio-local-6-onglets--40-langues)
[![Skills](https://img.shields.io/badge/skills%20Codex-36-f59e0b?style=flat-square)](#-36-skills-natifs-agentsskills)

[Installation en 1 prompt Codex](#-installation-automatique-en-1-prompt-pour-openai-codex) · [Installation manuelle](#-installation-manuelle-rapide) · [Web Studio](#-web-studio-local-6-onglets--40-langues) · [Conditions & Support](#-conditions-dutilisation--rapport)

</div>

---

## Pourquoi Google Flow MCP sur OpenAI Codex ?

Cette branche **`codex`** convertit intégralement le projet pour **OpenAI Codex CLI & App** :
- **Configuration TOML native** (`.codex/config.toml` + installateur automatique `~/.codex/config.toml`).
- **36 skills natifs** au standard `.agents/skills/<nom>/SKILL.md` (chargement progressif officiel Codex).
- **16 playbooks d'agents spécialisés** dans `.codex/agents/` + instructions globales dans `AGENTS.md`.
- **Web Studio local autonome (`http://127.0.0.1:48910`)** : toute l'interface graphique 6 onglets + **40 langues (RTL inclus)** tourne en local via `open_studio` ou `npm run studio` sans aucune dépendance externe.
- **Édition chirurgicale Nano Banana 3** (grille `10×10`, zoom `0.05`, détection d'objets, capture `V2 / History`, diff rouge) + **pipeline Pixel Art / Spritesheets** (`flow_slice_sheet` via `sharp`).

---

## Installation automatique en 1 prompt (pour OpenAI Codex)

Copiez-collez ce prompt **tel quel** dans **OpenAI Codex (CLI ou App)** :

```text
Installe et configure entièrement "Google Flow MCP — Édition OpenAI Codex" depuis la branche `codex` du dépôt officiel :
https://github.com/Fazerdino1/google-flow-antigravity-mcp.git

Étapes obligatoires dans l'ordre :
1. Vérifie les prérequis système : Node.js >= 22, npm, git, et Google Chrome / Chromium (signale-moi s'il manque quelque chose).
2. Clone la branche `codex` (ou mets-la à jour) dans :
   ~/.codex/google-flow-codex-mcp
   via : git clone -b codex https://github.com/Fazerdino1/google-flow-antigravity-mcp.git ~/.codex/google-flow-codex-mcp
3. Dans ce dossier, exécute :
   npm install && npm run build && npm test
   Vérifie que 100 % des tests passent (21/21).
4. Exécute `npm run install:codex` pour enregistrer automatiquement `[mcp_servers.google-flow]` dans `~/.codex/config.toml` (avec sauvegarde `.bak`) et installer les 36 skills dans `~/.agents/skills/`.
5. Vérifie l'enregistrement avec `codex mcp list`.
6. Si le serveur MCP `google-flow` est déjà chargé, appelle `flow_status` :
   - Si je ne suis pas connecté, indique-moi de lancer `flow_login` (ne contourne jamais un 2FA ou un CAPTCHA).
   - Sinon affiche mes crédits et quotas via `flow_model_quotas`.
7. Indique-moi comment ouvrir le Web Studio local 40 langues (`npm run studio` ou outil `open_studio` → http://127.0.0.1:48910) et donne-moi un récapitulatif court avec mes 3 premiers skills recommandés (`grill-me-image`, `flowstatus`, `planimage`).
```

---

## Installation manuelle rapide

```bash
git clone -b codex https://github.com/Fazerdino1/google-flow-antigravity-mcp.git ~/.codex/google-flow-codex-mcp
cd ~/.codex/google-flow-codex-mcp
npm install && npm run build && npm test
npm run install:codex
```

Ou enregistrement rapide via CLI Codex :

```bash
codex mcp add google-flow -- node ~/.codex/google-flow-codex-mcp/dist/server/index.js --data-dir=~/.codex/google-flow-mcp
codex mcp list
```

---

## Web Studio local (6 onglets + 40 langues)

Lancez l'interface graphique complète directement dans votre navigateur (100 % local sur `127.0.0.1`) :

```bash
npm run studio
# → Ouvre http://127.0.0.1:48910 (ou appelez l'outil MCP `open_studio`)
```

- **6 onglets** : `Galerie` (Lightbox, Avant/Après, Zone NB3), `Générer` (Unitaire + Batch 10 prompts), `Presets`, `Règles` (auto-injectées + Import/Export JSON), `Compte` (multi-comptes isolés + anneaux SVG de quotas), `Conditions` (CGU + rapport rapide).
- **40 langues hors-ligne avec support RTL (`ar`, `he`, `fa`, `ur`)** : `fr`, `en`, `es`, `pt`, `de`, `it`, `nl`, `pl`, `ru`, `uk`, `tr`, `ar`, `he`, `fa`, `ur`, `hi`, `bn`, `pa`, `ta`, `te`, `th`, `vi`, `id`, `ms`, `tl`, `zh-CN`, `zh-TW`, `ja`, `ko`, `sv`, `da`, `no`, `fi`, `cs`, `sk`, `hu`, `ro`, `bg`, `el`, `hr`.

---

## 36 Skills natifs (`.agents/skills/`) & 16 Agents (`.codex/agents/`)

- **Planification** : `grill-me-image`, `planimage`, `planandtaskimage`, `promptrefine`
- **Création** : `turnaround`, `expressions`, `posesheet`, `redesign`, `envart`, `storyboard`, `texture`, `lighting`, `imgvar`, `imgstyle`, `spritesheet`, `poster`
- **Audit & Retouche** : `auditimage`, `fiximage`, `imgdiff`, `cutout`, `recolor`, `compareall`, `upscalecheck`
- **Production & Admin** : `batchimage`, `exportpack`, `flowstatus`, `switchacc`, `imgrule`, `flowdoctor`
- **16 Agents** : `flow-orchestrator`, `flow-synthesizer`, `flow-generator`, `flow-editor`, `flow-qa-auditor`, `flow-art-director`, `flow-concept-artist`, `flow-lighting-director`, `flow-environment-artist`, `flow-rigging-artist`, `flow-texture-artist`, `flow-spritesheet`, `flow-ui-designer`, `flow-typo-poster-designer`, `flow-prompt-architect`, `flow-batch-producer`.

---

## Les 54 Outils MCP

`48` outils `flow_*` (génération, batch, édition chirurgicale NB3, `flow_audit_pack`, `flow_zoom_grid`, `flow_compare_images`, `flow_slice_sheet`, multi-comptes, quotas, règles, presets, projets) + `5` outils UI `app_*` + `open_studio`.

---

## Autres branches disponibles

| Plateforme | Branche |
| :--- | :--- |
| **Antigravity (AGY)** | [`antigravity`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/antigravity) |
| **OpenAI Codex (CLI & App)** | [`codex`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/codex) *(branche actuelle)* |
| **Claude Code (CLI & Desktop)** | [`claude-code`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/claude-code) |
| **OpenCode** | [`opencode`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/opencode) |

---

## Conditions d'utilisation & Rapport

- Logiciel open source indépendant sous licence [MIT](./LICENSE) (`© 2026 Fazerdino1`), non affilié à Google LLC ni OpenAI.
- Utilisez uniquement vos propres comptes Google dans le respect des CGU de Google Flow (`flow.google.com`). Zéro contournement auth/2FA/CAPTCHA, 100 % local sans télémétrie.
- **Signaler un bug, une faille ou proposer une amélioration** : [`fazerdinotheck@outlook.fr`](mailto:fazerdinotheck@outlook.fr?subject=Rapport%20Google%20Flow%20MCP%20Codex%20v2.6.0) (ou directement via l'onglet **Conditions** du Web Studio).
