---
name: imgstyle
description: >-
  Définit et sauvegarde un preset visuel réutilisable via flow_save_preset
  (palette hex, éclairage, focale, textures PBR, styleSuffix 100 % explicite
  sans référence implicite). Utilisé quand l'utilisateur tape /imgstyle.
---

# `/imgstyle` — Création de Preset Visuel Réutilisable

1. Vérifier les presets existants via `flow_list_presets`.
2. Décomposer le style souhaité en **caractéristiques visuelles explicites** (aucune référence implicite du type *« façon X »*) :
   - médium & finish PBR (peint à la main, path-tracé, mat, satiné, SSS, grain),
   - palette colorimétrique (**codes hex** dominant / secondaire / accents),
   - éclairage (`lightingPreset`, température chaud/froid, rim light),
   - optique (`shotType`, `focalLength`, `depthOfField`).
3. Appeler `flow_save_preset` avec `name`, `description`, `model`, `aspectRatio`, `resolution`, `thinkingLevel`, `count` et `styleSuffix` propre.
4. Confirmer le preset créé avec son ID et un exemple d'utilisation (`preset: "<name>"`).
