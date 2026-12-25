---
name: lighting
description: >-
  Crée 2 à 4 variantes d'éclairage sur une même scène (golden hour, heure
  bleue, néon volumétrique, clair-obscur) pour comparer les ambiances.
  Utilisé quand l'utilisateur tape /lighting.
---

# `/lighting` — Variantes d'Éclairage & Colorimétrie

1. Garder strictement le même `subject`, `poseOrAction`, `environment` et `camera`.
2. Lancer `flow_batch_generate` (2 à 4 items) en variant uniquement `lightingPreset` et la palette lumineuse explicite :
   - `golden_hour` (ambre/or rasant, ombres longues indigo),
   - `blue_hour` (crépuscule saphir, reflets froids + lumières chaudes pratiques),
   - `volumetric_neon` (brume colorée, reflets humides),
   - `noir_chiaroscuro` (clair-obscur à fort contraste).
3. Inspecter visuellement les planches via la lecture/inspection visuelle de fichier et recommander la meilleure ambiance selon l'intention narrative.
