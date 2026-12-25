---
name: upscalecheck
description: >-
  Vérifie la résolution réelle, netteté, ratio et compression d'une ou
  plusieurs images générées et signale toute perte de qualité. Utilisé quand
  l'utilisateur tape /upscalecheck.
---

# `/upscalecheck` — Contrôle Résolution & Qualité Technique

1. Pour chaque image cible, lire les métadonnées réelles (`width × height`, format, poids en Ko/Mo, ratio exact) via `sharp` / `file` en `run_command`.
2. Inspecter visuellement un zoom 1:1 (`flow_zoom_grid` ou la lecture/inspection visuelle de fichier) pour détecter : flou de mise à l'échelle, artefacts JPEG, bruit excessif, franges de couleur ou ratio étiré.
3. Retourner un tableau clair (`OK` / `WARN` / `FAIL`) avec recommandations concrètes (régénérer en `2k` `png`, fusionner un patch local sans perte, etc.).
