<!-- I18N_LANG_BAR_START -->
<details>
<summary>🌐 <strong>Languages (40)</strong> — Français · English · Español · Português · Deutsch · Italiano · العربية · 简体中文 · 日本語 · 한국어 · +30</summary>

**Français** · [English](./docs/i18n/README.en.md) · [Español](./docs/i18n/README.es.md) · [Português](./docs/i18n/README.pt.md) · [Deutsch](./docs/i18n/README.de.md) · [Italiano](./docs/i18n/README.it.md) · [Nederlands](./docs/i18n/README.nl.md) · [Polski](./docs/i18n/README.pl.md) · [Русский](./docs/i18n/README.ru.md) · [Українська](./docs/i18n/README.uk.md) · [Türkçe](./docs/i18n/README.tr.md) · [العربية](./docs/i18n/README.ar.md) · [עברית](./docs/i18n/README.he.md) · [فارسی](./docs/i18n/README.fa.md) · [اردو](./docs/i18n/README.ur.md) · [हिन्दी](./docs/i18n/README.hi.md) · [বাংলা](./docs/i18n/README.bn.md) · [ਪੰਜਾਬੀ](./docs/i18n/README.pa.md) · [தமிழ்](./docs/i18n/README.ta.md) · [తెలుగు](./docs/i18n/README.te.md) · [ไทย](./docs/i18n/README.th.md) · [Tiếng Việt](./docs/i18n/README.vi.md) · [Bahasa Indonesia](./docs/i18n/README.id.md) · [Bahasa Melayu](./docs/i18n/README.ms.md) · [Filipino](./docs/i18n/README.tl.md) · [简体中文](./docs/i18n/README.zh-CN.md) · [繁體中文](./docs/i18n/README.zh-TW.md) · [日本語](./docs/i18n/README.ja.md) · [한국어](./docs/i18n/README.ko.md) · [Svenska](./docs/i18n/README.sv.md) · [Dansk](./docs/i18n/README.da.md) · [Norsk](./docs/i18n/README.no.md) · [Suomi](./docs/i18n/README.fi.md) · [Čeština](./docs/i18n/README.cs.md) · [Slovenčina](./docs/i18n/README.sk.md) · [Magyar](./docs/i18n/README.hu.md) · [Română](./docs/i18n/README.ro.md) · [Български](./docs/i18n/README.bg.md) · [Ελληνικά](./docs/i18n/README.el.md) · [Hrvatski](./docs/i18n/README.hr.md)

</details>
<!-- I18N_LANG_BAR_END -->

<div align="center">

# Google Flow MCP — Édition LM Studio / AnythingLLM / Cherry Studio

**Pilotez Google Flow (`Nano Banana 3`, `2.1` & `2 Lite`) nativement dans LM Studio / AnythingLLM / Cherry Studio : 54 outils MCP, Web Studio local 40 langues (RTL), édition chirurgicale NB3, multi-comptes isolés, 16 agents spécialisés et 36 skills.**

[![Branche](https://img.shields.io/badge/branche-lmstudio-desktop-8b5cf6?style=flat-square)](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/lmstudio-desktop)
[![Version](https://img.shields.io/badge/version-2.6.0-3b82f6?style=flat-square)](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/lmstudio-desktop)
[![Licence](https://img.shields.io/badge/licence-MIT-22c55e?style=flat-square)](./LICENSE)
[![Outils MCP](https://img.shields.io/badge/outils%20MCP-54-38bdf8?style=flat-square)](#-les-54-outils-mcp)
[![Langues](https://img.shields.io/badge/langues-40%20%28RTL%29-a855f7?style=flat-square)](#-web-studio-local-6-onglets--40-langues)

[Installation en 1 prompt](#-installation-automatique-en-1-prompt-pour-lmstudio-desktop) · [Installation manuelle](#-installation-manuelle-rapide) · [Web Studio](#-web-studio-local-6-onglets--40-langues) · [Conditions & Support](#-conditions-dutilisation--rapport)

</div>

---

## Pourquoi Google Flow MCP sur LM Studio / AnythingLLM / Cherry Studio ?

- 3 configs prêtes à l'emploi : `lmstudio.mcp.json` (LM Studio), `anythingllm_mcp_servers.json` (AnythingLLM) et `cherry-studio.mcp.json` (Cherry Studio).
- Installateur automatique `~/.lmstudio/mcp.json` (`npm run install:lmstudio`) avec sauvegarde `.bak`.
- Parfait pour combiner vos **modèles locaux GGUF/Ollama** avec la puissance 2K de **Nano Banana 3** sur Google Flow.
- **Web Studio local (`http://127.0.0.1:48910`)** : 6 onglets + **40 langues (RTL inclus)**.

---

## Installation automatique en 1 prompt pour LM Studio / AnythingLLM / Cherry Studio

Copiez-collez ce prompt **tel quel** dans **LM Studio / AnythingLLM / Cherry Studio** :

```text
Installe et configure entièrement "Google Flow MCP — Édition LM Studio / AnythingLLM / Cherry Studio" depuis la branche `lmstudio-desktop` du dépôt officiel :
https://github.com/Fazerdino1/google-flow-antigravity-mcp.git

Étapes obligatoires dans l'ordre :
1. Vérifie les prérequis système : Node.js >= 22, npm, git, et Google Chrome / Chromium.
2. Clone la branche `lmstudio-desktop` (ou mets-la à jour) dans :
   ~/.lmstudio/google-flow-lmstudio-mcp
   via : git clone -b lmstudio-desktop https://github.com/Fazerdino1/google-flow-antigravity-mcp.git ~/.lmstudio/google-flow-lmstudio-mcp
3. Dans ce dossier, exécute :
   npm install && npm run build && npm test
   Vérifie que 100 % des tests passent (21/21).
4. Exécute `npm run install:lmstudio` pour enregistrer automatiquement le serveur MCP `google-flow` dans la configuration de LM Studio / AnythingLLM / Cherry Studio (avec sauvegarde `.bak`).
5. Si le serveur MCP `google-flow` est déjà actif, appelle `flow_status` :
   - Si je ne suis pas connecté, indique-moi d'appeler `flow_login` pour me connecter moi-même (ne contourne jamais un 2FA ou CAPTCHA).
   - Sinon affiche mes crédits et quotas via `flow_model_quotas`.
6. Indique-moi comment ouvrir le Web Studio local 40 langues (`npm run studio` ou outil `open_studio` → http://127.0.0.1:48910) et donne-moi un récapitulatif court.
```

---

## Installation manuelle rapide

```bash
git clone -b lmstudio-desktop https://github.com/Fazerdino1/google-flow-antigravity-mcp.git ~/.lmstudio/google-flow-lmstudio-mcp
cd ~/.lmstudio/google-flow-lmstudio-mcp
npm install && npm run build && npm test
npm run install:lmstudio
```

---

## Web Studio local (6 onglets + 40 langues)

```bash
npm run studio
# → http://127.0.0.1:48910 (ou appelez l'outil MCP `open_studio`)
```

- **6 onglets** : `Galerie`, `Générer` (Unitaire + Batch 10 prompts), `Presets`, `Règles` (auto-injectées + JSON), `Compte` (multi-comptes isolés + anneaux SVG de quotas), `Conditions` (CGU + rapport e-mail).
- **40 langues hors-ligne + RTL (`ar`, `he`, `fa`, `ur`)** : `fr`, `en`, `es`, `pt`, `de`, `it`, `nl`, `pl`, `ru`, `uk`, `tr`, `ar`, `he`, `fa`, `ur`, `hi`, `bn`, `pa`, `ta`, `te`, `th`, `vi`, `id`, `ms`, `tl`, `zh-CN`, `zh-TW`, `ja`, `ko`, `sv`, `da`, `no`, `fi`, `cs`, `sk`, `hu`, `ro`, `bg`, `el`, `hr`.

---

## Les 54 Outils MCP, 16 Agents & 36 Skills

- **54 outils MCP** : `48` `flow_*` (génération 2K PNG, batch, édition chirurgicale NB3, grille `10×10`, zoom `0.05`, diff rouge, `flow_slice_sheet` via `sharp`, multi-comptes, quotas, règles) + `5` `app_*` + `open_studio`.
- **16 agents spécialisés** (`agents/`) & **36 skills** (`skills/`).

---

## Toutes les plateformes (13 branches)

| Plateforme | Branche |
| :--- | :--- |
| **Antigravity (AGY)** | [`antigravity`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/antigravity) |
| **OpenAI Codex (CLI & App)** | [`codex`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/codex) |
| **Claude Code (CLI & Desktop)** | [`claude-code`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/claude-code) |
| **OpenCode** | [`opencode`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/opencode) |
| **Cursor** | [`cursor`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/cursor) |
| **VS Code + GitHub Copilot** | [`vscode-copilot`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/vscode-copilot) |
| **Windsurf (Codeium)** | [`windsurf`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/windsurf) |
| **Cline & Roo Code** | [`cline-roo`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/cline-roo) |
| **Zed Editor** | [`zed`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/zed) |
| **Kiro (AWS)** | [`kiro`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/kiro) |
| **Continue.dev (VS Code & JetBrains)** | [`continue`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/continue) |
| **LM Studio / AnythingLLM / Cherry Studio** | [`lmstudio-desktop`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/lmstudio-desktop) |
| **Goose (Block)** | [`goose`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/goose) |

---

## Conditions d'utilisation & Rapport

- Logiciel open source indépendant sous licence [MIT](./LICENSE) (`© 2026 Fazerdino1`), non affilié à Google LLC.
- Utilisez uniquement vos propres comptes Google dans le respect des CGU Google Flow (`flow.google.com`). Zéro contournement auth/2FA/CAPTCHA, 100 % local sans télémétrie.
- **Signaler un bug, une faille ou proposer une amélioration** : [`fazerdinotheck@outlook.fr`](mailto:fazerdinotheck@outlook.fr?subject=Rapport%20Google%20Flow%20MCP%20lmstudio-desktop%20v2.6.0) (ou via l'onglet **Conditions** du Web Studio).
