---
name: fiximage
description: >-
  Pipeline complet d'auto-correction chirurgicale en place : flow_audit_pack ->
  flow_zoom_grid -> flow_edit_image (changeOnly, preserveList, autoCompare:
  true) -> inspection diff rouge -> fallback automatique si QUOTA_REACHED ou
  pile V2/History. Utilisé quand l'utilisateur tape /fiximage.
---

# `/fiximage` — Retouche Chirurgicale & Fallback Automatique

1. **Localiser précisément** : `flow_audit_pack` + `flow_zoom_grid` (`step: 0.05`) et lecture visuelle la lecture/inspection visuelle de fichier.
2. **Corriger en place** via `flow_edit_image` (`Nano Banana 3`, `thinkingLevel: "high"`, `keepOriginalAspect: true`, `outputFormat: "png"`, `autoCompare: true`, `wait: true`) avec `prompt`, `region` (ou `targetObject`), `changeOnly` et `preserveList` stricts.
   - Pour 2+ zones indépendantes, utiliser `flow_multi_edit` ou enchaîner séquentiellement.
3. **Contrôler le résultat** : lire la nouvelle image **et** la planche `Avant | Après | Différences (rouge)` via la lecture/inspection visuelle de fichier. Vérifier `% hors zone` minimal (`< 2%`).
4. **Si `QUOTA_REACHED` ou timeout pile `V2 / History`** : ne pas boucler sur NB3. Appliquer le fallback chirurgical via `image-generator` natif Codex → valider via `flow_compare_images` → fusionner uniquement le(s) patch(es) (`lanczos3` + masque progressif via `sharp`) sur le PNG `2K` natif → ré-inspecter en zoom (`flow_zoom_grid` + la lecture/inspection visuelle de fichier).
5. Appeler `open_studio({ focusJobId })` et livrer les chemins + métriques `%`.
