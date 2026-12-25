---
name: flow-pixelart-minecraft
description: >-
  Runbook GameDev pour générer, découper et détourer des textures et items
  Minecraft / RPG pixel art via Google Flow MCP (1:1, 2K, PNG, strictSettings,
  #FF00FF chroma-key, flow_slice_sheet avec autoTrim, removeInnerPureHoles,
  protectInnerColor et smart downscale).
---

# Pixel Art & Textures Minecraft — Google Flow MCP

## 1. Génération de la planche
- Appeler `flow_generate_image` (ou `flow_batch_generate`) avec :
  - `model: "Nano Banana 3"`, `aspectRatio: "1:1"`, `resolution: "2k"`, `outputFormat: "png"`, `strictSettings: true`, `thinkingLevel: "high"` (ou `"medium"` en batch).
- Dans `promptSpec` :
  - **Fond** : `flat uniform solid #FF00FF magenta chroma-key background`, zéro ombre, zéro dégradé, zéro grille/bordure.
  - **Grille** : `2×2` ou `3×3` max, marges généreuses entre chaque case.
  - **Style** : contours sombres `1 px`, bords francs sans anti-aliasing flou, zéro texte.

## 2. Découpe & détourage automatique (`flow_slice_sheet`)
- Paramètres recommandés :
  - `rows`, `cols`, `targetSize: 32` (ou `16` / `64`),
  - `chromaKey: "#FF00FF"`, `tolerance: 65`,
  - `autoTrim: true`, `paddingPx: 2`,
  - `protectInnerColor: true` (protège les écrans violets et potions magenta),
  - `removeInnerPureHoles: true` (perce les anneaux de câbles et trous d'engrenages).

## 3. Contrôle visuel
- Lire `sliced_contact_sheet.png` avec la lecture/inspection visuelle de fichier. Vérifier : centrage uniforme, trous percés, couleurs internes préservées, zéro halo rose, zéro tuile hors-sujet.
