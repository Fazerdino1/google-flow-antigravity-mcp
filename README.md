# Google Flow MCP — Plugin Antigravity (`v2.6.0`)

Plugin MCP + UI/GUI latérale pour piloter **Google Flow (`flow.google.com`)** depuis Antigravity avec :
- **Multi-comptes Google isolés** (profils Chrome, projets, `activeProjectId` et quotas séparés par compte)
- **Suivi des quotas quotidiens par modèle** (`Nano Banana 3` dédié, `Nano Banana 2.1` + `Nano Banana 2 Lite` partagés) avec **anneaux SVG circulaires** dans l'onglet **Compte**
- **Règles personnalisées utilisateur** stockées, modifiables dans l'onglet **Règles** (ON/OFF, portée, recherche, import/export JSON) et **auto-injectées** dans `flow_generate_image`, `flow_batch_generate` et `flow_edit_image`
- **Édition chirurgicale Nano Banana 3** (grille 10×10, zoom `0.05`, détection d'objets natifs, capture pile `V2 / History`, diff `Avant | Après | Différences (rouge)`)
- **Pipeline Pixel Art / Spritesheets GameDev** (`flow_slice_sheet` en Node pur via `sharp`, `autoTrim`, trous purs percés, protection des couleurs internes)
- **16 agents spécialisés** & **36 skills / commandes slash** (incluant `/grill-me-image`)

---

## Architecture

```text
google-flow-antigravity-mcp/
├── plugin.json / package.json / mcp_config.json
├── src/
│   ├── server/
│   │   ├── index.ts              # Serveur MCP & enregistrement des outils
│   │   ├── image-driver.ts       # Pilotage Playwright de génération & édition NB3
│   │   ├── flow-dom-controls.ts  # Helpers DOM, History V2 & erreurs (QUOTA_REACHED)
│   │   ├── browser.ts            # Profils Chrome persistants isolés & batchexecute
│   │   ├── store.ts              # Persistance atomique (comptes, projets, jobs, presets, règles)
│   │   ├── local-image-ops.ts    # Traitement 2D Node pur via sharp (sans verrou navigateur)
│   │   ├── prompt-builder.ts     # compilePromptSpec & lintPromptSpec (anti-références implicites)
│   │   └── types.ts              # Types & limites estimées par modèle
│   └── ui/
│       ├── index.html            # 5 onglets : Galerie, Générer, Presets, Règles, Compte
│       ├── styles.css
│       ├── app.ts                # Lightbox, grille/liste, anneaux SVG, toasts, raccourcis
│       └── build.mjs             # Compile dist/ui/app.html
├── agents/                       # 16 agents spécialisés
├── skills/                       # 35 skills & commandes slash
├── rules/AGENTS.md               # Routage hybride & règles globales du plugin
└── tests/core.test.mjs           # Suite de tests unitaires (node --test)
```

---

## 16 Agents spécialisés (`agents/`)

| Agent | Rôle |
| :--- | :--- |
| `flow-orchestrator` | Routeur intermédiaire intelligent (choisit 1+ spécialistes + `flow-synthesizer`) |
| `flow-synthesizer` | Combine/compare plusieurs sorties et livre 1 résultat final validé |
| `flow-generator` | Génération complète (`promptSpec`, `contact_sheet`, audit, correction) |
| `flow-editor` | Retouche chirurgicale NB3 (`changeOnly`, `preserveList`, `autoCompare`) + fallback quota |
| `flow-qa-auditor` | Audit qualité indépendant (lecture uniquement, coordonnées `region` exactes) |
| `flow-art-director` | Direction artistique, presets et cohérence multi-plans |
| `flow-concept-artist` | Character sheets, poses, expressions et key arts |
| `flow-lighting-director` | Lumière physique, contraste chaud/froid, SSS, brume volumétrique, ACES |
| `flow-environment-artist` | Décors en 3 plans de profondeur, perspective atmosphérique, micro-textures |
| `flow-rigging-artist` | Turnarounds 360° orthographiques, poses A/T, vue dessus, bouche asymétrique |
| `flow-texture-artist` | Textures PBR sans couture (`1:1` `2K` PNG, éclairage plat uniforme) |
| `flow-spritesheet` | Spritesheets pixel art Minecraft / RPG (`#FF00FF` + `flow_slice_sheet`) |
| `flow-ui-designer` | Icônes, badges, bannières et illustrations vectorielles épurées |
| `flow-typo-poster-designer` | Affiches, miniatures YouTube, couvertures & contrôle d'orthographe |
| `flow-prompt-architect` | Conversion de références en `promptSpec` JSON 100 % explicite |
| `flow-batch-producer` | Production en série asynchrone, suivi quotas, relances et export |

---

## Commandes Slash (`skills/`)

- **Planification** : `/grill-me-image`, `/planimage`, `/planandtaskimage`, `/promptrefine`
- **Création** : `/turnaround`, `/expressions`, `/posesheet`, `/redesign`, `/envart`, `/storyboard`, `/texture`, `/lighting`, `/imgvar`, `/imgstyle`, `/spritesheet`, `/poster`
- **Audit & Retouche** : `/auditimage`, `/fiximage`, `/imgdiff`, `/cutout`, `/recolor`, `/compareall`, `/upscalecheck`
- **Production & Admin** : `/batchimage`, `/exportpack`, `/flowstatus`, `/switchacc`, `/imgrule`, `/flowdoctor`

---

## Build & Tests

```bash
npm run build        # Compile dist/server/*.js + dist/ui/app.html
npm test             # Exécute tests/core.test.mjs (node --test)
```

---

## Raccourcis clavier UI

- `1`–`5` : changer d'onglet (`Galerie`, `Générer`, `Presets`, `Règles`, `Compte`)
- `R` : rafraîchir l'état et les quotas
- `Ctrl + Entrée` (dans `Générer`) : lancer la génération
- `←` / `→` (dans la Lightbox) : image précédente / suivante
- `Échap` : fermer les modales
