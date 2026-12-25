---
name: spritesheet
description: >-
  Pipeline pixel art Minecraft / RPG clé-en-main : génération 1:1 2K PNG sur
  fond chroma-key #FF00FF uniforme, découpe et détourage via flow_slice_sheet
  (autoTrim, trous purs percés, protection des couleurs internes, smart
  downscale), et audit visuel de la planche contact. Utilisé quand
  l'utilisateur tape /spritesheet.
---

# `/spritesheet` — Pipeline Pixel Art & Spritesheets GameDev

1. Générer la planche via `flow_generate_image` (ou `flow_batch_generate`) avec :
   - `model: "Nano Banana 3"`, `aspectRatio: "1:1"`, `resolution: "2k"`, `outputFormat: "png"`, `strictSettings: true`, `thinkingLevel: "high"`.
   - Consignes explicites : grille `rows × cols` (privilégier `2×2` ou `3×3` max), **fond plat uniforme `#FF00FF`**, zéro ombre, zéro dégradé, zéro bordure/texte, contours sombres `1 px` nets, marges généreuses entre chaque sprite.
2. Découper & détourer via `flow_slice_sheet` avec `rows`, `cols`, `targetSize` (`16`, `32` ou `64`), `chromaKey: "#FF00FF"`, `autoTrim: true`, `paddingPx: 2`, `protectInnerColor: true`, `removeInnerPureHoles: true`.
3. Inspecter visuellement la planche source **et** `sliced_contact_sheet.png` via la lecture/inspection visuelle de fichier (centrage, contours, trous internes percés, absence de halo magenta).
4. Livrer les chemins des tuiles PNG transparentes prêtes pour le moteur/mod.
