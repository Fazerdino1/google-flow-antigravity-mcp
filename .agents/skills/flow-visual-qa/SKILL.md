---
name: flow-visual-qa
description: >-
  Checklist et méthodologie d'audit qualité visuel objectif sur les images
  générées ou éditées par Google Flow MCP (physique, gravité, anatomie,
  fidélité au brief, perspective, texte, diff rouge Avant/Après).
---

# Audit Qualité Visuel (QA) — Google Flow MCP

## Checklist en 5 points (à exécuter via la lecture/inspection visuelle de fichier avant toute livraison)
1. **Physique & gravité** : aucun objet flottant illogique, appuis au sol crédibles, ombres et reflets cohérents.
2. **Anatomie & détails** : mains, doigts, yeux, visage, membres, boucles et symétrie corrects.
3. **Fidélité stricte au brief** : design exact demandé (ex. jeu vidéo vs film), nombre d'éléments, style et palette.
4. **Composition & perspective** : cadrage équilibré, horizon cohérent, texte éventuel lisible sans faute.
5. **Propreté technique** : résolution attendue (`WxH`), zéro frange chroma-key, zéro artefact de compression, et `% hors zone` minimal sur `flow_compare_images`.

## Décision
- **0 défaut bloquant** → `VALIDÉ` (favori + export + `open_studio`).
- **1+ défaut** → localiser (`flow_audit_pack` / `flow_zoom_grid`) → corriger (`flow_edit_image` `autoCompare: true` `wait: true`) → ré-auditer.
