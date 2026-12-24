---
name: flow-character-consistency
description: >-
  Maintenir une cohérence stricte de personnage et de style entre plusieurs
  plans Google Flow Images grâce aux presets (flow_save_preset), aux
  références multi-rôles (character/style/pose), aux projets dédiés
  (flow_create_project, flow_rename_project) et à flow_sync_project_gallery.
---

# Cohérence Personnage & Style — Google Flow Images

## Bonnes pratiques
1. **Un projet Flow dédié par univers/campagne** (`flow_create_project` + `flow_rename_project`).
2. **Un preset maître** (`flow_save_preset`) figeant `model`, `aspectRatio`, `resolution`, `thinkingLevel` et `styleSuffix`.
3. **Invariants stricts dans `promptSpec.designRules`** répétés à chaque plan (proportions, yeux, vêtements, palette, matériaux) + **`negativeConstraints`** cohérents.
4. **Références multi-rôles** (`references: [{ path, role: "character" }, { path, role: "style" }]`) pour verrouiller le visage et le rendu d'un plan à l'autre.
5. **Audit comparatif** des planches contact avant de sélectionner les plans finaux.
