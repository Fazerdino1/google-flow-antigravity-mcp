# Règles du plugin Google Flow Images

- Pour générer ou modifier des images avec Google Flow, utiliser les outils MCP `google-flow-antigravity-mcp_studio`.
- **Routage hybride intelligent (choisir la couche adaptée à la complexité)** :
  - **Tâche simple** (1 appel rapide, ex. `flow_status`, `flow_crop_image`, `flow_make_grid`) → appeler directement le MCP `google-flow-antigravity-mcp_studio`.
  - **Tâche moyenne** (1 domaine clair) → déléguer directement à **1 agent spécialisé** ci-dessous.
  - **Tâche complexe / multi-assets / haute exigence** → déléguer à **`flow-orchestrator`**, qui choisit un ou plusieurs spécialistes puis appelle **`flow-synthesizer`** pour combiner/valider et renvoyer un seul résultat final.
- **Agents spécialisés intégrés** (dans `agents/` — à privilégier pour isoler les boucles d'audit/retouche du contexte principal, comme `image-generator` dans AGY) :
  - **`flow-orchestrator`** : routeur intermédiaire intelligent (choisit 1 ou plusieurs spécialistes + lance `flow-synthesizer` si multi-agents).
  - **`flow-synthesizer`** : combine/compare plusieurs sorties, applique une ultime retouche NB3 si utile et renvoie 1 livrable final validé.
  - **`flow-generator`** : création d'image complète (brief `promptSpec`, `contact_sheet`, audit visuel, auto-correction NB3, livraison validée).
  - **`flow-editor`** : retouche chirurgicale en place d'une image existante (`flow_audit_pack`, `flow_zoom_grid`, `flow_edit_image` avec `changeOnly` + `preserveList` + `autoCompare: true`).
  - **`flow-spritesheet`** : spritesheets & textures Minecraft / pixel art (`1:1` `2k` PNG `#FF00FF` + `flow_slice_sheet` `autoTrim`, trous purs percés, protection des couleurs internes).
  - **`flow-art-director`** : direction artistique & cohérence multi-plans (presets, continuité visuelle, séries).
  - **`flow-concept-artist`** : concept art, character sheets, turnarounds, expressions et environnements clés.
  - **`flow-ui-designer`** : icônes, badges, bannières et illustrations vectorielles épurées en PNG.
  - **`flow-qa-auditor`** : audit visuel indépendant (lecture/analyse uniquement, coordonnées `region` exactes).
  - **`flow-batch-producer`** : production en série asynchrone (`flow_batch_generate`, suivi, relance, crédits, export).
- **Règle obligatoire — Zéro référence implicite (tout décrire visuellement)** :
  - Les modèles génératifs d'images n'ont **pas accès à internet** et ne connaissent pas toujours un modèle, une version ou une œuvre précise.
  - **Interdit** de s'appuyer sur des raccourcis du type *« inspiré de Sonic '06 »*, *« façon jeu X »* ou *« style artiste Y »* sans explication visuelle complète.
  - **Obligatoire** : toujours décomposer chaque référence en **détails visuels explicites et vérifiables** (proportions/ratio têtes, longueur et courbure exactes des piquants/cheveux/membres, formes géométriques, couleurs en hex, finitions PBR/matières, éclairage, cadrage).
- **Protocole obligatoire d'auto-critique et d'auto-correction après génération** :
  1. **Ne jamais livrer une image sans l'avoir inspectée visuellement** (copier le fichier dans `<appDataDir>/brain/<conversation-id>/` puis le lire avec `read_file`).
  2. **Vérifier activement la cohérence logique et la qualité** :
     - physique et gravité (objets qui flottent sans raison, contacts au sol, ombres et reflets cohérents),
     - anatomie et proportions (mains, doigts, yeux, visage, membres),
     - fidélité stricte au design demandé (ex. jeu vidéo vs film, palette, style),
     - perspective, texte/logos éventuels et artefacts visuels.
  3. **Si un défaut ou un élément illogique est détecté** :
     - localiser précisément la zone avec `flow_list_objects`, `flow_make_grid` ou `flow_zoom_grid`,
     - appeler `flow_edit_image` (forcé `Nano Banana 3`, `wait: true`, `autoCompare: true`, `changeOnly`, `preserveList`, `region` / `targetObject`, `thinkingLevel: "high"`),
     - **attendre la réponse**, ré-inspecter visuellement la nouvelle image **et** la planche `Avant | Après | Différences (rouge)`,
     - répéter si un défaut persiste avant de présenter l'image finale à l'utilisateur.
- En cas de `AUTH_REQUIRED`, `NEEDS_ATTENTION`, 2FA ou `CAPTCHA_OR_CHALLENGE`, s'arrêter immédiatement et demander à l'utilisateur de se connecter manuellement via `flow_login`. Ne jamais tenter de contourner une protection.
- À la fin, appeler `open_studio({ focusJobId: job.id })` pour rafraîchir la galerie, afficher l'image finale en ligne et joindre le lien `file://` vers le fichier d'origine.
