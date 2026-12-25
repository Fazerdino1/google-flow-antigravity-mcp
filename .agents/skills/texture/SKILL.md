---
name: texture
description: >-
  Génère une texture PBR sans couture (1:1 2K PNG) à éclairage plat uniforme,
  prête pour Blender, Godot ou Minecraft. Utilisé quand l'utilisateur tape
  /texture.
---

# `/texture` — Texture PBR Sans Couture (Seamless)

1. Vérifier `flow_model_quotas` (`aspectRatio: "1:1"`, `resolution: "2k"`, `outputFormat: "png"`, `strictSettings: true`, `thinkingLevel: "high"`).
2. Rédiger un `promptSpec` explicite imposant : **vue orthographique 90° de dessus**, **éclairage plat totalement uniforme (zéro ombre directionnelle, zéro vignettage, zéro hotspot)**, **raccordable sans couture (`seamless tileable`)**, grain/micro-relief homogène.
3. Inspecter visuellement via la lecture/inspection visuelle de fichier (bords, uniformité de la lumière, absence de défaut central ou de texte).
4. Livrer le chemin PNG prêt à importer dans Blender, Godot ou Minecraft.
