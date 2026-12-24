---
name: google-flow-antigravity-mcp
description: >-
  Piloter Google Flow (flow.google.com) pour la génération et l'édition ultra
  précise d'images Nano Banana 3 via google-flow-antigravity-mcp_studio (37 outils :
  planche contact auto, flow_audit_pack, 6 presets intégrés, promptSpec,
  références multi-rôles, éditeur NB3 avec niveau de réflexion, objets natifs,
  grille, zoom quadrillé, diff Avant/Après rouge, multi-zones et batch).
---

# Google Flow Images (v2.0.0)

Plugin MCP dédié à la génération et à l'édition chirurgicale d'images **Nano Banana 3** sur Google Flow.

## Workflow optimal pour les agents

1. **Générer** avec `flow_generate_image` (`promptSpec`, `preset` parmi `arcane_spiderverse`, `photoreal_cinema`, `anime_feature`, `game_keyart`, `product_studio`, `ui_icon_flat`, ou `prompt`). Si `count > 1`, lire d'abord la `contact_sheet.png` générée automatiquement (1 seule lecture pour tous les candidats).
2. **Auditer en 1 appel** avec `flow_audit_pack({ sourceImagePath })` → renvoie la grille 10×10, les objets auto-segmentés, les dimensions/poids et la `qaChecklist`.
3. **Corriger en place** si un défaut logique, physique, anatomique ou de design est vu : appeler `flow_edit_image` (`region` ou `targetObject`, `changeOnly`, `preserveList`, `thinkingLevel: "high"`, `autoCompare: true`, `wait: true`), **attendre la réponse**, ré-inspecter l'image et la planche `Avant | Après | Différences (rouge)`.
4. **Finaliser** : `flow_favorite_job` / `flow_export_images` / `open_studio({ focusJobId })` et lien `file://`.

## Règles de sécurité

- En cas de `AUTH_REQUIRED`, `NEEDS_ATTENTION` ou `CAPTCHA_OR_CHALLENGE`, s'arrêter immédiatement et inviter l'utilisateur à appeler `flow_login`.
- Ne jamais livrer une image sans l'avoir inspectée visuellement via `read_file`.
