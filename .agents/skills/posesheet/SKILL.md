---
name: posesheet
description: >-
  Génère une planche de poses dynamiques cohérentes (sprint, saut, freinage,
  pose héroïque, réception) avec biomécanique ancrée au sol et silhouette
  lisible en PNG 2K. Utilisé quand l'utilisateur tape /posesheet.
---

# `/posesheet` — Planche de Poses Dynamiques

1. Vérifier `flow_list_rules` et `flow_model_quotas` (`Nano Banana 3`, `16:9`, `2k`, `png`, `thinkingLevel: "high"`, `strictSettings: true`).
2. Générer **4 à 5 poses d'action** sur une même ligne de sol neutre (`#1B2433` → `#2E3B4E`) :
   - sprint bas, saut athlétique, dérapage/freinage, pose héroïque calme, réception fléchie.
3. Imposer **100 % de descriptions visuelles explicites** (ratios, couleurs hex, matières PBR) et **des appuis/ombres de contact crédibles** pour chaque pose posée au sol.
4. Inspecter la planche via la lecture/inspection visuelle de fichier (doigts, symétrie, gravité, fidélité au design) et corriger tout défaut via `flow_edit_image` (`autoCompare: true`).
