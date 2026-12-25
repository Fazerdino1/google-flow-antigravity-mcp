<!-- I18N_LANG_BAR_START -->
<details>
<summary>🌐 <strong>Languages (40)</strong> — Français · English · Español · Português · Deutsch · Italiano · العربية · 简体中文 · 日本語 · 한국어 · +30</summary>

**Français** · [English](./docs/i18n/README.en.md) · [Español](./docs/i18n/README.es.md) · [Português](./docs/i18n/README.pt.md) · [Deutsch](./docs/i18n/README.de.md) · [Italiano](./docs/i18n/README.it.md) · [Nederlands](./docs/i18n/README.nl.md) · [Polski](./docs/i18n/README.pl.md) · [Русский](./docs/i18n/README.ru.md) · [Українська](./docs/i18n/README.uk.md) · [Türkçe](./docs/i18n/README.tr.md) · [العربية](./docs/i18n/README.ar.md) · [עברית](./docs/i18n/README.he.md) · [فارسی](./docs/i18n/README.fa.md) · [اردو](./docs/i18n/README.ur.md) · [हिन्दी](./docs/i18n/README.hi.md) · [বাংলা](./docs/i18n/README.bn.md) · [ਪੰਜਾਬੀ](./docs/i18n/README.pa.md) · [தமிழ்](./docs/i18n/README.ta.md) · [తెలుగు](./docs/i18n/README.te.md) · [ไทย](./docs/i18n/README.th.md) · [Tiếng Việt](./docs/i18n/README.vi.md) · [Bahasa Indonesia](./docs/i18n/README.id.md) · [Bahasa Melayu](./docs/i18n/README.ms.md) · [Filipino](./docs/i18n/README.tl.md) · [简体中文](./docs/i18n/README.zh-CN.md) · [繁體中文](./docs/i18n/README.zh-TW.md) · [日本語](./docs/i18n/README.ja.md) · [한국어](./docs/i18n/README.ko.md) · [Svenska](./docs/i18n/README.sv.md) · [Dansk](./docs/i18n/README.da.md) · [Norsk](./docs/i18n/README.no.md) · [Suomi](./docs/i18n/README.fi.md) · [Čeština](./docs/i18n/README.cs.md) · [Slovenčina](./docs/i18n/README.sk.md) · [Magyar](./docs/i18n/README.hu.md) · [Română](./docs/i18n/README.ro.md) · [Български](./docs/i18n/README.bg.md) · [Ελληνικά](./docs/i18n/README.el.md) · [Hrvatski](./docs/i18n/README.hr.md)

</details>
<!-- I18N_LANG_BAR_END -->

<div align="center">

# Google Flow MCP — Studio d'Images IA pour Antigravity

**Transformez Google Flow (`Nano Banana 3`, `2.1` & `2 Lite`) en studio de création, d'édition chirurgicale et de production GameDev piloté directement par votre IA.**

[![Version](https://img.shields.io/badge/version-2.6.0-3b82f6?style=flat-square)](https://github.com/Fazerdino1/google-flow-antigravity-mcp)
[![Licence](https://img.shields.io/badge/licence-MIT-22c55e?style=flat-square)](./LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A522-16a34a?style=flat-square)](https://nodejs.org)
[![Outils MCP](https://img.shields.io/badge/outils%20MCP-54-38bdf8?style=flat-square)](#-les-54-outils-mcp)
[![Langues](https://img.shields.io/badge/langues-40%20%28RTL%29-a855f7?style=flat-square)](#-multilingue--40-langues-support%C3%A9es)
[![Agents](https://img.shields.io/badge/agents%20sp%C3%A9cialis%C3%A9s-16-818cf8?style=flat-square)](#-16-agents-sp%C3%A9cialis%C3%A9s)
[![Skills](https://img.shields.io/badge/commandes%20slash-36-f59e0b?style=flat-square)](#-36-commandes-slash)

[Installation en 1 prompt](#-installation-automatique-en-1-prompt-pour-antigravity) · [Fonctionnalités](#-pourquoi-choisir-google-flow-mcp-) · [Agents](#-16-agents-sp%C3%A9cialis%C3%A9s) · [Commandes](#-36-commandes-slash) · [Conditions & Support](#-conditions-dutilisation--rapport)

</div>

---

## Pourquoi choisir Google Flow MCP ?

Utiliser Google Flow à la main dans un navigateur devient vite lent dès qu'il faut produire des séries cohérentes, corriger un détail précis ou préparer des assets pour un jeu. **Google Flow MCP** connecte directement votre **Antigravity** à `flow.google.com` avec un **panneau latéral natif AGY 2.0**, une **suite de 16 agents spécialisés** et **un pipeline d'auto-critique & retouche chirurgicale**.

| Tâche | Sans Google Flow MCP (manuel) | Avec Google Flow MCP (`v2.6.0`) |
| :--- | :--- | :--- |
| **Génération 2K structurée** | Prompts copiés-collés à la main, ratio/qualité à re-régler | `promptSpec` compilé, `strictSettings`, `2K` PNG, réflexion NB3 `low/medium/high` |
| **Retouche d'un défaut** | Régénérer toute l'image au hasard | Grille `10×10`, zoom `0.05`, détection d'objets NB3, retouche ciblée + diff rouge |
| **Quotas par modèle** | Blocage surprise en plein travail | Anneaux SVG en direct (`NB3` dédié vs `NB 2.1 / 2 Lite`), alerte & bascule rapide |
| **Multi-comptes Google** | Reconnexions permanentes | Profils Chrome isolés, projets & quotas séparés par compte |
| **Règles de direction artistique** | À répéter à chaque message | Onglet **Règles** avec auto-injection dans chaque génération & édition |
| **Pixel Art / Spritesheets** | Découpe & détourage sous Photoshop/GIMP | `flow_slice_sheet` en Node pur (`sharp`, `autoTrim`, trous purs percés, `< 100 ms`) |

---

## Fonctionnalités phares

- **Panneau latéral natif AGY 2.0 (6 onglets)** :
  - **Galerie** — Vue grille/liste, recherche, favoris, Lightbox plein écran, comparaison Avant/Après et lancement de retouche par zone.
  - **Générer** — Mode unitaire & **Batch (jusqu'à 10 prompts)**, glisser-déposer de références, presets rapides, niveau de réflexion NB3, format de sortie (`Auto/PNG/JPG/WebP`), caméra & éclairage.
  - **Presets** — Sauvegardez et réappliquez vos styles visuels en 1 clic.
  - **Règles** — Créez vos propres règles IA (ON/OFF, portée `all` / `generate` / `edit`, recherche, **Import/Export JSON**), injectées automatiquement dans les générations et éditions.
  - **Compte** — Multi-comptes Google isolés, bouton **« Vérifier tous les comptes »**, suivi des crédits, **quotas par modèle avec anneaux SVG** et **sélecteur 40 langues (RTL inclus)**.
  - **Conditions** — Conditions d'utilisation claires, adresse de support et **générateur de rapport rapide** (bug, sécurité, suggestion).
- **Multilingue natif (40 langues + RTL)** :
  - Sélecteur instantané dans l'en-tête et dans **Compte → Langue de l'interface**, détection automatique de la langue système, persistance `localStorage` + serveur (`settings.language`), 100 % hors-ligne et support RTL complet (`ar`, `he`, `fa`, `ur`).
- **Édition chirurgicale Nano Banana 3** :
  - `flow_audit_pack` (grille `10×10` + objets auto-segmentés), `flow_zoom_grid` (`0.05`), capture de la pile **`V2 / History`**, diff **`Avant | Après | Différences (rouge)`** avec % de pixels modifiés hors zone.
- **Anti-références implicites intégré (`lintPromptSpec`)** :
  - Détecte automatiquement les raccourcis flous et les contradictions positives/négatives avant même d'envoyer la tâche à Google Flow.
- **Sécurité & respect des plateformes** :
  - **100 % local** : profils Chrome isolés, historique, presets et règles stockés sur votre machine.
  - **Zéro contournement** : en cas de `AUTH_REQUIRED`, 2FA ou CAPTCHA, le plugin met en pause proprement et vous laisse vous connecter via `flow_login`.
  - **Garde-fou `maxCredits`** vérifié avant soumission (`CREDIT_CAP_EXCEEDED`).

---

## Installation automatique en 1 prompt (pour Antigravity)

Copiez-collez **intégralement** le prompt ci-dessous dans une nouvelle conversation **Antigravity**. Votre assistant installera, compilera, testera, configurera et vérifiera tout le plugin automatiquement.

```text
Installe et configure entièrement le plugin "Google Flow MCP" depuis le dépôt officiel :
https://github.com/Fazerdino1/google-flow-antigravity-mcp.git

Étapes obligatoires à exécuter dans l'ordre :
1. Vérifie les prérequis système : Node.js >= 22, npm, git, et la présence de Google Chrome / Chromium (ou signale-moi s'il manque un prérequis).
2. Clone (ou mets à jour avec git pull si déjà présent) le dépôt dans le dossier des plugins Antigravity :
   ~/.gemini/config/plugins/google-flow-antigravity-mcp
3. Installe les dépendances (`npm install`), compile le serveur MCP et l'interface (`npm run build`), puis exécute la suite de tests (`npm test`). Vérifie que 100 % des tests passent.
4. Vérifie que `plugin.json`, `mcp_config.json`, `dist/server/index.js` et `dist/ui/app.html` existent bien et que le serveur MCP `google-flow-antigravity-mcp_studio` est prêt et détecté par Antigravity.
5. Vérifie le statut de connexion via `flow_status` :
   - Si je ne suis pas encore connecté, indique-moi clairement d'appeler `flow_login` (ou de cliquer sur « Connexion manuelle » dans l'onglet Compte) pour me connecter moi-même à Google Flow (ne tente jamais de contourner un 2FA ou un CAPTCHA).
   - Si je suis déjà connecté, affiche mon solde de crédits, mon compte actif et les quotas par modèle via `flow_model_quotas`.
6. Crée une règle personnalisée recommandée via `flow_save_rule` (si elle n'existe pas encore) :
   - name: "Zéro référence implicite"
   - scope: "all"
   - text: "Décrire chaque sujet, proportion, couleur hex, matière PBR, éclairage et cadrage explicitement en termes visuels sans s'appuyer sur des noms d'œuvres ou d'artistes non détaillés."
7. Ouvre le panneau latéral avec `open_studio` et donne-moi un récapitulatif court : version installée, nombre de tests passés, nombre d'outils/agents/skills détectés, état de connexion et mes 3 premières commandes recommandées (`/grill-me-image`, `/flowstatus`, `/planimage`).
```

---

## Installation manuelle rapide

```bash
git clone https://github.com/Fazerdino1/google-flow-antigravity-mcp.git ~/.gemini/config/plugins/google-flow-antigravity-mcp
cd ~/.gemini/config/plugins/google-flow-antigravity-mcp
npm install && npm run build && npm test
```

> Redémarrez ensuite Antigravity (ou rechargez vos plugins), ouvrez le panneau **Google Flow MCP**, puis cliquez sur **« Connexion manuelle »** dans l'onglet **Compte**.

---

## 16 Agents spécialisés

Le plugin isole les boucles de prompt, d'audit visuel et de retouche dans des agents dédiés pour garder votre conversation principale propre et rapide.

| Agent | Spécialité |
| :--- | :--- |
| `flow-orchestrator` | Routeur intelligent : choisit 1+ spécialistes puis déclenche `flow-synthesizer` |
| `flow-synthesizer` | Compare plusieurs propositions, applique une dernière retouche NB3 et livre 1 final validé |
| `flow-generator` | Création de bout en bout (`promptSpec`, planche contact, audit, auto-correction) |
| `flow-editor` | Retouche chirurgicale NB3 (`changeOnly`, `preserveList`, `autoCompare`) + fallback quota |
| `flow-qa-auditor` | Audit visuel indépendant en lecture seule (coordonnées `region` exactes) |
| `flow-art-director` | Bible visuelle, presets et cohérence multi-plans |
| `flow-concept-artist` | Character sheets, turnarounds, expressions et key arts |
| `flow-lighting-director` | Éclairage physique, contraste chaud/froid, SSS, brume volumétrique, ACES |
| `flow-environment-artist` | Décors en 3 plans de profondeur, perspective atmosphérique et micro-textures |
| `flow-rigging-artist` | Turnarounds 360° orthographiques, poses A/T, vue dessus et bouche asymétrique |
| `flow-texture-artist` | Textures PBR sans couture (`1:1` `2K` PNG, éclairage plat uniforme) |
| `flow-spritesheet` | Spritesheets pixel art Minecraft / RPG (`#FF00FF` + `flow_slice_sheet`) |
| `flow-ui-designer` | Icônes d'applications, badges, bannières et vecteurs nets en PNG |
| `flow-typo-poster-designer` | Affiches, miniatures YouTube, couvertures & contrôle d'orthographe |
| `flow-prompt-architect` | Conversion de toute idée courte en `promptSpec` JSON 100 % explicite |
| `flow-batch-producer` | Production en série asynchrone, quotas, relances et export organisé |

---

## 36 Commandes Slash

| Catégorie | Commandes |
| :--- | :--- |
| **Planification & Prompts** | `/grill-me-image`, `/planimage`, `/planandtaskimage`, `/promptrefine` |
| **Création & Direction Artistique** | `/turnaround`, `/expressions`, `/posesheet`, `/redesign`, `/envart`, `/storyboard`, `/texture`, `/lighting`, `/imgvar`, `/imgstyle`, `/spritesheet`, `/poster` |
| **Audit & Retouche Chirurgicale** | `/auditimage`, `/fiximage`, `/imgdiff`, `/cutout`, `/recolor`, `/compareall`, `/upscalecheck` |
| **Production, Comptes & Admin** | `/batchimage`, `/exportpack`, `/flowstatus`, `/switchacc`, `/imgrule`, `/flowdoctor` |
| **Guides internes (runbooks)** | `flow-prompt-engineering`, `flow-surgical-editing`, `flow-visual-qa`, `flow-character-consistency`, `flow-batch-production`, `flow-pixelart-minecraft`, `google-flow-antigravity-mcp` |

---

## Les 54 Outils MCP

Le serveur expose **54 outils enregistrés** :
- **48 outils `flow_*`** : génération unitaire & batch, édition NB3 multi-zones, `remove_bg`, `recolor`, `crop`, `delete_object`, `extract_object`, `flow_audit_pack`, `flow_make_grid`, `flow_zoom_grid`, `flow_compare_images`, `flow_list_objects`, `flow_slice_sheet`, multi-comptes, quotas par modèle, projets, presets, règles, validation de prompt, export et favoris.
- **5 outils internes `app_*`** : synchronisation temps réel et vignettes optimisées (`sharp`) pour l'interface latérale.
- **1 outil UI** : `open_studio` pour ouvrir ou focaliser le panneau **Google Flow MCP**.

---

## Architecture du projet

```text
google-flow-antigravity-mcp/
├── plugin.json / package.json / mcp_config.json
├── src/
│   ├── server/
│   │   ├── index.ts              # Serveur MCP (54 outils enregistrés)
│   │   ├── image-driver.ts       # Pilotage Playwright (génération & édition NB3)
│   │   ├── flow-dom-controls.ts  # Helpers DOM, pile History V2 & erreurs quota
│   │   ├── browser.ts            # Profils Chrome persistants isolés & batchexecute
│   │   ├── store.ts              # Persistance atomique (comptes, projets, jobs, presets, règles)
│   │   ├── local-image-ops.ts    # Traitement 2D Node pur via sharp (sans verrou navigateur)
│   │   ├── prompt-builder.ts     # compilePromptSpec & lintPromptSpec
│   │   └── types.ts              # Types & limites indicatives par modèle
│   └── ui/
│       ├── index.html            # 6 onglets : Galerie, Générer, Presets, Règles, Compte, Conditions
│       ├── styles.css            # Design system AGY 2.0 (sombre, translucide, anneaux SVG)
│       ├── app.ts                # Lightbox, comparateur, quotas, règles, rapport e-mail
│       └── build.mjs             # Compilation dist/ui/app.html
├── agents/                       # 16 agents spécialisés
├── skills/                       # 36 skills & commandes slash
├── rules/AGENTS.md               # Routage hybride & règles obligatoires du plugin
└── tests/core.test.mjs           # Suite de tests unitaires (node --test)
```

---

## Multilingue — 40 langues supportées

L'interface complète (6 onglets, modales, quotas, toasts et rapport e-mail) est **100 % localisée hors-ligne** avec changement instantané et **support RTL** (`dir="rtl"`) :

`fr` Français · `en` English · `es` Español · `pt` Português · `de` Deutsch · `it` Italiano · `nl` Nederlands · `pl` Polski · `ru` Русский · `uk` Українська · `tr` Türkçe · `ar` العربية *(RTL)* · `he` עברית *(RTL)* · `fa` فارسی *(RTL)* · `ur` اردو *(RTL)* · `hi` हिन्दी · `bn` বাংলা · `pa` ਪੰਜਾਬੀ · `ta` தமிழ் · `te` తెలుగు · `th` ไทย · `vi` Tiếng Việt · `id` Bahasa Indonesia · `ms` Bahasa Melayu · `tl` Filipino · `zh-CN` 简体中文 · `zh-TW` 繁體中文 · `ja` 日本語 · `ko` 한국어 · `sv` Svenska · `da` Dansk · `no` Norsk · `fi` Suomi · `cs` Čeština · `sk` Slovenčina · `hu` Magyar · `ro` Română · `bg` Български · `el` Ελληνικά · `hr` Hrvatski

---

## Raccourcis clavier UI

- `1`–`6` : changer d'onglet (`Galerie`, `Générer`, `Presets`, `Règles`, `Compte`, `Conditions`)
- `R` : rafraîchir l'état et les quotas
- `Ctrl + Entrée` (onglet **Générer**) : lancer la génération
- `←` / `→` (dans la **Lightbox**) : image précédente / suivante
- `Échap` : fermer les fenêtres modales

---

## Autres plateformes (13 branches dédiées)

| Plateforme | Branche | Inclus |
| :--- | :--- | :--- |
| **Antigravity (AGY)** | [`antigravity`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/antigravity) *(branche actuelle)* | Plugin AGY natif, panneau latéral MCP App, 40 langues, 16 agents, 36 skills |
| **OpenAI Codex (CLI & App)** | [`codex`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/codex) | `.codex/config.toml`, `.agents/skills/` (36), `.codex/agents/` (16), `AGENTS.md`, `install:codex`, Web Studio 40 langues |
| **Claude Code (CLI & Desktop)** | [`claude-code`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/claude-code) | `.claude-plugin/`, `.mcp.json`, `claude_desktop_config.example.json`, `CLAUDE.md`, `install:all`, Web Studio 40 langues |
| **OpenCode** | [`opencode`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/opencode) | `opencode.json`, `.opencode/agents/` (16), `.opencode/commands/` (29), `.opencode/skills/` (36), `install:opencode`, Web Studio 40 langues |
| **Cursor IDE** | [`cursor`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/cursor) | `.cursor/mcp.json`, `.cursor/rules/google-flow.mdc`, `.cursor/skills/`, `.cursor/agents/`, `install:cursor`, Web Studio 40 langues |
| **VS Code + GitHub Copilot** | [`vscode-copilot`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/vscode-copilot) | `.vscode/mcp.json`, `.github/copilot-instructions.md`, 29 `.github/prompts/*.prompt.md`, `install:vscode`, Web Studio 40 langues |
| **Windsurf (Codeium)** | [`windsurf`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/windsurf) | `mcp_config.example.json`, `.windsurf/rules/`, `.windsurf/workflows/`, `install:windsurf`, Web Studio 40 langues |
| **Cline & Roo Code** | [`cline-roo`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/cline-roo) | `.roo/mcp.json`, `.roomodes` (16 Custom Modes), `.clinerules/`, `.roo/rules/`, `install:cline-roo`, Web Studio 40 langues |
| **Zed Editor** | [`zed`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/zed) | `.zed/settings.json` (`context_servers`), `AGENTS.md`, `install:zed`, Web Studio 40 langues |
| **Kiro (AWS)** | [`kiro`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/kiro) | `.kiro/settings/mcp.json`, `.kiro/steering/google-flow.md`, `install:kiro`, Web Studio 40 langues |
| **Continue.dev (VS Code & JetBrains)** | [`continue`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/continue) | `.continue/mcpServers/google-flow.yaml`, `.continue/rules/`, `install:continue`, Web Studio 40 langues |
| **LM Studio / AnythingLLM / Cherry Studio** | [`lmstudio-desktop`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/lmstudio-desktop) | `lmstudio.mcp.json`, `anythingllm_mcp_servers.json`, `cherry-studio.mcp.json`, `install:lmstudio`, Web Studio 40 langues |
| **Goose (Block)** | [`goose`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/goose) | `goose-config.example.yaml`, `.goosehints`, `.goose/skills/`, `install:goose`, Web Studio 40 langues |

---

## Conditions d'utilisation & Rapport

### Conditions d'utilisation (résumé)
1. **Indépendance** — **Google Flow MCP** est un projet open source indépendant sous licence [MIT](./LICENSE) (`© 2026 Fazerdino1`). Il n'est ni affilié, ni sponsorisé, ni approuvé par Google LLC.
2. **Respect des CGU Google** — L'utilisateur s'engage à utiliser ses propres comptes Google légitimes et à respecter les conditions d'utilisation de Google Flow (`flow.google.com`). Le plugin n'essaie jamais de contourner une authentification, une double authentification (2FA) ou un CAPTCHA.
3. **Confidentialité locale** — Vos profils de session Chrome, projets, presets, règles et images générées sont stockés exclusivement en local sur votre machine (`plugin_data/google-flow-antigravity-mcp/`). Aucune télémétrie ni donnée personnelle n'est transmise à des serveurs tiers.
4. **Responsabilité & contenu** — Vous êtes seul responsable des prompts envoyés, des crédits consommés et de l'exploitation des visuels générés (droits d'auteur, marques, conformité légale).
5. **Logiciel fourni « tel quel »** — Google pouvant modifier l'interface et les quotas de Flow à tout moment, le plugin est fourni sans garantie d'ininterruption.

### Signaler un bug, une faille ou proposer une amélioration
Vous pouvez utiliser directement l'onglet **Conditions** dans le panneau latéral **Google Flow MCP** (avec générateur de rapport pré-rempli) ou écrire à :

- **E-mail support & rapport** : [`fazerdinotheck@outlook.fr`](mailto:fazerdinotheck@outlook.fr?subject=Rapport%20Google%20Flow%20MCP%20v2.6.0)
- **Dépôt GitHub** : [github.com/Fazerdino1/google-flow-antigravity-mcp](https://github.com/Fazerdino1/google-flow-antigravity-mcp)

Merci de préciser (sans inclure de mot de passe, cookie ou secret) :
- le type de demande (`Bug`, `Sécurité`, `Amélioration`, `Support`),
- votre version (`v2.6.0`) et système d'exploitation,
- le message d'erreur exact ou les étapes pour reproduire.
