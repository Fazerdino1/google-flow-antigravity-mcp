---
name: grill-me-image
description: >-
  Interview interactive étape par étape (une question à la fois via
  une question directe à l'utilisateur) pour verrouiller chaque détail visuel d'une image (sujet,
  décor, cadrage, lumière, matières PBR, palette hex, ratio, compte/modèle)
  avant de lancer la génération Google Flow MCP avec zéro référence implicite.
  Utilisé quand l'utilisateur tape /grill-me-image.
---

# `/grill-me-image` — Interview Direction Artistique Pas-à-Pas

Avant toute génération sur **`google-flow`**, mène un entretien rapide et précis **une question à la fois** via une question interactive directe à l'utilisateur (en proposant toujours une option `(Recommended)` en premier).

## Procédure
1. **Pré-contrôle silencieux** (avant la 1re question) :
   - Appeler `flow_list_rules`, `flow_list_accounts` et `flow_model_quotas` (`windowHours: 24`).
2. **Enchaîner les questions une par une** (sauter celles déjà précisées par l'utilisateur) :
   - **Q1 — Sujet & version canonique** : sujet exact, proportions/ratio têtes, design précis (jamais de référence implicite).
   - **Q2 — Décor & ambiance** : lieu 100 % original, moment de la journée, météo, 3 plans de profondeur.
   - **Q3 — Pose / action & cadrage** : pose physiquement ancrée, `shotType`, `focalLength`, `aspectRatio`.
   - **Q4 — Rendu & éclairage** : style PBR/artistique explicite (sans contours noirs vs stylisé), `lightingPreset`, palette hex.
   - **Q5 — Finition & texte** : sans texte vs `textOverlay` exact, `count` (`2` ou `4` pour `contact_sheet.png`), `resolution: "2k"`, `outputFormat: "png"`.
3. **Validation dry-run** :
   - Compiler et vérifier le brief via `flow_validate_prompt` (zéro contradiction, zéro référence implicite, règles actives affichées).
4. **Exécution** :
   - Lancer `flow_generate_image` (ou `/planimage` si demandé), inspecter `contact_sheet.png` via la lecture/inspection visuelle de fichier, auditer (`flow_audit_pack` + zooms `0.05`), corriger via `flow_edit_image` si nécessaire (`autoCompare: true`), puis appeler `open_studio`.
