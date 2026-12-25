---
name: flow-surgical-editing
description: >-
  Runbook d'édition chirurgicale en place via l'éditeur Nano Banana 3 de Google
  Flow : flow_audit_pack, flow_list_objects, flow_zoom_grid, flow_edit_image
  (changeOnly, preserveList, region/targetObject, autoCompare: true),
  flow_multi_edit et actions dédiées (remove_bg, extract_object, delete_object,
  recolor, crop).
---

# Édition Chirurgicale — Éditeur Nano Banana 3

Utilisez ce skill pour **modifier une partie précise** d'une image existante sans altérer le reste.

## Procédure étape par étape

1. **Audit initial** : appeler `flow_audit_pack({ sourceImagePath })` (grille 10×10 + objets auto-segmentés `button.segment-box`).
2. **Zoom fin si nécessaire** : pour une petite zone (œil, main, boucle, texte), appeler `flow_zoom_grid({ sourceImagePath, region, step: 0.05 })` afin de lire les coordonnées **globales**.
3. **Édition ciblée** : appeler `flow_edit_image` avec :
   - `sourceImagePath`,
   - `region` (`{ x, y, width, height }` 0..1) **ou** `targetObject` (nom exact issu de `flow_list_objects`),
   - `changeOnly` : description stricte de ce qui change,
   - `preserveList` : liste de tout ce qui ne doit **pas** bouger,
   - `thinkingLevel: "high"`, `keepOriginalAspect: true`, `autoCompare: true`, `wait: true`.
4. **Contrôle obligatoire** : inspecter la nouvelle image **et** la planche `Avant | Après | Différences (rouge)` via la lecture/inspection visuelle de fichier. Vérifier que `% hors zone` reste très faible (`< 3%`).
5. **Multi-zones** : pour 2 à 6 zones indépendantes à la suite, utiliser `flow_multi_edit`.
