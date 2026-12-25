---
name: envart
description: >-
  Génère un key art d'environnement pur (sans personnage) en 3 plans de
  profondeur en combinant flow-environment-artist et flow-lighting-director.
  Utilisé quand l'utilisateur tape /envart.
---

# `/envart` — Key Art d'Environnement Pur

1. Vérifier `flow_list_rules` et `flow_model_quotas` (`16:9` ou `21:9`, `2k`, `png`, `thinkingLevel: "high"`, `strictSettings: true`).
2. Définir avec précision les **3 plans de profondeur**, les **micro-textures**, la **palette hex** et la **lumière physique** (`golden_hour`, `blue_hour`, `dramatic_rim`, etc.) — **aucun personnage**.
3. Générer `count: 2` à `4` via `flow_generate_image` (ou déléguer à `flow-environment-artist` + `flow-lighting-director`).
4. Inspecter `contact_sheet.png` via la lecture/inspection visuelle de fichier (perspective, gravité, reflets, zéro texte parasite), favoriser la meilleure image (`flow_favorite_job`) et ouvrir `open_studio`.
