---
name: recolor
description: >-
  Crée une variante chromatique chirurgicale d'un objet ou vêtement via
  flow_recolor (colorHex exact + diff rouge flow_compare_images garantissant
  un minimum de dérive hors zone). Utilisé quand l'utilisateur tape /recolor.
---

# `/recolor` — Recoloration Chirurgicale (`colorHex`)

1. Localiser exactement la zone ou l'objet à recolorer via `flow_audit_pack` / `flow_zoom_grid` (`step: 0.05`).
2. Appeler `flow_recolor` avec `sourceImagePath`, `colorHex` exact, `targetObject` ou `region`, `thinkingLevel: "high"`, `outputFormat: "png"`, `autoCompare: true`, `wait: true`.
3. Inspecter la nouvelle image **et** la planche `Avant | Après | Différences (rouge)` via la lecture/inspection visuelle de fichier. Vérifier `% hors zone` minimal (`< 2%`).
4. Livrer le chemin final, la couleur hex appliquée et les métriques `%`.
