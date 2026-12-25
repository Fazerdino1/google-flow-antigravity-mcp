---
name: auditimage
description: >-
  Lance un audit qualité visuel complet d'une image existante sans rien
  modifier (flow_audit_pack + zooms 0.05 + checklist en 5 points) et renvoie
  les coordonnées region exactes prêtes pour flow-editor. Utilisé quand
  l'utilisateur tape /auditimage.
---

# `/auditimage` — Audit Qualité Visuel Indépendant

Mode **lecture et analyse uniquement** — ne modifie aucune image.

1. Appeler `flow_audit_pack({ sourceImagePath, step: 0.1 })` et inspecter la grille via la lecture/inspection visuelle de fichier.
2. Lancer `flow_zoom_grid({ sourceImagePath, region, step: 0.05 })` sur chaque zone sensible (visage/yeux, mains/doigts, chaussures/boucles, contact au sol, texte/bords) et lire chaque zoom avec la lecture/inspection visuelle de fichier.
3. Évaluer strictement les **5 axes** :
   - **Physique & gravité** (contacts, ombres, reflets, zéro objet flottant),
   - **Anatomie & proportions** (doigts, yeux, membres, symétrie),
   - **Fidélité au brief & règles actives** (`flow_list_rules`),
   - **Composition & perspective**,
   - **Propreté technique** (résolution `WxH`, artefacts, texte parasite).
4. Rendre un verdict **`VALIDÉ`** ou **`À CORRIGER`** avec un tableau de défauts (`mineur` / `bloquant`) et les coordonnées `region: { x, y, width, height }` exactes prêtes pour `flow_edit_image`.
