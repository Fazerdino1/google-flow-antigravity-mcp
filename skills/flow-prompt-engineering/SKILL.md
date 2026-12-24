---
name: flow-prompt-engineering
description: >-
  Guide de prompting structuré pour Google Flow Images (Nano Banana 3) :
  utilisation de promptSpec, caméra, focale, profondeur de champ, lightingPreset,
  références multi-rôles, negativeConstraints et vérification anti-contradiction
  lintPromptSpec.
---

# Prompt Engineering — Google Flow Images

Utilisez ce skill pour obtenir des générations **ultra fidèles et reproductibles** avec `flow_generate_image` et `flow_batch_generate`.

## Structure recommandée (`promptSpec`)

- **`subject`** : sujet principal exact (préciser la version/canon, ex. jeu vidéo vs film).
- **`designRules`** : liste courte d'invariants visuels incontournables (ex. `["connected single eye arch", "smooth tan arms with ZERO fur"]`).
- **`poseOrAction`** : action précise **physiquement ancrée** (contacts au sol, direction du mouvement).
- **`environment`** : lieu, moment de la journée, météo, éléments d'arrière-plan.
- **`lighting` + `lightingPreset`** : `dramatic_rim`, `volumetric_neon`, `golden_hour`, `blue_hour`, `noir_chiaroscuro`, `soft_studio`, `overcast_cinematic`.
- **`camera` + `shotType` / `focalLength` / `depthOfField`** : `low_angle` + `24mm` (épique), `close_up` + `85mm` + `shallow` (portrait), `wide` + `35mm` + `deep` (décor).
- **`style` & `palette`** : médium artistique, textures, contraste chromatique.
- **`negativeConstraints`** : interdictions explicites **sans jamais contredire le positif** (`lintPromptSpec` alertera en cas de collision).

## Règle d'or — Zéro référence implicite (tout décrire visuellement)
Les modèles génératifs d'images n'ont **pas accès à internet** et interprètent mal les raccourcis culturels ou noms d'œuvres (*« inspiré de Sonic '06 »*, *« façon jeu X »*, *« style réalisateur Y »*). **Traduis toujours toute référence en caractéristiques physiques, géométriques, chromatiques et matérielles explicites** :
- ❌ Mauvais : `"inspired by Sonic '06 model"`
- ✅ Bon : `"tall lean ~3.9-head proportions, elongated slender legs, compact sculpted torso, 6 very long sweeping sharp-tapered cobalt quills extending well past the shoulder blades with downward rear arc, narrower pointed satin-crimson sneakers with upturned racing toe, crisp white strap, brushed gold outer buckle"`

## Références multi-rôles (`references`)
- `character` : identité et design exact
- `style` : rendu, brushwork, palette
- `pose` : attitude / silhouette
- `background` : décor / architecture
- `composition` : cadrage / mise en page
- `object` : accessoire précis
